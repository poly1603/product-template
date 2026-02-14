import { Module } from '@nestjs/common';
import { TASK_SERVICE } from '@product/core';
import { TaskBoardService } from './services/task.service';
import { TaskController } from './controllers/task.controller';

@Module({
  controllers: [TaskController],
  providers: [TaskBoardService, { provide: TASK_SERVICE, useExisting: TaskBoardService }],
  exports: [TaskBoardService, TASK_SERVICE],
})
export class TaskServerModule {}
