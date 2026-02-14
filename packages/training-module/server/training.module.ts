import { Module } from '@nestjs/common';
import { TRAINING_SERVICE } from '@product/core';
import { TrainingController } from './controllers/training.controller';
import { TrainingService } from './services/training.service';

@Module({
  controllers: [TrainingController],
  providers: [TrainingService, { provide: TRAINING_SERVICE, useExisting: TrainingService }],
  exports: [TrainingService, TRAINING_SERVICE],
})
export class TrainingServerModule {}
