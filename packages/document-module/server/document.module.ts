import { Module } from '@nestjs/common';
import { DOCUMENT_SERVICE } from '@product/core';
import { DocFolderService } from './services/doc-folder.service';
import { DocumentService } from './services/document.service';
import { DocumentController } from './controllers/document.controller';

@Module({
  controllers: [DocumentController],
  providers: [
    DocFolderService,
    DocumentService,
    { provide: DOCUMENT_SERVICE, useExisting: DocumentService },
  ],
  exports: [
    DocFolderService,
    DocumentService,
    DOCUMENT_SERVICE,
  ],
})
export class DocumentServerModule {}
