import 'reflect-metadata';
import { randomBytes } from 'crypto';
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.DB_MEMORY = 'true';
process.env.DB_PATH = ':memory:';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import assert from 'node:assert/strict';
import { sign } from 'jsonwebtoken';
import { AppModule } from '../src/app.module';
import { configure } from '../src/main';
import { TodoAuthMiddleware } from '../src/todo/middleware/todo-auth.middleware';
import { UserService } from '../src/user/user.service';
import { TodoRequest } from '../src/todo/interfaces/todo-request.interface';
import { Request, Response } from 'express';
async function test(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  configure(app);
  await app.init();
  const http = app.getHttpServer();
  let count = 0;
  const check = async (name: string, action: () => Promise<void>) => {
    await action();
    count++;
    console.log('OK ' + name);
  };
  const password = 'TestPassword123!';
  let alice = 0,
    bob = 0,
    cvId = 0,
    todoId = 0,
    skillId = 0;
  const cv = {
    name: 'Test',
    firstname: 'Alice',
    age: 24,
    cin: '12345678',
    job: 'Ingénieur',
  };
  const token = (id: number) =>
    sign({ userId: id }, process.env.JWT_SECRET!, { expiresIn: '1h' });
  try {
    await check('master : pas de routes auth', async () => {
      await request(http).post('/auth/register').send({}).expect(404);
      await request(http).post('/auth/login').send({}).expect(404);
    });
    await check('création utilisateurs sans rôle ni mot de passe exposé', async () => {
      for (const username of ['alice', 'bob']) {
        const r = await request(http)
          .post('/users')
          .send({ username, email: username + '@example.test', password })
          .expect(201);
        assert.equal(r.body.password, undefined);
        assert.equal(r.body.role, undefined);
        if (username === 'alice') alice = r.body.id;
        else bob = r.body.id;
      }
    });
    await check('doublon utilisateur et DTO invalides', async () => {
      await request(http)
        .post('/users')
        .send({ username: 'alice', email: 'new@example.test', password })
        .expect(409);
      await request(http)
        .post('/users')
        .send({ username: 'new', email: 'new@example.test', password, role: 'admin' })
        .expect(400);
    });
    await check('middleware : userId explicitement injecté', async () => {
      const middleware = new TodoAuthMiddleware(app.get(UserService));
      const req = { headers: { 'auth-user': token(alice) } } as unknown as Request;
      let called = false;
      await middleware.use(req, {} as Response, () => {
        called = true;
      });
      assert.equal((req as TodoRequest).userId, alice);
      assert.equal('user' in req, false);
      assert.ok(called);
    });
    await check('Todo : token obligatoire', async () => {
      await request(http).get('/todos').expect(401);
    });
    await check(
      'Todo : JWT invalide, expiré, sans userId, falsifié ou compte absent',
      async () => {
        for (const value of [
          'invalid',
          sign({ userId: alice }, process.env.JWT_SECRET!, { expiresIn: -1 }),
          sign({}, process.env.JWT_SECRET!),
          sign({ userId: alice }, 'wrong'),
          token(999),
        ]) {
          await request(http).get('/todos').set('auth-user', value).expect(401);
        }
      },
    );
    await check('Todo : création pour req.userId', async () => {
      const r = await request(http)
        .post('/todos')
        .set('auth-user', token(alice))
        .send({ title: 'Réviser' })
        .expect(201);
      todoId = r.body.id;
      assert.equal(r.body.user.id, alice);
    });
    await check('Todo : aucune usurpation du propriétaire dans le DTO', async () => {
      await request(http)
        .post('/todos')
        .set('auth-user', token(alice))
        .send({ title: 'Réviser', userId: bob })
        .expect(400);
    });
    await check('Todo : liste personnelle', async () => {
      const r = await request(http)
        .get('/todos')
        .set('auth-user', token(bob))
        .expect(200);
      assert.equal(r.body.length, 0);
    });
    await check('Todo : modification et suppression tierces refusées', async () => {
      await request(http)
        .patch('/todos/' + todoId)
        .set('auth-user', token(bob))
        .send({ completed: true })
        .expect(403);
      await request(http)
        .delete('/todos/' + todoId)
        .set('auth-user', token(bob))
        .expect(403);
    });
    await check('Todo : modification et suppression propriétaire', async () => {
      await request(http)
        .patch('/todos/' + todoId)
        .set('auth-user', token(alice))
        .send({ completed: true })
        .expect(200);
      await request(http)
        .delete('/todos/' + todoId)
        .set('auth-user', token(alice))
        .expect(200);
    });
    await check('compétences : CRUD et unicité', async () => {
      const r = await request(http)
        .post('/skills')
        .send({ designation: 'NestJS' })
        .expect(201);
      skillId = r.body.id;
      await request(http).post('/skills').send({ designation: 'NestJS' }).expect(409);
      await request(http)
        .patch('/skills/' + skillId)
        .send({ designation: 'TypeScript' })
        .expect(200);
      await request(http)
        .get('/skills/' + skillId)
        .expect(200);
    });
    await check('CV : création et relations', async () => {
      const r = await request(http)
        .post('/cvs')
        .send({ ...cv, userId: alice, skillIds: [skillId] })
        .expect(201);
      cvId = r.body.id;
      assert.equal(r.body.user.id, alice);
      assert.equal(r.body.skills[0].id, skillId);
      assert.equal(r.body.user.password, undefined);
    });
    await check('CV : relation inconnue et données invalides', async () => {
      await request(http)
        .post('/cvs')
        .send({ ...cv, userId: alice, age: -1 })
        .expect(400);
      await request(http)
        .post('/cvs')
        .send({ ...cv, userId: alice, skillIds: [999] })
        .expect(400);
      await request(http)
        .post('/cvs')
        .send({ ...cv, userId: 999 })
        .expect(404);
      await request(http)
        .post('/cvs')
        .send({ ...cv, userId: alice })
        .expect(409);
    });
    await check('CV : CRUD avant ajout de l’authentification', async () => {
      await request(http).get('/cvs').expect(200);
      await request(http)
        .get('/cvs/' + cvId)
        .expect(200);
      const r = await request(http)
        .patch('/cvs/' + cvId)
        .send({ job: 'Architecte', skillIds: [] })
        .expect(200);
      assert.equal(r.body.skills.length, 0);
      await request(http)
        .delete('/cvs/' + cvId)
        .expect(200);
      await request(http)
        .get('/cvs/' + cvId)
        .expect(404);
      await request(http)
        .delete('/skills/' + skillId)
        .expect(200);
    });
    await check('identifiant non numérique refusé', async () => {
      await request(http).get('/cvs/abc').expect(400);
    });
    console.log(
      `\n${count} scénarios réussis — master (middleware, sans AuthModule ni rôle).`,
    );
  } finally {
    await app.close();
  }
}
test().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
