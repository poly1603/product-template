import { Controller, Get, Post, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '@product/server-common';
import { MailService } from '../services/mail.service';

@Controller('mail')
@UseGuards(JwtAuthGuard)
export class MailController {
  constructor(private readonly svc: MailService) {}

  @Get('conversations')
  findConversations(@Req() req: any, @Query() q: any) {
    return this.svc.findConversations(req.user?.id || q.userId || 'system', q);
  }

  @Post('conversations')
  createConversation(@Body() body: any) { return this.svc.createConversation(body); }

  @Get('conversations/:id/messages')
  findMessages(@Param('id') id: string, @Query() q: any) { return this.svc.findMessages(id, q); }

  @Post('conversations/:id/messages')
  sendMessage(@Param('id') id: string, @Body() body: any) {
    return this.svc.sendMessage({ ...body, conversationId: id });
  }

  @Post('conversations/:id/read')
  markRead(@Param('id') id: string, @Req() req: any, @Body() body: any) {
    return this.svc.markRead(id, req.user?.id || body.userId || 'system');
  }
}
