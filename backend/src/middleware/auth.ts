import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'smartod-secret-key-12345!';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string; // "STUDENT", "COORDINATOR", "HOD", "ADMIN"
    name: string;
    profileId?: string; // StudentProfile ID or FacultyProfile ID
    department?: string; // Student or Faculty Department
  };
}

export async function authenticateJWT(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Access denied. No token provided.' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: string;
      email: string;
      role: string;
      name: string;
    };

    // Load extra profile details if necessary for RBAC check
    let profileId: string | undefined;
    let department: string | undefined;

    if (decoded.role === 'STUDENT') {
      const student = await prisma.studentProfile.findUnique({
        where: { userId: decoded.id },
      });
      if (student) {
        profileId = student.id;
        department = student.department;
      }
    } else if (decoded.role === 'COORDINATOR' || decoded.role === 'HOD') {
      const faculty = await prisma.facultyProfile.findUnique({
        where: { userId: decoded.id },
      });
      if (faculty) {
        profileId = faculty.id;
        department = faculty.department;
      }
    }

    req.user = {
      ...decoded,
      profileId,
      department,
    };

    next();
  } catch (error) {
    res.status(403).json({ error: 'Invalid or expired token.' });
    return;
  }
}

export function authorizeRoles(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: `Access denied. Role '${req.user.role}' is not authorized for this resource.`,
      });
      return;
    }

    next();
  };
}
