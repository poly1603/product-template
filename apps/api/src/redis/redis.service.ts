import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private connected = false;

  async onModuleInit() {
    try {
      const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
      this.client = new Redis(url, {
        maxRetriesPerRequest: 3,
        retryStrategy: (times) => {
          if (times > 3) return null;
          return Math.min(times * 200, 1000);
        }
      });

      this.client.on('connect', () => {
        this.connected = true;
        this.logger.log('redis connected');
      });

      this.client.on('error', () => {
        this.connected = false;
      });

      // Test connection
      await this.client.ping();
      this.connected = true;
    } catch {
      this.connected = false;
      this.logger.warn('redis not available, running in degraded mode');
    }
  }

  get isConnected() {
    return this.connected;
  }

  async ping() {
    if (!this.client || !this.connected) return null;
    return await this.client.ping();
  }

  get raw() {
    return this.client;
  }

  async onModuleDestroy() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {}
    }
  }
}
