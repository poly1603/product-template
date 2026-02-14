import { Module } from '@nestjs/common';
import { CONTRACT_SERVICE } from '@product/core';
import { ContractService } from './services/contract.service';
import { ContractController } from './controllers/contract.controller';

@Module({
  controllers: [ContractController],
  providers: [ContractService, { provide: CONTRACT_SERVICE, useExisting: ContractService }],
  exports: [ContractService, CONTRACT_SERVICE],
})
export class ContractServerModule {}
