import { defineServerModule, MAIL_SERVICE } from '@product/core';
import { MailServerModule } from './mail.module';

export default defineServerModule({
  name: 'mail',
  module: MailServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [MAIL_SERVICE],
  dependencies: [],
});

export { MailServerModule } from './mail.module';
export { MailService } from './services/mail.service';
