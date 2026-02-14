import { defineServerModule, TASK_SERVICE } from '@product/core';
import { TaskServerModule } from './task.module';

export default defineServerModule({
  name: 'task',
  module: TaskServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [TASK_SERVICE],
  dependencies: [],
});

export { TaskServerModule } from './task.module';
export { TaskBoardService } from './services/task.service';
