import 'reflect-metadata';
import { randomBytes } from 'crypto';
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.DB_MEMORY = 'true';
process.env.DB_PATH = ':memory:';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import request from 'supertest';
import assert from 'node:assert/strict';
import { sign } from 'jsonwebtoken';
import { AppModule } from '../src/app.module';
import { configure } from '../src/main';
import { User } from '../src/user/entities/user.entity';

async function test() {
  const app = await NestFactory.create(AppModule, { logger: false });
  configure(app);
  await app.init();
  const http = app.getHttpServer();
  let count = 0;
  async function check(name: string, fn: () => Promise<void>) {
    await fn();
    count++;
    console.log('OK ' + name);
  }
  const password = 'TestPassword123!';
  let alice: any,
    bob: any,
    admin: any,
    a = '',
    b = '',
    ad = '',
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
  const auth = (token: string) => ({ Authorization: 'Bearer ' + token });
  const todoAuth = auth;
  try {
    await check('inscription et absence de mot de passe', async () => {
      for (const name of ['alice', 'bob', 'admin']) {
        const r = await request(http)
          .post('/auth/register')
          .send({ username: name, email: name + '@example.test', password })
          .expect(201);
        assert.equal(r.body.password, undefined);
        if (name === 'alice') alice = r.body;
        if (name === 'bob') bob = r.body;
        if (name === 'admin') admin = r.body;
      }
    });
    await check('rôle admin refusé à l’inscription', async () => {
      await request(http)
        .post('/auth/register')
        .send({ username: 'evil', email: 'evil@example.test', password, role: 'admin' })
        .expect(400);
    });
    await check('doublon username et email', async () => {
      await request(http)
        .post('/auth/register')
        .send({ username: 'alice', email: 'new@example.test', password })
        .expect(409);
      await request(http)
        .post('/auth/register')
        .send({ username: 'new', email: 'alice@example.test', password })
        .expect(409);
    });
    await app.get(DataSource).getRepository(User).update(admin.id, { role: 'admin' });
    await check('login Passport JWT', async () => {
      for (const name of ['alice', 'bob', 'admin']) {
        const r = await request(http)
          .post('/auth/login')
          .send({ username: name, password })
          .expect(201);
        if (name === 'alice') a = r.body.access_token;
        if (name === 'bob') b = r.body.access_token;
        if (name === 'admin') ad = r.body.access_token;
        assert.ok(r.body.access_token);
      }
    });
    await check('mauvais mot de passe', async () => {
      await request(http)
        .post('/auth/login')
        .send({ username: 'alice', password: 'incorrect' })
        .expect(401);
    });
    await check('CV inaccessible sans connexion', async () => {
      await request(http).get('/cvs').expect(401);
    });
    await check('JWT falsifié, expiré et sans userId', async () => {
      for (const token of [
        'invalid',
        sign({ userId: alice.id }, process.env.JWT_SECRET!, { expiresIn: -1 }),
        sign({}, process.env.JWT_SECRET!),
        sign({ userId: alice.id }, 'wrong-secret'),
      ]) {
        await request(http).get('/cvs').set(auth(token)).expect(401);
        await request(http).get('/todos').set(todoAuth(token)).expect(401);
      }
    });
    await check('guard admin et création compétence', async () => {
      await request(http)
        .post('/skills')
        .set(auth(a))
        .send({ designation: 'NestJS' })
        .expect(403);
      const r = await request(http)
        .post('/skills')
        .set(auth(ad))
        .send({ designation: 'NestJS' })
        .expect(201);
      skillId = r.body.id;
    });
    await check('création CV, relations et propriétaire', async () => {
      const r = await request(http)
        .post('/cvs')
        .set(auth(a))
        .send({ ...cv, skillIds: [skillId] })
        .expect(201);
      cvId = r.body.id;
      assert.equal(r.body.user.id, alice.id);
      assert.equal(r.body.user.password, undefined);
      assert.equal(r.body.skills[0].id, skillId);
    });
    await check('DTO invalide et compétence inexistante', async () => {
      await request(http)
        .post('/cvs')
        .set(auth(a))
        .send({ ...cv, age: -1 })
        .expect(400);
      await request(http)
        .post('/cvs')
        .set(auth(a))
        .send({ ...cv, user: { id: bob.id } })
        .expect(400);
      await request(http)
        .post('/cvs')
        .set(auth(a))
        .send({ ...cv, skillIds: [9999] })
        .expect(400);
    });
    await check('liste personnelle et lecture inter utilisateurs refusée', async () => {
      const r = await request(http).get('/cvs').set(auth(b)).expect(200);
      assert.equal(r.body.length, 0);
      await request(http)
        .get('/cvs/' + cvId)
        .set(auth(b))
        .expect(403);
    });
    await check('admin lit tous les CV sans mots de passe', async () => {
      const r = await request(http).get('/cvs').set(auth(ad)).expect(200);
      assert.equal(r.body.length, 1);
      assert.ok(!JSON.stringify(r.body).includes('password'));
    });
    await check(
      'modification et suppression par non propriétaire refusées, même admin',
      async () => {
        for (const token of [b, ad]) {
          await request(http)
            .patch('/cvs/' + cvId)
            .set(auth(token))
            .send({ job: 'Autre' })
            .expect(403);
          await request(http)
            .delete('/cvs/' + cvId)
            .set(auth(token))
            .expect(403);
        }
      },
    );
    await check('modification propriétaire et relation vidée', async () => {
      const r = await request(http)
        .patch('/cvs/' + cvId)
        .set(auth(a))
        .send({ job: 'Architecte', skillIds: [] })
        .expect(200);
      assert.equal(r.body.job, 'Architecte');
      assert.equal(r.body.skills.length, 0);
    });
    await check('guard utilisateurs admin', async () => {
      await request(http).get('/users').set(auth(a)).expect(403);
      const r = await request(http).get('/users').set(auth(ad)).expect(200);
      assert.equal(r.body.length, 3);
      assert.ok(!JSON.stringify(r.body).includes('password'));
    });
    await check('rôle extensible, actualisé avec le même token', async () => {
      await request(http)
        .patch('/users/' + bob.id)
        .set(auth(ad))
        .send({ role: 'editor' })
        .expect(200);
      await request(http).get('/users').set(auth(b)).expect(403);
      await request(http)
        .patch('/users/' + bob.id)
        .set(auth(ad))
        .send({ role: 'admin' })
        .expect(200);
      await request(http).get('/users').set(auth(b)).expect(200);
      await request(http)
        .patch('/users/' + bob.id)
        .set(auth(ad))
        .send({ role: 'user' })
        .expect(200);
      await request(http).get('/users').set(auth(b)).expect(403);
    });
    await check('middleware désactivé : auth-user seul ne suffit plus', async () => {
      await request(http).get('/todos').set('auth-user', a).expect(401);
    });
    await check('CV : userId dans le body refusé', async () => {
      await request(http)
        .post('/cvs')
        .set(auth(a))
        .send({ ...cv, userId: bob.id })
        .expect(400);
    });
    await check('Todo exige un token', async () => {
      await request(http).get('/todos').expect(401);
    });
    await check('Todo persistant et propriétaire injecté', async () => {
      const r = await request(http)
        .post('/todos')
        .set(todoAuth(a))
        .send({ title: 'Réviser NestJS' })
        .expect(201);
      todoId = r.body.id;
      assert.equal(r.body.user.id, alice.id);
    });
    await check('Todo protégé contre modification et suppression tierces', async () => {
      await request(http)
        .patch('/todos/' + todoId)
        .set(todoAuth(b))
        .send({ completed: true })
        .expect(403);
      await request(http)
        .delete('/todos/' + todoId)
        .set(todoAuth(b))
        .expect(403);
    });
    await check('Todo modifié et supprimé par propriétaire', async () => {
      await request(http)
        .patch('/todos/' + todoId)
        .set(todoAuth(a))
        .send({ completed: true })
        .expect(200);
      await request(http)
        .delete('/todos/' + todoId)
        .set(todoAuth(a))
        .expect(200);
    });
    await check('suppression CV et ressource absente', async () => {
      await request(http)
        .delete('/cvs/' + cvId)
        .set(auth(a))
        .expect(200);
      await request(http)
        .get('/cvs/' + cvId)
        .set(auth(a))
        .expect(404);
    });
    await check('identifiant non numérique refusé', async () => {
      await request(http).get('/cvs/abc').set(auth(a)).expect(400);
    });
    await check('compte supprimé : ancien JWT refusé', async () => {
      await request(http)
        .delete('/users/' + bob.id)
        .set(auth(ad))
        .expect(200);
      await request(http).get('/cvs').set(auth(b)).expect(401);
    });
    console.log(`\n${count} scénarios réussis — branche auth.`);
  } finally {
    await app.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
