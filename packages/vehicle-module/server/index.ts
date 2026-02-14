import { defineServerModule, VEHICLE_SERVICE } from '@product/core';
import { VehicleServerModule } from './vehicle.module';

export default defineServerModule({
  name: 'vehicle',
  module: VehicleServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [VEHICLE_SERVICE],
  dependencies: [],
});

export { VehicleServerModule } from './vehicle.module';
export { VehicleService } from './services/vehicle.service';
