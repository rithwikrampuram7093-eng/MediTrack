const express = require('express');
const {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');
const { authenticateUser, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();
const canViewDepartments = authorizeRoles('admin', 'doctor', 'patient', 'receptionist');

router.use(authenticateUser);
router.get('/', canViewDepartments, getDepartments);
router.post('/', authorizeRoles('admin'), createDepartment);
router.get('/:id', canViewDepartments, getDepartmentById);
router.patch('/:id', authorizeRoles('admin'), updateDepartment);
router.delete('/:id', authorizeRoles('admin'), deleteDepartment);

module.exports = router;
