import { Module } from '@nestjs/common';
import { VISITOR_SERVICE } from '@product/core';
import { VisitorController } from './controllers/visitor.controller';
import { VisitorService } from './services/visitor.service';

@Module({
  controllers: [VisitorController],
  providers: [VisitorService, { provide: VISITOR_SERVICE, useExisting: VisitorService }],
  exports: [VisitorService, VISITOR_SERVICE],
})
export class VisitorServerModule {}
