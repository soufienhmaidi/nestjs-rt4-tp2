import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, INestApplication } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
export function configure(app: INestApplication) {
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
}
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configure(app);
  const config = new DocumentBuilder()
    .setTitle('RT4 — TP2 NestJS')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  await app.listen(Number(process.env.PORT || 3000), '0.0.0.0');
}
if (require.main === module)
  bootstrap().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
