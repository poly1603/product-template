import { Module } from '@nestjs/common';
import { CmsService } from './cms.service';
import { AdminCmsController, PublicCmsController } from './cms.controller';

@Module({
  controllers: [AdminCmsController, PublicCmsController],
  providers: [CmsService],
  exports: [CmsService],
})
export class CmsServerModule {}
