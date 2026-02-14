import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { ProcurementService } from '../services/procurement.service';

@Controller('procurement')
@UseGuards(JwtAuthGuard)
export class ProcurementController {
  constructor(private readonly svc: ProcurementService) {}

  /* ── Suppliers ── */
  @Get('suppliers')
  findAllSuppliers(@Query() q: any) { return this.svc.findAllSuppliers(q); }
  @Post('suppliers')
  createSupplier(@Body() body: any) { return this.svc.createSupplier(body); }
  @Put('suppliers/:id')
  updateSupplier(@Param('id') id: string, @Body() body: any) { return this.svc.updateSupplier(id, body); }
  @Delete('suppliers/:id')
  deleteSupplier(@Param('id') id: string) { return this.svc.deleteSupplier(id); }

  /* ── Requests ── */
  @Get('requests')
  findAllRequests(@Query() q: any) { return this.svc.findAllRequests(q); }
  @Post('requests')
  createRequest(@Body() body: any) { return this.svc.createRequest(body); }
  @Put('requests/:id')
  updateRequest(@Param('id') id: string, @Body() body: any) { return this.svc.updateRequest(id, body); }
  @Delete('requests/:id')
  deleteRequest(@Param('id') id: string) { return this.svc.deleteRequest(id); }
  @Post('requests/:id/approve')
  approveRequest(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    return this.svc.approveRequest(id, req.user?.id || body.approverId, body.approved);
  }

  /* ── Orders ── */
  @Get('orders')
  findAllOrders(@Query() q: any) { return this.svc.findAllOrders(q); }
  @Get('orders/:id')
  findOrderById(@Param('id') id: string) { return this.svc.findOrderById(id); }
  @Post('orders')
  createOrder(@Body() body: any) { return this.svc.createOrder(body); }
  @Put('orders/:id')
  updateOrder(@Param('id') id: string, @Body() body: any) { return this.svc.updateOrder(id, body); }
  @Delete('orders/:id')
  deleteOrder(@Param('id') id: string) { return this.svc.deleteOrder(id); }

  /* ── Receipts ── */
  @Get('orders/:orderId/receipts')
  findReceipts(@Param('orderId') orderId: string) { return this.svc.findReceiptsByOrder(orderId); }
  @Post('orders/:orderId/receipts')
  createReceipt(@Param('orderId') orderId: string, @Body() body: any) {
    return this.svc.createReceipt({ ...body, orderId });
  }
}
