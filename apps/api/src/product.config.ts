import { defineServerConfig } from '@product/core';
import userModule from '@product/user-module/server';
import authModule from '@product/auth-module/server';
import configModule from '@product/config-module/server';
import cmsModule from '@product/cms-module/server';
import appModule from '@product/app-module/server';
import uploadModule from '@product/upload-module/server';
import notificationModule from '@product/notification-module/server';
import auditModule from '@product/audit-module/server';
import scheduleModule from '@product/schedule-module/server';
import hrModule from '@product/hr-module/server';
import workflowModule from '@product/workflow-module/server';
import attendanceModule from '@product/attendance-module/server';
import expenseModule from '@product/expense-module/server';
import meetingModule from '@product/meeting-module/server';
import documentModule from '@product/document-module/server';
import projectModule from '@product/project-module/server';
import contractModule from '@product/contract-module/server';
import assetModule from '@product/asset-module/server';
import sealModule from '@product/seal-module/server';
import vehicleModule from '@product/vehicle-module/server';
import taskModule from '@product/task-module/server';
import addressbookModule from '@product/addressbook-module/server';
import reportModule from '@product/report-module/server';
import knowledgeModule from '@product/knowledge-module/server';
import procurementModule from '@product/procurement-module/server';
import visitorModule from '@product/visitor-module/server';
import trainingModule from '@product/training-module/server';
import performanceModule from '@product/performance-module/server';
import mailModule from '@product/mail-module/server';

/**
 * Backend product configuration
 *
 * Controls which product modules are loaded at startup.
 * Add or remove modules here to customize the system.
 */
export default defineServerConfig({
  modules: [
    userModule,
    configModule,
    authModule,
    uploadModule,
    cmsModule,
    appModule,
    notificationModule,
    auditModule,
    scheduleModule,
    hrModule,
    workflowModule,
    attendanceModule,
    expenseModule,
    meetingModule,
    documentModule,
    projectModule,
    contractModule,
    assetModule,
    sealModule,
    vehicleModule,
    taskModule,
    addressbookModule,
    reportModule,
    knowledgeModule,
    procurementModule,
    visitorModule,
    trainingModule,
    performanceModule,
    mailModule,
  ],
});
