import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function verifyODLetter(req: Request, res: Response) {
  const { token } = req.params;

  if (!token) {
    return res.status(400).json({ error: 'Verification token is required.' });
  }

  try {
    const application = await prisma.oDApplication.findFirst({
      where: {
        OR: [
          { id: token }, // Also allow verifying directly by UUID
          { verificationToken: token }
        ]
      },
      include: {
        student: {
          include: {
            user: {
              select: { name: true }
            }
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        verified: false,
        error: 'Verification failed. No matching On-Duty record found for this token.'
      });
    }

    return res.json({
      verified: true,
      verificationId: application.id,
      studentName: application.student.user.name,
      registerNumber: application.student.registerNumber,
      department: application.student.department,
      year: application.student.year,
      section: application.student.section,
      eventName: application.eventName,
      eventType: application.eventType,
      organization: application.organization,
      startDate: application.startDate,
      endDate: application.endDate,
      place: application.place,
      status: application.status,
      approvedDate: application.approvedAt,
    });

  } catch (error) {
    console.error('QR verification error:', error);
    return res.status(500).json({ error: 'Internal server error verifying OD letter.' });
  }
}
