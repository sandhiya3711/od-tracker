import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/auth';
import { sendEmail } from '../utils/emailService';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'smartod-secret-key-12345!';

export async function registerStudent(req: AuthenticatedRequest, res: Response) {
  const {
    registerNumber,
    name,
    email,
    password,
    department,
    year,
    section,
    mobile,
  } = req.body;

  // Simple input validation
  if (!registerNumber || !name || !email || !password || !department || !year || !section) {
    return res.status(400).json({ error: 'Missing required registration fields.' });
  }

  try {
    // Check if email already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    // Check if register number already exists
    const existingStudent = await prisma.studentProfile.findUnique({
      where: { registerNumber },
    });
    if (existingStudent) {
      return res.status(400).json({ error: 'Register Number already exists.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user and profile in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          role: 'STUDENT',
          name,
          mobile,
        },
      });

      const studentProfile = await tx.studentProfile.create({
        data: {
          userId: user.id,
          registerNumber,
          department,
          year: parseInt(year.toString()),
          section,
        },
      });

      return { user, studentProfile };
    });

    // Create JWT
    const token = jwt.sign(
      { id: result.user.id, email: result.user.email, role: result.user.role, name: result.user.name },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    // Create In-App Notification
    await prisma.inAppNotification.create({
      data: {
        userId: result.user.id,
        title: 'Registration Successful',
        message: `Welcome to SmartOD, ${result.user.name}! Your student account is now active.`,
      },
    });

    // Send Welcome Email
    await sendEmail({
      to: email,
      subject: 'Welcome to SmartOD Portal',
      html: `
        <h2>Welcome to SmartOD!</h2>
        <p>Dear ${name},</p>
        <p>Your student profile has been created successfully with <strong>Register Number: ${registerNumber}</strong>.</p>
        <p>You can now log in, submit On-Duty applications, and track their approvals online.</p>
        <br/>
        <p>Best Regards,<br/>SmartOD Team</p>
      `,
    });

    return res.status(201).json({
      token,
      user: {
        id: result.user.id,
        email: result.user.email,
        role: result.user.role,
        name: result.user.name,
        profileId: result.studentProfile.id,
        department: result.studentProfile.department,
        year: result.studentProfile.year,
        section: result.studentProfile.section,
        registerNumber: result.studentProfile.registerNumber,
      },
    });

  } catch (error: any) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
}

export async function login(req: AuthenticatedRequest, res: Response) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Please enter both email and password.' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        studentProfile: true,
        facultyProfile: true,
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Determine details
    const profileId = user.studentProfile?.id || user.facultyProfile?.id;
    const department = user.studentProfile?.department || user.facultyProfile?.department;

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        profileId,
        department,
        studentDetails: user.studentProfile ? {
          registerNumber: user.studentProfile.registerNumber,
          year: user.studentProfile.year,
          section: user.studentProfile.section,
        } : undefined,
      },
    });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
}

export async function getProfile(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        studentProfile: true,
        facultyProfile: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Omit password
    const { password, ...safeUser } = user;
    return res.json(safeUser);
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ error: 'Internal server error fetching profile.' });
  }
}

export async function getCoordinators(req: AuthenticatedRequest, res: Response) {
  const { department } = req.query;
  
  try {
    const coordinators = await prisma.user.findMany({
      where: {
        role: 'COORDINATOR',
        facultyProfile: {
          department: department ? department.toString() : undefined
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        facultyProfile: {
          select: {
            department: true
          }
        }
      }
    });
    return res.json(coordinators);
  } catch (error) {
    console.error('Fetch coordinators error:', error);
    return res.status(500).json({ error: 'Failed to load coordinators.' });
  }
}

