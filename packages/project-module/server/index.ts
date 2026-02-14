import { defineServerModule, PROJECT_SERVICE } from '@product/core';
import { ProjectServerModule } from './project.module';

export default defineServerModule({
  name: 'project',
  module: ProjectServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [PROJECT_SERVICE],
  dependencies: [],
});

export { ProjectServerModule } from './project.module';
export { ProjectService } from './services/project.service';
export { ProjectTaskService } from './services/project-task.service';
