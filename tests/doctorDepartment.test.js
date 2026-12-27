process.env.JWT_SECRET = 'meditrack-doctor-test-secret';

jest.mock('../config/db', () => jest.fn());
jest.mock('../models/User', () => ({
  findById: jest.fn(),
  findOne: jest.fn(),
}));
jest.mock('../models/Doctor', () => ({
  aggregate: jest.fn(),
  countDocuments: jest.fn(),
  create: jest.fn(),
  exists: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndDelete: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findOne: jest.fn(),
}));
jest.mock('../models/Department', () => ({
  countDocuments: jest.fn(),
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndDelete: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  exists: jest.fn(),
}));

const jwt = require('jsonwebtoken');
const request = require('supertest');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Department = require('../models/Department');
const app = require('../server');

const IDS = {
  admin: '64b000000000000000000001',
  doctorUser: '64b000000000000000000002',
  patient: '64b000000000000000000003',
  receptionist: '64b000000000000000000004',
  department: '65b000000000000000000001',
  secondDepartment: '65b000000000000000000002',
  doctor: '66b000000000000000000001',
};

const users = [];
const doctors = [];
const departments = [];

function makeQuery(resolveValue) {
  let skip = 0;
  let limit = Infinity;
  const query = {
    populate: jest.fn(() => query),
    sort: jest.fn(() => query),
    skip: jest.fn((value) => {
      skip = value;
      return query;
    }),
    limit: jest.fn((value) => {
      limit = value;
      return query;
    }),
    then(resolve, reject) {
      return Promise.resolve()
        .then(resolveValue)
        .then((value) => (Array.isArray(value) ? value.slice(skip, skip + limit) : value))
        .then(resolve, reject);
    },
  };
  return query;
}

function matches(record, filter = {}) {
  if (filter.$and && !filter.$and.every((clause) => matches(record, clause))) return false;
  if (filter.$or && !filter.$or.some((clause) => matches(record, clause))) return false;

  return Object.entries(filter).every(([key, condition]) => {
    if (key === '$and' || key === '$or') return true;
    const actual = record[key];
    if (condition && typeof condition === 'object' && !(condition instanceof RegExp)) {
      if (condition.$in) {
        return condition.$in.some((value) => String(value) === String(actual));
      }
      if (condition.$exists !== undefined) {
        return (actual !== undefined) === condition.$exists;
      }
    }
    if (condition instanceof RegExp) return condition.test(String(actual || ''));
    if (condition !== null && typeof condition === 'object') return false;
    return String(actual) === String(condition);
  });
}

function signedToken(role) {
  const user = users.find((item) => item.role === role);
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

function authorized(role) {
  const token = `Bearer ${signedToken(role)}`;
  return {
    get(path) {
      return request(app).get(path).set('Authorization', token);
    },
    post(path) {
      return request(app).post(path).set('Authorization', token);
    },
    patch(path) {
      return request(app).patch(path).set('Authorization', token);
    },
    delete(path) {
      return request(app).delete(path).set('Authorization', token);
    },
  };
}

const validDoctor = (overrides = {}) => ({
  name: 'Dr. Mira Shah',
  email: 'mira@example.com',
  specialization: 'Cardiology',
  qualifications: ['MBBS', 'MD'],
  experience: 12,
  department: IDS.department,
  consultationFee: 700,
  phone: '+91 98765 43210',
  availability: [
    { day: 'Monday', startTime: '09:00', endTime: '13:00' },
    { day: 'Wednesday', startTime: '14:00', endTime: '17:00' },
  ],
  ...overrides,
});

function makeDepartment(id, name, description = '') {
  return {
    _id: id,
    name,
    description,
    toObject() {
      return { _id: this._id, name: this.name, description: this.description };
    },
  };
}

function makeDoctor(data) {
  return {
    _id: data._id || `66b00000000000000000${String(doctors.length + 1).padStart(4, '0')}`,
    isActive: true,
    qualifications: [],
    availability: [],
    ...data,
    async save() {
      return this;
    },
  };
}

beforeEach(() => {
  users.splice(0, users.length,
    { _id: IDS.admin, name: 'Admin', email: 'admin@example.com', role: 'admin' },
    { _id: IDS.doctorUser, name: 'Doctor', email: 'mira@example.com', role: 'doctor' },
    { _id: IDS.patient, name: 'Patient', email: 'patient@example.com', role: 'patient' },
    { _id: IDS.receptionist, name: 'Receptionist', email: 'frontdesk@example.com', role: 'receptionist' }
  );
  departments.splice(0, departments.length, makeDepartment(IDS.department, 'Cardiology'));
  doctors.splice(0, doctors.length, makeDoctor({
    ...validDoctor(),
    _id: IDS.doctor,
    userId: IDS.doctorUser,
  }));
  jest.clearAllMocks();

  User.findById.mockImplementation((id) => ({
    select: jest.fn().mockResolvedValue(
      users.find((user) => String(user._id) === String(id)) || null
    ),
  }));
  User.findOne.mockImplementation(async ({ email }) =>
    users.find((user) => user.email === email) || null
  );

  Department.find.mockImplementation((filter) =>
    makeQuery(() => departments.filter((department) => matches(department, filter)))
  );
  Department.countDocuments.mockImplementation(async (filter) =>
    departments.filter((department) => matches(department, filter)).length
  );
  Department.findById.mockImplementation(async (id) =>
    departments.find((department) => String(department._id) === String(id)) || null
  );
  Department.exists.mockImplementation(async ({ _id }) =>
    departments.some((department) => String(department._id) === String(_id))
  );
  Department.create.mockImplementation(async (data) => {
    const department = makeDepartment(
      `65b00000000000000000${String(departments.length + 1).padStart(4, '0')}`,
      data.name,
      data.description
    );
    departments.push(department);
    return department;
  });
  Department.findByIdAndUpdate.mockImplementation(async (id, updates) => {
    const department = departments.find((item) => String(item._id) === String(id));
    if (department) Object.assign(department, updates);
    return department || null;
  });
  Department.findByIdAndDelete.mockImplementation(async (id) => {
    const index = departments.findIndex((item) => String(item._id) === String(id));
    return index < 0 ? null : departments.splice(index, 1)[0];
  });

  Doctor.find.mockImplementation((filter) =>
    makeQuery(() => doctors.filter((doctor) => matches(doctor, filter)))
  );
  Doctor.findOne.mockImplementation((filter) =>
    makeQuery(() => doctors.find((doctor) => matches(doctor, filter)) || null)
  );
  Doctor.findById.mockImplementation(async (id) =>
    doctors.find((doctor) => String(doctor._id) === String(id)) || null
  );
  Doctor.countDocuments.mockImplementation(async (filter) =>
    doctors.filter((doctor) => matches(doctor, filter)).length
  );
  Doctor.exists.mockImplementation(async (filter) =>
    doctors.some((doctor) => matches(doctor, filter)) ? { _id: doctors[0]._id } : null
  );
  Doctor.aggregate.mockImplementation(async ([matchStage]) => {
    const counts = new Map();
    doctors.filter((doctor) => matches(doctor, matchStage.$match)).forEach((doctor) => {
      const key = String(doctor.department);
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(counts, ([id, count]) => ({ _id: id, count }));
  });
  Doctor.create.mockImplementation(async (data) => {
    const doctor = makeDoctor({
      ...data,
      _id: `66b00000000000000000${String(doctors.length + 1).padStart(4, '0')}`,
    });
    doctors.push(doctor);
    return doctor;
  });
  Doctor.findByIdAndUpdate.mockImplementation((id, updates) =>
    makeQuery(() => {
      const doctor = doctors.find((item) => String(item._id) === String(id));
      if (doctor) Object.assign(doctor, updates);
      return doctor || null;
    })
  );
});

describe('doctor API', () => {
  test('allows receptionist to list doctors and limits patient results to active doctors', async () => {
    const receptionistList = await authorized('receptionist').get('/api/doctors');
    const patientList = await authorized('patient').get('/api/doctors?active=false');

    expect(receptionistList.status).toBe(200);
    expect(receptionistList.body.doctors).toHaveLength(1);
    expect(patientList.status).toBe(200);
    expect(patientList.body.doctors.every((doctor) => doctor.isActive)).toBe(true);
    expect(Doctor.find).toHaveBeenLastCalledWith(
      expect.objectContaining({
        $and: expect.arrayContaining([expect.objectContaining({ isActive: true })]),
      })
    );
  });

  test('restricts doctors to their own profile and hides another profile', async () => {
    const ownProfile = await authorized('doctor').get(`/api/doctors/${IDS.doctor}`);
    const otherProfile = await authorized('doctor').get(
      '/api/doctors/66b000000000000000000099'
    );

    expect(ownProfile.status).toBe(200);
    expect(otherProfile.status).toBe(404);
  });

  test('allows only admins to create/update/deactivate doctors', async () => {
    const receptionistCreate = await authorized('receptionist')
      .post('/api/doctors')
      .send(validDoctor());
    const doctorUpdate = await authorized('doctor')
      .patch(`/api/doctors/${IDS.doctor}`)
      .send({ specialization: 'Neurology' });
    const patientStatusChange = await authorized('patient')
      .patch(`/api/doctors/${IDS.doctor}/status`)
      .send({ isActive: false });
    const created = await authorized('admin')
      .post('/api/doctors')
      .send(validDoctor({ email: 'newdoctor@example.com', userId: IDS.admin, role: 'admin' }));
    const edited = await authorized('admin')
      .patch(`/api/doctors/${IDS.doctor}`)
      .send({ specialization: 'Internal Medicine', userId: IDS.admin });
    const deactivated = await authorized('admin')
      .patch(`/api/doctors/${IDS.doctor}/status`)
      .send({ isActive: false });
    const patientDirectory = await authorized('patient').get('/api/doctors');

    expect(receptionistCreate.status).toBe(403);
    expect(doctorUpdate.status).toBe(403);
    expect(patientStatusChange.status).toBe(403);
    expect(created.status).toBe(201);
    expect(created.body.doctor.userId).toBeUndefined();
    expect(Doctor.create).toHaveBeenCalledWith(
      expect.not.objectContaining({ userId: IDS.admin, role: 'admin' })
    );
    expect(edited.status).toBe(200);
    expect(edited.body.doctor.userId).toBe(IDS.doctorUser);
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.doctor.isActive).toBe(false);
    expect(patientDirectory.body.doctors).toHaveLength(1);
    expect(patientDirectory.body.doctors[0].email).toBe('newdoctor@example.com');
  });

  test('validates doctor fields and rejects unknown department references', async () => {
    const badExperience = await authorized('admin')
      .post('/api/doctors')
      .send(validDoctor({ experience: -1 }));
    const invalidSchedule = await authorized('admin')
      .post('/api/doctors')
      .send(validDoctor({
        availability: [
          { day: 'Monday', startTime: '09:00', endTime: '12:00' },
          { day: 'Monday', startTime: '11:00', endTime: '14:00' },
        ],
      }));
    const missingDepartment = await authorized('admin')
      .post('/api/doctors')
      .send(validDoctor({ department: '65b000000000000000000099' }));

    expect(badExperience.status).toBe(400);
    expect(invalidSchedule.status).toBe(400);
    expect(missingDepartment.status).toBe(400);
    expect(Doctor.create).not.toHaveBeenCalled();
  });

  test('links an existing doctor account and applies search and pagination', async () => {
    const linkedUserId = '64b000000000000000000005';
    users.push({
      _id: linkedUserId,
      name: 'New Doctor',
      email: 'newdoctorlogin@example.com',
      role: 'doctor',
    });
    const created = await authorized('admin')
      .post('/api/doctors')
      .send(validDoctor({
        name: 'Dr. Nikhil Rao',
        email: 'newdoctorlogin@example.com',
        specialization: 'Neurology',
      }));
    const search = await authorized('admin').get(
      '/api/doctors?search=Neurology&page=1&limit=1'
    );
    const invalidPage = await authorized('admin').get('/api/doctors?page=0');

    expect(created.status).toBe(201);
    expect(created.body.doctor.userId).toBe(linkedUserId);
    expect(search.status).toBe(200);
    expect(search.body).toMatchObject({ count: 1, page: 1, limit: 1, pages: 1 });
    expect(search.body.doctors[0].specialization).toBe('Neurology');
    expect(invalidPage.status).toBe(400);
  });
});

describe('department API', () => {
  test('allows authenticated roles to list departments and only admins to create them', async () => {
    const patientList = await authorized('patient').get('/api/departments');
    const patientCreate = await authorized('patient')
      .post('/api/departments')
      .send({ name: 'Neurology' });
    const created = await authorized('admin')
      .post('/api/departments')
      .send({ name: '  Neurology  ', description: 'Brain and nervous system care' });

    expect(patientList.status).toBe(200);
    expect(patientList.body.departments[0].doctorCount).toBe(1);
    expect(patientCreate.status).toBe(403);
    expect(created.status).toBe(201);
    expect(created.body.department.name).toBe('Neurology');
  });

  test('allows admins to update departments and rejects invalid data', async () => {
    const denied = await authorized('doctor')
      .patch(`/api/departments/${IDS.department}`)
      .send({ name: 'Heart Center' });
    const invalid = await authorized('admin')
      .patch(`/api/departments/${IDS.department}`)
      .send({ description: 123 });
    const updated = await authorized('admin')
      .patch(`/api/departments/${IDS.department}`)
      .send({ name: 'Heart Center' });

    expect(denied.status).toBe(403);
    expect(invalid.status).toBe(400);
    expect(updated.status).toBe(200);
    expect(updated.body.department.name).toBe('Heart Center');
  });

  test('prevents deleting a department that still has doctors and allows deletion when safe', async () => {
    const inUse = await authorized('admin').delete(
      `/api/departments/${IDS.department}`
    );
    doctors[0].department = IDS.secondDepartment;
    const safeDelete = await authorized('admin').delete(
      `/api/departments/${IDS.department}`
    );
    const nonAdminDelete = await authorized('receptionist').delete(
      `/api/departments/${IDS.secondDepartment}`
    );

    expect(inUse.status).toBe(409);
    expect(safeDelete.status).toBe(200);
    expect(nonAdminDelete.status).toBe(403);
  });

  test('returns paginated doctors for a department and validates IDs', async () => {
    const detail = await authorized('receptionist').get(
      `/api/departments/${IDS.department}?page=1&limit=1`
    );
    const invalidId = await authorized('admin').get('/api/departments/nope');

    expect(detail.status).toBe(200);
    expect(detail.body.doctors).toHaveLength(1);
    expect(detail.body.count).toBe(1);
    expect(invalidId.status).toBe(400);
  });
});
