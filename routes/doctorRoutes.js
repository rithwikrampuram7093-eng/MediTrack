const express = require('express');
const {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  updateDoctorStatus,
} = require('../controllers/doctorController');
const { authenticateUser, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();
const canViewDoctors = authorizeRoles('admin', 'doctor', 'patient', 'receptionist');

router.use(authenticateUser);
router.get('/', canViewDoctors, getDoctors);
router.post('/', authorizeRoles('admin'), createDoctor);
router.get('/:id', canViewDoctors, getDoctorById);
router.patch('/:id/status', authorizeRoles('admin'), updateDoctorStatus);
router.patch('/:id', authorizeRoles('admin'), updateDoctor);

module.exports = router;
