import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('[Seed] Starting database seeding...');

  // 1. Seed Academic Years
  console.log('[Seed] Creating academic years...');
  await prisma.academicYear.upsert({
    where: { year: '2025-2026' },
    update: {},
    create: { year: '2025-2026', isActive: false }
  });
  await prisma.academicYear.upsert({
    where: { year: '2026-2027' },
    update: { isActive: true },
    create: { year: '2026-2027', isActive: true }
  });

  // 2. Seed Departments
  console.log('[Seed] Creating departments...');
  const depts = [
    { name: 'Computer Science and Engineering', code: 'CSE' },
    { name: 'Computer Science and Business Systems', code: 'CSBS' },
    { name: 'Information Technology', code: 'IT' },
    { name: 'Electronics and Communication Engineering', code: 'ECE' },
    { name: 'Electrical and Electronics Engineering', code: 'EEE' },
    { name: 'Mechanical Engineering', code: 'MECH' }
  ];

  for (const dept of depts) {
    await prisma.department.upsert({
      where: { code: dept.code },
      update: { name: dept.name },
      create: { name: dept.name, code: dept.code }
    });
  }

  // Common password hash for test accounts: "password123"
  const testPasswordHash = await bcrypt.hash('password123', 10);

  // 3. Seed Admin
  console.log('[Seed] Creating Admin account...');
  await prisma.user.upsert({
    where: { email: 'admin@smartod.edu' },
    update: {},
    create: {
      email: 'admin@smartod.edu',
      password: testPasswordHash,
      role: 'ADMIN',
      name: 'Dr. John Doe (Administrator)',
      mobile: '9876543210'
    }
  });

  // 4. Seed HOD (CSE Department)
  console.log('[Seed] Creating HOD accounts...');
  const hodUser = await prisma.user.upsert({
    where: { email: 'hod.cse@smartod.edu' },
    update: {},
    create: {
      email: 'hod.cse@smartod.edu',
      password: testPasswordHash,
      role: 'HOD',
      name: 'Dr. Ramesh Kumar',
      mobile: '9876543211',
    }
  });

  await prisma.facultyProfile.upsert({
    where: { userId: hodUser.id },
    update: {},
    create: {
      userId: hodUser.id,
      department: 'CSE',
      signatureUrl: '' // Empty by default, HOD can update
    }
  });

  const palaniappanUser = await prisma.user.upsert({
    where: { email: 'palaniappan.csbs@smartod.edu' },
    update: {},
    create: {
      email: 'palaniappan.csbs@smartod.edu',
      password: testPasswordHash,
      role: 'HOD',
      name: 'Dr. S. Palaniappan',
      mobile: '9876543220',
    }
  });

  await prisma.facultyProfile.upsert({
    where: { userId: palaniappanUser.id },
    update: {},
    create: {
      userId: palaniappanUser.id,
      department: 'CSBS',
      signatureUrl: ''
    }
  });

  // 5. Seed Coordinator (CSE Department)
  console.log('[Seed] Creating Coordinator accounts...');
  const coordUser = await prisma.user.upsert({
    where: { email: 'coordinator.cse@smartod.edu' },
    update: {},
    create: {
      email: 'coordinator.cse@smartod.edu',
      password: testPasswordHash,
      role: 'COORDINATOR',
      name: 'Mr. Suresh Gowda',
      mobile: '9876543212',
    }
  });

  await prisma.facultyProfile.upsert({
    where: { userId: coordUser.id },
    update: {},
    create: {
      userId: coordUser.id,
      department: 'CSE',
    }
  });

  const gangaUser = await prisma.user.upsert({
    where: { email: 'ganga.csbs@smartod.edu' },
    update: {},
    create: {
      email: 'ganga.csbs@smartod.edu',
      password: testPasswordHash,
      role: 'COORDINATOR',
      name: 'Dr. Mrs. Ganga',
      mobile: '9876543221',
    }
  });

  await prisma.facultyProfile.upsert({
    where: { userId: gangaUser.id },
    update: {},
    create: {
      userId: gangaUser.id,
      department: 'CSBS',
    }
  });

  // 6. Seed Students
  console.log('[Seed] Creating Student accounts...');
  // Student 1 (CSE, Year 3, Section A)
  const studentUser1 = await prisma.user.upsert({
    where: { email: 'sandhya@gmail.com' },
    update: {},
    create: {
      email: 'sandhya@gmail.com',
      password: testPasswordHash,
      role: 'STUDENT',
      name: 'Sandhya R',
      mobile: '9876543213',
    }
  });

  await prisma.studentProfile.upsert({
    where: { registerNumber: '310623104001' },
    update: {},
    create: {
      userId: studentUser1.id,
      registerNumber: '310623104001',
      department: 'CSBS',
      year: 3,
      section: 'A',
    }
  });

  // Student 2 (IT, Year 2, Section B)
  const studentUser2 = await prisma.user.upsert({
    where: { email: 'akash@gmail.com' },
    update: {},
    create: {
      email: 'akash@gmail.com',
      password: testPasswordHash,
      role: 'STUDENT',
      name: 'Akash S',
      mobile: '9876543214',
    }
  });

  await prisma.studentProfile.upsert({
    where: { registerNumber: '310624110002' },
    update: {},
    create: {
      userId: studentUser2.id,
      registerNumber: '310624110002',
      department: 'IT',
      year: 2,
      section: 'B',
    }
  });

  console.log('[Seed] Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('[Seed Error] Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
