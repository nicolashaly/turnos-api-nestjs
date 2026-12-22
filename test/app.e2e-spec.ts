import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

describe('Turnos API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let adminToken: string;

  const hasher = new PasswordHasher({ logN: 10 });
  const http = () => request(app.getHttpServer());
  const login = async (email: string, password: string) => {
    const res = await http()
      .post('/auth/login')
      .send({ email, password })
      .expect(200);
    return res.body.accessToken as string;
  };
  const createEmployee = async (email: string) => {
    const res = await http()
      .post('/employees')
      .auth(adminToken, { type: 'bearer' })
      .send({
        firstName: 'Ana',
        lastName: 'Diaz',
        position: 'Cashier',
        account: { email, password: 'secret123' },
      })
      .expect(201);
    return res.body.id as number;
  };
  const shift = (employeeId: number, startsAt: string, endsAt: string) =>
    http()
      .post('/shifts')
      .auth(adminToken, { type: 'bearer' })
      .send({ employeeId, startsAt, endsAt });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(hasher)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();

    prisma = app.get(PrismaService);
    await prisma.$transaction([
      prisma.shift.deleteMany(),
      prisma.employee.deleteMany(),
      prisma.user.deleteMany(),
    ]);
    await prisma.user.create({
      data: {
        email: 'admin@test.local',
        passwordHash: await hasher.hash('admin-pass'),
        role: 'ADMIN',
      },
    });
    adminToken = await login('admin@test.local', 'admin-pass');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('auth', () => {
    it('rejects a wrong password and an unknown email alike', async () => {
      const wrong = await http()
        .post('/auth/login')
        .send({ email: 'admin@test.local', password: 'nope' })
        .expect(401);
      const unknown = await http()
        .post('/auth/login')
        .send({ email: 'ghost@test.local', password: 'nope' })
        .expect(401);
      expect(wrong.body).toEqual(unknown.body);
    });

    it('requires a token', () => http().get('/employees').expect(401));

    it('returns the current user', async () => {
      const res = await http()
        .get('/auth/me')
        .auth(adminToken, { type: 'bearer' })
        .expect(200);
      expect(res.body).toMatchObject({
        email: 'admin@test.local',
        role: 'ADMIN',
      });
      expect(res.body).not.toHaveProperty('passwordHash');
    });
  });

  describe('employees', () => {
    it('validates the body', () =>
      http()
        .post('/employees')
        .auth(adminToken, { type: 'bearer' })
        .send({ firstName: '' })
        .expect(400));

    it('rejects a duplicated account email', async () => {
      await createEmployee('dup@test.local');
      await http()
        .post('/employees')
        .auth(adminToken, { type: 'bearer' })
        .send({
          firstName: 'B',
          lastName: 'C',
          position: 'D',
          account: { email: 'dup@test.local', password: 'secret123' },
        })
        .expect(409);
    });

    it('is admin only', async () => {
      await createEmployee('plain@test.local');
      const token = await login('plain@test.local', 'secret123');
      await http()
        .get('/employees')
        .auth(token, { type: 'bearer' })
        .expect(403);
    });

    it('a deactivated employee loses access', async () => {
      const id = await createEmployee('off@test.local');
      const token = await login('off@test.local', 'secret123');
      await http()
        .patch(`/employees/${id}`)
        .auth(adminToken, { type: 'bearer' })
        .send({ active: false })
        .expect(200);
      await http()
        .get('/shifts/me')
        .auth(token, { type: 'bearer' })
        .expect(401);
      await http()
        .post('/auth/login')
        .send({ email: 'off@test.local', password: 'secret123' })
        .expect(401);
    });

    it('answers 404 for a missing employee', () =>
      http()
        .patch('/employees/999999')
        .auth(adminToken, { type: 'bearer' })
        .send({ active: false })
        .expect(404));

    it('deleting an employee also removes its account', async () => {
      const id = await createEmployee('gone@test.local');
      const token = await login('gone@test.local', 'secret123');
      await http()
        .delete(`/employees/${id}`)
        .auth(adminToken, { type: 'bearer' })
        .expect(204);
      await http()
        .get('/shifts/me')
        .auth(token, { type: 'bearer' })
        .expect(401);
    });
  });

  describe('shifts', () => {
    let employeeId: number;

    beforeAll(async () => {
      employeeId = await createEmployee('worker@test.local');
    });

    it('creates a shift', () =>
      shift(employeeId, '2027-01-01T08:00:00Z', '2027-01-01T12:00:00Z').expect(
        201,
      ));

    it('rejects an overlapping shift', () =>
      shift(employeeId, '2027-01-01T11:00:00Z', '2027-01-01T13:00:00Z').expect(
        409,
      ));

    it('allows a shift that starts when the previous one ends', () =>
      shift(employeeId, '2027-01-01T12:00:00Z', '2027-01-01T14:00:00Z').expect(
        201,
      ));

    it('rejects a shift that ends before it starts', () =>
      shift(employeeId, '2027-01-01T18:00:00Z', '2027-01-01T17:00:00Z').expect(
        400,
      ));

    it('rejects an inactive employee', async () => {
      const id = await createEmployee('inactive@test.local');
      await http()
        .patch(`/employees/${id}`)
        .auth(adminToken, { type: 'bearer' })
        .send({ active: false })
        .expect(200);
      await shift(id, '2027-01-01T08:00:00Z', '2027-01-01T12:00:00Z').expect(
        409,
      );
    });

    it('books only one of two concurrent overlapping shifts', async () => {
      const results = await Promise.all([
        shift(employeeId, '2027-02-01T08:00:00Z', '2027-02-01T12:00:00Z'),
        shift(employeeId, '2027-02-01T10:00:00Z', '2027-02-01T14:00:00Z'),
      ]);
      expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
        201, 409,
      ]);
    });

    it('filters by date range', async () => {
      const res = await http()
        .get('/shifts')
        .query({
          employeeId,
          from: '2027-01-01T13:00:00Z',
          to: '2027-01-02T00:00:00Z',
        })
        .auth(adminToken, { type: 'bearer' })
        .expect(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].startsAt).toBe('2027-01-01T12:00:00.000Z');
    });

    it('lets an employee see only their own shifts', async () => {
      const otherId = await createEmployee('other@test.local');
      await shift(
        otherId,
        '2027-01-01T08:00:00Z',
        '2027-01-01T12:00:00Z',
      ).expect(201);
      const token = await login('worker@test.local', 'secret123');
      const res = await http()
        .get('/shifts/me')
        .auth(token, { type: 'bearer' })
        .expect(200);
      expect(res.body.length).toBeGreaterThan(0);
      expect(
        res.body.every(
          (s: { employeeId: number }) => s.employeeId === employeeId,
        ),
      ).toBe(true);
      await http()
        .post('/shifts')
        .auth(token, { type: 'bearer' })
        .send({
          employeeId,
          startsAt: '2027-05-01T08:00:00Z',
          endsAt: '2027-05-01T09:00:00Z',
        })
        .expect(403);
    });
  });
});
