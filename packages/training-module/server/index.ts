import { defineServerModule, TRAINING_SERVICE } from '@product/core';
import { TrainingServerModule } from './training.module';

export default defineServerModule({
  name: 'training',
  module: TrainingServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [TRAINING_SERVICE],
  dependencies: [],
});

export { TrainingServerModule } from './training.module';
export { TrainingService } from './services/training.service';
