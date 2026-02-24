import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { join } from 'path';
import { ServerCommonModule, ProductModuleLoader } from '@product/server-common';
import { HealthModule } from './health/health.module';
import productConfig from './product.config';

const rateLimitEnabled = (process.env.RATE_LIMIT_ENABLED ?? (process.env.NODE_ENV === 'production' ? 'true' : 'false')) === 'true';
const rateLimitTtlMs = Number(process.env.RATE_LIMIT_TTL_MS ?? 60_000);
const rateLimitLimit = Number(process.env.RATE_LIMIT_LIMIT ?? 120);

@Module({
  imports: [
    NestConfigModule.forRoot({ isGlobal: true }),
    ...(rateLimitEnabled
      ? [
          ThrottlerModule.forRoot({
            throttlers: [
              {
                ttl: Number.isFinite(rateLimitTtlMs) ? rateLimitTtlMs : 60_000,
                limit: Number.isFinite(rateLimitLimit) ? rateLimitLimit : 120,
              },
            ],
          }),
        ]
      : []),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    ServerCommonModule,
    HealthModule,
    ProductModuleLoader.forRoot(productConfig),
  ],
  providers: [
    ...(rateLimitEnabled ? [{ provide: APP_GUARD, useClass: ThrottlerGuard }] : []),
  ],
})
export class AppModule {}
