import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { getEv8ntConfig } from './config/ev8nt-env.config.js';

async function bootstrap() {
  // Fail-safe centralised environment validation (aborts immediately in production on weak secrets or dev bypasses!)
  const cfg = getEv8ntConfig();
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  await app.listen(cfg.PORT, cfg.HOST);
}

bootstrap();
