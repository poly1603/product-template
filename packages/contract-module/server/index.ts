import { defineServerModule, CONTRACT_SERVICE } from '@product/core';
import { ContractServerModule } from './contract.module';

export default defineServerModule({
  name: 'contract',
  module: ContractServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [CONTRACT_SERVICE],
  dependencies: [],
});

export { ContractServerModule } from './contract.module';
export { ContractService } from './services/contract.service';
