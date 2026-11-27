import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connect, type Channel, type ConsumeMessage } from 'amqplib';
import {
  MAIL_QUEUE,
  TASKS_EXCHANGE,
  TASK_CREATED_ROUTING_KEY,
} from './rabbitmq.constants';

@Injectable()
export class RabbitmqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitmqService.name);
  private connection: Awaited<ReturnType<typeof connect>> | null = null;
  private channel: Channel | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    await this.connectToBroker();
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      // shutting down
    }
  }

  async publish(payload: unknown): Promise<void> {
    if (!this.channel) {
      this.logger.warn('RabbitMQ is not connected; skipped mail event');
      return;
    }

    const body = Buffer.from(JSON.stringify(payload));
    const sent = this.channel.publish(
      TASKS_EXCHANGE,
      TASK_CREATED_ROUTING_KEY,
      body,
      { persistent: true, contentType: 'application/json' },
    );

    if (!sent) {
      this.logger.warn('RabbitMQ write buffer is full; mail event may be delayed');
    }
  }

  async consume(
    handler: (payload: unknown) => Promise<void>,
  ): Promise<void> {
    if (!this.channel) {
      this.logger.warn('RabbitMQ is not connected; mail consumer not started');
      return;
    }

    await this.channel.prefetch(1);
    await this.channel.consume(
      MAIL_QUEUE,
      async (message: ConsumeMessage | null) => {
        if (!message || !this.channel) {
          return;
        }

        try {
          const payload = JSON.parse(message.content.toString()) as unknown;
          await handler(payload);
          this.channel.ack(message);
        } catch (error) {
          this.logger.error(
            error instanceof Error ? error.message : String(error),
          );
          this.channel.nack(message, false, false);
        }
      },
    );

    this.logger.log(`Listening for mail jobs on ${MAIL_QUEUE}`);
  }

  private async connectToBroker(): Promise<void> {
    const url =
      this.config.get<string>('RABBITMQ_URL') ?? 'amqp://guest:guest@localhost:5672';

    for (let attempt = 1; attempt <= 10; attempt += 1) {
      try {
        this.connection = await connect(url);
        this.channel = await this.connection.createChannel();
        await this.assertTopology();
        this.logger.log('Connected to RabbitMQ');
        return;
      } catch (error) {
        this.logger.warn(
          `RabbitMQ connection attempt ${attempt}/10 failed: ${String(error)}`,
        );
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    this.logger.error(
      'Could not connect to RabbitMQ. Start it with: docker compose up -d',
    );
  }

  private async assertTopology(): Promise<void> {
    if (!this.channel) {
      return;
    }

    await this.channel.assertExchange(TASKS_EXCHANGE, 'topic', { durable: true });
    await this.channel.assertQueue(MAIL_QUEUE, { durable: true });
    await this.channel.bindQueue(
      MAIL_QUEUE,
      TASKS_EXCHANGE,
      TASK_CREATED_ROUTING_KEY,
    );
  }
}
