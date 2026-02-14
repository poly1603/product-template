import { Module } from '@nestjs/common';
import { MAIL_SERVICE } from '@product/core';
import { MailController } from './controllers/mail.controller';
import { MailService } from './services/mail.service';

@Module({
  controllers: [MailController],
  providers: [MailService, { provide: MAIL_SERVICE, useExisting: MailService }],
  exports: [MailService, MAIL_SERVICE],
})
export class MailServerModule {}
