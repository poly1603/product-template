import { defineServerModule, UPLOAD_SERVICE, USER_SERVICE } from '@product/core';
import { UploadServerModule } from './upload.module';

export default defineServerModule({
  name: 'upload',
  module: UploadServerModule,
  provides: [UPLOAD_SERVICE],
  requires: [USER_SERVICE],
  dependencies: ['user'],
});

export { UploadServerModule } from './upload.module';
export { UploadService } from './upload.service';
