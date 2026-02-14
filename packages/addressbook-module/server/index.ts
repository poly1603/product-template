import { defineServerModule, ADDRESSBOOK_SERVICE } from '@product/core';
import { AddressbookServerModule } from './addressbook.module';

export default defineServerModule({
  name: 'addressbook',
  module: AddressbookServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [ADDRESSBOOK_SERVICE],
  dependencies: [],
});

export { AddressbookServerModule } from './addressbook.module';
export { AddressBookService } from './services/addressbook.service';
