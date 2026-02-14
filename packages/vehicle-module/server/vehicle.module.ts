import { Module } from '@nestjs/common';
import { VEHICLE_SERVICE } from '@product/core';
import { VehicleService } from './services/vehicle.service';
import { VehicleController } from './controllers/vehicle.controller';

@Module({
  controllers: [VehicleController],
  providers: [VehicleService, { provide: VEHICLE_SERVICE, useExisting: VehicleService }],
  exports: [VehicleService, VEHICLE_SERVICE],
})
export class VehicleServerModule {}
