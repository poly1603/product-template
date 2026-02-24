import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class ProcurementService {
  constructor(
    @Inject('PrismaService') private readonly prisma: PrismaService & Record<string, any>,
  ) {}

  /* ──── Suppliers ──── */
  async findAllSuppliers(query: any) {
    const { keyword, status, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (keyword) where.OR = [{ name: { contains: keyword } }, { code: { contains: keyword } }];
    if (status) where.status = status;
    const [items, total] = await Promise.all([
      this.prisma.supplier.findMany({ where, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.supplier.count({ where }),
    ]);
    return { items, total };
  }
  async createSupplier(data: any) { return this.prisma.supplier.create({ data }); }
  async updateSupplier(id: string, data: any) { return this.prisma.supplier.update({ where: { id }, data }); }
  async deleteSupplier(id: string) { return this.prisma.supplier.delete({ where: { id } }); }

  /* ──── Purchase Requests ──── */
  async findAllRequests(query: any) {
    const { keyword, status, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (keyword) where.title = { contains: keyword };
    if (status) where.status = status;
    const [items, total] = await Promise.all([
      this.prisma.purchaseRequest.findMany({ where, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.purchaseRequest.count({ where }),
    ]);
    return { items, total };
  }
  async createRequest(data: any) { return this.prisma.purchaseRequest.create({ data }); }
  async updateRequest(id: string, data: any) { return this.prisma.purchaseRequest.update({ where: { id }, data }); }
  async deleteRequest(id: string) { return this.prisma.purchaseRequest.delete({ where: { id } }); }
  async approveRequest(id: string, approverId: string, approved: boolean) {
    return this.prisma.purchaseRequest.update({
      where: { id },
      data: { status: approved ? 'APPROVED' : 'REJECTED', approverId, approvedAt: new Date() },
    });
  }

  /* ──── Purchase Orders ──── */
  async findAllOrders(query: any) {
    const { keyword, status, supplierId, page = 1, pageSize = 20 } = query;
    const where: any = {};
    if (keyword) where.code = { contains: keyword };
    if (status) where.status = status;
    if (supplierId) where.supplierId = supplierId;
    const [items, total] = await Promise.all([
      this.prisma.purchaseOrder.findMany({ where, include: { supplier: true, items: true }, skip: (page - 1) * pageSize, take: +pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.purchaseOrder.count({ where }),
    ]);
    return { items, total };
  }
  async findOrderById(id: string) {
    return this.prisma.purchaseOrder.findUnique({ where: { id }, include: { supplier: true, items: true, receipts: true } });
  }
  async createOrder(data: any) {
    const { items, ...orderData } = data;
    return this.prisma.purchaseOrder.create({ data: { ...orderData, items: { create: items || [] } }, include: { items: true } });
  }
  async updateOrder(id: string, data: any) {
    const { items, ...orderData } = data;
    if (items) {
      await this.prisma.purchaseOrderItem.deleteMany({ where: { orderId: id } });
      await this.prisma.purchaseOrderItem.createMany({ data: items.map((i: any) => ({ ...i, orderId: id })) });
    }
    return this.prisma.purchaseOrder.update({ where: { id }, data: orderData, include: { items: true } });
  }
  async deleteOrder(id: string) { return this.prisma.purchaseOrder.delete({ where: { id } }); }

  /* ──── Goods Receipts ──── */
  async createReceipt(data: any) { return this.prisma.goodsReceipt.create({ data }); }
  async findReceiptsByOrder(orderId: string) {
    return this.prisma.goodsReceipt.findMany({ where: { orderId }, orderBy: { receivedAt: 'desc' } });
  }
}
