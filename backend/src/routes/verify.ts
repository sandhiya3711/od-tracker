import { Router } from 'express';
import { verifyODLetter } from '../controllers/verifyController';

const router = Router();

// Unauthenticated public route for QR validation
router.get('/:token', verifyODLetter);

export default router;
