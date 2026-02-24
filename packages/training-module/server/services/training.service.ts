import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class TrainingService {
  constructor(
    @Inject('PrismaService') private readonly prisma: PrismaService & Record<string, any>,
  ) {}

  /* ──── Courses ──── */
  async findAllCourses(query: any) {
    const { keyword, status, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (keyword) where.OR = [{ title: { contains: keyword } }, { code: { contains: keyword } }];
    if (status) where.status = status;
    const [items, total] = await Promise.all([
      this.prisma.trainingCourse.findMany({ where, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.trainingCourse.count({ where }),
    ]);
    return { items, total };
  }
  async createCourse(data: any) { return this.prisma.trainingCourse.create({ data }); }
  async updateCourse(id: string, data: any) { return this.prisma.trainingCourse.update({ where: { id }, data }); }
  async deleteCourse(id: string) { return this.prisma.trainingCourse.delete({ where: { id } }); }

  /* ──── Plans ──── */
  async findAllPlans(query: any) {
    const { courseId, status, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (courseId) where.courseId = courseId;
    if (status) where.status = status;
    const [items, total] = await Promise.all([
      this.prisma.trainingPlan.findMany({ where, include: { course: true, _count: { select: { enrollments: true } } }, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { startDate: 'desc' } }),
      this.prisma.trainingPlan.count({ where }),
    ]);
    return { items, total };
  }
  async createPlan(data: any) { return this.prisma.trainingPlan.create({ data }); }
  async updatePlan(id: string, data: any) { return this.prisma.trainingPlan.update({ where: { id }, data }); }
  async deletePlan(id: string) { return this.prisma.trainingPlan.delete({ where: { id } }); }

  /* ──── Enrollments ──── */
  async findEnrollments(planId: string) {
    return this.prisma.trainingEnrollment.findMany({ where: { planId }, orderBy: { enrolledAt: 'desc' } });
  }
  async enroll(data: any) { return this.prisma.trainingEnrollment.create({ data }); }
  async updateEnrollment(id: string, data: any) { return this.prisma.trainingEnrollment.update({ where: { id }, data }); }
  async deleteEnrollment(id: string) { return this.prisma.trainingEnrollment.delete({ where: { id } }); }

  /* ──── Certificates ──── */
  async findAllCertificates(query: any) {
    const { keyword, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (keyword) where.OR = [{ userName: { contains: keyword } }, { courseName: { contains: keyword } }, { certNumber: { contains: keyword } }];
    const [items, total] = await Promise.all([
      this.prisma.certificate.findMany({ where, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { issueDate: 'desc' } }),
      this.prisma.certificate.count({ where }),
    ]);
    return { items, total };
  }
  async createCertificate(data: any) { return this.prisma.certificate.create({ data }); }
  async updateCertificate(id: string, data: any) { return this.prisma.certificate.update({ where: { id }, data }); }
  async deleteCertificate(id: string) { return this.prisma.certificate.delete({ where: { id } }); }
}
