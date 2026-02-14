import { defineServerModule, DOCUMENT_SERVICE } from '@product/core';
import { DocumentServerModule } from './document.module';

export default defineServerModule({
  name: 'document',
  module: DocumentServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [DOCUMENT_SERVICE],
  dependencies: [],
});

export { DocumentServerModule } from './document.module';
export { DocFolderService } from './services/doc-folder.service';
export { DocumentService } from './services/document.service';
