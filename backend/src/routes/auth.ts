import { Router } from 'express';
import { registerStudent, login, getProfile, getCoordinators } from '../controllers/authController';
import { authenticateJWT } from '../middleware/auth';

const router = Router();

router.post('/register', registerStudent);
router.post('/login', login);
router.get('/profile', authenticateJWT, getProfile);
router.get('/coordinators', authenticateJWT, getCoordinators);

export default router;
