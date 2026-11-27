import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service';
import { MailService } from './mail.service';
import { TaskCreatedEvent } from './task-created.event';

@Injectable()
export class MailConsumer implements OnModuleInit {
  private readonly logger = new Logger(MailConsumer.name);

  constructor(
    private readonly rabbitmq: RabbitmqService,
    private readonly mailService: MailService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.rabbitmq.consume(async (payload) => {
      const event = payload as TaskCreatedEvent;
      if (!event?.taskId || !event.title) {
        this.logger.warn(`Ignored invalid mail payload: ${JSON.stringify(payload)}`);
        return;
      }

      await this.mailService.sendTaskCreated(event);
    });
  }
}
