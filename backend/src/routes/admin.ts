import { Router } from 'express';
import {
  getAnalytics,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getDepartments,
  createDepartment,
  deleteDepartment,
  getAcademicYears,
  createAcademicYear,
  deleteAcademicYear,
  getAuditLogs,
  exportReport
} from '../controllers/adminController';
import { authenticateJWT, authorizeRoles } from '../middleware/auth';

const router = Router();

// Apply auth and admin check globally to all admin routes
router.use(authenticateJWT);
router.use(authorizeRoles('ADMIN'));

router.get('/analytics', getAnalytics);

// User account management
router.get('/users', getUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Department settings
router.get('/departments', getDepartments);
router.post('/departments', createDepartment);
router.delete('/departments/:id', deleteDepartment);

// Academic year settings
router.get('/academic-years', getAcademicYears);
router.post('/academic-years', createAcademicYear);
router.delete('/academic-years/:id', deleteAcademicYear);

// System logs
router.get('/audit-logs', getAuditLogs);

// Exports
router.get('/export-report', exportReport);

export default router;
