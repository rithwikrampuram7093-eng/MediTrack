const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Department = require('../models/Department');
const User = require('../models/User');
const { escapeRegex, parsePagination } = require('../utils/query');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s().-]{7,24}$/;
const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
const TIME_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const isValidId = (id) => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);

function doctorReadScope(req) {
  if (req.user.role === 'patient') return { isActive: true };
  if (req.user.role === 'doctor') {
    return {
      $or: [
        { userId: req.user._id },
        { userId: { $exists: false }, email: req.user.email },
      ],
    };
  }
  return {};
}

function parseString(body, field, { required = false, max = 120 } = {}) {
  const value = body[field];
  if (value === undefined && !required) return { value: undefined };
  if (typeof value !== 'string') return { error: `${field} must be a string.` };

  const normalized = value.trim();
  if (!normalized && required) return { error: `${field} is required.` };
  if (normalized.length > max) {
    return { error: `${field} must be ${max} characters or fewer.` };
  }
  return { value: normalized };
}

function parseDoctorInput(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be an object.' };
  }

  const result = {};
  const requiredFields = [
    'name',
    'email',
    'specialization',
    'experience',
    'department',
    'consultationFee',
    'phone',
  ];

  for (const field of requiredFields) {
    const required = !partial;
    if (partial && body[field] === undefined) continue;

    if (field === 'experience' || field === 'consultationFee') {
      const rawValue = body[field];
      if (
        typeof rawValue === 'boolean' ||
        rawValue === null ||
        (typeof rawValue !== 'number' && typeof rawValue !== 'string') ||
        (typeof rawValue === 'string' && !rawValue.trim())
      ) {
        return { error: `${field} must be a valid number.` };
      }
      const value = Number(rawValue);
      const maximum = field === 'experience' ? 80 : 1000000;
      if (!Number.isFinite(value) || value < 0 || value > maximum) {
        return {
          error: `${field} must be between 0 and ${maximum}.`,
        };
      }
      if (field === 'experience' && !Number.isInteger(value)) {
        return { error: 'experience must be a whole number.' };
      }
      result[field] = value;
      continue;
    }

    if (field === 'department') {
      const departmentId = body[field];
      if (
        typeof departmentId !== 'string' ||
        !isValidId(departmentId) ||
        !mongoose.Types.ObjectId.isValid(departmentId)
      ) {
        return { error: 'A valid department is required.' };
      }
      result.department = departmentId;
      continue;
    }

    const parsed = parseString(body, field, {
      required,
      max: field === 'email' ? 254 : field === 'phone' ? 24 : 100,
    });
    if (parsed.error) return parsed;
    if (parsed.value !== undefined) result[field] = parsed.value;

    if (field === 'email' && result.email) {
      result.email = result.email.toLowerCase();
      if (!EMAIL_REGEX.test(result.email)) {
        return { error: 'Please provide a valid email address.' };
      }
    }
    if (field === 'phone' && result.phone && !PHONE_REGEX.test(result.phone)) {
      return { error: 'Please provide a valid phone number.' };
    }
  }

  if (body.qualifications !== undefined || !partial) {
    const qualifications = body.qualifications === undefined ? [] : body.qualifications;
    if (
      !Array.isArray(qualifications) ||
      qualifications.length > 20 ||
      qualifications.some(
        (item) =>
          typeof item !== 'string' ||
          !item.trim() ||
          item.trim().length > 120
      )
    ) {
      return { error: 'Provide up to 20 non-empty qualifications (120 characters each).' };
    }
    result.qualifications = qualifications.map((item) => item.trim());
  }

  if (body.availability !== undefined || !partial) {
    const availability = body.availability === undefined ? [] : body.availability;
    if (!Array.isArray(availability) || availability.length > 21) {
      return { error: 'Availability must be a list of up to 21 time ranges.' };
    }
    const normalized = [];
    for (const slot of availability) {
      if (!slot || typeof slot !== 'object' || Array.isArray(slot)) {
        return { error: 'Each availability entry must include a day and time range.' };
      }
      const { day, startTime, endTime } = slot;
      if (
        !DAYS.includes(day) ||
        typeof startTime !== 'string' ||
        typeof endTime !== 'string' ||
        !TIME_REGEX.test(startTime) ||
        !TIME_REGEX.test(endTime) ||
        startTime >= endTime
      ) {
        return { error: 'Availability entries must use valid days and increasing 24-hour times.' };
      }
      if (
        normalized.some(
          (existing) =>
            existing.day === day &&
            existing.startTime < endTime &&
            startTime < existing.endTime
        )
      ) {
        return { error: 'Availability time ranges cannot overlap on the same day.' };
      }
      normalized.push({ day, startTime, endTime });
    }
    result.availability = normalized;
  }

  return { value: result };
}

async function validateDepartment(departmentId) {
  return Boolean(await Department.exists({ _id: departmentId }));
}

const getDoctors = async (req, res) => {
  try {
    const pagination = parsePagination(req.query);
    if (!pagination) {
      return res.status(400).json({ message: 'Page and limit must be positive integers; limit cannot exceed 100.' });
    }

    const clauses = [];
    const scope = doctorReadScope(req);
    if (Object.keys(scope).length) clauses.push(scope);

    if (req.query.search !== undefined) {
      if (typeof req.query.search !== 'string' || req.query.search.length > 100) {
        return res.status(400).json({ message: 'Search must be 100 characters or fewer.' });
      }
      const search = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      clauses.push({ $or: [{ name: search }, { email: search }, { specialization: search }] });
    }

    if (req.query.specialization !== undefined) {
      if (
        typeof req.query.specialization !== 'string' ||
        req.query.specialization.length > 100
      ) {
        return res.status(400).json({ message: 'Specialization filter is invalid.' });
      }
      clauses.push({
        specialization: new RegExp(escapeRegex(req.query.specialization.trim()), 'i'),
      });
    }

    if (req.query.department !== undefined) {
      if (!isValidId(req.query.department)) {
        return res.status(400).json({ message: 'Department ID is invalid.' });
      }
      clauses.push({ department: req.query.department });
    }

    if (req.user.role !== 'patient' && req.query.active !== undefined) {
      if (!['true', 'false'].includes(req.query.active)) {
        return res.status(400).json({ message: 'Active filter must be true or false.' });
      }
      clauses.push({ isActive: req.query.active === 'true' });
    }

    const filter = clauses.length ? { $and: clauses } : {};
    const [doctors, count] = await Promise.all([
      Doctor.find(filter)
        .populate('department', 'name')
        .sort({ name: 1, _id: 1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      Doctor.countDocuments(filter),
    ]);

    return res.status(200).json({
      count,
      doctors,
      page: pagination.page,
      limit: pagination.limit,
      pages: Math.ceil(count / pagination.limit),
    });
  } catch (error) {
    console.error('Get doctors error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch doctors.' });
  }
};

const getDoctorById = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Doctor ID is invalid.' });
  }

  try {
    const clauses = [{ _id: req.params.id }];
    const scope = doctorReadScope(req);
    if (Object.keys(scope).length) clauses.push(scope);
    const doctor = await Doctor.findOne({ $and: clauses }).populate('department', 'name');
    if (!doctor) return res.status(404).json({ message: 'Doctor not found.' });
    return res.status(200).json({ doctor });
  } catch (error) {
    console.error('Get doctor error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch doctor.' });
  }
};

const createDoctor = async (req, res) => {
  const parsed = parseDoctorInput(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  try {
    if (!(await validateDepartment(parsed.value.department))) {
      return res.status(400).json({ message: 'Selected department does not exist.' });
    }

    const existingUser = await User.findOne({ email: parsed.value.email });
    if (existingUser && existingUser.role !== 'doctor') {
      return res.status(409).json({
        message: 'A non-doctor account already uses this email address.',
      });
    }

    const doctor = await Doctor.create({
      ...parsed.value,
      ...(existingUser ? { userId: existingUser._id } : {}),
    });
    return res.status(201).json({ message: 'Doctor created successfully.', doctor });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A doctor with that email already exists.' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Create doctor error:', error.message);
    return res.status(500).json({ message: 'Failed to create doctor.' });
  }
};

const updateDoctor = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Doctor ID is invalid.' });
  }
  const parsed = parseDoctorInput(req.body, true);
  if (parsed.error) return res.status(400).json({ message: parsed.error });
  if (Object.keys(parsed.value).length === 0) {
    return res.status(400).json({ message: 'Provide at least one valid doctor field to update.' });
  }

  try {
    if (
      parsed.value.department &&
      !(await validateDepartment(parsed.value.department))
    ) {
      return res.status(400).json({ message: 'Selected department does not exist.' });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found.' });

    if (parsed.value.email && parsed.value.email !== doctor.email) {
      const existingUser = await User.findOne({ email: parsed.value.email });
      if (
        existingUser &&
        existingUser.role !== 'doctor' &&
        String(existingUser._id) !== String(doctor.userId)
      ) {
        return res.status(409).json({
          message: 'A non-doctor account already uses this email address.',
        });
      }
      if (
        existingUser &&
        doctor.userId &&
        String(existingUser._id) !== String(doctor.userId)
      ) {
        return res.status(409).json({
          message: 'Email is already linked to a different doctor account.',
        });
      }
      if (existingUser && !doctor.userId) doctor.userId = existingUser._id;
    }

    Object.assign(doctor, parsed.value);
    await doctor.save();
    return res.status(200).json({ message: 'Doctor updated successfully.', doctor });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A doctor with that email already exists.' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Update doctor error:', error.message);
    return res.status(500).json({ message: 'Failed to update doctor.' });
  }
};

const updateDoctorStatus = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Doctor ID is invalid.' });
  }
  if (!req.body || typeof req.body.isActive !== 'boolean') {
    return res.status(400).json({ message: 'isActive must be a boolean.' });
  }

  try {
    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { isActive: req.body.isActive },
      { returnDocument: 'after', runValidators: true }
    ).populate('department', 'name');
    if (!doctor) return res.status(404).json({ message: 'Doctor not found.' });
    return res.status(200).json({
      message: `Doctor ${req.body.isActive ? 'activated' : 'deactivated'} successfully.`,
      doctor,
    });
  } catch (error) {
    console.error('Update doctor status error:', error.message);
    return res.status(500).json({ message: 'Failed to update doctor status.' });
  }
};

module.exports = {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  updateDoctorStatus,
};
