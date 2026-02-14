import { Module } from '@nestjs/common';
import { PROCUREMENT_SERVICE } from '@product/core';
import { ProcurementController } from './controllers/procurement.controller';
import { ProcurementService } from './services/procurement.service';

@Module({
  controllers: [ProcurementController],
  providers: [ProcurementService, { provide: PROCUREMENT_SERVICE, useExisting: ProcurementService }],
  exports: [ProcurementService, PROCUREMENT_SERVICE],
})
export class ProcurementServerModule {}
