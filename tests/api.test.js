process.env.JWT_SECRET = 'meditrack-test-secret';

jest.mock('../config/db', () => jest.fn());
jest.mock('../models/User', () => ({
  create: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
}));
jest.mock('../models/Patient', () => ({
  create: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  findOneAndDelete: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));

const bcrypt = require('bcryptjs');
const request = require('supertest');
const connectDB = require('../config/db');
const User = require('../models/User');
const Patient = require('../models/Patient');
const app = require('../server');
const { authRateLimiter } = require('../middleware/rateLimitMiddleware');
const connectDBCallsAfterImport = connectDB.mock.calls.length;

const userRecords = [];
const patientRecords = [];
const FIRST_USER_ID = '64b000000000000000000001';
const SECOND_USER_ID = '64b000000000000000000002';

const createUserQuery = (user) => ({
  select: jest.fn().mockResolvedValue(user),
  then: (resolve, reject) => Promise.resolve(user).then(resolve, reject),
});

const makeUser = (id, name, email, passwordHash) => ({
  _id: id,
  name,
  email,
  role: 'patient',
  password: passwordHash,
  comparePassword(password) {
    return bcrypt.compare(password, this.password);
  },
  async save() {
    if (!this.password.startsWith('$2')) {
      this.password = await bcrypt.hash(this.password, 4);
    }
    return this;
  },
});

const register = (overrides = {}) =>
  request(app).post('/api/auth/register').send({
    name: 'Test Patient',
    email: 'patient@example.com',
    password: 'valid-password',
    ...overrides,
  });

const createPatient = (token, body = {}) =>
  request(app)
    .post('/api/patients')
    .set('Authorization', `Bearer ${token}`)
    .send({
      patientName: '  Sample Patient  ',
      age: 35,
      ...body,
    });

const registerSecondUser = async () => {
  const response = await register({
    name: 'Second Patient',
    email: 'second@example.com',
  });
  return response.body.token;
};

beforeEach(() => {
  authRateLimiter.reset();
  userRecords.splice(0, userRecords.length);
  patientRecords.splice(0, patientRecords.length);
  jest.clearAllMocks();

  User.findOne.mockImplementation(({ email }) =>
    createUserQuery(userRecords.find((user) => user.email === email) || null)
  );
  User.create.mockImplementation(async ({ name, email, password }) => {
    const id = userRecords.length === 0 ? FIRST_USER_ID : SECOND_USER_ID;
    const passwordHash = await bcrypt.hash(password, 4);
    const user = makeUser(id, name, email, passwordHash);
    userRecords.push(user);
    return user;
  });
  User.findById.mockImplementation((id) => {
    const user = userRecords.find((record) => record._id === String(id));
    const safeUser = user
      ? {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          save: async function () {
            Object.assign(user, { name: this.name, email: this.email });
            return this;
          },
        }
      : null;
    return {
      select: jest.fn((fields) =>
        Promise.resolve(fields === '+password' ? user : safeUser)
      ),
    };
  });

  Patient.create.mockImplementation(async (data) => {
    const patient = {
      _id: `64b00000000000000000${String(patientRecords.length + 10).padStart(4, '0')}`,
      ...data,
      createdAt: new Date(),
    };
    patientRecords.push(patient);
    return patient;
  });
  Patient.find.mockImplementation(({ createdBy }) => ({
    sort: jest.fn(async () =>
      patientRecords.filter((patient) => patient.createdBy === createdBy)
    ),
  }));
  Patient.findOne.mockImplementation(async ({ _id, createdBy }) =>
    patientRecords.find(
      (patient) => patient._id === _id && patient.createdBy === createdBy
    ) || null
  );
  Patient.findOneAndUpdate.mockImplementation(
    async ({ _id, createdBy }, updates) => {
      const patient = patientRecords.find(
        (record) => record._id === _id && record.createdBy === createdBy
      );
      if (patient) Object.assign(patient, updates);
      return patient || null;
    }
  );
  Patient.findOneAndDelete.mockImplementation(async ({ _id, createdBy }) => {
    const index = patientRecords.findIndex(
      (record) => record._id === _id && record.createdBy === createdBy
    );
    return index === -1 ? null : patientRecords.splice(index, 1)[0];
  });
});

afterAll(() => {
  expect(connectDBCallsAfterImport).toBe(0);
});

describe('authentication API', () => {
  test('applies baseline security headers to API responses', async () => {
    const response = await request(app).get('/');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['cache-control']).toBe('no-store');
  });

  test('returns a JSON response for an unmatched route', async () => {
    const response = await request(app).get('/api/not-a-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Route not found.' });
  });

  test('validates required registration fields and password length', async () => {
    const missingFields = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test Patient' });
    const shortPassword = await register({ password: 'short' });

    expect(missingFields.status).toBe(400);
    expect(shortPassword.status).toBe(400);
    expect(User.create).not.toHaveBeenCalled();
  });

  test('registers a normalized patient account and returns a token', async () => {
    const response = await register({
      email: '  PATIENT@EXAMPLE.COM ',
      role: 'admin',
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      id: FIRST_USER_ID,
      email: 'patient@example.com',
      role: 'patient',
    });
    expect(response.body.token).toEqual(expect.any(String));
    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'patient@example.com',
        role: 'patient',
      })
    );
  });

  test('rejects duplicate registration', async () => {
    await register();
    const duplicate = await register();

    expect(duplicate.status).toBe(409);
  });

  test('validates login input and rejects incorrect credentials', async () => {
    await register();
    const missingFields = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@example.com' });
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@example.com', password: 'wrong-password' });

    expect(missingFields.status).toBe(400);
    expect(wrongPassword.status).toBe(401);
  });

  test('logs in an existing user', async () => {
    await register();
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'PATIENT@example.com', password: 'valid-password' });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.email).toBe('patient@example.com');
  });

  test('limits repeated authentication requests and returns retry guidance', async () => {
    let response;
    for (let attempt = 0; attempt < 11; attempt += 1) {
      response = await request(app).post('/api/auth/login').send({});
    }

    expect(response.status).toBe(429);
    expect(response.headers['retry-after']).toBeTruthy();
  });

  test('supports protected profile reads and updates without allowing role changes', async () => {
    const registered = await register();
    const token = registered.body.token;
    const profile = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    const updated = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Name', role: 'admin' });

    expect(profile.status).toBe(200);
    expect(profile.body.user.password).toBeUndefined();
    expect(updated.status).toBe(200);
    expect(updated.body.user).toMatchObject({
      name: 'Updated Name',
      role: 'patient',
    });
  });

  test('rejects invalid profile updates without persisting them', async () => {
    const registered = await register();
    const response = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${registered.body.token}`)
      .send({ name: '  ', email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(response.body.user).toBeUndefined();
  });

  test('changes password only after verifying the current password', async () => {
    const registered = await register();
    const token = registered.body.token;
    const wrongCurrentPassword = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'wrong-password', newPassword: 'new-password' });
    const changed = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'valid-password', newPassword: 'new-password' });
    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@example.com', password: 'valid-password' });
    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@example.com', password: 'new-password' });

    expect(wrongCurrentPassword.status).toBe(401);
    expect(changed.status).toBe(200);
    expect(oldLogin.status).toBe(401);
    expect(newLogin.status).toBe(200);
  });
});

describe('patient API', () => {
  let token;

  beforeEach(async () => {
    const response = await register();
    token = response.body.token;
  });

  test('requires a valid bearer token', async () => {
    const missingToken = await request(app).get('/api/patients');
    const invalidToken = await request(app)
      .get('/api/patients')
      .set('Authorization', 'Bearer invalid-token');

    expect(missingToken.status).toBe(401);
    expect(invalidToken.status).toBe(401);
  });

  test('validates patient name, age, and optional field types', async () => {
    const missingName = await createPatient(token, { patientName: '  ' });
    const invalidAge = await createPatient(token, { age: 151 });
    const invalidEmail = await createPatient(token, { email: 123 });

    expect(missingName.status).toBe(400);
    expect(invalidAge.status).toBe(400);
    expect(invalidEmail.status).toBe(400);
    expect(Patient.create).not.toHaveBeenCalled();
  });

  test('creates records for the authenticated owner, ignoring a supplied owner', async () => {
    const response = await createPatient(token, {
      createdBy: SECOND_USER_ID,
      email: ' PATIENT@EXAMPLE.COM ',
    });

    expect(response.status).toBe(201);
    expect(response.body.patient).toMatchObject({
      patientName: 'Sample Patient',
      age: 35,
      email: 'patient@example.com',
      createdBy: FIRST_USER_ID,
    });
  });

  test('supports patient create, list, read, update, and delete', async () => {
    const created = await createPatient(token);
    const id = created.body.patient._id;
    const listed = await request(app)
      .get('/api/patients')
      .set('Authorization', `Bearer ${token}`);
    const read = await request(app)
      .get(`/api/patients/${id}`)
      .set('Authorization', `Bearer ${token}`);
    const updated = await request(app)
      .put(`/api/patients/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ patientName: 'Updated Patient' });
    const deleted = await request(app)
      .delete(`/api/patients/${id}`)
      .set('Authorization', `Bearer ${token}`);
    const afterDelete = await request(app)
      .get(`/api/patients/${id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(created.status).toBe(201);
    expect(listed.status).toBe(200);
    expect(listed.body.count).toBe(1);
    expect(read.status).toBe(200);
    expect(updated.status).toBe(200);
    expect(updated.body.patient.patientName).toBe('Updated Patient');
    expect(deleted.status).toBe(200);
    expect(afterDelete.status).toBe(404);
  });

  test('prevents another user from listing, reading, updating, or deleting a record', async () => {
    const created = await createPatient(token);
    const id = created.body.patient._id;
    const secondUserToken = await registerSecondUser();

    const list = await request(app)
      .get('/api/patients')
      .set('Authorization', `Bearer ${secondUserToken}`);
    const read = await request(app)
      .get(`/api/patients/${id}`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    const update = await request(app)
      .put(`/api/patients/${id}`)
      .set('Authorization', `Bearer ${secondUserToken}`)
      .send({ patientName: 'Unauthorized Update' });
    const remove = await request(app)
      .delete(`/api/patients/${id}`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    const ownerRead = await request(app)
      .get(`/api/patients/${id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(list.status).toBe(200);
    expect(list.body.count).toBe(0);
    expect(read.status).toBe(404);
    expect(update.status).toBe(404);
    expect(remove.status).toBe(404);
    expect(ownerRead.status).toBe(200);
    expect(ownerRead.body.patient.patientName).toBe('Sample Patient');
  });
});
