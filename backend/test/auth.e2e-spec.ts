import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { io } from 'socket.io-client';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Creates and deletes users, so point DATABASE_URL at a local database.
const databaseHost = new URL(process.env.DATABASE_URL ?? 'postgres://unset')
  .hostname;
if (!['localhost', '127.0.0.1'].includes(databaseHost)) {
  throw new Error(`Refusing to run auth tests against "${databaseHost}"`);
}

const WEB = 'http://localhost:8081';
const password = 'correct-horse-1';

describe('Authentication (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let count = 0;
  const emails: string[] = [];

  const http = () => request(app.getHttpServer());
  const newEmail = () => {
    const email = `auth-e2e-${Date.now()}-${count++}@example.com`;
    emails.push(email);
    return email;
  };
  const signUp = async (extra: Record<string, unknown> = {}) => {
    const email = newEmail();
    const response = await http()
      .post('/api/auth/sign-up/email')
      .set('Origin', WEB)
      .send({ name: 'Test', email, password, ...extra });
    return {
      response,
      email,
      id: response.body.user?.id as string,
      bearer: `Bearer ${response.headers['set-auth-token']}`,
      cookie: ((response.headers['set-cookie'] ?? []) as unknown as string[])
        .map((value) => value.split(';')[0])
        .join('; '),
    };
  };
  const connectSocket = (token?: string) =>
    new Promise<string>((resolve) => {
      const socket = io(baseUrl, {
        transports: ['websocket'],
        reconnection: false,
        forceNew: true,
        auth: token ? { token } : {},
      });
      const finish = (result: string) => {
        socket.disconnect();
        resolve(result);
      };
      socket.on('connect', () => finish('connected'));
      socket.on('connect_error', (error) => finish(error.message));
    });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.listen(0, '127.0.0.1');
    baseUrl = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { email: { in: emails } } });
    await app?.close();
  });

  it('signs up, restores the session, signs out and signs in again', async () => {
    const user = await signUp({ phone: `+1${Date.now()}` });
    expect(user.response.status).toBe(200);
    // Routes validate user IDs as UUIDs.
    await http()
      .get(`/api/users/${user.id}/profile`)
      .set('Authorization', user.bearer)
      .expect(200);

    const profile = await http()
      .get('/api/users/me/profile')
      .set('Authorization', user.bearer)
      .expect(200);
    expect(profile.body).toMatchObject({ id: user.id, email: user.email });

    await http()
      .post('/api/auth/sign-out')
      .set({ Origin: WEB, Authorization: user.bearer })
      .send({})
      .expect(200);
    await http()
      .get('/api/users/me/profile')
      .set('Authorization', user.bearer)
      .expect(401);

    await http()
      .post('/api/auth/sign-in/email')
      .set('Origin', WEB)
      .send({ email: user.email, password })
      .expect(200);
    await http()
      .post('/api/auth/sign-in/email')
      .set('Origin', WEB)
      .send({ email: user.email, password: 'wrong-password' })
      .expect(401);
  });

  it('accepts phone requests that carry a saved cookie', async () => {
    const user = await signUp();
    const phone = { 'expo-origin': 'frontend://', Cookie: user.cookie };

    await http()
      .post('/api/auth/sign-in/email')
      .set(phone)
      .send({ email: user.email, password })
      .expect(200);
    await http().post('/api/auth/sign-out').set(phone).send({}).expect(200);
  });

  it.each([
    [WEB, 200],
    ['http://192.168.0.100:8081', 200],
    ['http://192.168.7.42:8081', 200],
    ['http://192.168.evil.com:8081', 403],
    ['https://evil.example', 403],
  ])('applies one origin list to CORS and auth: %s', async (origin, status) => {
    const user = await signUp();
    const response = await http()
      .post('/api/auth/sign-in/email')
      .set('Origin', origin)
      .send({ email: user.email, password });
    expect(response.status).toBe(status);
    expect(response.headers['access-control-allow-origin']).toBe(
      status === 200 ? origin : undefined,
    );
  });

  it('still accepts bcrypt passwords from the old signup', async () => {
    const email = newEmail();
    const id = randomUUID();
    await prisma.user.create({
      data: {
        id,
        name: 'Old account',
        email,
        accounts: {
          create: {
            accountId: id,
            providerId: 'credential',
            password: await bcrypt.hash(password, 4),
          },
        },
      },
    });
    await http()
      .post('/api/auth/sign-in/email')
      .set('Origin', WEB)
      .send({ email, password })
      .expect(200);
  });

  it('rejects duplicate emails and phone numbers', async () => {
    const phone = `+2${Date.now()}`;
    const first = await signUp({ phone });
    const samePhone = await signUp({ phone });
    expect(samePhone.response.body.code).toBe('FAILED_TO_CREATE_USER');

    const sameEmail = await http()
      .post('/api/auth/sign-up/email')
      .set('Origin', WEB)
      .send({ name: 'Copy', email: first.email, password });
    expect(sameEmail.status).toBe(422);
    expect(sameEmail.body.code).toMatch(/^USER_ALREADY_EXISTS/);
  });

  it('requires a session unless the route is public', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    for (const path of [
      '/api/feed',
      `/api/levels/user/${id}`,
      `/api/user-skills/${id}`,
      `/api/acknowledgements/received/${id}`,
      `/api/acknowledgements/given/${id}`,
    ]) {
      await http().get(path).expect(401);
    }
    await http().post('/api/skills').send({ name: 'Nope' }).expect(401);
    await http().delete(`/api/user-skills/${id}/${id}`).expect(401);

    await http().get('/api').expect(200);
    await http().get('/api/skills').expect(200);
    await http().get('/api/levels').expect(200);
  });

  it('removes the routes that changed any user without a session', async () => {
    const user = await signUp();
    await http()
      .put(`/api/users/${user.id}`)
      .set('Authorization', user.bearer)
      .send({ name: 'Hacked' })
      .expect(404);
    await http()
      .post('/api/users')
      .set('Authorization', user.bearer)
      .send({ name: 'X', password })
      .expect(404);
  });

  it("does not let users change someone else's skills", async () => {
    const [owner, other] = [await signUp(), await signUp()];
    const skill = await prisma.skill.create({
      data: { name: `auth-e2e-${Date.now()}` },
    });
    try {
      const body = { userId: owner.id, skillId: skill.id };
      const path = `/api/user-skills/${owner.id}/${skill.id}`;
      const as = (user: typeof owner) => ({ Authorization: user.bearer });

      await http().post('/api/user-skills').set(as(other)).send(body).expect(403);
      await http().post('/api/user-skills').set(as(owner)).send(body).expect(201);
      await http().delete(path).set(as(other)).expect(403);
      await http().delete(path).set(as(owner)).expect(200);
    } finally {
      await prisma.skill.delete({ where: { id: skill.id } });
    }
  });

  it('limits people search per user, not per network address', async () => {
    const [busy, other] = [await signUp(), await signUp()];
    const search = (user: typeof busy) =>
      http().get('/api/discovery/people').set('Authorization', user.bearer);

    for (let i = 0; i < 30; i++) await search(busy).expect(200);
    await search(busy).expect(429);
    await search(other).expect(200);
  });

  it('rejects unsigned session tokens', async () => {
    const user = await signUp();
    await http()
      .get('/api/users/me/profile')
      .set('Authorization', `Bearer ${user.response.body.token}`)
      .expect(401);
  });

  it('takes admin rights from isAdmin, which users cannot set', async () => {
    const user = await signUp();
    const headers = { Authorization: user.bearer, Origin: WEB };
    const review = () =>
      http().post(`/api/levels/admin/users/${user.id}/level/review`).set(headers);

    await http()
      .patch('/api/users/me/profile/professional')
      .set(headers)
      .send({ role: 'Admin' })
      .expect(200);
    await review().expect(403);

    await http()
      .post('/api/auth/update-user')
      .set(headers)
      .send({ isAdmin: true, accountStatus: 'ACTIVE' });
    await signUp({ isAdmin: true });
    expect(
      await prisma.user.count({
        where: { email: { in: emails }, isAdmin: true },
      }),
    ).toBe(0);
    await review().expect(403);

    await prisma.user.update({
      where: { id: user.id },
      data: { isAdmin: true },
    });
    await review().expect(201);
  });

  it('blocks suspended accounts and unauthenticated sockets', async () => {
    const user = await signUp();
    const token = user.bearer.slice('Bearer '.length);
    expect(await connectSocket(token)).toBe('connected');
    expect(await connectSocket()).toBe('Authentication required.');

    await prisma.user.update({
      where: { id: user.id },
      data: { accountStatus: 'SUSPENDED' },
    });
    await http()
      .get('/api/users/me/profile')
      .set('Authorization', user.bearer)
      .expect(403);
    expect(await connectSocket(token)).toBe('Authentication required.');
  });
});
