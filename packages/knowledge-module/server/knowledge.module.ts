import { Module } from '@nestjs/common';
import { KNOWLEDGE_SERVICE } from '@product/core';
import { KnowledgeService } from './services/knowledge.service';
import { KnowledgeController } from './controllers/knowledge.controller';

@Module({
  controllers: [KnowledgeController],
  providers: [KnowledgeService, { provide: KNOWLEDGE_SERVICE, useExisting: KnowledgeService }],
  exports: [KnowledgeService, KNOWLEDGE_SERVICE],
})
export class KnowledgeServerModule {}
