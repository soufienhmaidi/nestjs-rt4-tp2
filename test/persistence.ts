import 'reflect-metadata';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomBytes } from 'crypto';
import { spawnSync } from 'child_process';
import assert from 'node:assert/strict';
const directory = mkdtempSync(join(tmpdir(), 'rt4-tp2-'));
process.env.DB_PATH = join(directory, 'test.sqlite');
process.env.DB_MEMORY = 'false';
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.SEED_PASSWORD = 'LocalSeedTest123!';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { User } from '../src/user/entities/user.entity';
import { Cv } from '../src/cv/entities/cv.entity';
import { Skill } from '../src/skill/entities/skill.entity';
async function run() {
  try {
    for (let i = 0; i < 2; i++) {
      const result = spawnSync(
        process.execPath,
        ['-r', 'ts-node/register', 'src/commands/cv.seeder.ts'],
        { env: process.env, encoding: 'utf8' },
      );
      if (result.status !== 0) throw new Error(result.stderr + result.stdout);
    }
    for (let i = 0; i < 2; i++) {
      const app = await NestFactory.createApplicationContext(AppModule, {
        logger: false,
      });
      try {
        const db = app.get(DataSource);
        assert.equal(await db.getRepository(User).count(), 3);
        assert.equal(
          (await db.getRepository(User).findOneByOrFail({ username: 'admin' })).role,
          'admin',
        );
        assert.equal(
          (await db.getRepository(User).findOneByOrFail({ username: 'alice' })).role,
          'user',
        );
        assert.equal(await db.getRepository(Cv).count(), 2);
        assert.equal(await db.getRepository(Skill).count(), 4);
        const cvs = await db.getRepository(Cv).find({ relations: ['user', 'skills'] });
        assert.ok(cvs.every((cv) => cv.user.id && cv.skills.length === 2));
      } finally {
        await app.close();
      }
    }
    console.log(
      'OK seed relancé sans doublons, relations conservées et base persistante après réouverture.',
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
