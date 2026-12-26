const mongoose = require('mongoose');
const Patient = require('../models/Patient');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OPTIONAL_STRING_FIELDS = ['gender', 'phone', 'address', 'medicalHistory'];

// Parse and validate age (must be a finite number between 0 and 150)
const parseValidAge = (value) => {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    typeof value === 'boolean' ||
    Array.isArray(value)
  ) {
    return null;
  }

  if (typeof value === 'string' && !value.trim()) {
    return null;
  }

  const numericAge = Number(value);
  if (!Number.isFinite(numericAge) || numericAge < 0 || numericAge > 150) {
    return null;
  }

  return numericAge;
};

// Create a new patient record
const createPatient = async (req, res) => {
  try {
    const body = req.body || {};
    const { patientName, age, email } = body;

    // Validate required fields
    if (typeof patientName !== 'string' || !patientName.trim()) {
      return res.status(400).json({
        message: 'Patient name is required and must be a non-empty string',
      });
    }

    if (age === undefined || age === null || age === '') {
      return res.status(400).json({
        message: 'Patient age is required',
      });
    }

    const numericAge = parseValidAge(age);
    if (numericAge === null) {
      return res.status(400).json({
        message: 'Patient age must be a valid number between 0 and 150',
      });
    }

    const patientData = {
      patientName: patientName.trim(),
      age: numericAge,
      createdBy: req.user._id,
    };

    // Validate optional email field
    if (email !== undefined) {
      if (typeof email !== 'string') {
        return res.status(400).json({
          message: 'Email must be a string',
        });
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== '' && !EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({
          message: 'Please provide a valid email address',
        });
      }

      patientData.email = normalizedEmail;
    }

    // Validate optional string fields
    for (const field of OPTIONAL_STRING_FIELDS) {
      if (body[field] !== undefined) {
        if (typeof body[field] !== 'string') {
          return res.status(400).json({
            message: `${field} must be a string`,
          });
        }
        patientData[field] = body[field].trim();
      }
    }

    const patient = await Patient.create(patientData);

    return res.status(201).json({
      message: 'Patient created successfully',
      patient,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error('Create patient error:', error.message);
    return res.status(500).json({
      message: 'Failed to create patient',
    });
  }
};

// Get all patient records
const getPatients = async (req, res) => {
  try {
    const patients = await Patient.find({ createdBy: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      count: patients.length,
      patients,
    });
  } catch (error) {
    console.error('Get patients error:', error.message);
    return res.status(500).json({
      message: 'Failed to fetch patients',
    });
  }
};

// Get a single patient record by ID
const getPatientById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid patient ID',
      });
    }

    const patient = await Patient.findOne({
      _id: id,
      createdBy: req.user._id,
    });

    if (!patient) {
      return res.status(404).json({
        message: 'Patient not found',
      });
    }

    return res.status(200).json({
      patient,
    });
  } catch (error) {
    console.error('Get patient by ID error:', error.message);
    return res.status(500).json({
      message: 'Failed to fetch patient',
    });
  }
};

// Update an existing patient record by ID
const updatePatient = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid patient ID',
      });
    }

    const allowedFields = [
      'patientName',
      'age',
      'gender',
      'phone',
      'email',
      'address',
      'medicalHistory',
    ];

    const body = req.body || {};
    const updates = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'Please provide at least one field to update',
      });
    }

    if (updates.patientName !== undefined) {
      if (typeof updates.patientName !== 'string' || !updates.patientName.trim()) {
        return res.status(400).json({
          message: 'Patient name must be a non-empty string',
        });
      }
      updates.patientName = updates.patientName.trim();
    }

    if (updates.age !== undefined) {
      const numericAge = parseValidAge(updates.age);
      if (numericAge === null) {
        return res.status(400).json({
          message: 'Patient age must be a valid number between 0 and 150',
        });
      }
      updates.age = numericAge;
    }

    if (updates.email !== undefined) {
      if (typeof updates.email !== 'string') {
        return res.status(400).json({
          message: 'Email must be a string',
        });
      }

      const normalizedEmail = updates.email.trim().toLowerCase();
      if (normalizedEmail !== '' && !EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({
          message: 'Please provide a valid email address',
        });
      }

      updates.email = normalizedEmail;
    }

    for (const field of OPTIONAL_STRING_FIELDS) {
      if (updates[field] !== undefined) {
        if (typeof updates[field] !== 'string') {
          return res.status(400).json({
            message: `${field} must be a string`,
          });
        }
        updates[field] = updates[field].trim();
      }
    }

    const patient = await Patient.findOneAndUpdate(
      { _id: id, createdBy: req.user._id },
      updates,
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!patient) {
      return res.status(404).json({
        message: 'Patient not found',
      });
    }

    return res.status(200).json({
      message: 'Patient updated successfully',
      patient,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error('Update patient error:', error.message);
    return res.status(500).json({
      message: 'Failed to update patient',
    });
  }
};

// Delete a patient record by ID
const deletePatient = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid patient ID',
      });
    }

    const patient = await Patient.findOneAndDelete({
      _id: id,
      createdBy: req.user._id,
    });

    if (!patient) {
      return res.status(404).json({
        message: 'Patient not found',
      });
    }

    return res.status(200).json({
      message: 'Patient deleted successfully',
      patient,
    });
  } catch (error) {
    console.error('Delete patient error:', error.message);
    return res.status(500).json({
      message: 'Failed to delete patient',
    });
  }
};

module.exports = {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
};
