import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SeedModule } from '../seed/seed.module';
import { SeedService } from '../seed/seed.service';
async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(SeedModule);
  try {
    await app.get(SeedService).run();
    console.log('Seed terminé : admin, alice, bob. Relancer ne crée pas de doublons.');
  } finally {
    await app.close();
  }
}
bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
