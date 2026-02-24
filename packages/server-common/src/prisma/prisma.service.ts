import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import type { PrismaClient as PrismaClientType } from '@prisma/client';

function loadPrismaClient(): typeof import('@prisma/client') {
  try {
    return require(require.resolve('@prisma/client', { paths: [process.cwd()] }));
  } catch {
    return require('@prisma/client');
  }
}

const { PrismaClient } = loadPrismaClient();
const PrismaClientBase: new (...args: any[]) => PrismaClientType = PrismaClient as any;

@Injectable()
export class PrismaService extends PrismaClientBase implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private connected = false;

  async onModuleInit() {
    void this.connectWithRetry();
  }

  private async connectWithRetry() {
    let lastErr: unknown = null;
    for (let i = 0; i < 20; i++) {
      try {
        await this.$connect();
        this.connected = true;
        this.logger.log('database connected');
        return;
      } catch (e) {
        lastErr = e;
        await new Promise((r) => setTimeout(r, 500));
      }
    }

    this.connected = false;
    this.logger.error(`database connect failed, api will start in degraded mode: ${String((lastErr as any)?.message ?? lastErr)}`);
  }

  async onModuleDestroy() {
    try {
      await this.$disconnect();
    } catch {}
  }

  get isConnected() {
    return this.connected;
  }
}
