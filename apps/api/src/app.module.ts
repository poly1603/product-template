import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ServerCommonModule, ProductModuleLoader } from '@product/server-common';
import { HealthModule } from './health/health.module';
import productConfig from './product.config';

@Module({
  imports: [
    NestConfigModule.forRoot({ isGlobal: true }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    ServerCommonModule,
    HealthModule,
    ProductModuleLoader.forRoot(productConfig),
  ],
})
export class AppModule {}
