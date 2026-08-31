import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
import { AuthenticatedRequest } from '../middleware/auth';

const prisma = new PrismaClient();

// 1. Dashboard Analytics
export async function getAnalytics(_req: AuthenticatedRequest, res: Response) {
  try {
    const totalStudents = await prisma.user.count({ where: { role: 'STUDENT' } });
    const totalFaculty = await prisma.user.count({
      where: { role: { in: ['COORDINATOR', 'HOD'] } }
    });
    const totalApplications = await prisma.oDApplication.count();
    const approvedCount = await prisma.oDApplication.count({
      where: { status: { in: ['APPROVED', 'COMPLETED'] } }
    });
    const pendingCount = await prisma.oDApplication.count({
      where: { status: { in: ['SUBMITTED', 'COORDINATOR_APPROVED'] } }
    });
    const rejectedCount = await prisma.oDApplication.count({
      where: { status: { in: ['REJECTED_BY_COORDINATOR', 'REJECTED_BY_HOD'] } }
    });

    // Department wise count
    const apps = await prisma.oDApplication.findMany({
      include: { student: true }
    });

    const departmentStats: { [key: string]: number } = {};
    apps.forEach(app => {
      const dept = app.student.department || 'Unknown';
      departmentStats[dept] = (departmentStats[dept] || 0) + 1;
    });
    const formattedDeptStats = Object.keys(departmentStats).map(dept => ({
      name: dept,
      value: departmentStats[dept]
    }));

    // Month wise count (based on start date)
    const monthStats: { [key: string]: number } = {};
    apps.forEach(app => {
      if (app.startDate) {
        const monthName = app.startDate.toLocaleString('default', { month: 'short', year: '2-digit' });
        monthStats[monthName] = (monthStats[monthName] || 0) + 1;
      }
    });
    const formattedMonthStats = Object.keys(monthStats).map(month => ({
      month,
      count: monthStats[month]
    }));

    return res.json({
      cards: {
        totalStudents,
        totalFaculty,
        totalApplications,
        approved: approvedCount,
        pending: pendingCount,
        rejected: rejectedCount,
      },
      departmentWise: formattedDeptStats,
      monthWise: formattedMonthStats,
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return res.status(500).json({ error: 'Internal server error calculating analytics.' });
  }
}

// 2. User Accounts Management (CRUD)
export async function getUsers(_req: AuthenticatedRequest, res: Response) {
  try {
    const users = await prisma.user.findMany({
      include: {
        studentProfile: true,
        facultyProfile: true
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch users.' });
  }
}

export async function createUser(req: AuthenticatedRequest, res: Response) {
  const { email, password, role, name, mobile, department, registerNumber, year, section } = req.body;

  if (!email || !password || !role || !name) {
    return res.status(400).json({ error: 'Missing required parameters.' });
  }

  try {
    const hashed = await bcrypt.hash(password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email,
          password: hashed,
          role,
          name,
          mobile
        }
      });

      if (role === 'STUDENT') {
        if (!registerNumber || !department || !year || !section) {
          throw new Error('Student fields are missing.');
        }
        await tx.studentProfile.create({
          data: {
            userId: newUser.id,
            registerNumber,
            department,
            year: parseInt(year.toString()),
            section
          }
        });
      } else if (role === 'COORDINATOR' || role === 'HOD') {
        if (!department) {
          throw new Error('Faculty department is missing.');
        }
        await tx.facultyProfile.create({
          data: {
            userId: newUser.id,
            department
          }
        });
      }

      return newUser;
    });

    return res.status(201).json(user);
  } catch (error: any) {
    console.error('Admin create user error:', error);
    return res.status(500).json({ error: error.message || 'Failed to create user.' });
  }
}

export async function updateUser(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { name, mobile, department, registerNumber, year, section, signatureUrl } = req.body;

  try {
    const existing = await prisma.user.findUnique({
      where: { id },
      include: { studentProfile: true, facultyProfile: true }
    });

    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: { name, mobile }
      });

      if (user.role === 'STUDENT' && existing.studentProfile) {
        await tx.studentProfile.update({
          where: { userId: id },
          data: {
            registerNumber: registerNumber || existing.studentProfile.registerNumber,
            department: department || existing.studentProfile.department,
            year: year !== undefined ? parseInt(year.toString()) : existing.studentProfile.year,
            section: section || existing.studentProfile.section
          }
        });
      } else if ((user.role === 'COORDINATOR' || user.role === 'HOD') && existing.facultyProfile) {
        await tx.facultyProfile.update({
          where: { userId: id },
          data: {
            department: department || existing.facultyProfile.department,
            signatureUrl: signatureUrl !== undefined ? signatureUrl : existing.facultyProfile.signatureUrl
          }
        });
      }

      return user;
    });

    return res.json(updatedUser);
  } catch (error) {
    console.error('Update user error:', error);
    return res.status(500).json({ error: 'Failed to update user.' });
  }
}

export async function deleteUser(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;

  try {
    await prisma.user.delete({ where: { id } });
    return res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete user.' });
  }
}

// 3. Departments CRUD
export async function getDepartments(_req: AuthenticatedRequest, res: Response) {
  try {
    const list = await prisma.department.findMany({ orderBy: { name: 'asc' } });
    return res.json(list);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load departments.' });
  }
}

export async function createDepartment(req: AuthenticatedRequest, res: Response) {
  const { name, code } = req.body;
  if (!name || !code) {
    return res.status(400).json({ error: 'Missing name or code.' });
  }
  try {
    const d = await prisma.department.create({ data: { name, code } });
    return res.status(201).json(d);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create department.' });
  }
}

export async function deleteDepartment(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    await prisma.department.delete({ where: { id } });
    return res.json({ message: 'Department deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete department.' });
  }
}

// 4. Academic Years CRUD
export async function getAcademicYears(_req: AuthenticatedRequest, res: Response) {
  try {
    const list = await prisma.academicYear.findMany({ orderBy: { year: 'desc' } });
    return res.json(list);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load academic years.' });
  }
}

export async function createAcademicYear(req: AuthenticatedRequest, res: Response) {
  const { year, isActive } = req.body;
  if (!year) {
    return res.status(400).json({ error: 'Missing year name.' });
  }
  try {
    if (isActive) {
      await prisma.academicYear.updateMany({ data: { isActive: false } });
    }
    const y = await prisma.academicYear.create({ data: { year, isActive } });
    return res.status(201).json(y);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create academic year.' });
  }
}

export async function deleteAcademicYear(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    await prisma.academicYear.delete({ where: { id } });
    return res.json({ message: 'Academic year deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete academic year.' });
  }
}

// 5. System Logs (Audit Log)
export async function getAuditLogs(_req: AuthenticatedRequest, res: Response) {
  try {
    const logs = await prisma.auditLog.findMany({
      include: {
        user: { select: { name: true, role: true } },
        application: { select: { eventName: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 200
    });
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load audit logs.' });
  }
}

// 6. Report Generation & Export
export async function exportReport(req: AuthenticatedRequest, res: Response) {
  const { format, department, status, startDate, endDate } = req.query;

  try {
    const where: any = {};
    if (department) {
      where.student = { department: department.toString() };
    }
    if (status) {
      where.status = status.toString();
    }
    if (startDate && endDate) {
      where.startDate = { gte: new Date(startDate.toString()) };
      where.endDate = { lte: new Date(endDate.toString()) };
    }

    const applications = await prisma.oDApplication.findMany({
      where,
      include: {
        student: {
          include: { user: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (format === 'csv') {
      let csvContent = 'ID,Student Name,Reg Number,Department,Year,Section,Event Name,Event Type,Organization,Start Date,End Date,Status,Approved At\n';
      
      applications.forEach(app => {
        const row = [
          app.id,
          `"${app.student.user.name.replace(/"/g, '""')}"`,
          app.student.registerNumber,
          app.student.department,
          app.student.year,
          app.student.section,
          `"${app.eventName.replace(/"/g, '""')}"`,
          app.eventType,
          `"${app.organization.replace(/"/g, '""')}"`,
          app.startDate.toLocaleDateString(),
          app.endDate.toLocaleDateString(),
          app.status,
          app.approvedAt ? app.approvedAt.toLocaleDateString() : 'N/A'
        ].join(',');
        csvContent += row + '\n';
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="smartod_applications_report.csv"');
      return res.status(200).send(csvContent);
    } else if (format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('OD Applications');

      worksheet.columns = [
        { header: 'Verification ID', key: 'id', width: 25 },
        { header: 'Student Name', key: 'name', width: 20 },
        { header: 'Register Number', key: 'regNo', width: 15 },
        { header: 'Department', key: 'dept', width: 15 },
        { header: 'Year', key: 'year', width: 8 },
        { header: 'Section', key: 'section', width: 8 },
        { header: 'Event Name', key: 'eventName', width: 25 },
        { header: 'Event Type', key: 'eventType', width: 15 },
        { header: 'Organization', key: 'org', width: 20 },
        { header: 'Start Date', key: 'start', width: 12 },
        { header: 'End Date', key: 'end', width: 12 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Approval Date', key: 'approvedAt', width: 15 }
      ];

      applications.forEach(app => {
        worksheet.addRow({
          id: app.id,
          name: app.student.user.name,
          regNo: app.student.registerNumber,
          dept: app.student.department,
          year: app.student.year,
          section: app.student.section,
          eventName: app.eventName,
          eventType: app.eventType,
          org: app.organization,
          start: app.startDate.toLocaleDateString(),
          end: app.endDate.toLocaleDateString(),
          status: app.status,
          approvedAt: app.approvedAt ? app.approvedAt.toLocaleDateString() : 'N/A'
        });
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="smartod_applications_report.xlsx"');
      await workbook.xlsx.write(res);
      return res.end();
    } else {
      return res.status(400).json({ error: 'Unsupported format type. Use format=csv or format=excel.' });
    }
  } catch (error) {
    console.error('Export report error:', error);
    return res.status(500).json({ error: 'Internal server error exporting reports.' });
  }
}
