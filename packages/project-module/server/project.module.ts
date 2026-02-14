import { Module } from '@nestjs/common';
import { PROJECT_SERVICE } from '@product/core';
import { ProjectService } from './services/project.service';
import { ProjectTaskService } from './services/project-task.service';
import { ProjectController } from './controllers/project.controller';

@Module({
  controllers: [ProjectController],
  providers: [
    ProjectService,
    ProjectTaskService,
    { provide: PROJECT_SERVICE, useExisting: ProjectTaskService },
  ],
  exports: [
    ProjectService,
    ProjectTaskService,
    PROJECT_SERVICE,
  ],
})
export class ProjectServerModule {}
