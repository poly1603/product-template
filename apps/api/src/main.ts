import 'reflect-metadata';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppLogger } from '@product/server-common';
import helmet from 'helmet';
import compression from 'compression';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new AppLogger({
    consoleLevel: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    fileLevel: 'info',
    logDir: process.env.LOG_DIR || undefined,
  });

  const app = await NestFactory.create(AppModule, { logger });

  app.enableShutdownHooks();

  const trustProxyRaw = process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? '1' : '0');
  const trustProxy = Number(trustProxyRaw);
  if (!Number.isNaN(trustProxy) && trustProxy > 0) {
    const instance: any = app.getHttpAdapter().getInstance();
    if (instance && typeof instance.set === 'function') {
      instance.set('trust proxy', trustProxy);
    }
  }

  const enableHelmet = (process.env.ENABLE_HELMET ?? (process.env.NODE_ENV === 'production' ? 'true' : 'true')) === 'true';
  if (enableHelmet) {
    app.use(helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }));
  }

  const enableCompression = (process.env.ENABLE_COMPRESSION ?? 'true') === 'true';
  if (enableCompression) {
    app.use(compression());
  }

  // CORS 配置
  const corsOriginsRaw = process.env.CORS_ORIGIN;
  const corsCredentials = (process.env.CORS_CREDENTIALS ?? 'true') !== 'false';

  const corsOrigin = (() => {
    const isProd = process.env.NODE_ENV === 'production';

    if (!corsOriginsRaw || corsOriginsRaw === 'true') {
      if (isProd) {
        logger.error(
          'CORS_ORIGIN is not configured for production. Denying all browser Origins by default. Set CORS_ORIGIN to a comma-separated allowlist.',
          'Bootstrap',
        );
        return (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
          if (!origin) return callback(null, true);
          return callback(null, false);
        };
      }
      return true;
    }
    if (corsOriginsRaw === 'false') return false;

    const allowlist = corsOriginsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (isProd && allowlist.length === 0) {
      logger.error(
        'CORS_ORIGIN is empty in production. Denying all browser Origins by default. Set CORS_ORIGIN to a comma-separated allowlist.',
        'Bootstrap',
      );
    }

    return (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) return callback(null, true);
      if (allowlist.includes(origin)) return callback(null, true);
      return callback(null, false);
    };
  })();

  app.enableCors({
    origin: corsOrigin,
    credentials: corsCredentials,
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
        const messages = errors.map((error) => {
          const constraints = error.constraints || {};
          return {
            field: error.property,
            messages: Object.values(constraints),
          };
        });
        return new BadRequestException(messages);
      },
    })
  );

  // Swagger API 文档
  const enableSwagger = (process.env.ENABLE_SWAGGER ?? (process.env.NODE_ENV === 'production' ? 'false' : 'true')) === 'true';
  const swaggerPath = process.env.SWAGGER_PATH ?? 'docs';
  if (enableSwagger) {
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
    SwaggerModule.setup(swaggerPath, app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);

  const env = process.env.NODE_ENV || 'development';
  logger.log('──────────────────────────────────────', 'Bootstrap');
  logger.log(`  Server   : http://localhost:${port}`, 'Bootstrap');
  if (enableSwagger) {
    logger.log(`  Swagger  : http://localhost:${port}/${swaggerPath}`, 'Bootstrap');
  }
  logger.log(`  Env      : ${env}`, 'Bootstrap');
  logger.log('──────────────────────────────────────', 'Bootstrap');
}

bootstrap().catch((e) => {
  process.stderr.write(String(e) + '\n');
  process.exit(1);
});
