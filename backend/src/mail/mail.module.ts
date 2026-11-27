import { Module } from '@nestjs/common';
import { MailConsumer } from './mail.consumer';
import { MailService } from './mail.service';

@Module({
  providers: [MailService, MailConsumer],
})
export class MailModule {}
