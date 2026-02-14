import { defineAdminConfig } from '@product/core/admin';
import userModule from '@product/user-module/admin';
import authModule from '@product/auth-module/admin';
import configModule from '@product/config-module/admin';
import cmsModule from '@product/cms-module/admin';
import appModule from '@product/app-module/admin';
import notificationModule from '@product/notification-module/admin';
import auditModule from '@product/audit-module/admin';
import scheduleModule from '@product/schedule-module/admin';
import hrModule from '@product/hr-module/admin';
import workflowModule from '@product/workflow-module/admin';
import attendanceModule from '@product/attendance-module/admin';
import expenseModule from '@product/expense-module/admin';
import meetingModule from '@product/meeting-module/admin';
import documentModule from '@product/document-module/admin';
import projectModule from '@product/project-module/admin';
import contractModule from '@product/contract-module/admin';
import assetModule from '@product/asset-module/admin';
import sealModule from '@product/seal-module/admin';
import vehicleModule from '@product/vehicle-module/admin';
import taskModule from '@product/task-module/admin';
import addressbookModule from '@product/addressbook-module/admin';
import reportModule from '@product/report-module/admin';
import knowledgeModule from '@product/knowledge-module/admin';
import procurementModule from '@product/procurement-module/admin';
import visitorModule from '@product/visitor-module/admin';
import trainingModule from '@product/training-module/admin';
import performanceModule from '@product/performance-module/admin';
import mailModule from '@product/mail-module/admin';

/**
 * Frontend product configuration
 *
 * Controls which admin modules (routes, menus, pages) are loaded.
 * Add or remove modules here to customize the admin panel.
 */
export default defineAdminConfig({
  modules: [
    userModule,
    authModule,
    configModule,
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
