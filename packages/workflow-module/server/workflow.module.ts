import { Module } from '@nestjs/common';
import { WORKFLOW_SERVICE } from '@product/core';
import { WorkflowDefinitionService } from './services/workflow-definition.service';
import { WorkflowEngineService } from './services/workflow-engine.service';
import { WorkflowTaskService } from './services/workflow-task.service';
import { WorkflowController } from './controllers/workflow.controller';
import { WorkflowTaskController } from './controllers/workflow-task.controller';

@Module({
  controllers: [WorkflowController, WorkflowTaskController],
  providers: [
    WorkflowDefinitionService,
    WorkflowEngineService,
    WorkflowTaskService,
    { provide: WORKFLOW_SERVICE, useExisting: WorkflowEngineService },
  ],
  exports: [
    WorkflowDefinitionService,
    WorkflowEngineService,
    WorkflowTaskService,
    WORKFLOW_SERVICE,
  ],
})
export class WorkflowServerModule {}
