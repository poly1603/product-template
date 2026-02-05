import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { CommonModule } from './common/common.module';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { HealthModule } from './health/health.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from './config/config.module';
import { UploadModule } from './upload/upload.module';
import { OrganizationModule } from './organization/organization.module';
import { UserGroupModule } from './user-group/user-group.module';

@Module({
  imports: [
    NestConfigModule.forRoot({ isGlobal: true }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    CommonModule,
    PrismaModule,
    RedisModule,
    HealthModule,
    UsersModule,
    AuthModule,
    ConfigModule,
    UploadModule,
    OrganizationModule,
    UserGroupModule
  ]
})
export class AppModule {}
