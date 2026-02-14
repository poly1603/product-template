import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class MeetingRoomService {
  constructor(private readonly prisma: PrismaService) {}
  async findAll() { return this.prisma.meetingRoom.findMany({ where: { isEnabled: true }, orderBy: { name: 'asc' } }); }
  async create(data: { name: string; location?: string; capacity?: number; equipment?: string }) { return this.prisma.meetingRoom.create({ data: data as any }); }
  async update(id: string, data: any) { return this.prisma.meetingRoom.update({ where: { id }, data }); }
  async remove(id: string) { await this.prisma.meetingRoom.delete({ where: { id } }); }
}