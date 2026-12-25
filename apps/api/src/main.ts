import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { getEv8ntConfig, loadEv8ntEnvFile } from './config/ev8nt-env.config.js';

async function bootstrap() {
  // Load single authoritative root `.env.<NODE_ENV>` (never overwrites explicit env vars)
  loadEv8ntEnvFile();
  // Fail-safe centralised environment validation (aborts immediately in production on weak secrets or dev bypasses!)
  const cfg = getEv8ntConfig();
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  await app.listen(cfg.PORT, cfg.HOST);
}

bootstrap();
