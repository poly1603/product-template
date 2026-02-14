import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class ExpenseCategoryService {
  constructor(private readonly prisma: PrismaService) {}
  async findAll() { return this.prisma.expenseCategory.findMany({ where: { isEnabled: true }, orderBy: { sortOrder: 'asc' } }); }
  async create(data: { name: string; code: string; description?: string }) { return this.prisma.expenseCategory.create({ data: data as any }); }
  async update(id: string, data: any) { return this.prisma.expenseCategory.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.expenseCategory.delete({ where: { id } }); }
}