import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { TaskCreatedEvent } from './task-created.event';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;

  constructor(private readonly config: ConfigService) {
    const user = this.config.get<string>('MAIL_USER');
    const pass = this.config.get<string>('MAIL_PASS');

    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('MAIL_HOST') ?? 'localhost',
      port: Number(this.config.get<string>('MAIL_PORT') ?? 1025),
      secure: false,
      auth: user ? { user, pass } : undefined,
      tls: { rejectUnauthorized: false },
    });
  }

  async sendTaskCreated(event: TaskCreatedEvent): Promise<void> {
    const to =
      event.notifyEmail ?? this.config.get<string>('MAIL_TO') ?? undefined;

    if (!to) {
      this.logger.warn(
        `No recipient for task ${event.taskId}; set notifyEmail or MAIL_TO`,
      );
      return;
    }

    const from = this.config.get<string>('MAIL_FROM') ?? 'tasks@localhost';

    await this.transporter.sendMail({
      from,
      to,
      subject: `New task created: ${event.title}`,
      text: [
        `A new task was created.`,
        ``,
        `Id: ${event.taskId}`,
        `Title: ${event.title}`,
        `Description: ${event.description ?? '-'}`,
        `Created at: ${event.createdAt}`,
      ].join('\n'),
    });

    this.logger.log(`Sent task-created email for task ${event.taskId} to ${to}`);
  }
}
