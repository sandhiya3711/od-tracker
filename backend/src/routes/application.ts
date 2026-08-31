import { Router } from 'express';
import { applyOD, listApplications, getApplicationDetail, updateApplication, reviewApplication } from '../controllers/applicationController';
import { authenticateJWT } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

// Ensure upload directory exists
const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['.png', '.jpg', '.jpeg', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PNG, JPG, JPEG, and PDF documents are allowed.'));
    }
  }
});

router.post('/', authenticateJWT, upload.single('proof'), applyOD);
router.get('/', authenticateJWT, listApplications);
router.get('/:id', authenticateJWT, getApplicationDetail);
router.put('/:id', authenticateJWT, upload.single('proof'), updateApplication);
router.post('/:id/review', authenticateJWT, reviewApplication);

export default router;
