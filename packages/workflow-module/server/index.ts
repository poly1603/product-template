import { defineServerModule, WORKFLOW_SERVICE } from '@product/core';
import { WorkflowServerModule } from './workflow.module';

export default defineServerModule({
  name: 'workflow',
  module: WorkflowServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [WORKFLOW_SERVICE],
  dependencies: [],
});

export { WorkflowServerModule } from './workflow.module';
export { WorkflowDefinitionService } from './services/workflow-definition.service';
export { WorkflowEngineService } from './services/workflow-engine.service';
export { WorkflowTaskService } from './services/workflow-task.service';
