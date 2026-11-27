import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Task, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { PaginationDto } from './dto/pagination.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { PaginatedTasks } from './task.interface';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rabbitmq: RabbitmqService,
  ) {}

  async findAll(query: PaginationDto): Promise<PaginatedTasks> {
    const { page, limit } = query;
    const where: Prisma.TaskWhereInput = { deletedAt: null };

    try {
      const [data, total] = await this.prisma.$transaction([
        this.prisma.task.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { id: 'asc' },
        }),
        this.prisma.task.count({ where }),
      ]);

      return { data, total, page, limit };
    } catch (error) {
      this.handleError(error);
    }
  }

  async findOne(id: number): Promise<Task> {
    try {
      return await this.prisma.task.findFirstOrThrow({
        where: { id, deletedAt: null },
      });
    } catch (error) {
      this.handleError(error, id);
    }
  }

  async create(dto: CreateTaskDto): Promise<Task> {
    const { notifyEmail, ...data } = dto;

    try {
      const task = await this.prisma.task.create({
        data: {
          ...data,
          completedAt: dto.status === TaskStatus.DONE ? new Date() : null,
        },
      });

      try {
        await this.rabbitmq.publish({
          taskId: task.id,
          title: task.title,
          description: task.description,
          notifyEmail,
          createdAt: task.createdAt.toISOString(),
        });
      } catch (error) {
        this.logger.error(
          `Failed to queue task-created email: ${error instanceof Error ? error.message : String(error)}`,
        );
      }

      return task;
    } catch (error) {
      this.handleError(error);
    }
  }

  async update(id: number, dto: UpdateTaskDto): Promise<Task> {
    const task = await this.findOne(id);
    // notifyEmail is not a column; only pass persisted fields to Prisma.
    const { title, description, status } = dto;
    const data: Prisma.TaskUpdateInput = { title, description, status };

    if (dto.status && dto.status !== task.status) {
      data.completedAt = dto.status === TaskStatus.DONE ? new Date() : null;
    }

    try {
      return await this.prisma.task.update({
        where: { id, deletedAt: null },
        data,
      });
    } catch (error) {
      this.handleError(error, id);
    }
  }

  async remove(id: number): Promise<void> {
    try {
      await this.prisma.task.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
    } catch (error) {
      this.handleError(error, id);
    }
  }

  private handleError(error: unknown, id?: number): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException(`Task with id ${id} not found`);
    }

    this.logger.error(error);
    throw new InternalServerErrorException(
      'Database error, please try again later',
    );
  }
}
