import { defineServerModule, KNOWLEDGE_SERVICE } from '@product/core';
import { KnowledgeServerModule } from './knowledge.module';

export default defineServerModule({
  name: 'knowledge',
  module: KnowledgeServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [KNOWLEDGE_SERVICE],
  dependencies: [],
});

export { KnowledgeServerModule } from './knowledge.module';
export { KnowledgeService } from './services/knowledge.service';
