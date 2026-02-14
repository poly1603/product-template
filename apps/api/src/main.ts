import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppLogger } from '@product/server-common';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new AppLogger({
    consoleLevel: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    fileLevel: 'info',
    logDir: process.env.LOG_DIR || undefined,
  });

  const app = await NestFactory.create(AppModule, { logger });

  app.enableShutdownHooks();

  // CORS 配置
  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  });

  // 全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      // 自定义错误消息格式
      exceptionFactory: (errors) => {
        const messages = errors.map(error => {
          const constraints = error.constraints || {};
          return {
            field: error.property,
            messages: Object.values(constraints),
          };
        });
        return new (require('@nestjs/common').BadRequestException)(messages);
      },
    })
  );

  // Swagger API 文档
  const config = new DocumentBuilder()
    .setTitle('Product Template API')
    .setDescription('产品模板 API 接口文档')
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('auth', '认证相关')
    .addTag('users', '用户管理')
    .addTag('organizations', '组织管理')
    .addTag('config', '配置管理')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);

  const env = process.env.NODE_ENV || 'development';
  logger.log('──────────────────────────────────────', 'Bootstrap');
  logger.log(`  Server   : http://localhost:${port}`, 'Bootstrap');
  logger.log(`  Swagger  : http://localhost:${port}/docs`, 'Bootstrap');
  logger.log(`  Env      : ${env}`, 'Bootstrap');
  logger.log('──────────────────────────────────────', 'Bootstrap');
}

bootstrap().catch((e) => {
  process.stderr.write(String(e) + '\n');
  process.exit(1);
});
