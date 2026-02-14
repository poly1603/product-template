import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { TrainingService } from '../services/training.service';

@Controller('training')
@UseGuards(JwtAuthGuard)
export class TrainingController {
  constructor(private readonly svc: TrainingService) {}

  /* ── Courses ── */
  @Get('courses')
  findCourses(@Query() q: any) { return this.svc.findAllCourses(q); }
  @Post('courses')
  createCourse(@Body() body: any) { return this.svc.createCourse(body); }
  @Put('courses/:id')
  updateCourse(@Param('id') id: string, @Body() body: any) { return this.svc.updateCourse(id, body); }
  @Delete('courses/:id')
  deleteCourse(@Param('id') id: string) { return this.svc.deleteCourse(id); }

  /* ── Plans ── */
  @Get('plans')
  findPlans(@Query() q: any) { return this.svc.findAllPlans(q); }
  @Post('plans')
  createPlan(@Body() body: any) { return this.svc.createPlan(body); }
  @Put('plans/:id')
  updatePlan(@Param('id') id: string, @Body() body: any) { return this.svc.updatePlan(id, body); }
  @Delete('plans/:id')
  deletePlan(@Param('id') id: string) { return this.svc.deletePlan(id); }

  /* ── Enrollments ── */
  @Get('plans/:planId/enrollments')
  findEnrollments(@Param('planId') planId: string) { return this.svc.findEnrollments(planId); }
  @Post('plans/:planId/enrollments')
  enroll(@Param('planId') planId: string, @Body() body: any) { return this.svc.enroll({ ...body, planId }); }
  @Put('enrollments/:id')
  updateEnrollment(@Param('id') id: string, @Body() body: any) { return this.svc.updateEnrollment(id, body); }
  @Delete('enrollments/:id')
  deleteEnrollment(@Param('id') id: string) { return this.svc.deleteEnrollment(id); }

  /* ── Certificates ── */
  @Get('certificates')
  findCertificates(@Query() q: any) { return this.svc.findAllCertificates(q); }
  @Post('certificates')
  createCertificate(@Body() body: any) { return this.svc.createCertificate(body); }
  @Put('certificates/:id')
  updateCertificate(@Param('id') id: string, @Body() body: any) { return this.svc.updateCertificate(id, body); }
  @Delete('certificates/:id')
  deleteCertificate(@Param('id') id: string) { return this.svc.deleteCertificate(id); }
}
