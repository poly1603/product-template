import { Controller, Get, Res } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from '@product/server-common';
import { RedisService } from '@product/server-common';
import { ErrorCodes } from '@product/core';
import type { Response } from 'express';

@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService
  ) {}

  @Get('live')
  getLive() {
    return {
      ok: true,
      time: new Date().toISOString(),
    };
  }

  @Get('ready')
  async getReady(@Res({ passthrough: true }) res: Response) {
    const requireRedis = (process.env.HEALTH_READY_REQUIRE_REDIS ?? 'false') === 'true';

    let mysqlOk = false;
    if (this.prisma.isConnected) {
      try {
        await this.prisma.$queryRaw`SELECT 1 as ok`;
        mysqlOk = true;
      } catch {
        mysqlOk = false;
      }
    }

    let redisOk: boolean | null = null;
    if (this.redis.isConnected) {
      try {
        await this.redis.ping();
        redisOk = true;
      } catch {
        redisOk = false;
      }
    } else {
      redisOk = null;
    }

    const ready = mysqlOk && (!requireRedis || redisOk === true);
    const data = {
      ok: ready,
      time: new Date().toISOString(),
      mysql: mysqlOk ? { ok: true } : null,
      redis: redisOk === true ? { ok: true } : null,
    };

    if (!ready) {
      res.status(503);
      return {
        code: ErrorCodes.EXTERNAL_SERVICE_ERROR,
        data,
        message: 'Service not ready',
        timestamp: Date.now(),
      };
    }

    return {
      code: ErrorCodes.SUCCESS,
      data,
      message: 'OK',
      timestamp: Date.now(),
    };
  }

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
