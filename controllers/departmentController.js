const mongoose = require('mongoose');
const Department = require('../models/Department');
const Doctor = require('../models/Doctor');
const { escapeRegex, parsePagination } = require('../utils/query');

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

function parseDepartmentInput(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be an object.' };
  }

  const value = {};
  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      return { error: 'Department name is required.' };
    }
    value.name = body.name.trim();
    if (value.name.length > 100) {
      return { error: 'Department name must be 100 characters or fewer.' };
    }
  } else if (!partial) {
    return { error: 'Department name is required.' };
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return { error: 'Department description must be a string.' };
    }
    value.description = body.description.trim();
    if (value.description.length > 500) {
      return { error: 'Department description must be 500 characters or fewer.' };
    }
  }

  return { value };
}

const getDepartments = async (req, res) => {
  const pagination = parsePagination(req.query);
  if (!pagination) {
    return res.status(400).json({ message: 'Page and limit must be positive integers; limit cannot exceed 100.' });
  }
  if (
    req.query.search !== undefined &&
    (typeof req.query.search !== 'string' || req.query.search.length > 100)
  ) {
    return res.status(400).json({ message: 'Search must be 100 characters or fewer.' });
  }

  try {
    const filter = req.query.search
      ? { name: new RegExp(escapeRegex(req.query.search.trim()), 'i') }
      : {};
    const [departments, count] = await Promise.all([
      Department.find(filter)
        .sort({ name: 1, _id: 1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      Department.countDocuments(filter),
    ]);

    let groupedCounts = [];
    if (departments.length > 0) {
      const doctorFilter = {
        department: { $in: departments.map((department) => department._id) },
        ...doctorReadScope(req),
      };
      groupedCounts = await Doctor.aggregate([
        { $match: doctorFilter },
        { $group: { _id: '$department', count: { $sum: 1 } } },
      ]);
    }

    const departmentCounts = new Map(
      groupedCounts.map((entry) => [String(entry._id), entry.count])
    );
    const result = departments.map((department) => ({
      ...department.toObject(),
      doctorCount: departmentCounts.get(String(department._id)) || 0,
    }));

    return res.status(200).json({
      count,
      departments: result,
      page: pagination.page,
      limit: pagination.limit,
      pages: Math.ceil(count / pagination.limit),
    });
  } catch (error) {
    console.error('Get departments error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch departments.' });
  }
};

const getDepartmentById = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Department ID is invalid.' });
  }
  const pagination = parsePagination(req.query);
  if (!pagination) {
    return res.status(400).json({ message: 'Page and limit must be positive integers; limit cannot exceed 100.' });
  }

  try {
    const department = await Department.findById(req.params.id);
    if (!department) return res.status(404).json({ message: 'Department not found.' });

    const filter = {
      department: department._id,
      ...doctorReadScope(req),
    };
    const [doctors, count] = await Promise.all([
      Doctor.find(filter)
        .sort({ name: 1, _id: 1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      Doctor.countDocuments(filter),
    ]);

    return res.status(200).json({
      department,
      doctors,
      count,
      page: pagination.page,
      limit: pagination.limit,
      pages: Math.ceil(count / pagination.limit),
    });
  } catch (error) {
    console.error('Get department error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch department.' });
  }
};

const createDepartment = async (req, res) => {
  const parsed = parseDepartmentInput(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  try {
    const department = await Department.create(parsed.value);
    return res.status(201).json({
      message: 'Department created successfully.',
      department,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A department with that name already exists.' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Create department error:', error.message);
    return res.status(500).json({ message: 'Failed to create department.' });
  }
};

const updateDepartment = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Department ID is invalid.' });
  }
  const parsed = parseDepartmentInput(req.body, true);
  if (parsed.error) return res.status(400).json({ message: parsed.error });
  if (Object.keys(parsed.value).length === 0) {
    return res.status(400).json({ message: 'Provide a department name or description to update.' });
  }

  try {
    const department = await Department.findByIdAndUpdate(
      req.params.id,
      parsed.value,
      { returnDocument: 'after', runValidators: true }
    );
    if (!department) return res.status(404).json({ message: 'Department not found.' });
    return res.status(200).json({
      message: 'Department updated successfully.',
      department,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A department with that name already exists.' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Update department error:', error.message);
    return res.status(500).json({ message: 'Failed to update department.' });
  }
};

const deleteDepartment = async (req, res) => {
  if (
    !isValidId(req.params.id) ||
    !mongoose.Types.ObjectId.isValid(req.params.id)
  ) {
    return res.status(400).json({ message: 'Department ID is invalid.' });
  }

  try {
    const department = await Department.findById(req.params.id);
    if (!department) return res.status(404).json({ message: 'Department not found.' });

    if (await Doctor.exists({ department: department._id })) {
      return res.status(409).json({
        message: 'Reassign all doctor profiles, including inactive profiles, before deleting this department.',
      });
    }

    await Department.findByIdAndDelete(req.params.id);
    return res.status(200).json({
      message: 'Department deleted successfully.',
      department,
    });
  } catch (error) {
    console.error('Delete department error:', error.message);
    return res.status(500).json({ message: 'Failed to delete department.' });
  }
};

module.exports = {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
