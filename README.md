# SmartOD – Digital On-Duty (OD) Tracker System

SmartOD is a modern, responsive web application for colleges that replaces the traditional paper-based student On-Duty approval process with a secure, role-based digital workflow.

## Project Structure

- `/backend`: Node.js + Express.js + TypeScript API server using Prisma ORM.
- `/frontend`: Next.js (latest App Router) + React + Tailwind CSS + TypeScript dashboard interface.

---

## Getting Started

### 1. Prerequisites
- **Node.js** (v18 or higher is recommended).
- **npm** (v10 or higher).

### 2. Backend Setup
1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. The dependencies are already installed. Run the database migrations and data seeding command:
   ```bash
   npm run setup
   ```
   *This automatically generates the Prisma Client, pushes the database schema into a local SQLite database (`dev.db`), and seeds default accounts for all roles.*

### 3. Frontend Setup
1. Open a new terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   *This launches the portal locally at [http://localhost:3000](http://localhost:3000).*

---

## Test Accounts (Seeded)

Use these accounts to test the entire workflow from application submission to final HOD sign-off. All test accounts share the password: `password123`

| Role | Email Address | Description |
| :--- | :--- | :--- |
| **Admin** | `admin@smartod.edu` | Management of users, departments, years, audit logs & exports. |
| **HOD** | `hod.cse@smartod.edu` | Head of CSE Department. Performs final sign-offs & PDF generation. |
| **Class Coordinator** | `coordinator.cse@smartod.edu` | Class Coordinator of CSE. Performs recommendations or returns. |
| **Student (CSE)** | `sandhya@gmail.com` | CSE Department student. Apply for OD, upload proof, view timelines. |
| **Student (IT)** | `akash@gmail.com` | IT Department student. |

---

## Database Portability: Toggling to PostgreSQL

To swap the default SQLite development database to a production-ready PostgreSQL instance:

1. Open `backend/prisma/schema.prisma` and edit the datasource block:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Open `backend/.env` and update the connection string variable:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/smartod_db?schema=public"
   ```
3. Regenerate the client and migrate:
   ```bash
   npx prisma db push
   npm run seed
   ```

---

## Application Workflows & Features

1. **Student Flow**: Log in -> Submit OD request (Event, Date, Reason, designated coordinator, upload JPG/PNG/PDF proof) -> Save draft or Submit.
2. **Coordinator Flow**: View pending requests inside the coordinator's department -> Review proof file -> Approve & Forward, Reject, or Return for correction with remarks.
3. **HOD Flow**: View coordinator-approved requests -> Review details -> Final Approve (embeds HOD digital signature and validation QR code into the document) or Reject.
4. **PDF Generator**: Compiles student info, event data, signatures, verification link, and a unique QR code into a professional letterhead PDF.
5. **QR Code Verification**: Anyone can scan the QR code printed on the OD letter. It redirects to a public verification page `/verify/[verification_token]` checking records in real-time.
6. **Admin Panel**: Add/Delete Departments and Academic Years, CRUD accounts, inspect system security audit logs, and export database tables directly to CSV/Excel format.
