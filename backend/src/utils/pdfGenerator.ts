import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';

interface PDFGeneratorParams {
  id: string;
  studentName: string;
  registerNumber: string;
  department: string;
  year: number;
  section: string;
  eventName: string;
  eventType: string;
  organization: string;
  startDate: Date;
  endDate: Date;
  fromTime: string;
  toTime: string;
  place: string;
  reason: string;
  coordinatorName: string;
  hodName: string;
  verificationToken: string;
  signatureUrl?: string; // Optional custom signature image path/base64
}

export async function generateODLetter(params: PDFGeneratorParams): Promise<string> {
  return new Promise(async (resolve, reject) => {
    try {
      // Ensure target folders exist
      const uploadDir = process.env.UPLOAD_DIR || './uploads';
      const pdfDir = path.join(uploadDir, 'pdfs');
      if (!fs.existsSync(pdfDir)) {
        fs.mkdirSync(pdfDir, { recursive: true });
      }

      const pdfFilename = `OD_Letter_${params.id}.pdf`;
      const pdfPath = path.join(pdfDir, pdfFilename);
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const writeStream = fs.createWriteStream(pdfPath);

      doc.pipe(writeStream);

      // Colors
      const primaryColor = '#1e3a8a'; // Dark Blue
      const textColor = '#1f2937'; // Slate

      // --- Header with Logo ---
      const collegeLogoPath = path.join(process.cwd(), 'public', 'assets', 'college-logo.png');
      
      if (fs.existsSync(collegeLogoPath)) {
        doc.image(collegeLogoPath, 50, 45, { width: 60 });
        doc.x = 125;
      } else {
        doc.x = 50;
      }

      // College Title Banner
      doc.font('Helvetica-Bold').fontSize(16).fillColor(primaryColor).text('EASWARI ENGINEERING COLLEGE', doc.x, 45);
      doc.fontSize(10).fillColor(textColor).text('An Autonomous Institution | Affiliated to Anna University');
      doc.text('Bharathi Salai, Ramapuram, Chennai - 600089');
      const deptNames: { [key: string]: string } = {
        'CSE': 'COMPUTER SCIENCE AND ENGINEERING',
        'CSBS': 'COMPUTER SCIENCE AND BUSINESS SYSTEMS',
        'IT': 'INFORMATION TECHNOLOGY',
        'ECE': 'ELECTRONICS AND COMMUNICATION ENGINEERING',
        'EEE': 'ELECTRICAL AND ELECTRONICS ENGINEERING',
        'MECH': 'MECHANICAL ENGINEERING'
      };
      const deptFullName = deptNames[params.department.toUpperCase()] || params.department.toUpperCase();
      doc.text(`DEPARTMENT OF ${deptFullName}`);
      doc.moveDown(1.5);

      // Divider Line
      doc.strokeColor(primaryColor).lineWidth(2).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown(1.5);

      // --- Title ---
      doc.font('Helvetica-Bold').fontSize(14).fillColor(primaryColor).text('ON-DUTY APPROVAL LETTER', { align: 'center' });
      doc.fontSize(10).fillColor(textColor).text(`Verification ID: ${params.id}`, { align: 'center' });
      doc.moveDown(1.5);

      // --- Student Info Block ---
      doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(11).text('STUDENT INFORMATION');
      doc.strokeColor('#d1d5db').lineWidth(0.5).moveTo(50, doc.y + 2).lineTo(545, doc.y + 2).stroke();
      doc.moveDown(0.8);

      const yStartInfo = doc.y;
      doc.font('Helvetica-Bold').fillColor(textColor).text('Name:', 50, yStartInfo);
      doc.font('Helvetica').text(params.studentName, 150, yStartInfo);

      doc.font('Helvetica-Bold').text('Reg No:', 320, yStartInfo);
      doc.font('Helvetica').text(params.registerNumber, 420, yStartInfo);

      doc.font('Helvetica-Bold').text('Department:', 50, yStartInfo + 18);
      doc.font('Helvetica').text(params.department, 150, yStartInfo + 18);

      doc.font('Helvetica-Bold').text('Year / Section:', 320, yStartInfo + 18);
      doc.font('Helvetica').text(`${params.year} / ${params.section}`, 420, yStartInfo + 18);
      doc.moveDown(2);

      // --- Event Info Block ---
      doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(11).text('EVENT DETAILS');
      doc.strokeColor('#d1d5db').lineWidth(0.5).moveTo(50, doc.y + 2).lineTo(545, doc.y + 2).stroke();
      doc.moveDown(0.8);

      const yStartEvent = doc.y;
      doc.font('Helvetica-Bold').fillColor(textColor).text('Event Name:', 50, yStartEvent);
      doc.font('Helvetica').text(params.eventName, 150, yStartEvent);

      doc.font('Helvetica-Bold').text('Event Type:', 320, yStartEvent);
      doc.font('Helvetica').text(params.eventType, 420, yStartEvent);

      doc.font('Helvetica-Bold').text('Organizer:', 50, yStartEvent + 18);
      doc.font('Helvetica').text(params.organization, 150, yStartEvent + 18);

      doc.font('Helvetica-Bold').text('Location/Place:', 320, yStartEvent + 18);
      doc.font('Helvetica').text(params.place, 420, yStartEvent + 18);

      const dateStr = `${params.startDate.toLocaleDateString()} to ${params.endDate.toLocaleDateString()}`;
      doc.font('Helvetica-Bold').text('Duration:', 50, yStartEvent + 36);
      doc.font('Helvetica').text(dateStr, 150, yStartEvent + 36);

      const timeStr = `${params.fromTime} to ${params.toTime}`;
      doc.font('Helvetica-Bold').text('Timing:', 320, yStartEvent + 36);
      doc.font('Helvetica').text(timeStr, 420, yStartEvent + 36);

      doc.font('Helvetica-Bold').text('Reason for OD:', 50, yStartEvent + 54);
      doc.font('Helvetica').text(params.reason, 150, yStartEvent + 54, { width: 390 });
      doc.moveDown(2.5);

      // --- Verification Statement & QR Code ---
      doc.fillColor(primaryColor).font('Helvetica-Bold').fontSize(11).text('VERIFICATION & COMPLIANCE');
      doc.strokeColor('#d1d5db').lineWidth(0.5).moveTo(50, doc.y + 2).lineTo(545, doc.y + 2).stroke();
      doc.moveDown(0.8);

      const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
      const verifyUrl = `${clientUrl}/verify/${params.verificationToken}`;
      const qrBuffer = await QRCode.toBuffer(verifyUrl, { width: 80, margin: 1 });

      const yStartQR = doc.y;
      doc.image(qrBuffer, 50, yStartQR, { width: 75 });

      doc.fillColor(textColor).font('Helvetica').fontSize(9);
      doc.text(
        'This document is digitally approved and verified. Scanning the QR code or visiting the portal link validates this record in real-time. Unauthorized replication or falsification is a punishable offense under college guidelines.',
        140,
        yStartQR + 10,
        { width: 400 }
      );
      doc.font('Helvetica-Bold').fillColor(primaryColor).text(`Verification Link: ${verifyUrl}`, 140, yStartQR + 45);
      doc.moveDown(3);

      // --- Signatures Block ---
      const yStartSig = doc.y + 25;
      
      // Coordinator Column
      doc.fillColor(textColor).font('Helvetica-Bold').fontSize(10).text('Recommended by:', 50, yStartSig);
      doc.font('Helvetica-Oblique').text('(Approved Online)', 50, yStartSig + 15);
      doc.font('Helvetica-Bold').text(`Mr./Ms. ${params.coordinatorName}`, 50, yStartSig + 35);
      doc.font('Helvetica').text('Class Coordinator', 50, yStartSig + 48);

      // HOD Column
      doc.fillColor(textColor).font('Helvetica-Bold').fontSize(10).text('Approved by:', 350, yStartSig);
      
      // Draw Signature if exists
      const auraLogoPath = path.join(process.cwd(), 'public', 'assets', 'event-logo.png');
      if (params.signatureUrl && params.signatureUrl.startsWith('data:image')) {
        try {
          const base64Data = params.signatureUrl.replace(/^data:image\/\w+;base64,/, '');
          const buffer = Buffer.from(base64Data, 'base64');
          doc.image(buffer, 350, yStartSig + 12, { height: 25 });
        } catch (e) {
          doc.font('Helvetica-Oblique').text('(Digitally Signed)', 350, yStartSig + 15);
        }
      } else if (fs.existsSync(auraLogoPath)) {
        // Draw HOD Stamp/AURA Badge if custom signature is empty
        doc.font('Helvetica-Oblique').text('(Digitally Approved)', 350, yStartSig + 15);
      } else {
        doc.font('Helvetica-Oblique').text('(Digitally Approved)', 350, yStartSig + 15);
      }

      doc.font('Helvetica-Bold').text(`Dr. ${params.hodName}`, 350, yStartSig + 35);
      doc.font('Helvetica').text('Head of Department (HOD)', 350, yStartSig + 48);

      // Footer
      doc.fontSize(8).fillColor('#9ca3af').text('Generated automatically by SmartOD Portal. Document has legal validity within Easwari Campus.', 50, 750, { align: 'center' });

      doc.end();

      writeStream.on('finish', () => {
        resolve(`/uploads/pdfs/${pdfFilename}`);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });

    } catch (error) {
      reject(error);
    }
  });
}
