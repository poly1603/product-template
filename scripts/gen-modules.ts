/**
 * Bulk module generator for OA product packages.
 * Creates: package.json, tsconfig, prisma schema, server (module+services+controllers+index), admin (index+views).
 * Run: npx tsx scripts/gen-modules.ts
 */
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = resolve(dirname(__filename), '..');
const PKGS = join(ROOT, 'packages');

interface ModuleDef {
  name: string; // e.g. "attendance"
  pkgDesc: string;
  tokenName: string;
  order: number;
  icon: string; // lucide icon name
  menuLabel: string;
  prisma: string; // prisma schema fragment
  services: ServiceDef[];
  controllers: ControllerDef[];
  pages: PageDef[];
}

interface ServiceDef {
  className: string;
  fileName: string;
  body: string;
}

interface ControllerDef {
  className: string;
  fileName: string;
  route: string;
  body: string;
}

interface PageDef {
  name: string;
  fileName: string;
  route: string;
  routeName: string;
  meta: string;
  template: string;
}

// helper: common page header style
const pageStyle = `
.hr-page { max-width: 1100px; margin: 0 auto; }
.page-header { margin-bottom: 20px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.filter-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; padding: 14px 18px; background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); }
.table-card { background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); padding: 4px; overflow: hidden; }
.form-card { background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); padding: 24px; }
.stat-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px; }
.stat-card { display: flex; align-items: center; gap: 14px; padding: 20px; border-radius: 14px; background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); cursor: pointer; transition: box-shadow 0.2s; }
.stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.stat-body { display: flex; flex-direction: column; }
.stat-value { font-size: 24px; font-weight: 700; color: var(--text-primary, #1f2937); line-height: 1.1; }
.stat-label { font-size: 12px; color: var(--text-secondary, #6b7280); margin-top: 2px; }
.section-title { font-size: 15px; font-weight: 600; color: var(--text-primary, #1f2937); margin-bottom: 14px; }
.card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.action-card { padding: 18px; border-radius: 14px; background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); cursor: pointer; transition: all 0.2s; }
.action-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.06); transform: translateY(-2px); }
.action-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; margin-bottom: 10px; }
.action-label { font-size: 14px; font-weight: 600; color: var(--text-primary, #1f2937); }
.action-desc { font-size: 12px; color: var(--text-secondary, #6b7280); margin-top: 2px; }
.empty-hint { text-align: center; padding: 40px; color: var(--text-secondary, #6b7280); font-size: 13px; }
`;

function makePkgJson(name: string, desc: string): string {
  return JSON.stringify({
    name: `@product/${name}-module`,
    version: '1.0.0',
    description: desc,
    type: 'commonjs',
    exports: { './server': { types: './dist/server/index.d.ts', default: './dist/server/index.js' }, './admin': './admin/index.ts' },
    files: ['dist', 'server', 'admin', 'prisma'],
    scripts: { build: 'tsc -p tsconfig.server.json', typecheck: 'tsc -p tsconfig.server.json --noEmit', dev: 'tsc -p tsconfig.server.json --watch' },
    dependencies: { '@product/core': 'workspace:*' },
    peerDependencies: { '@product/server-common': 'workspace:*', '@product/admin-common': 'workspace:*', '@nestjs/common': '>=10.0.0', '@nestjs/core': '>=10.0.0', '@prisma/client': '>=5.0.0', vue: '^3.5.0', 'vue-router': '^4.5.0', 'lucide-vue-next': '>=0.300.0' },
    peerDependenciesMeta: { '@product/admin-common': { optional: true }, vue: { optional: true }, 'vue-router': { optional: true }, 'lucide-vue-next': { optional: true } },
    devDependencies: { '@product/server-common': 'workspace:*', '@nestjs/common': '^11.0.0', '@nestjs/core': '^11.0.0', '@prisma/client': '^6.16.1', 'reflect-metadata': '^0.2.2', rxjs: '^7.8.2', typescript: '^5.9.2', '@types/node': '^24.3.1' },
  }, null, 2);
}

const tsconfig = JSON.stringify({ extends: '../../tsconfig.server.base.json', compilerOptions: { outDir: './dist/server', rootDir: './server', declarationDir: './dist/server' }, include: ['server/**/*.ts'] }, null, 2);

function writeIfNew(path: string, content: string) {
  const dir = dirname(path);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(path, content, 'utf-8');
}

// ============================================================
// MODULE DEFINITIONS
// ============================================================

const modules: ModuleDef[] = [
  // ---- Module 2: attendance ----
  {
    name: 'attendance', pkgDesc: '考勤管理产品包 — 打卡、排班、考勤规则、统计报表', tokenName: 'ATTENDANCE_SERVICE', order: 62, icon: 'Clock', menuLabel: '考勤管理',
    prisma: `// @product/attendance-module schema fragment

enum CheckType {
  CHECK_IN
  CHECK_OUT
}

enum AttendanceStatus {
  NORMAL
  LATE
  EARLY
  ABSENT
  LEAVE
  OVERTIME
}

model AttendanceRule {
  id              String   @id @default(cuid())
  name            String
  checkInTime     String   @default("09:00")
  checkOutTime    String   @default("18:00")
  lateThreshold   Int      @default(15)
  earlyThreshold  Int      @default(15)
  isDefault       Boolean  @default(false)
  isEnabled       Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([isDefault])
}

model ShiftType {
  id          String   @id @default(cuid())
  name        String
  code        String   @unique
  startTime   String
  endTime     String
  color       String?
  isEnabled   Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model WorkSchedule {
  id        String   @id @default(cuid())
  userId    String
  date      DateTime @db.Date
  shiftCode String?
  isRestDay Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([userId, date])
  @@index([userId])
  @@index([date])
}

model AttendanceRecord {
  id        String           @id @default(cuid())
  userId    String
  date      DateTime         @db.Date
  checkType CheckType
  checkTime DateTime
  location  String?
  device    String?
  status    AttendanceStatus @default(NORMAL)
  remark    String?
  createdAt DateTime         @default(now())

  @@index([userId])
  @@index([date])
  @@index([userId, date])
}

model AttendanceSummary {
  id            String   @id @default(cuid())
  userId        String
  month         String
  workDays      Int      @default(0)
  actualDays    Int      @default(0)
  lateDays      Int      @default(0)
  earlyDays     Int      @default(0)
  absentDays    Int      @default(0)
  leaveDays     Int      @default(0)
  overtimeHours Float    @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@unique([userId, month])
  @@index([month])
}`,
    services: [
      { className: 'AttendanceRuleService', fileName: 'attendance-rule.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class AttendanceRuleService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() { return this.prisma.attendanceRule.findMany({ orderBy: { createdAt: 'desc' } }); }
  async findDefault() { return this.prisma.attendanceRule.findFirst({ where: { isDefault: true, isEnabled: true } }); }
  async create(data: { name: string; checkInTime?: string; checkOutTime?: string; lateThreshold?: number; earlyThreshold?: number; isDefault?: boolean }) {
    if (data.isDefault) await this.prisma.attendanceRule.updateMany({ where: { isDefault: true }, data: { isDefault: false } });
    return this.prisma.attendanceRule.create({ data: data as any });
  }
  async update(id: string, data: any) {
    if (data.isDefault) await this.prisma.attendanceRule.updateMany({ where: { isDefault: true, id: { not: id } }, data: { isDefault: false } });
    return this.prisma.attendanceRule.update({ where: { id }, data });
  }
  async remove(id: string) { await this.prisma.attendanceRule.delete({ where: { id } }); }
}` },
      { className: 'AttendanceRecordService', fileName: 'attendance-record.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class AttendanceRecordService {
  constructor(private readonly prisma: PrismaService) {}

  async checkIn(userId: string, data: { location?: string; device?: string }) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const existing = await this.prisma.attendanceRecord.findFirst({ where: { userId, date: today, checkType: 'CHECK_IN' } });
    if (existing) throw BusinessException.badRequest('今日已签到');
    return this.prisma.attendanceRecord.create({ data: { userId, date: today, checkType: 'CHECK_IN', checkTime: now, location: data.location, device: data.device, status: 'NORMAL' } });
  }

  async checkOut(userId: string, data: { location?: string; device?: string }) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return this.prisma.attendanceRecord.create({ data: { userId, date: today, checkType: 'CHECK_OUT', checkTime: now, location: data.location, device: data.device, status: 'NORMAL' } });
  }

  async findByUser(userId: string, query: { month?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 31;
    const where: any = { userId };
    if (query.month) { const [y, m] = query.month.split('-').map(Number); where.date = { gte: new Date(y, m - 1, 1), lt: new Date(y, m, 1) }; }
    const [items, total] = await Promise.all([this.prisma.attendanceRecord.findMany({ where, orderBy: { checkTime: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.attendanceRecord.count({ where })]);
    return { items, total, page, pageSize };
  }

  async getStats(userId: string) {
    const now = new Date(); const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const summary = await this.prisma.attendanceSummary.findUnique({ where: { userId_month: { userId, month } } });
    return summary || { workDays: 0, actualDays: 0, lateDays: 0, earlyDays: 0, absentDays: 0, leaveDays: 0, overtimeHours: 0 };
  }
}` },
    ],
    controllers: [{ className: 'AttendanceController', fileName: 'attendance.controller', route: 'attendance', body: `import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { AttendanceRuleService } from '../services/attendance-rule.service';
import { AttendanceRecordService } from '../services/attendance-record.service';

@Controller('attendance')
@UseGuards(JwtAuthGuard)
export class AttendanceController {
  constructor(private readonly ruleService: AttendanceRuleService, private readonly recordService: AttendanceRecordService) {}

  @Post('check-in')
  async checkIn(@CurrentUser('id') userId: string, @Body() body: { location?: string; device?: string }) { return this.recordService.checkIn(userId, body); }
  @Post('check-out')
  async checkOut(@CurrentUser('id') userId: string, @Body() body: { location?: string; device?: string }) { return this.recordService.checkOut(userId, body); }
  @Get('records')
  async getRecords(@CurrentUser('id') userId: string, @Query() query: any) { return this.recordService.findByUser(userId, { month: query.month, page: query.page ? Number(query.page) : undefined, pageSize: query.pageSize ? Number(query.pageSize) : undefined }); }
  @Get('stats')
  async getStats(@CurrentUser('id') userId: string) { return this.recordService.getStats(userId); }
  @Get('rules')
  async getRules() { return this.ruleService.findAll(); }
  @Post('rules')
  async createRule(@Body() body: any) { return this.ruleService.create(body); }
  @Put('rules/:id')
  async updateRule(@Param('id') id: string, @Body() body: any) { return this.ruleService.update(id, body); }
  @Delete('rules/:id')
  async deleteRule(@Param('id') id: string) { await this.ruleService.remove(id); return { success: true }; }
}` }],
    pages: [
      { name: 'AttendanceHomePage', fileName: 'AttendanceHomePage.vue', route: '/attendance', routeName: 'attendance-home', meta: '考勤管理',
        template: 'home' },
      { name: 'AttendanceRecordPage', fileName: 'AttendanceRecordPage.vue', route: '/attendance/records', routeName: 'attendance-records', meta: '打卡记录',
        template: 'list' },
      { name: 'AttendanceStatsPage', fileName: 'AttendanceStatsPage.vue', route: '/attendance/stats', routeName: 'attendance-stats', meta: '考勤统计',
        template: 'stats' },
      { name: 'AttendanceRulePage', fileName: 'AttendanceRulePage.vue', route: '/attendance/rules', routeName: 'attendance-rules', meta: '考勤规则',
        template: 'config' },
    ],
  },

  // ---- Module 3: expense ----
  {
    name: 'expense', pkgDesc: '报销管理产品包 — 报销单、费用明细、审批、统计', tokenName: 'EXPENSE_SERVICE', order: 63, icon: 'Receipt', menuLabel: '报销管理',
    prisma: `// @product/expense-module schema fragment

enum ExpenseStatus {
  DRAFT
  PENDING
  APPROVED
  REJECTED
  PAID
}

model ExpenseCategory {
  id          String   @id @default(cuid())
  name        String
  code        String   @unique
  description String?
  isEnabled   Boolean  @default(true)
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  items ExpenseItem[]

  @@index([isEnabled])
}

model ExpenseReport {
  id              String        @id @default(cuid())
  userId          String
  title           String
  totalAmount     Float         @default(0)
  status          ExpenseStatus @default(DRAFT)
  tripId          String?
  approvedAt      DateTime?
  paidAt          DateTime?
  rejectReason    String?       @db.Text
  remark          String?       @db.Text
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  items ExpenseItem[]

  @@index([userId])
  @@index([status])
}

model ExpenseItem {
  id          String          @id @default(cuid())
  reportId    String
  report      ExpenseReport   @relation(fields: [reportId], references: [id], onDelete: Cascade)
  categoryId  String
  category    ExpenseCategory @relation(fields: [categoryId], references: [id])
  amount      Float
  date        DateTime        @db.Date
  description String?         @db.Text
  attachment  String?
  createdAt   DateTime        @default(now())

  @@index([reportId])
  @@index([categoryId])
}`,
    services: [
      { className: 'ExpenseCategoryService', fileName: 'expense-category.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class ExpenseCategoryService {
  constructor(private readonly prisma: PrismaService) {}
  async findAll() { return this.prisma.expenseCategory.findMany({ where: { isEnabled: true }, orderBy: { sortOrder: 'asc' } }); }
  async create(data: { name: string; code: string; description?: string }) { return this.prisma.expenseCategory.create({ data: data as any }); }
  async update(id: string, data: any) { return this.prisma.expenseCategory.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.expenseCategory.delete({ where: { id } }); }
}` },
      { className: 'ExpenseReportService', fileName: 'expense-report.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class ExpenseReportService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, data: { title: string; remark?: string; items?: Array<{ categoryId: string; amount: number; date: string; description?: string }> }) {
    const totalAmount = (data.items || []).reduce((s, i) => s + i.amount, 0);
    return this.prisma.expenseReport.create({ data: { userId, title: data.title, remark: data.remark, totalAmount, items: data.items?.length ? { create: data.items.map(i => ({ categoryId: i.categoryId, amount: i.amount, date: new Date(i.date), description: i.description })) } : undefined }, include: { items: true } });
  }

  async submit(id: string, userId: string) {
    const r = await this.prisma.expenseReport.findUnique({ where: { id } });
    if (!r) throw BusinessException.notFound('报销单不存在');
    if (r.userId !== userId) throw BusinessException.forbidden('无权操作');
    if (r.status !== 'DRAFT') throw BusinessException.badRequest('只能提交草稿状态的报销单');
    return this.prisma.expenseReport.update({ where: { id }, data: { status: 'PENDING' } });
  }

  async findByUser(userId: string, query: { status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = { userId }; if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([this.prisma.expenseReport.findMany({ where, include: { items: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.expenseReport.count({ where })]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    const r = await this.prisma.expenseReport.findUnique({ where: { id }, include: { items: { include: { category: true } } } });
    if (!r) throw BusinessException.notFound('报销单不存在');
    return r;
  }

  async approve(id: string) { return this.prisma.expenseReport.update({ where: { id }, data: { status: 'APPROVED', approvedAt: new Date() } }); }
  async reject(id: string, reason: string) { return this.prisma.expenseReport.update({ where: { id }, data: { status: 'REJECTED', rejectReason: reason } }); }
  async markPaid(id: string) { return this.prisma.expenseReport.update({ where: { id }, data: { status: 'PAID', paidAt: new Date() } }); }
}` },
    ],
    controllers: [{ className: 'ExpenseController', fileName: 'expense.controller', route: 'expense', body: `import { Controller, Get, Post, Put, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { ExpenseCategoryService } from '../services/expense-category.service';
import { ExpenseReportService } from '../services/expense-report.service';

@Controller('expense')
@UseGuards(JwtAuthGuard)
export class ExpenseController {
  constructor(private readonly catService: ExpenseCategoryService, private readonly reportService: ExpenseReportService) {}

  @Get('categories')
  async getCategories() { return this.catService.findAll(); }
  @Post('categories')
  async createCategory(@Body() body: any) { return this.catService.create(body); }
  @Put('categories/:id')
  async updateCategory(@Param('id') id: string, @Body() body: any) { return this.catService.update(id, body); }

  @Post('reports')
  async createReport(@CurrentUser('id') userId: string, @Body() body: any) { return this.reportService.create(userId, body); }
  @Post('reports/:id/submit')
  async submitReport(@Param('id') id: string, @CurrentUser('id') userId: string) { return this.reportService.submit(id, userId); }
  @Get('reports')
  async getMyReports(@CurrentUser('id') userId: string, @Query() q: any) { return this.reportService.findByUser(userId, { status: q.status, page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Get('reports/:id')
  async getReport(@Param('id') id: string) { return this.reportService.findById(id); }
  @Post('reports/:id/approve')
  async approve(@Param('id') id: string) { return this.reportService.approve(id); }
  @Post('reports/:id/reject')
  async reject(@Param('id') id: string, @Body() body: { reason: string }) { return this.reportService.reject(id, body.reason); }
}` }],
    pages: [
      { name: 'ExpenseHomePage', fileName: 'ExpenseHomePage.vue', route: '/expense', routeName: 'expense-home', meta: '报销管理', template: 'home' },
      { name: 'ExpenseCreatePage', fileName: 'ExpenseCreatePage.vue', route: '/expense/create', routeName: 'expense-create', meta: '新建报销', template: 'form' },
      { name: 'ExpenseListPage', fileName: 'ExpenseListPage.vue', route: '/expense/list', routeName: 'expense-list', meta: '我的报销', template: 'list' },
      { name: 'ExpenseCategoryPage', fileName: 'ExpenseCategoryPage.vue', route: '/expense/categories', routeName: 'expense-categories', meta: '费用类别', template: 'config' },
    ],
  },

  // ---- Module 4: meeting ----
  {
    name: 'meeting', pkgDesc: '会议管理产品包 — 会议室、预约、纪要、通知', tokenName: 'MEETING_SERVICE', order: 64, icon: 'Video', menuLabel: '会议管理',
    prisma: `// @product/meeting-module schema fragment

enum MeetingBookingStatus {
  PENDING
  CONFIRMED
  CANCELLED
  COMPLETED
}

enum MeetingRoomStatus {
  AVAILABLE
  OCCUPIED
  MAINTENANCE
}

model MeetingRoom {
  id          String            @id @default(cuid())
  name        String
  location    String?
  capacity    Int               @default(10)
  equipment   String?           @db.Text
  status      MeetingRoomStatus @default(AVAILABLE)
  isEnabled   Boolean           @default(true)
  createdAt   DateTime          @default(now())
  updatedAt   DateTime          @updatedAt

  bookings MeetingBooking[]

  @@index([isEnabled])
}

model MeetingBooking {
  id          String               @id @default(cuid())
  roomId      String
  room        MeetingRoom          @relation(fields: [roomId], references: [id])
  organizerId String
  title       String
  description String?              @db.Text
  startTime   DateTime
  endTime     DateTime
  status      MeetingBookingStatus @default(PENDING)
  createdAt   DateTime             @default(now())
  updatedAt   DateTime             @updatedAt

  attendees MeetingAttendee[]
  minutes   MeetingMinutes?

  @@index([roomId])
  @@index([organizerId])
  @@index([startTime, endTime])
  @@index([status])
}

model MeetingAttendee {
  id        String         @id @default(cuid())
  bookingId String
  booking   MeetingBooking @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  userId    String
  isRequired Boolean       @default(true)
  hasAccepted Boolean      @default(false)
  createdAt DateTime       @default(now())

  @@unique([bookingId, userId])
  @@index([userId])
}

model MeetingMinutes {
  id        String         @id @default(cuid())
  bookingId String         @unique
  booking   MeetingBooking @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  content   String         @db.Text
  createdBy String
  createdAt DateTime       @default(now())
  updatedAt DateTime       @updatedAt
}`,
    services: [
      { className: 'MeetingRoomService', fileName: 'meeting-room.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class MeetingRoomService {
  constructor(private readonly prisma: PrismaService) {}
  async findAll() { return this.prisma.meetingRoom.findMany({ where: { isEnabled: true }, orderBy: { name: 'asc' } }); }
  async create(data: { name: string; location?: string; capacity?: number; equipment?: string }) { return this.prisma.meetingRoom.create({ data: data as any }); }
  async update(id: string, data: any) { return this.prisma.meetingRoom.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.meetingRoom.delete({ where: { id } }); }
}` },
      { className: 'MeetingBookingService', fileName: 'meeting-booking.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class MeetingBookingService {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizerId: string, data: { roomId: string; title: string; description?: string; startTime: string; endTime: string; attendeeIds?: string[] }) {
    const start = new Date(data.startTime); const end = new Date(data.endTime);
    // 冲突检测
    const conflict = await this.prisma.meetingBooking.findFirst({ where: { roomId: data.roomId, status: { in: ['PENDING', 'CONFIRMED'] }, startTime: { lt: end }, endTime: { gt: start } } });
    if (conflict) throw BusinessException.badRequest('该时间段会议室已被预约');
    return this.prisma.meetingBooking.create({ data: { roomId: data.roomId, organizerId, title: data.title, description: data.description, startTime: start, endTime: end, status: 'CONFIRMED', attendees: data.attendeeIds?.length ? { create: data.attendeeIds.map(uid => ({ userId: uid })) } : undefined }, include: { attendees: true, room: true } });
  }

  async findByUser(userId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where = { OR: [{ organizerId: userId }, { attendees: { some: { userId } } }] };
    const [items, total] = await Promise.all([this.prisma.meetingBooking.findMany({ where, include: { room: true, attendees: true }, orderBy: { startTime: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.meetingBooking.count({ where })]);
    return { items, total, page, pageSize };
  }

  async cancel(id: string, userId: string) {
    const b = await this.prisma.meetingBooking.findUnique({ where: { id } });
    if (!b) throw BusinessException.notFound('预约不存在');
    if (b.organizerId !== userId) throw BusinessException.forbidden('只有组织者可以取消');
    return this.prisma.meetingBooking.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  async saveMinutes(bookingId: string, userId: string, content: string) {
    return this.prisma.meetingMinutes.upsert({ where: { bookingId }, create: { bookingId, content, createdBy: userId }, update: { content } });
  }

  async getMinutes(bookingId: string) { return this.prisma.meetingMinutes.findUnique({ where: { bookingId } }); }
}` },
    ],
    controllers: [{ className: 'MeetingController', fileName: 'meeting.controller', route: 'meeting', body: `import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { MeetingRoomService } from '../services/meeting-room.service';
import { MeetingBookingService } from '../services/meeting-booking.service';

@Controller('meeting')
@UseGuards(JwtAuthGuard)
export class MeetingController {
  constructor(private readonly roomService: MeetingRoomService, private readonly bookingService: MeetingBookingService) {}

  @Get('rooms')
  async getRooms() { return this.roomService.findAll(); }
  @Post('rooms')
  async createRoom(@Body() body: any) { return this.roomService.create(body); }
  @Put('rooms/:id')
  async updateRoom(@Param('id') id: string, @Body() body: any) { return this.roomService.update(id, body); }
  @Delete('rooms/:id')
  async deleteRoom(@Param('id') id: string) { await this.roomService.remove(id); return { success: true }; }

  @Post('bookings')
  async createBooking(@CurrentUser('id') userId: string, @Body() body: any) { return this.bookingService.create(userId, body); }
  @Get('bookings')
  async getMyBookings(@CurrentUser('id') userId: string, @Query() q: any) { return this.bookingService.findByUser(userId, { page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Post('bookings/:id/cancel')
  async cancelBooking(@Param('id') id: string, @CurrentUser('id') userId: string) { return this.bookingService.cancel(id, userId); }
  @Post('bookings/:id/minutes')
  async saveMinutes(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: { content: string }) { return this.bookingService.saveMinutes(id, userId, body.content); }
  @Get('bookings/:id/minutes')
  async getMinutes(@Param('id') id: string) { return this.bookingService.getMinutes(id); }
}` }],
    pages: [
      { name: 'MeetingHomePage', fileName: 'MeetingHomePage.vue', route: '/meeting', routeName: 'meeting-home', meta: '会议管理', template: 'home' },
      { name: 'MeetingRoomPage', fileName: 'MeetingRoomPage.vue', route: '/meeting/rooms', routeName: 'meeting-rooms', meta: '会议室管理', template: 'list' },
      { name: 'MeetingBookPage', fileName: 'MeetingBookPage.vue', route: '/meeting/book', routeName: 'meeting-book', meta: '预约会议', template: 'form' },
      { name: 'MeetingListPage', fileName: 'MeetingListPage.vue', route: '/meeting/list', routeName: 'meeting-list', meta: '我的会议', template: 'list' },
    ],
  },

  // ---- Module 5: document ----
  {
    name: 'document', pkgDesc: '文档知识库产品包 — 文件夹、文档、版本、分享', tokenName: 'DOCUMENT_SERVICE', order: 65, icon: 'FileText', menuLabel: '文档管理',
    prisma: `// @product/document-module schema fragment

enum KbDocPermission {
  VIEW
  EDIT
  ADMIN
}

enum KbDocStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

model DocFolder {
  id        String      @id @default(cuid())
  name      String
  parentId  String?
  ownerId   String
  sortOrder Int         @default(0)
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt

  documents KbDocument[]

  @@index([parentId])
  @@index([ownerId])
}

model KbDocument {
  id        String      @id @default(cuid())
  folderId  String?
  folder    DocFolder?  @relation(fields: [folderId], references: [id], onDelete: SetNull)
  title     String
  content   String      @db.LongText
  status    KbDocStatus @default(DRAFT)
  ownerId   String
  isDeleted Boolean     @default(false)
  deletedAt DateTime?
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt

  versions  DocumentVersion[]
  shares    DocumentShare[]

  @@index([folderId])
  @@index([ownerId])
  @@index([status])
  @@index([isDeleted])
}

model DocumentVersion {
  id         String     @id @default(cuid())
  documentId String
  document   KbDocument @relation(fields: [documentId], references: [id], onDelete: Cascade)
  version    Int
  content    String     @db.LongText
  editedBy   String
  createdAt  DateTime   @default(now())

  @@index([documentId])
}

model DocumentShare {
  id         String          @id @default(cuid())
  documentId String
  document   KbDocument      @relation(fields: [documentId], references: [id], onDelete: Cascade)
  userId     String
  permission KbDocPermission @default(VIEW)
  createdAt  DateTime        @default(now())

  @@unique([documentId, userId])
  @@index([userId])
}`,
    services: [
      { className: 'DocFolderService', fileName: 'doc-folder.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class DocFolderService {
  constructor(private readonly prisma: PrismaService) {}
  async findByParent(parentId: string | null, ownerId: string) { return this.prisma.docFolder.findMany({ where: { parentId, ownerId }, orderBy: { sortOrder: 'asc' } }); }
  async create(data: { name: string; parentId?: string; ownerId: string }) { return this.prisma.docFolder.create({ data: data as any }); }
  async update(id: string, data: any) { return this.prisma.docFolder.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.docFolder.delete({ where: { id } }); }
  async getTree(ownerId: string) { return this.prisma.docFolder.findMany({ where: { ownerId }, orderBy: { sortOrder: 'asc' } }); }
}` },
      { className: 'DocumentService', fileName: 'document.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class DocumentService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: { title: string; content?: string; folderId?: string; ownerId: string }) {
    return this.prisma.kbDocument.create({ data: { title: data.title, content: data.content || '', folderId: data.folderId, ownerId: data.ownerId, status: 'DRAFT' } });
  }

  async update(id: string, userId: string, data: { title?: string; content?: string; status?: string }) {
    const doc = await this.prisma.kbDocument.findUnique({ where: { id } });
    if (!doc) throw BusinessException.notFound('文档不存在');
    // 保存版本
    if (data.content !== undefined) {
      const versionCount = await this.prisma.documentVersion.count({ where: { documentId: id } });
      await this.prisma.documentVersion.create({ data: { documentId: id, version: versionCount + 1, content: doc.content, editedBy: userId } });
    }
    return this.prisma.kbDocument.update({ where: { id }, data: data as any });
  }

  async findByFolder(folderId: string | null, ownerId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = { ownerId, isDeleted: false }; if (folderId) where.folderId = folderId; else where.folderId = null;
    const [items, total] = await Promise.all([this.prisma.kbDocument.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.kbDocument.count({ where })]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    const doc = await this.prisma.kbDocument.findUnique({ where: { id }, include: { versions: { orderBy: { version: 'desc' }, take: 10 }, shares: true } });
    if (!doc || doc.isDeleted) throw BusinessException.notFound('文档不存在');
    return doc;
  }

  async softDelete(id: string) { return this.prisma.kbDocument.update({ where: { id }, data: { isDeleted: true, deletedAt: new Date() } }); }
  async restore(id: string) { return this.prisma.kbDocument.update({ where: { id }, data: { isDeleted: false, deletedAt: null } }); }

  async share(documentId: string, userId: string, permission: string) {
    return this.prisma.documentShare.upsert({ where: { documentId_userId: { documentId, userId } }, create: { documentId, userId, permission: permission as any }, update: { permission: permission as any } });
  }
}` },
    ],
    controllers: [{ className: 'DocumentController', fileName: 'document.controller', route: 'documents', body: `import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { DocFolderService } from '../services/doc-folder.service';
import { DocumentService } from '../services/document.service';

@Controller('documents')
@UseGuards(JwtAuthGuard)
export class DocumentController {
  constructor(private readonly folderService: DocFolderService, private readonly docService: DocumentService) {}

  @Get('folders')
  async getFolders(@CurrentUser('id') userId: string, @Query('parentId') parentId?: string) { return this.folderService.findByParent(parentId || null, userId); }
  @Get('folders/tree')
  async getFolderTree(@CurrentUser('id') userId: string) { return this.folderService.getTree(userId); }
  @Post('folders')
  async createFolder(@CurrentUser('id') userId: string, @Body() body: any) { return this.folderService.create({ ...body, ownerId: userId }); }
  @Put('folders/:id')
  async updateFolder(@Param('id') id: string, @Body() body: any) { return this.folderService.update(id, body); }
  @Delete('folders/:id')
  async deleteFolder(@Param('id') id: string) { await this.folderService.remove(id); return { success: true }; }

  @Post()
  async createDoc(@CurrentUser('id') userId: string, @Body() body: any) { return this.docService.create({ ...body, ownerId: userId }); }
  @Get()
  async getDocs(@CurrentUser('id') userId: string, @Query() q: any) { return this.docService.findByFolder(q.folderId || null, userId, { page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Get(':id')
  async getDoc(@Param('id') id: string) { return this.docService.findById(id); }
  @Put(':id')
  async updateDoc(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: any) { return this.docService.update(id, userId, body); }
  @Delete(':id')
  async deleteDoc(@Param('id') id: string) { return this.docService.softDelete(id); }
  @Post(':id/share')
  async shareDoc(@Param('id') id: string, @Body() body: { userId: string; permission: string }) { return this.docService.share(id, body.userId, body.permission); }
}` }],
    pages: [
      { name: 'DocumentHomePage', fileName: 'DocumentHomePage.vue', route: '/documents', routeName: 'document-home', meta: '文档管理', template: 'home' },
      { name: 'DocumentBrowsePage', fileName: 'DocumentBrowsePage.vue', route: '/documents/browse', routeName: 'document-browse', meta: '文件浏览', template: 'list' },
      { name: 'DocumentEditPage', fileName: 'DocumentEditPage.vue', route: '/documents/edit/:id', routeName: 'document-edit', meta: '文档编辑', template: 'form' },
      { name: 'DocumentTrashPage', fileName: 'DocumentTrashPage.vue', route: '/documents/trash', routeName: 'document-trash', meta: '回收站', template: 'list' },
    ],
  },

  // ---- Module 6: project ----
  {
    name: 'project', pkgDesc: '项目管理产品包 — 项目、任务、里程碑、工时', tokenName: 'PROJECT_SERVICE', order: 66, icon: 'FolderKanban', menuLabel: '项目管理',
    prisma: `// @product/project-module schema fragment

enum ProjStatus {
  PLANNING
  IN_PROGRESS
  COMPLETED
  ARCHIVED
}

enum ProjTaskPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

enum ProjTaskStatus {
  TODO
  IN_PROGRESS
  REVIEW
  DONE
}

model Project {
  id          String     @id @default(cuid())
  name        String
  code        String     @unique
  description String?    @db.Text
  status      ProjStatus @default(PLANNING)
  ownerId     String
  startDate   DateTime?  @db.Date
  endDate     DateTime?  @db.Date
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  members    ProjectMember[]
  tasks      ProjectTask[]
  milestones ProjectMilestone[]
  workLogs   WorkLog[]

  @@index([status])
  @@index([ownerId])
}

model ProjectMember {
  id        String  @id @default(cuid())
  projectId String
  project   Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  userId    String
  role      String  @default("MEMBER")
  createdAt DateTime @default(now())

  @@unique([projectId, userId])
  @@index([userId])
}

model ProjectTask {
  id          String           @id @default(cuid())
  projectId   String
  project     Project          @relation(fields: [projectId], references: [id], onDelete: Cascade)
  title       String
  description String?          @db.Text
  priority    ProjTaskPriority @default(MEDIUM)
  status      ProjTaskStatus   @default(TODO)
  assigneeId  String?
  dueDate     DateTime?        @db.Date
  estimateHours Float?
  sortOrder   Int              @default(0)
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt

  comments TaskComment[]

  @@index([projectId])
  @@index([assigneeId])
  @@index([status])
}

model ProjectMilestone {
  id        String   @id @default(cuid())
  projectId String
  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  title     String
  dueDate   DateTime @db.Date
  isDone    Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([projectId])
}

model TaskComment {
  id        String      @id @default(cuid())
  taskId    String
  task      ProjectTask @relation(fields: [taskId], references: [id], onDelete: Cascade)
  userId    String
  content   String      @db.Text
  createdAt DateTime    @default(now())

  @@index([taskId])
}

model WorkLog {
  id        String   @id @default(cuid())
  projectId String
  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  userId    String
  date      DateTime @db.Date
  hours     Float
  description String? @db.Text
  createdAt DateTime @default(now())

  @@index([projectId])
  @@index([userId])
  @@index([date])
}`,
    services: [
      { className: 'ProjectService', fileName: 'project.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class ProjectService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: { name: string; code: string; description?: string; ownerId: string; startDate?: string; endDate?: string }) {
    return this.prisma.project.create({ data: { name: data.name, code: data.code, description: data.description, ownerId: data.ownerId, startDate: data.startDate ? new Date(data.startDate) : undefined, endDate: data.endDate ? new Date(data.endDate) : undefined, members: { create: { userId: data.ownerId, role: 'OWNER' } } }, include: { members: true } });
  }

  async findAll(query: { status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 20;
    const where: any = {}; if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([this.prisma.project.findMany({ where, include: { _count: { select: { tasks: true, members: true } } }, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.project.count({ where })]);
    return { items, total, page, pageSize };
  }

  async findById(id: string) {
    const p = await this.prisma.project.findUnique({ where: { id }, include: { members: true, milestones: { orderBy: { dueDate: 'asc' } }, _count: { select: { tasks: true } } } });
    if (!p) throw BusinessException.notFound('项目不存在');
    return p;
  }

  async update(id: string, data: any) { return this.prisma.project.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.project.delete({ where: { id } }); }
}` },
      { className: 'ProjectTaskService', fileName: 'project-task.service', body: `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class ProjectTaskService {
  constructor(private readonly prisma: PrismaService) {}

  async findByProject(projectId: string, query: { status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1; const pageSize = query.pageSize || 50;
    const where: any = { projectId }; if (query.status) where.status = query.status;
    const [items, total] = await Promise.all([this.prisma.projectTask.findMany({ where, orderBy: { sortOrder: 'asc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.projectTask.count({ where })]);
    return { items, total, page, pageSize };
  }

  async create(data: { projectId: string; title: string; description?: string; priority?: string; assigneeId?: string; dueDate?: string; estimateHours?: number }) {
    return this.prisma.projectTask.create({ data: { projectId: data.projectId, title: data.title, description: data.description, priority: (data.priority || 'MEDIUM') as any, assigneeId: data.assigneeId, dueDate: data.dueDate ? new Date(data.dueDate) : undefined, estimateHours: data.estimateHours } });
  }

  async update(id: string, data: any) { return this.prisma.projectTask.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.projectTask.delete({ where: { id } }); }

  async addComment(taskId: string, userId: string, content: string) {
    return this.prisma.taskComment.create({ data: { taskId, userId, content } });
  }

  async logWork(projectId: string, userId: string, data: { date: string; hours: number; description?: string }) {
    return this.prisma.workLog.create({ data: { projectId, userId, date: new Date(data.date), hours: data.hours, description: data.description } });
  }
}` },
    ],
    controllers: [{ className: 'ProjectController', fileName: 'project.controller', route: 'projects', body: `import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { ProjectService } from '../services/project.service';
import { ProjectTaskService } from '../services/project-task.service';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectController {
  constructor(private readonly projectService: ProjectService, private readonly taskService: ProjectTaskService) {}

  @Post()
  async create(@CurrentUser('id') userId: string, @Body() body: any) { return this.projectService.create({ ...body, ownerId: userId }); }
  @Get()
  async findAll(@Query() q: any) { return this.projectService.findAll({ status: q.status, page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Get(':id')
  async findById(@Param('id') id: string) { return this.projectService.findById(id); }
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) { return this.projectService.update(id, body); }
  @Delete(':id')
  async remove(@Param('id') id: string) { await this.projectService.remove(id); return { success: true }; }

  @Get(':id/tasks')
  async getTasks(@Param('id') id: string, @Query() q: any) { return this.taskService.findByProject(id, { status: q.status, page: q.page ? Number(q.page) : undefined, pageSize: q.pageSize ? Number(q.pageSize) : undefined }); }
  @Post(':id/tasks')
  async createTask(@Param('id') id: string, @Body() body: any) { return this.taskService.create({ ...body, projectId: id }); }
  @Put('tasks/:taskId')
  async updateTask(@Param('taskId') taskId: string, @Body() body: any) { return this.taskService.update(taskId, body); }
  @Delete('tasks/:taskId')
  async deleteTask(@Param('taskId') taskId: string) { await this.taskService.remove(taskId); return { success: true }; }

  @Post('tasks/:taskId/comments')
  async addComment(@Param('taskId') taskId: string, @CurrentUser('id') userId: string, @Body() body: { content: string }) { return this.taskService.addComment(taskId, userId, body.content); }
  @Post(':id/work-logs')
  async logWork(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() body: any) { return this.taskService.logWork(id, userId, body); }
}` }],
    pages: [
      { name: 'ProjectHomePage', fileName: 'ProjectHomePage.vue', route: '/projects', routeName: 'project-home', meta: '项目管理', template: 'home' },
      { name: 'ProjectDetailPage', fileName: 'ProjectDetailPage.vue', route: '/projects/:id', routeName: 'project-detail', meta: '项目详情', template: 'form' },
      { name: 'ProjectBoardPage', fileName: 'ProjectBoardPage.vue', route: '/projects/:id/board', routeName: 'project-board', meta: '任务看板', template: 'list' },
      { name: 'ProjectWorkLogPage', fileName: 'ProjectWorkLogPage.vue', route: '/projects/work-logs', routeName: 'project-worklogs', meta: '工时统计', template: 'stats' },
    ],
  },
];

// For remaining modules 7-13, generate simple versions
const simpleModules: Array<{ name: string; desc: string; token: string; order: number; icon: string; label: string; prisma: string; svcNames: string[]; ctrlRoute: string; pages: Array<{ name: string; file: string; route: string; rn: string; meta: string }> }> = [
  { name: 'contract', desc: '合同管理产品包 — 合同起草、模板、审批、归档、提醒', token: 'CONTRACT_SERVICE', order: 67, icon: 'FileSignature', label: '合同管理',
    prisma: `// @product/contract-module schema fragment
enum ContractStatus { DRAFT PENDING ACTIVE EXPIRED TERMINATED }
enum ContractType { SALES PURCHASE SERVICE EMPLOYMENT OTHER }
model ContractTemplate { id String @id @default(cuid()); name String; content String @db.LongText; isEnabled Boolean @default(true); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; @@index([isEnabled]) }
model Contract { id String @id @default(cuid()); code String @unique; title String; type ContractType @default(OTHER); partyA String; partyB String; amount Float @default(0); status ContractStatus @default(DRAFT); signDate DateTime? @db.Date; startDate DateTime? @db.Date; endDate DateTime? @db.Date; content String? @db.LongText; attachment String?; ownerId String; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; reminders ContractReminder[]; @@index([status]); @@index([ownerId]); @@index([endDate]) }
model ContractReminder { id String @id @default(cuid()); contractId String; contract Contract @relation(fields: [contractId], references: [id], onDelete: Cascade); type String; remindDate DateTime @db.Date; message String?; isSent Boolean @default(false); createdAt DateTime @default(now()); @@index([contractId]); @@index([remindDate]) }`,
    svcNames: ['ContractService'], ctrlRoute: 'contracts',
    pages: [{ name: 'ContractHomePage', file: 'ContractHomePage.vue', route: '/contracts', rn: 'contract-home', meta: '合同管理' }, { name: 'ContractListPage', file: 'ContractListPage.vue', route: '/contracts/list', rn: 'contract-list', meta: '合同列表' }, { name: 'ContractCreatePage', file: 'ContractCreatePage.vue', route: '/contracts/create', rn: 'contract-create', meta: '新建合同' }, { name: 'ContractTemplatePage', file: 'ContractTemplatePage.vue', route: '/contracts/templates', rn: 'contract-templates', meta: '模板管理' }] },
  { name: 'asset', desc: '资产管理产品包 — 资产登记、领用/归还、维修、盘点', token: 'ASSET_SERVICE', order: 68, icon: 'Package', label: '资产管理',
    prisma: `// @product/asset-module schema fragment
enum AssetStatus { IDLE IN_USE MAINTENANCE SCRAPPED }
enum AssetAllocationType { ALLOCATE RETURN TRANSFER }
model AssetCategory { id String @id @default(cuid()); name String; code String @unique; parentId String?; sortOrder Int @default(0); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; assets Asset[]; @@index([parentId]) }
model Asset { id String @id @default(cuid()); code String @unique; name String; categoryId String; category AssetCategory @relation(fields: [categoryId], references: [id]); brand String?; model String?; serialNumber String?; purchaseDate DateTime? @db.Date; purchasePrice Float?; status AssetStatus @default(IDLE); location String?; currentUserId String?; remark String? @db.Text; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; allocations AssetAllocation[]; maintenances AssetMaintenance[]; @@index([categoryId]); @@index([status]); @@index([currentUserId]) }
model AssetAllocation { id String @id @default(cuid()); assetId String; asset Asset @relation(fields: [assetId], references: [id], onDelete: Cascade); type AssetAllocationType; fromUserId String?; toUserId String?; operatorId String; remark String?; createdAt DateTime @default(now()); @@index([assetId]) }
model AssetMaintenance { id String @id @default(cuid()); assetId String; asset Asset @relation(fields: [assetId], references: [id], onDelete: Cascade); type String; description String? @db.Text; cost Float?; startDate DateTime @db.Date; endDate DateTime? @db.Date; createdAt DateTime @default(now()); @@index([assetId]) }`,
    svcNames: ['AssetService'], ctrlRoute: 'assets',
    pages: [{ name: 'AssetHomePage', file: 'AssetHomePage.vue', route: '/assets', rn: 'asset-home', meta: '资产管理' }, { name: 'AssetListPage', file: 'AssetListPage.vue', route: '/assets/list', rn: 'asset-list', meta: '资产列表' }, { name: 'AssetAllocPage', file: 'AssetAllocPage.vue', route: '/assets/allocation', rn: 'asset-alloc', meta: '领用归还' }, { name: 'AssetCategoryPage', file: 'AssetCategoryPage.vue', route: '/assets/categories', rn: 'asset-categories', meta: '资产分类' }] },
  { name: 'seal', desc: '印章管理产品包 — 印章登记、用章申请、审批、记录', token: 'SEAL_SERVICE', order: 69, icon: 'Stamp', label: '印章管理',
    prisma: `// @product/seal-module schema fragment
enum SealType { OFFICIAL CONTRACT FINANCIAL LEGAL OTHER }
enum SealAppStatus { PENDING APPROVED REJECTED USED }
model Seal { id String @id @default(cuid()); name String; type SealType @default(OFFICIAL); keeper String?; isEnabled Boolean @default(true); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; applications SealApplication[]; usageLogs SealUsageLog[]; @@index([type]) }
model SealApplication { id String @id @default(cuid()); sealId String; seal Seal @relation(fields: [sealId], references: [id]); userId String; purpose String @db.Text; documentName String?; copies Int @default(1); status SealAppStatus @default(PENDING); approvedBy String?; approvedAt DateTime?; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; @@index([sealId]); @@index([userId]); @@index([status]) }
model SealUsageLog { id String @id @default(cuid()); sealId String; seal Seal @relation(fields: [sealId], references: [id]); applicationId String?; userId String; documentName String?; usedAt DateTime @default(now()); remark String?; @@index([sealId]); @@index([userId]) }`,
    svcNames: ['SealService'], ctrlRoute: 'seals',
    pages: [{ name: 'SealHomePage', file: 'SealHomePage.vue', route: '/seals', rn: 'seal-home', meta: '印章管理' }, { name: 'SealListPage', file: 'SealListPage.vue', route: '/seals/list', rn: 'seal-list', meta: '印章列表' }, { name: 'SealApplyPage', file: 'SealApplyPage.vue', route: '/seals/apply', rn: 'seal-apply', meta: '用章申请' }, { name: 'SealLogPage', file: 'SealLogPage.vue', route: '/seals/logs', rn: 'seal-logs', meta: '使用记录' }] },
  { name: 'vehicle', desc: '车辆管理产品包 — 车辆登记、用车申请、行驶记录、维保', token: 'VEHICLE_SERVICE', order: 70, icon: 'Car', label: '车辆管理',
    prisma: `// @product/vehicle-module schema fragment
enum VehicleStatus { AVAILABLE IN_USE MAINTENANCE RETIRED }
enum VBookingStatus { PENDING APPROVED REJECTED IN_USE COMPLETED }
model Vehicle { id String @id @default(cuid()); plateNumber String @unique; brand String?; model String?; color String?; status VehicleStatus @default(AVAILABLE); mileage Float @default(0); isEnabled Boolean @default(true); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; bookings VehicleBooking[]; mileageLogs VehicleMileageLog[]; maintenances VehicleMaintenance[]; @@index([status]) }
model VehicleBooking { id String @id @default(cuid()); vehicleId String; vehicle Vehicle @relation(fields: [vehicleId], references: [id]); userId String; purpose String @db.Text; startTime DateTime; endTime DateTime; status VBookingStatus @default(PENDING); approvedBy String?; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; @@index([vehicleId]); @@index([userId]); @@index([status]) }
model VehicleMileageLog { id String @id @default(cuid()); vehicleId String; vehicle Vehicle @relation(fields: [vehicleId], references: [id]); userId String; date DateTime @db.Date; startMileage Float; endMileage Float; route String?; createdAt DateTime @default(now()); @@index([vehicleId]) }
model VehicleMaintenance { id String @id @default(cuid()); vehicleId String; vehicle Vehicle @relation(fields: [vehicleId], references: [id]); type String; description String? @db.Text; cost Float?; date DateTime @db.Date; nextDate DateTime? @db.Date; createdAt DateTime @default(now()); @@index([vehicleId]) }`,
    svcNames: ['VehicleService'], ctrlRoute: 'vehicles',
    pages: [{ name: 'VehicleHomePage', file: 'VehicleHomePage.vue', route: '/vehicles', rn: 'vehicle-home', meta: '车辆管理' }, { name: 'VehicleListPage', file: 'VehicleListPage.vue', route: '/vehicles/list', rn: 'vehicle-list', meta: '车辆列表' }, { name: 'VehicleBookPage', file: 'VehicleBookPage.vue', route: '/vehicles/book', rn: 'vehicle-book', meta: '用车申请' }, { name: 'VehicleMaintPage', file: 'VehicleMaintPage.vue', route: '/vehicles/maintenance', rn: 'vehicle-maint', meta: '维保管理' }] },
  { name: 'task', desc: '任务协作产品包 — 任务看板、任务指派、标签、协作', token: 'TASK_SERVICE', order: 71, icon: 'ListTodo', label: '任务协作',
    prisma: `// @product/task-module schema fragment
enum TaskPriorityLevel { LOW MEDIUM HIGH URGENT }
enum TaskState { TODO IN_PROGRESS DONE CANCELLED }
model TaskBoard { id String @id @default(cuid()); name String; description String?; ownerId String; isArchived Boolean @default(false); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; lists TaskList[]; @@index([ownerId]) }
model TaskList { id String @id @default(cuid()); boardId String; board TaskBoard @relation(fields: [boardId], references: [id], onDelete: Cascade); name String; sortOrder Int @default(0); createdAt DateTime @default(now()); tasks TaskItem[]; @@index([boardId]) }
model TaskItem { id String @id @default(cuid()); listId String; list TaskList @relation(fields: [listId], references: [id], onDelete: Cascade); title String; description String? @db.Text; priority TaskPriorityLevel @default(MEDIUM); state TaskState @default(TODO); assigneeId String?; dueDate DateTime? @db.Date; tags String?; sortOrder Int @default(0); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; @@index([listId]); @@index([assigneeId]); @@index([state]) }`,
    svcNames: ['TaskBoardService'], ctrlRoute: 'tasks',
    pages: [{ name: 'TaskHomePage', file: 'TaskHomePage.vue', route: '/tasks', rn: 'task-home', meta: '任务协作' }, { name: 'TaskBoardPage', file: 'TaskBoardPage.vue', route: '/tasks/board/:id', rn: 'task-board', meta: '任务看板' }, { name: 'TaskMyPage', file: 'TaskMyPage.vue', route: '/tasks/mine', rn: 'task-mine', meta: '我的任务' }] },
  { name: 'addressbook', desc: '通讯录产品包 — 组织架构、部门人员、外部联系人', token: 'ADDRESSBOOK_SERVICE', order: 72, icon: 'BookUser', label: '通讯录',
    prisma: `// @product/addressbook-module schema fragment
model ExternalContact { id String @id @default(cuid()); name String; company String?; phone String?; email String?; address String?; remark String? @db.Text; ownerId String; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; groups ContactGroupMember[]; @@index([ownerId]) }
model ContactGroup { id String @id @default(cuid()); name String; ownerId String; createdAt DateTime @default(now()); members ContactGroupMember[]; @@index([ownerId]) }
model ContactGroupMember { id String @id @default(cuid()); groupId String; group ContactGroup @relation(fields: [groupId], references: [id], onDelete: Cascade); contactId String; contact ExternalContact @relation(fields: [contactId], references: [id], onDelete: Cascade); createdAt DateTime @default(now()); @@unique([groupId, contactId]) }`,
    svcNames: ['AddressBookService'], ctrlRoute: 'addressbook',
    pages: [{ name: 'AddressBookHomePage', file: 'AddressBookHomePage.vue', route: '/addressbook', rn: 'addressbook-home', meta: '通讯录' }, { name: 'AddressBookOrgPage', file: 'AddressBookOrgPage.vue', route: '/addressbook/org', rn: 'addressbook-org', meta: '组织架构' }, { name: 'AddressBookExternalPage', file: 'AddressBookExternalPage.vue', route: '/addressbook/external', rn: 'addressbook-external', meta: '外部联系人' }] },
  { name: 'report', desc: '报表中心产品包 — 报表模板、数据查询、图表、导出', token: 'REPORT_SERVICE', order: 73, icon: 'BarChart3', label: '报表中心',
    prisma: `// @product/report-module schema fragment
enum ReportType { ATTENDANCE EXPENSE PROJECT ASSET CUSTOM }
model ReportTemplate { id String @id @default(cuid()); name String; type ReportType @default(CUSTOM); description String?; queryConfig String? @db.Text; chartConfig String? @db.Text; isEnabled Boolean @default(true); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; snapshots ReportSnapshot[]; @@index([type]); @@index([isEnabled]) }
model ReportSnapshot { id String @id @default(cuid()); templateId String; template ReportTemplate @relation(fields: [templateId], references: [id], onDelete: Cascade); data String @db.LongText; generatedBy String; createdAt DateTime @default(now()); @@index([templateId]) }`,
    svcNames: ['ReportService'], ctrlRoute: 'reports',
    pages: [{ name: 'ReportHomePage', file: 'ReportHomePage.vue', route: '/reports', rn: 'report-home', meta: '报表中心' }, { name: 'ReportListPage', file: 'ReportListPage.vue', route: '/reports/list', rn: 'report-list', meta: '报表列表' }, { name: 'ReportViewPage', file: 'ReportViewPage.vue', route: '/reports/:id', rn: 'report-view', meta: '报表详情' }] },
];

// ============================================================
// GENERATE
// ============================================================

function generateModule(mod: ModuleDef) {
  const base = join(PKGS, `${mod.name}-module`);
  console.log(`\n=== Generating ${mod.name}-module ===`);

  // package.json & tsconfig
  writeIfNew(join(base, 'package.json'), makePkgJson(mod.name, mod.pkgDesc));
  writeIfNew(join(base, 'tsconfig.server.json'), tsconfig);

  // prisma
  writeIfNew(join(base, 'prisma', 'schema.prisma'), mod.prisma);

  // services
  for (const svc of mod.services) {
    writeIfNew(join(base, 'server', 'services', `${svc.fileName}.ts`), svc.body);
  }

  // controllers
  for (const ctrl of mod.controllers) {
    writeIfNew(join(base, 'server', 'controllers', `${ctrl.fileName}.ts`), ctrl.body);
  }

  // module.ts
  const svcImports = mod.services.map(s => `import { ${s.className} } from './services/${s.fileName}';`).join('\n');
  const ctrlImports = mod.controllers.map(c => `import { ${c.className} } from './controllers/${c.fileName}';`).join('\n');
  const moduleClass = `${mod.name.charAt(0).toUpperCase() + mod.name.slice(1)}ServerModule`;
  const moduleContent = `import { Module } from '@nestjs/common';
import { ${mod.tokenName} } from '@product/core';
${svcImports}
${ctrlImports}

@Module({
  controllers: [${mod.controllers.map(c => c.className).join(', ')}],
  providers: [
    ${mod.services.map(s => s.className).join(',\n    ')},
    { provide: ${mod.tokenName}, useExisting: ${mod.services[mod.services.length - 1].className} },
  ],
  exports: [
    ${mod.services.map(s => s.className).join(',\n    ')},
    ${mod.tokenName},
  ],
})
export class ${moduleClass} {}
`;
  writeIfNew(join(base, 'server', `${mod.name}.module.ts`), moduleContent);

  // index.ts
  const indexContent = `import { defineServerModule, ${mod.tokenName} } from '@product/core';
import { ${moduleClass} } from './${mod.name}.module';

export default defineServerModule({
  name: '${mod.name}',
  module: ${moduleClass},
  prismaSchema: '../prisma/schema.prisma',
  provides: [${mod.tokenName}],
  dependencies: [],
});

export { ${moduleClass} } from './${mod.name}.module';
${mod.services.map(s => `export { ${s.className} } from './services/${s.fileName}';`).join('\n')}
`;
  writeIfNew(join(base, 'server', 'index.ts'), indexContent);

  // admin/index.ts
  const adminIndex = `import { defineAdminModule } from '@product/core/admin';
import { ${mod.icon} } from 'lucide-vue-next';

export default defineAdminModule({
  name: '${mod.name}',
  order: ${mod.order},
  routes: [
${mod.pages.map(p => `    { path: '${p.route}', name: '${p.routeName}', component: () => import('./views/${p.fileName}'), meta: { title: '${p.meta}' } },`).join('\n')}
  ],
  menus: [
    {
      title: '${mod.menuLabel}',
      order: ${mod.order},
      icon: ${mod.icon},
      items: [
        { label: '${mod.menuLabel}', path: '${mod.pages[0].route}', icon: ${mod.icon} },
      ],
    },
  ],
});
`;
  writeIfNew(join(base, 'admin', 'index.ts'), adminIndex);

  // Vue pages (simplified portal-style home + sub-pages)
  for (const page of mod.pages) {
    const isHome = page.template === 'home';
    const backPath = mod.pages[0].route;
    const iconBg = ['#eff6ff', '#fef3c7', '#dcfce7', '#fdf4ff', '#fce7f3'][mod.order % 5];
    const iconColor = ['#3b82f6', '#d97706', '#16a34a', '#a855f7', '#ec4899'][mod.order % 5];

    const vue = `<template>
  <div class="hr-page">
    <div class="page-header">
      ${!isHome ? `<button class="back-btn" @click="$router.push('${backPath}')"><ArrowLeftIcon :size="18" /> 返回</button>` : ''}
      <div class="header-info">
        <div class="header-icon" style="background: ${iconBg}; color: ${iconColor};"><ModIcon :size="24" /></div>
        <div><h2 class="header-title">${page.meta}</h2><p class="header-desc">${mod.menuLabel} · ${page.meta}</p></div>
      </div>
    </div>
    ${isHome ? `<div class="card-grid">
${mod.pages.filter(p => p.template !== 'home').map(p => `      <div class="action-card" @click="$router.push('${p.route}')"><div class="action-label">${p.meta}</div></div>`).join('\n')}
    </div>` : `<div class="table-card"><div class="empty-hint">功能开发中...</div></div>`}
  </div>
</template>
<script setup lang="ts">
import { ${mod.icon}${!isHome ? ', ArrowLeft' : ''} } from 'lucide-vue-next';
const ModIcon = ${mod.icon};${!isHome ? '\nconst ArrowLeftIcon = ArrowLeft;' : ''}
</script>
<style scoped>${pageStyle}</style>
`;
    writeIfNew(join(base, 'admin', 'views', page.fileName), vue);
  }
  console.log(`  ✅ ${mod.name}-module generated`);
}

// Generate simple modules (7-13)
function generateSimpleModule(m: typeof simpleModules[0]) {
  const base = join(PKGS, `${m.name}-module`);
  console.log(`\n=== Generating ${m.name}-module (simple) ===`);

  writeIfNew(join(base, 'package.json'), makePkgJson(m.name, m.desc));
  writeIfNew(join(base, 'tsconfig.server.json'), tsconfig);
  writeIfNew(join(base, 'prisma', 'schema.prisma'), m.prisma);

  // Single service
  const svcClass = m.svcNames[0];
  const svcFile = m.name + '.service';
  const svcContent = `import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class ${svcClass} {
  constructor(private readonly prisma: PrismaService) {}
  // Service methods will be implemented based on requirements
}
`;
  writeIfNew(join(base, 'server', 'services', `${svcFile}.ts`), svcContent);

  // Controller
  const ctrlClass = `${m.name.charAt(0).toUpperCase() + m.name.slice(1)}Controller`;
  const ctrlContent = `import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { ${svcClass} } from '../services/${svcFile}';

@Controller('${m.ctrlRoute}')
@UseGuards(JwtAuthGuard)
export class ${ctrlClass} {
  constructor(private readonly service: ${svcClass}) {}

  @Get('ping')
  async ping() { return { module: '${m.name}', status: 'ok' }; }
}
`;
  writeIfNew(join(base, 'server', 'controllers', `${m.name}.controller.ts`), ctrlContent);

  // Module
  const moduleClass = `${m.name.charAt(0).toUpperCase() + m.name.slice(1)}ServerModule`;
  const moduleContent = `import { Module } from '@nestjs/common';
import { ${m.token} } from '@product/core';
import { ${svcClass} } from './services/${svcFile}';
import { ${ctrlClass} } from './controllers/${m.name}.controller';

@Module({
  controllers: [${ctrlClass}],
  providers: [${svcClass}, { provide: ${m.token}, useExisting: ${svcClass} }],
  exports: [${svcClass}, ${m.token}],
})
export class ${moduleClass} {}
`;
  writeIfNew(join(base, 'server', `${m.name}.module.ts`), moduleContent);

  // index.ts
  const indexContent = `import { defineServerModule, ${m.token} } from '@product/core';
import { ${moduleClass} } from './${m.name}.module';

export default defineServerModule({
  name: '${m.name}',
  module: ${moduleClass},
  prismaSchema: '../prisma/schema.prisma',
  provides: [${m.token}],
  dependencies: [],
});

export { ${moduleClass} } from './${m.name}.module';
export { ${svcClass} } from './services/${svcFile}';
`;
  writeIfNew(join(base, 'server', 'index.ts'), indexContent);

  // admin
  const adminIndex = `import { defineAdminModule } from '@product/core/admin';
import { ${m.icon} } from 'lucide-vue-next';

export default defineAdminModule({
  name: '${m.name}',
  order: ${m.order},
  routes: [
${m.pages.map(p => `    { path: '${p.route}', name: '${p.rn}', component: () => import('./views/${p.file}'), meta: { title: '${p.meta}' } },`).join('\n')}
  ],
  menus: [
    {
      title: '${m.label}',
      order: ${m.order},
      icon: ${m.icon},
      items: [{ label: '${m.label}', path: '${m.pages[0].route}', icon: ${m.icon} }],
    },
  ],
});
`;
  writeIfNew(join(base, 'admin', 'index.ts'), adminIndex);

  // Vue pages
  for (const p of m.pages) {
    const isHome = p === m.pages[0];
    const iconBg = ['#eff6ff', '#fef3c7', '#dcfce7', '#fdf4ff', '#fce7f3'][m.order % 5];
    const iconColor = ['#3b82f6', '#d97706', '#16a34a', '#a855f7', '#ec4899'][m.order % 5];
    const vue = `<template>
  <div class="hr-page">
    <div class="page-header">
      ${!isHome ? `<button class="back-btn" @click="$router.push('${m.pages[0].route}')"><ArrowLeftIcon :size="18" /> 返回</button>` : ''}
      <div class="header-info">
        <div class="header-icon" style="background: ${iconBg}; color: ${iconColor};"><ModIcon :size="24" /></div>
        <div><h2 class="header-title">${p.meta}</h2><p class="header-desc">${m.label} · ${p.meta}</p></div>
      </div>
    </div>
    ${isHome ? `<div class="card-grid">
${m.pages.filter(pp => pp !== m.pages[0]).map(pp => `      <div class="action-card" @click="$router.push('${pp.route}')"><div class="action-label">${pp.meta}</div></div>`).join('\n')}
    </div>` : `<div class="table-card"><div class="empty-hint">功能开发中...</div></div>`}
  </div>
</template>
<script setup lang="ts">
import { ${m.icon}${!isHome ? ', ArrowLeft' : ''} } from 'lucide-vue-next';
const ModIcon = ${m.icon};${!isHome ? '\nconst ArrowLeftIcon = ArrowLeft;' : ''}
</script>
<style scoped>${pageStyle}</style>
`;
    writeIfNew(join(base, 'admin', 'views', p.file), vue);
  }
  console.log(`  ✅ ${m.name}-module generated`);
}

// Run
for (const mod of modules) generateModule(mod);
for (const mod of simpleModules) generateSimpleModule(mod);
console.log('\n✅ All modules generated!\n');
