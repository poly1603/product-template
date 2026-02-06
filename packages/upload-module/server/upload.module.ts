import { Module } from '@nestjs/common';
import { UPLOAD_SERVICE } from '@product/core';
import { UploadService } from './upload.service';
import { UploadController } from './upload.controller';

@Module({
  controllers: [UploadController],
  providers: [
    UploadService,
    { provide: UPLOAD_SERVICE, useExisting: UploadService },
  ],
  exports: [UploadService, UPLOAD_SERVICE],
})
export class UploadServerModule {}
