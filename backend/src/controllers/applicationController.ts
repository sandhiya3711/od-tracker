import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/auth';
import { sendEmail } from '../utils/emailService';
import { generateODLetter } from '../utils/pdfGenerator';


const prisma = new PrismaClient();

// Helper to check for duplicate applications
async function checkDuplicate(studentId: string, startDate: Date, endDate: Date, excludeId?: string): Promise<boolean> {
  const duplicate = await prisma.oDApplication.findFirst({
    where: {
      studentId,
      id: excludeId ? { not: excludeId } : undefined,
      status: {
        notIn: ['DRAFT', 'REJECTED_BY_COORDINATOR', 'REJECTED_BY_HOD']
      },
      OR: [
        {
          startDate: { lte: endDate },
          endDate: { gte: startDate }
        }
      ]
    }
  });
  return !!duplicate;
}

export async function applyOD(req: AuthenticatedRequest, res: Response) {
  if (!req.user || req.user.role !== 'STUDENT' || !req.user.profileId) {
    return res.status(403).json({ error: 'Only students can apply for OD.' });
  }

  const {
    eventName,
    eventType,
    organization,
    startDate,
    endDate,
    fromTime,
    toTime,
    place,
    reason,
    facultyInChargeId, // The Coordinator assigned to review
    remarks,
    status // "DRAFT" or "SUBMITTED"
  } = req.body;

  if (!eventName || !eventType || !organization || !startDate || !endDate || !fromTime || !toTime || !place || !reason) {
    return res.status(400).json({ error: 'Missing required OD details.' });
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (start > end) {
    return res.status(400).json({ error: 'Start date cannot be after end date.' });
  }

  try {
    const studentId = req.user.profileId;

    // Duplicate Prevention (Only for Submitted applications)
    if (status !== 'DRAFT') {
      const isDuplicate = await checkDuplicate(studentId, start, end);
      if (isDuplicate) {
        return res.status(400).json({
          error: 'Duplicate application detected! You already have an active OD application on these dates.'
        });
      }
    }

    // Handle Uploaded File
    let proofUrl = '';
    if (req.file) {
      proofUrl = `/uploads/${req.file.filename}`;
    }

    // Create Application
    const applicationStatus = status === 'DRAFT' ? 'DRAFT' : 'SUBMITTED';

    const application = await prisma.oDApplication.create({
      data: {
        studentId,
        eventName,
        eventType,
        organization,
        startDate: start,
        endDate: end,
        fromTime,
        toTime,
        place,
        reason,
        facultyInChargeId: facultyInChargeId || null,
        proofUrl: proofUrl || null,
        remarks,
        status: applicationStatus,
      },
      include: {
        student: {
          include: {
            user: true
          }
        }
      }
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        applicationId: application.id,
        userId: req.user.id,
        action: applicationStatus === 'DRAFT' ? 'DRAFT_SAVED' : 'SUBMITTED',
        remarks: 'OD application created',
      },
    });

    if (applicationStatus === 'SUBMITTED') {
      // Create In-App Notification for Student
      await prisma.inAppNotification.create({
        data: {
          userId: req.user.id,
          title: 'OD Application Submitted',
          message: `Your OD for '${eventName}' has been submitted and is pending Class Coordinator review.`,
        },
      });

      // Notify designated coordinator if selected
      if (facultyInChargeId) {
        await prisma.inAppNotification.create({
          data: {
            userId: facultyInChargeId,
            title: 'New OD Pending Review',
            message: `Student ${req.user.name} submitted an OD application for '${eventName}'.`,
          },
        });
      }

      // Send Email to Student
      await sendEmail({
        to: req.user.email,
        subject: `OD Application Submitted: ${eventName}`,
        html: `
          <h3>OD Application Submitted</h3>
          <p>Dear ${req.user.name},</p>
          <p>Your On-Duty (OD) application for the event <strong>${eventName}</strong> has been successfully submitted.</p>
          <p><strong>Event Dates:</strong> ${start.toLocaleDateString()} to ${end.toLocaleDateString()}</p>
          <p><strong>Status:</strong> Pending Class Coordinator Review</p>
          <br/>
          <p>You can track the progress of your application on the SmartOD portal.</p>
        `,
      });
    }

    return res.status(201).json(application);

  } catch (error) {
    console.error('Apply OD error:', error);
    return res.status(500).json({ error: 'Internal server error submitting OD.' });
  }
}

export async function listApplications(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const { search, status, department, year, date } = req.query;

  try {
    const whereClause: any = {};

    // 1. Role-Based Access Control Filtering
    if (req.user.role === 'STUDENT') {
      // Students only see their own
      whereClause.studentId = req.user.profileId;
    } else if (req.user.role === 'COORDINATOR') {
      // Coordinators only see students in their department
      whereClause.student = {
        department: req.user.department
      };
      // Coordinators should not see Student Drafts
      whereClause.status = {
        not: 'DRAFT'
      };
    } else if (req.user.role === 'HOD') {
      // HODs only see students in their department
      whereClause.student = {
        department: req.user.department
      };
      // HODs only see coordinator-approved or final statuses
      whereClause.status = {
        notIn: ['DRAFT', 'SUBMITTED', 'RETURNED', 'REJECTED_BY_COORDINATOR']
      };
    }

    // 2. Query Filters
    if (status) {
      whereClause.status = status.toString();
    }
    if (department && req.user.role === 'ADMIN') {
      whereClause.student = whereClause.student || {};
      whereClause.student.department = department.toString();
    }
    if (year) {
      whereClause.student = whereClause.student || {};
      whereClause.student.year = parseInt(year.toString());
    }
    if (date) {
      const filterDate = new Date(date.toString());
      whereClause.startDate = { lte: filterDate };
      whereClause.endDate = { gte: filterDate };
    }

    // 3. Search filter (Event Name, Reg No, Student Name)
    if (search) {
      const searchStr = search.toString();
      whereClause.OR = [
        { eventName: { contains: searchStr } },
        {
          student: {
            registerNumber: { contains: searchStr }
          }
        },
        {
          student: {
            user: {
              name: { contains: searchStr }
            }
          }
        }
      ];
    }

    const applications = await prisma.oDApplication.findMany({
      where: whereClause,
      include: {
        student: {
          include: {
            user: {
              select: { name: true, email: true, mobile: true }
            }
          }
        },
        facultyInCharge: {
          select: { name: true }
        },
        approvedByCoordinator: {
          select: { name: true }
        },
        approvedByHod: {
          select: { name: true }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return res.json(applications);

  } catch (error) {
    console.error('List applications error:', error);
    return res.status(500).json({ error: 'Internal server error loading applications.' });
  }
}

export async function getApplicationDetail(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const { id } = req.params;

  try {
    const application = await prisma.oDApplication.findUnique({
      where: { id },
      include: {
        student: {
          include: {
            user: {
              select: { name: true, email: true, mobile: true }
            }
          }
        },
        facultyInCharge: {
          select: { name: true, email: true }
        },
        approvedByCoordinator: {
          select: { name: true }
        },
        approvedByHod: {
          select: { name: true }
        },
        auditLogs: {
          include: {
            user: { select: { name: true, role: true } }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Role-based verification
    if (req.user.role === 'STUDENT' && application.studentId !== req.user.profileId) {
      return res.status(403).json({ error: 'Access denied to this application.' });
    }
    if (
      (req.user.role === 'COORDINATOR' || req.user.role === 'HOD') &&
      application.student.department !== req.user.department
    ) {
      return res.status(403).json({ error: 'Access denied to application from other department.' });
    }

    return res.json(application);
  } catch (error) {
    console.error('Get application detail error:', error);
    return res.status(500).json({ error: 'Internal server error loading application details.' });
  }
}

export async function updateApplication(req: AuthenticatedRequest, res: Response) {
  if (!req.user || req.user.role !== 'STUDENT' || !req.user.profileId) {
    return res.status(403).json({ error: 'Only students can edit their applications.' });
  }

  const { id } = req.params;
  const {
    eventName,
    eventType,
    organization,
    startDate,
    endDate,
    fromTime,
    toTime,
    place,
    reason,
    facultyInChargeId,
    remarks,
    status
  } = req.body;

  try {
    const application = await prisma.oDApplication.findUnique({
      where: { id },
      include: { student: true }
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    if (application.studentId !== req.user.profileId) {
      return res.status(403).json({ error: 'Access denied. You cannot modify this application.' });
    }

    // Can only edit if status is DRAFT or RETURNED
    if (application.status !== 'DRAFT' && application.status !== 'RETURNED') {
      return res.status(400).json({ error: 'You can only edit applications in DRAFT or RETURNED state.' });
    }

    const start = startDate ? new Date(startDate) : application.startDate;
    const end = endDate ? new Date(endDate) : application.endDate;

    if (start > end) {
      return res.status(400).json({ error: 'Start date cannot be after end date.' });
    }

    // Duplicate prevention checks if submitting
    const targetStatus = status === 'SUBMITTED' ? 'SUBMITTED' : application.status;
    if (targetStatus === 'SUBMITTED') {
      const isDuplicate = await checkDuplicate(req.user.profileId, start, end, id);
      if (isDuplicate) {
        return res.status(400).json({
          error: 'Duplicate application detected! You already have an active OD application on these dates.'
        });
      }
    }

    // File Upload
    let proofUrl = application.proofUrl;
    if (req.file) {
      proofUrl = `/uploads/${req.file.filename}`;
    }

    const updated = await prisma.oDApplication.update({
      where: { id },
      data: {
        eventName: eventName || application.eventName,
        eventType: eventType || application.eventType,
        organization: organization || application.organization,
        startDate: start,
        endDate: end,
        fromTime: fromTime || application.fromTime,
        toTime: toTime || application.toTime,
        place: place || application.place,
        reason: reason || application.reason,
        facultyInChargeId: facultyInChargeId || application.facultyInChargeId,
        proofUrl,
        remarks: remarks !== undefined ? remarks : application.remarks,
        status: targetStatus,
      }
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        applicationId: id,
        userId: req.user.id,
        action: targetStatus === 'SUBMITTED' ? 'SUBMITTED' : 'DRAFT_SAVED',
        remarks: 'OD application updated by student',
      },
    });

    if (targetStatus === 'SUBMITTED') {
      // In-App Notification
      await prisma.inAppNotification.create({
        data: {
          userId: req.user.id,
          title: 'OD Application Re-submitted',
          message: `Your OD for '${updated.eventName}' has been submitted for review.`,
        },
      });

      if (updated.facultyInChargeId) {
        await prisma.inAppNotification.create({
          data: {
            userId: updated.facultyInChargeId,
            title: 'Resubmitted OD Pending Review',
            message: `Student ${req.user.name} resubmitted an OD application for '${updated.eventName}'.`,
          },
        });
      }

      // Email
      await sendEmail({
        to: req.user.email,
        subject: `OD Application Resubmitted: ${updated.eventName}`,
        html: `
          <h3>OD Application Resubmitted</h3>
          <p>Dear ${req.user.name},</p>
          <p>Your application for <strong>${updated.eventName}</strong> has been resubmitted successfully after modifications.</p>
          <p><strong>Status:</strong> Pending Class Coordinator Review</p>
        `,
      });
    }

    return res.json(updated);

  } catch (error) {
    console.error('Update application error:', error);
    return res.status(500).json({ error: 'Internal server error updating OD application.' });
  }
}

export async function reviewApplication(req: AuthenticatedRequest, res: Response) {
  if (!req.user || (req.user.role !== 'COORDINATOR' && req.user.role !== 'HOD')) {
    return res.status(403).json({ error: 'Only faculty members (Coordinator/HOD) can review applications.' });
  }

  const { id } = req.params;
  const { action, remarks } = req.body; // action: "APPROVE", "REJECT", "RETURN"

  if (!action || !['APPROVE', 'REJECT', 'RETURN'].includes(action)) {
    return res.status(400).json({ error: 'Invalid action. Must be APPROVE, REJECT, or RETURN.' });
  }

  try {
    const application = await prisma.oDApplication.findUnique({
      where: { id },
      include: {
        student: {
          include: {
            user: true
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Department boundary check
    if (application.student.department !== req.user.department) {
      return res.status(403).json({ error: 'You can only review students within your own department.' });
    }

    let nextStatus = application.status;
    let auditAction = '';
    const studentUser = application.student.user;

    if (req.user.role === 'COORDINATOR') {
      if (application.status !== 'SUBMITTED') {
        return res.status(400).json({ error: 'Application is not in submitted state for coordinator review.' });
      }

      if (action === 'APPROVE') {
        nextStatus = 'COORDINATOR_APPROVED'; // Maps to HOD review state
        auditAction = 'APPROVED_BY_COORDINATOR';
      } else if (action === 'REJECT') {
        nextStatus = 'REJECTED_BY_COORDINATOR';
        auditAction = 'REJECTED_BY_COORDINATOR';
      } else if (action === 'RETURN') {
        nextStatus = 'RETURNED';
        auditAction = 'RETURNED';
      }
    } else if (req.user.role === 'HOD') {
      if (application.status !== 'COORDINATOR_APPROVED') {
        return res.status(400).json({ error: 'Application must be approved by the Coordinator first.' });
      }

      if (action === 'APPROVE') {
        nextStatus = 'APPROVED'; // Moves to Approved, then PDF generation marks as COMPLETED
        auditAction = 'APPROVED_BY_HOD';
      } else if (action === 'REJECT') {
        nextStatus = 'REJECTED_BY_HOD';
        auditAction = 'REJECTED_BY_HOD';
      } else if (action === 'RETURN') {
        // HOD can return directly to student too
        nextStatus = 'RETURNED';
        auditAction = 'RETURNED';
      }
    }

    // 1. Update Application fields
    const updateData: any = {
      status: nextStatus,
    };

    if (req.user.role === 'COORDINATOR') {
      updateData.coordinatorRemarks = remarks || '';
      updateData.approvedByCoordinatorId = req.user.id;
    } else {
      updateData.hodRemarks = remarks || '';
      updateData.approvedByHodId = req.user.id;
      if (action === 'APPROVE') {
        updateData.approvedAt = new Date();
      }
    }

    await prisma.oDApplication.update({
      where: { id },
      data: updateData,
    });

    // 2. Create Audit Log
    await prisma.auditLog.create({
      data: {
        applicationId: id,
        userId: req.user.id,
        action: auditAction,
        remarks: remarks || `Action ${action} executed by ${req.user.name} (${req.user.role})`,
      },
    });

    // 3. Status logic: If HOD approves, trigger PDF generation
    if (req.user.role === 'HOD' && action === 'APPROVE') {
      try {
        // Get coordinator details
        const coordUser = await prisma.user.findFirst({
          where: { id: application.approvedByCoordinatorId || '' }
        });

        // Get signature if exists (using base64 representation of HOD signature)
        const facultyProfile = await prisma.facultyProfile.findUnique({
          where: { userId: req.user.id }
        });

        const pdfUrl = await generateODLetter({
          id: application.id,
          studentName: studentUser.name,
          registerNumber: application.student.registerNumber,
          department: application.student.department,
          year: application.student.year,
          section: application.student.section,
          eventName: application.eventName,
          eventType: application.eventType,
          organization: application.organization,
          startDate: application.startDate,
          endDate: application.endDate,
          fromTime: application.fromTime,
          toTime: application.toTime,
          place: application.place,
          reason: application.reason,
          coordinatorName: coordUser?.name || 'Class Coordinator',
          hodName: req.user.name,
          verificationToken: application.verificationToken,
          signatureUrl: facultyProfile?.signatureUrl || undefined,
        });

        // Mark as completed with PDF url
        await prisma.oDApplication.update({
          where: { id },
          data: {
            pdfUrl,
            status: 'COMPLETED',
          },
        });

        // Log completion
        await prisma.auditLog.create({
          data: {
            applicationId: id,
            userId: req.user.id,
            action: 'COMPLETED',
            remarks: 'OD PDF letter generated and workflow completed.',
          },
        });

        nextStatus = 'COMPLETED'; // Update nextStatus for messaging
      } catch (pdfErr) {
        console.error('PDF Generation failed during HOD approval:', pdfErr);
        // Continue but output warning
      }
    }

    // 4. Send Notifications (In-App & Email)
    let emailSubject = '';
    let emailHtml = '';
    let notifyTitle = '';
    let notifyMsg = '';

    if (nextStatus === 'COORDINATOR_APPROVED') {
      notifyTitle = 'Coordinator Approved';
      notifyMsg = `Your application for '${application.eventName}' has been recommended by the Coordinator and sent to HOD.`;
      
      emailSubject = `Coordinator Approved: ${application.eventName}`;
      emailHtml = `
        <p>Dear ${studentUser.name},</p>
        <p>Your application for <strong>${application.eventName}</strong> has been **Approved** by your Class Coordinator (${req.user.name}) and forwarded to the Head of Department (HOD) for final approval.</p>
        <p><strong>Remarks:</strong> ${remarks || 'None'}</p>
      `;

      // Notify HOD
      const departmentHods = await prisma.user.findMany({
        where: {
          role: 'HOD',
          facultyProfile: { department: req.user.department }
        }
      });
      for (const hod of departmentHods) {
        await prisma.inAppNotification.create({
          data: {
            userId: hod.id,
            title: 'Pending Final OD Approval',
            message: `Coordinator approved OD application of student ${studentUser.name} for '${application.eventName}'.`,
          },
        });
      }
    } else if (nextStatus === 'RETURNED') {
      notifyTitle = 'OD Returned for Correction';
      notifyMsg = `Your application for '${application.eventName}' was returned with remarks: "${remarks}"`;
      
      emailSubject = `OD Action Required: Returned for Correction - ${application.eventName}`;
      emailHtml = `
        <p>Dear ${studentUser.name},</p>
        <p>Your OD application for <strong>${application.eventName}</strong> has been **Returned** for correction.</p>
        <p><strong>Comments/Remarks:</strong> ${remarks || 'Please check and resubmit.'}</p>
        <p>Log in to the portal, update the details or documents, and submit again.</p>
      `;
    } else if (nextStatus === 'REJECTED_BY_COORDINATOR' || nextStatus === 'REJECTED_BY_HOD') {
      const rejecter = nextStatus === 'REJECTED_BY_COORDINATOR' ? 'Coordinator' : 'HOD';
      notifyTitle = `OD Rejected by ${rejecter}`;
      notifyMsg = `Your application for '${application.eventName}' was rejected by the ${rejecter}.`;
      
      emailSubject = `OD Application Rejected: ${application.eventName}`;
      emailHtml = `
        <p>Dear ${studentUser.name},</p>
        <p>We regret to inform you that your application for <strong>${application.eventName}</strong> has been **Rejected** by the ${rejecter} (${req.user.name}).</p>
        <p><strong>Reason/Remarks:</strong> ${remarks || 'None provided.'}</p>
      `;
    } else if (nextStatus === 'COMPLETED') {
      notifyTitle = 'OD Fully Approved';
      notifyMsg = `Your OD for '${application.eventName}' is fully approved! You can download your official letter.`;
      
      emailSubject = `OD Fully Approved: ${application.eventName}`;
      emailHtml = `
        <h3>Congratulations!</h3>
        <p>Dear ${studentUser.name},</p>
        <p>Your On-Duty (OD) application for <strong>${application.eventName}</strong> has received final approval from the Head of Department.</p>
        <p>Your official OD letter with digital signature and verification QR has been generated.</p>
        <p>You can download it directly from your dashboard on the SmartOD portal.</p>
      `;
    }

    // Save Student In-app Notification
    await prisma.inAppNotification.create({
      data: {
        userId: studentUser.id,
        title: notifyTitle,
        message: notifyMsg,
      },
    });

    // Send Student Email
    await sendEmail({
      to: studentUser.email,
      subject: emailSubject,
      html: `
        <h3>SmartOD Approval Portal</h3>
        ${emailHtml}
        <br/>
        <p>Best Regards,<br/>SmartOD ERP</p>
      `,
    });

    return res.json({
      message: `Successfully executed action: ${action}`,
      status: nextStatus
    });

  } catch (error) {
    console.error('Review application error:', error);
    return res.status(500).json({ error: 'Internal server error during review process.' });
  }
}
