import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService
  ) {}

  @Get()
  async getHealth() {
    let mysqlOk = false;
    let mysql: any = null;

    if (this.prisma.isConnected) {
      try {
        mysql = await this.prisma.$queryRaw`SELECT 1 as ok`;
        mysqlOk = true;
      } catch {
        mysqlOk = false;
      }
    }

    let redisOk = false;
    let redis: any = null;

    if (this.redis.isConnected) {
      try {
        redis = await this.redis.ping();
        redisOk = true;
      } catch {
        redisOk = false;
      }
    }

    return {
      ok: true, // API is running
      time: new Date().toISOString(),
      mysql: mysqlOk ? { ok: true } : null,
      redis: redisOk ? { ok: true } : null
    };
  }
}
