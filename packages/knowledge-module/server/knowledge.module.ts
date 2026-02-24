import { Module } from '@nestjs/common';
import { KNOWLEDGE_SERVICE } from '@product/core';
import { PrismaModule } from '@product/server-common';
import { KnowledgeService } from './services/knowledge.service';
import { KnowledgeController } from './controllers/knowledge.controller';

@Module({
  imports: [PrismaModule],
  controllers: [KnowledgeController],
  providers: [KnowledgeService, { provide: KNOWLEDGE_SERVICE, useExisting: KnowledgeService }],
  exports: [KnowledgeService, KNOWLEDGE_SERVICE],
})
export class KnowledgeServerModule {}
