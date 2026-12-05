import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { webOrigins } from './common/config';
import { DomainErrorFilter } from './common/domain-error.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: webOrigins(), credentials: true });
  app.useGlobalFilters(new DomainErrorFilter());
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`API on http://localhost:${port}`);
}

void bootstrap();
