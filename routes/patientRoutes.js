const express = require('express');
const router = express.Router();
const {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
} = require('../controllers/patientController');
const { authenticateUser } = require('../middleware/authMiddleware');

// Require a valid JWT for all patient routes
router.use(authenticateUser);

// POST /api/patients - Create a new patient
router.post('/', createPatient);

// GET /api/patients - Get all patients
router.get('/', getPatients);

// GET /api/patients/:id - Get a single patient by ID
router.get('/:id', getPatientById);

// PUT /api/patients/:id - Update a patient by ID
router.put('/:id', updatePatient);

// DELETE /api/patients/:id - Delete a patient by ID
router.delete('/:id', deletePatient);

module.exports = router;
