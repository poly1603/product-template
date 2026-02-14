import { Module } from '@nestjs/common';
import { ADDRESSBOOK_SERVICE } from '@product/core';
import { AddressBookService } from './services/addressbook.service';
import { AddressbookController } from './controllers/addressbook.controller';

@Module({
  controllers: [AddressbookController],
  providers: [AddressBookService, { provide: ADDRESSBOOK_SERVICE, useExisting: AddressBookService }],
  exports: [AddressBookService, ADDRESSBOOK_SERVICE],
})
export class AddressbookServerModule {}
