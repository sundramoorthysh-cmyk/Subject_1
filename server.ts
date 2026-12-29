import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { SERVER_COURSES, SERVER_QUESTIONS } from './server/courseData.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

// Ephemeral CSPRNG HMAC key when SESSION_SECRET isn't configured in environment
const SIGNING_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'AGNI Academy <onboarding@resend.dev>';
const APPROVED_DOMAINS = (process.env.APPROVED_DOMAINS || 'act.edu.in')
  .split(',')
  .map((d) => d.trim().toLowerCase().replace(/^@/, ''))
  .filter(Boolean);

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds

interface OtpEntry {
  hash: string;
  salt: string;
  channel: 'email' | 'mobile';
  destination: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

interface ExamSession {
  id: string;
  courseId: string;
  studentId: string;
  questionIds: string[];
  customQuestions?: {
    id: string;
    prompt: string;
    options: string[];
    correctOptionIndex: number;
    marks: number;
  }[];
  passingPercent: number;
  expiresAt: number;
}

interface RegistryCertificate {
  certificateId: string;
  studentId: string;
  studentName: string;
  registerNumber: string;
  department: string;
  college: string;
  courseId: string;
  courseName: string;
  marks: number;
  totalMarks: number;
  percentage: number;
  status: 'issued' | 'revoked';
  emailStatus: 'sent' | 'pending' | 'failed' | 'queued_no_key';
  signatoryName: string;
  signatoryDesignation: string;
  verificationSignature: string;
  issuedAt: string;
}

interface EmailLogEntry {
  id: string;
  certificateId: string;
  studentId: string;
  recipientEmail: string;
  subject: string;
  status: 'sent' | 'pending' | 'failed' | 'queued_no_key';
  provider: string;
  messageId?: string;
  error?: string;
  createdAt: string;
}

const otpStore = new Map<string, OtpEntry>();
const examSessions = new Map<string, ExamSession>();
const certificateRegistry = new Map<string, RegistryCertificate>();
const emailAuditLogs: EmailLogEntry[] = [];
let certCounter = 1;

function hmacSha256(value: string, salt = ''): string {
  return crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(`${salt}:${value}`)
    .digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function createSignedToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function nextCertificateId(): string {
  const year = new Date().getFullYear();
  const seq = String(certCounter++).padStart(5, '0');
  return `AGNI-${year}-${seq}`;
}

function getBaseUrl(req: express.Request): string {
  if (process.env.APP_URL && /^https?:\/\//i.test(process.env.APP_URL)) {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${String(proto).split(',')[0].trim()}://${String(host).split(',')[0].trim()}`;
}

function isApprovedInstitutionalEmail(email: string): boolean {
  const lower = email.toLowerCase();
  const atIdx = lower.lastIndexOf('@');
  if (atIdx < 0) return false;
  const domain = lower.slice(atIdx + 1);
  return APPROVED_DOMAINS.includes(domain);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function generateCertificatePdfBytes(cert: RegistryCertificate, verifyUrl: string): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // A4 Landscape
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const navy = rgb(0.059, 0.161, 0.259); // #0F2942
  const gold = rgb(0.604, 0.455, 0.169); // #9A742B
  const slate = rgb(0.2, 0.255, 0.333);
  const muted = rgb(0.4, 0.455, 0.545);
  const ivory = rgb(0.996, 0.992, 0.984);

  // Subtle parchment background
  page.drawRectangle({ x: 0, y: 0, width, height, color: ivory });

  // Outer institutional frame & inner gold rule
  page.drawRectangle({
    x: 26,
    y: 26,
    width: width - 52,
    height: height - 52,
    borderColor: navy,
    borderWidth: 2.5,
  });
  page.drawRectangle({
    x: 36,
    y: 36,
    width: width - 72,
    height: height - 72,
    borderColor: gold,
    borderWidth: 1,
  });

  // Top header band accent line
  page.drawText('AGNI ACADEMY OF ENGINEERING', {
    x: width / 2 - fontSansBold.widthOfTextAtSize('AGNI ACADEMY OF ENGINEERING', 11) / 2,
    y: height - 86,
    size: 11,
    font: fontSansBold,
    color: gold,
  });

  const heading = 'CERTIFICATE OF COURSE COMPLETION';
  page.drawText(heading, {
    x: width / 2 - fontBold.widthOfTextAtSize(heading, 28) / 2,
    y: height - 128,
    size: 28,
    font: fontBold,
    color: navy,
  });

  // Divider rule
  page.drawLine({
    start: { x: 200, y: height - 146 },
    end: { x: width - 200, y: height - 146 },
    thickness: 0.75,
    color: gold,
  });

  const sub = 'This is to certify that';
  page.drawText(sub, {
    x: width / 2 - fontItalic.widthOfTextAtSize(sub, 15) / 2,
    y: height - 186,
    size: 15,
    font: fontItalic,
    color: slate,
  });

  const studentLine = cert.studentName.toUpperCase();
  const studentSize = studentLine.length > 26 ? 26 : 32;
  page.drawText(studentLine, {
    x: width / 2 - fontBold.widthOfTextAtSize(studentLine, studentSize) / 2,
    y: height - 230,
    size: studentSize,
    font: fontBold,
    color: navy,
  });

  const regLine = `Register Number: ${cert.registerNumber}  |  ${cert.college}`;
  page.drawText(regLine, {
    x: width / 2 - fontSans.widthOfTextAtSize(regLine, 11) / 2,
    y: height - 256,
    size: 11,
    font: fontSans,
    color: muted,
  });

  const body1 = 'has successfully completed all mandatory course video lectures and passed';
  page.drawText(body1, {
    x: width / 2 - fontRoman.widthOfTextAtSize(body1, 14) / 2,
    y: height - 294,
    size: 14,
    font: fontRoman,
    color: slate,
  });

  const courseTitle = cert.courseName;
  page.drawText(courseTitle, {
    x: width / 2 - fontBold.widthOfTextAtSize(courseTitle, 22) / 2,
    y: height - 328,
    size: 22,
    font: fontBold,
    color: navy,
  });

  const scoreLine = `with a verified assessment score of ${cert.percentage}% (${cert.marks}/${cert.totalMarks} marks)`;
  page.drawText(scoreLine, {
    x: width / 2 - fontRoman.widthOfTextAtSize(scoreLine, 13.5) / 2,
    y: height - 356,
    size: 13.5,
    font: fontRoman,
    color: slate,
  });

  const formattedDate = new Date(cert.issuedAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // Left metadata block (Certificate ID & Date)
  page.drawText('CERTIFICATE ID', { x: 74, y: 122, size: 8.5, font: fontSansBold, color: muted });
  page.drawText(cert.certificateId, { x: 74, y: 104, size: 12, font: fontMono, color: navy });

  page.drawText('DATE OF ISSUE', { x: 74, y: 82, size: 8.5, font: fontSansBold, color: muted });
  page.drawText(formattedDate, { x: 74, y: 65, size: 11, font: fontSans, color: slate });

  // Center QR code verification block
  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    type: 'png',
    width: 180,
    margin: 1,
    color: { dark: '#0F2942', light: '#FFFFFF' },
  });
  const qrImage = await pdfDoc.embedPng(qrBuffer);
  page.drawImage(qrImage, {
    x: width / 2 - 44,
    y: 66,
    width: 88,
    height: 88,
  });
  const qrLabel = 'Scan to verify authenticity';
  page.drawText(qrLabel, {
    x: width / 2 - fontSans.widthOfTextAtSize(qrLabel, 8) / 2,
    y: 54,
    size: 8,
    font: fontSans,
    color: muted,
  });

  // Right Authorized Signatory block
  page.drawLine({
    start: { x: width - 290, y: 108 },
    end: { x: width - 74, y: 108 },
    thickness: 1,
    color: navy,
  });
  page.drawText(cert.signatoryName, {
    x: width - 290,
    y: 90,
    size: 12,
    font: fontBold,
    color: navy,
  });
  page.drawText(cert.signatoryDesignation, {
    x: width - 290,
    y: 74,
    size: 9,
    font: fontSans,
    color: muted,
  });
  page.drawText('Authorized Signatory', {
    x: width - 290,
    y: 60,
    size: 8,
    font: fontSansBold,
    color: gold,
  });

  return pdfDoc.save();
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
  attachment?: { filename: string; contentBase64: string };
}): Promise<{ status: 'sent' | 'queued_no_key' | 'failed'; messageId?: string; error?: string }> {
  if (!RESEND_API_KEY) {
    return { status: 'queued_no_key', error: 'RESEND_API_KEY is not configured in environment secrets.' };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        ...(params.attachment
          ? {
              attachments: [
                {
                  filename: params.attachment.filename,
                  content: params.attachment.contentBase64,
                },
              ],
            }
          : {}),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string; error?: string };
    if (!res.ok) {
      return { status: 'failed', error: data.message || data.error || `Resend returned HTTP ${res.status}` };
    }
    return { status: 'sent', messageId: data.id };
  } catch (err) {
    return { status: 'failed', error: err instanceof Error ? err.message : 'Email delivery failed' };
  }
}

// ---------- API Routes ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'agni-academy' });
});

app.get('/api/config', (_req, res) => {
  res.json({
    approvedDomains: APPROVED_DOMAINS,
    emailConfigured: Boolean(RESEND_API_KEY),
    smsGatewayConfigured: false,
  });
});

const otpRequestSchema = z.object({
  channel: z.enum(['email', 'mobile']),
  destination: z.string().trim().min(5).max(200),
});

app.post('/api/otp/request', async (req, res) => {
  const parsed = otpRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid OTP request details.' });
    return;
  }

  const { channel, destination } = parsed.data;
  const normalized = destination.toLowerCase();

  if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (channel === 'mobile' && !/^\+?[0-9\s\-]{8,18}$/.test(destination)) {
    res.status(400).json({ error: 'Enter a valid mobile number (e.g. +919876543210).' });
    return;
  }

  const key = `${channel}:${normalized}`;
  const existing = otpStore.get(key);
  const now = Date.now();

  if (existing && now - existing.createdAt < OTP_RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.createdAt)) / 1000);
    res.status(429).json({ error: `Please wait ${waitSec}s before requesting another OTP.` });
    return;
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hmacSha256(code, salt);

  otpStore.set(key, {
    hash,
    salt,
    channel,
    destination: normalized,
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
    createdAt: now,
  });

  let deliveryMode: 'email' | 'preview' = 'preview';
  if (channel === 'email' && RESEND_API_KEY) {
    const sent = await sendResendEmail({
      to: normalized,
      subject: 'Your AGNI Academy Verification OTP',
      html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:8px;">
        <h2 style="color:#0f2942;margin-top:0;">AGNI Academy Verification</h2>
        <p style="color:#334155;">Use the one-time password below to verify your student email address. It expires in 5 minutes.</p>
        <p style="font-size:28px;font-weight:700;letter-spacing:6px;color:#0f2942;background:#f8fafc;padding:12px 16px;text-align:center;border-radius:6px;">${code}</p>
        <p style="color:#64748b;font-size:12px;">If you did not request this code, you can ignore this email.</p>
      </div>`,
    });
    if (sent.status === 'sent') {
      deliveryMode = 'email';
    }
  }

  res.json({
    ok: true,
    channel,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    resendCooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
    domainApproved: channel === 'email' ? isApprovedInstitutionalEmail(normalized) : undefined,
    deliveryMode,
    // Surfaced only when external Resend/SMS gateway isn't configured in preview environments
    previewCode: deliveryMode === 'preview' ? code : undefined,
  });
});

const otpVerifySchema = z.object({
  channel: z.enum(['email', 'mobile']),
  destination: z.string().trim().min(5).max(200),
  code: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit number.'),
});

app.post('/api/otp/verify', (req, res) => {
  const parsed = otpVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid 6-digit OTP code.' });
    return;
  }

  const { channel, destination, code } = parsed.data;
  const normalized = destination.toLowerCase();
  const key = `${channel}:${normalized}`;
  const entry = otpStore.get(key);

  if (!entry) {
    res.status(400).json({ error: 'No active OTP found. Please request a new code.' });
    return;
  }
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(key);
    res.status(400).json({ error: 'OTP has expired. Please request a new code.' });
    return;
  }
  if (entry.attempts >= OTP_MAX_ATTEMPTS) {
    otpStore.delete(key);
    res.status(429).json({ error: 'Maximum OTP attempts reached. Request a new code.' });
    return;
  }

  entry.attempts += 1;
  const candidateHash = hmacSha256(code, entry.salt);
  if (!safeEqualHex(candidateHash, entry.hash)) {
    const remaining = OTP_MAX_ATTEMPTS - entry.attempts;
    if (remaining <= 0) otpStore.delete(key);
    res.status(400).json({
      error: remaining > 0 ? `Incorrect OTP. ${remaining} attempt(s) remaining.` : 'OTP locked after too many attempts.',
      attemptsRemaining: Math.max(0, remaining),
    });
    return;
  }

  otpStore.delete(key);
  const verifiedAt = new Date().toISOString();
  const verificationToken = createSignedToken({ channel, destination: normalized, verifiedAt });
  res.json({
    ok: true,
    channel,
    destination: normalized,
    verifiedAt,
    domainApproved: channel === 'email' ? isApprovedInstitutionalEmail(normalized) : undefined,
    verificationToken,
  });
});

const examSessionSchema = z.object({
  courseId: z.string().min(1).max(128),
  studentId: z.string().min(1).max(128),
  videoCompletionPassed: z.boolean(),
  passingPercent: z.number().min(10).max(100).optional(),
  durationMinutes: z.number().min(5).max(240).optional(),
  shuffleQuestions: z.boolean().optional(),
  customQuestions: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        prompt: z.string().min(5).max(600),
        options: z.array(z.string().min(1).max(240)).length(4),
        correctOptionIndex: z.number().int().min(0).max(3),
        marks: z.number().min(1).max(100),
      }),
    )
    .optional(),
});

app.post('/api/assessment/session', (req, res) => {
  const parsed = examSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid assessment session request.' });
    return;
  }

  const { courseId, studentId, videoCompletionPassed, passingPercent, durationMinutes, shuffleQuestions, customQuestions } = parsed.data;
  if (!videoCompletionPassed) {
    res.status(403).json({
      error: 'Assessment locked. Complete all mandatory videos to meet the required threshold before starting.',
    });
    return;
  }

  const builtIn = SERVER_QUESTIONS.filter((q) => q.courseId === courseId);
  const source = customQuestions && customQuestions.length > 0 ? customQuestions : builtIn;
  if (source.length === 0) {
    res.status(404).json({ error: 'No questions are configured for this course yet.' });
    return;
  }

  const ordered = shuffleQuestions === false ? source : shuffle(source);
  const sessionId = `sess-${crypto.randomBytes(12).toString('hex')}`;
  const duration = durationMinutes ?? 15;
  const expiresAt = Date.now() + (duration + 2) * 60 * 1000;

  const session: ExamSession = {
    id: sessionId,
    courseId,
    studentId,
    questionIds: ordered.map((q) => q.id),
    customQuestions: customQuestions && customQuestions.length > 0 ? ordered : undefined,
    passingPercent: passingPercent ?? SERVER_COURSES[courseId]?.passingMarksPercent ?? 50,
    expiresAt,
  };
  examSessions.set(sessionId, session);

  // Strip answer keys before returning questions to the browser
  res.json({
    examSessionId: sessionId,
    courseId,
    passingPercent: session.passingPercent,
    durationMinutes: duration,
    expiresAt: new Date(expiresAt).toISOString(),
    questions: ordered.map((q) => ({
      id: q.id,
      courseId,
      prompt: q.prompt,
      options: q.options,
      marks: q.marks,
    })),
  });
});

const gradeSchema = z.object({
  examSessionId: z.string().min(1).max(128),
  courseId: z.string().min(1).max(128),
  courseTitle: z.string().min(2).max(140).optional(),
  signatoryName: z.string().max(120).optional(),
  signatoryDesignation: z.string().max(140).optional(),
  student: z.object({
    uid: z.string().min(1).max(128),
    name: z.string().min(2).max(120),
    registerNumber: z.string().min(2).max(40),
    department: z.string().max(80),
    college: z.string().max(160),
    email: z.string().email().max(200),
  }),
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
  videoCompletionPassed: z.boolean(),
});

app.post('/api/assessment/grade', async (req, res) => {
  const parsed = gradeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid exam submission payload.' });
    return;
  }

  const { examSessionId, courseId, courseTitle, signatoryName, signatoryDesignation, student, answers, videoCompletionPassed } =
    parsed.data;

  if (!videoCompletionPassed) {
    res.status(403).json({ error: 'Mandatory video requirement not met.' });
    return;
  }

  const session = examSessions.get(examSessionId);
  if (!session || session.courseId !== courseId || session.studentId !== student.uid) {
    res.status(400).json({ error: 'Invalid or expired examination session.' });
    return;
  }
  if (Date.now() > session.expiresAt) {
    examSessions.delete(examSessionId);
    res.status(400).json({ error: 'Examination window has expired.' });
    return;
  }

  const answerKey =
    session.customQuestions ?? SERVER_QUESTIONS.filter((q) => session.questionIds.includes(q.id));

  let score = 0;
  let totalMarks = 0;
  let correctCount = 0;
  for (const q of answerKey) {
    totalMarks += q.marks;
    if (answers[q.id] === q.correctOptionIndex) {
      score += q.marks;
      correctCount += 1;
    }
  }

  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
  const passed = percentage >= session.passingPercent;
  const submittedAt = new Date().toISOString();
  const verificationHash = hmacSha256(
    `${student.uid}|${courseId}|${score}|${totalMarks}|${submittedAt}`,
    examSessionId,
  );

  examSessions.delete(examSessionId);

  let certificate: RegistryCertificate | null = null;
  let emailLog: EmailLogEntry | null = null;

  if (passed) {
    const courseMeta = SERVER_COURSES[courseId];
    const certificateId = nextCertificateId();
    const resolvedCourseName = courseTitle || courseMeta?.title || courseId.toUpperCase();
    const resolvedSignatory = signatoryName || courseMeta?.signatoryName || 'Dr. S. Sundramoorthy';
    const resolvedDesignation =
      signatoryDesignation || courseMeta?.signatoryDesignation || 'Head of Department & Coordinator, AGNI Academy';
    const verificationSignature = hmacSha256(
      `${certificateId}|${student.registerNumber}|${resolvedCourseName}|${percentage}|${submittedAt}`,
    );

    certificate = {
      certificateId,
      studentId: student.uid,
      studentName: student.name,
      registerNumber: student.registerNumber,
      department: student.department,
      college: student.college,
      courseId,
      courseName: resolvedCourseName,
      marks: score,
      totalMarks,
      percentage,
      status: 'issued',
      emailStatus: 'pending',
      signatoryName: resolvedSignatory,
      signatoryDesignation: resolvedDesignation,
      verificationSignature,
      issuedAt: submittedAt,
    };

    const verifyUrl = `${getBaseUrl(req)}/?verify=${encodeURIComponent(certificateId)}`;
    const pdfBytes = await generateCertificatePdfBytes(certificate, verifyUrl);
    const emailResult = await sendResendEmail({
      to: student.email,
      subject: `Course Completion Certificate — ${resolvedCourseName} (${certificateId})`,
      html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:8px;">
        <h2 style="color:#0f2942;margin-top:0;">Congratulations, ${student.name}</h2>
        <p style="color:#334155;">You have successfully completed <strong>${resolvedCourseName}</strong> and passed the assessment with <strong>${percentage}%</strong>.</p>
        <p style="color:#334155;">Certificate ID: <strong>${certificateId}</strong></p>
        <p style="color:#334155;">Your PDF certificate is attached to this email. Anyone can verify it at:<br /><a href="${verifyUrl}" style="color:#0f2942;">${verifyUrl}</a></p>
      </div>`,
      attachment: {
        filename: `${certificateId}.pdf`,
        contentBase64: Buffer.from(pdfBytes).toString('base64'),
      },
    });

    certificate.emailStatus = emailResult.status;
    certificateRegistry.set(certificateId, certificate);

    emailLog = {
      id: `log-${crypto.randomBytes(6).toString('hex')}`,
      certificateId,
      studentId: student.uid,
      recipientEmail: student.email,
      subject: `Course Completion Certificate — ${resolvedCourseName}`,
      status: emailResult.status,
      provider: 'resend',
      messageId: emailResult.messageId,
      error: emailResult.error,
      createdAt: submittedAt,
    };
    emailAuditLogs.unshift(emailLog);
  }

  res.json({
    attempt: {
      id: `att-${crypto.randomBytes(8).toString('hex')}`,
      studentId: student.uid,
      studentName: student.name,
      registerNumber: student.registerNumber,
      department: student.department,
      courseId,
      courseName: courseTitle || SERVER_COURSES[courseId]?.title || courseId,
      score,
      totalMarks,
      correctCount,
      questionCount: answerKey.length,
      percentage,
      passingPercent: session.passingPercent,
      passed,
      status: passed ? 'passed' : 'failed',
      verificationHash,
      submittedAt,
    },
    certificate,
    emailLog,
  });
});

const certPdfSchema = z.object({
  certificateId: z.string().min(4).max(64).regex(/^[a-zA-Z0-9_\-]+$/),
  studentName: z.string().min(2).max(120),
  registerNumber: z.string().min(2).max(40),
  department: z.string().max(80).optional(),
  college: z.string().max(160).optional(),
  courseName: z.string().min(2).max(140),
  marks: z.number().min(0).max(1000),
  totalMarks: z.number().min(1).max(1000).optional(),
  percentage: z.number().min(0).max(100),
  signatoryName: z.string().max(120).optional(),
  signatoryDesignation: z.string().max(140).optional(),
  issuedAt: z.string().max(64),
});

app.post('/api/certificates/pdf', async (req, res) => {
  const parsed = certPdfSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid certificate payload.' });
    return;
  }

  const d = parsed.data;
  const fromRegistry = certificateRegistry.get(d.certificateId);
  const cert: RegistryCertificate = fromRegistry || {
    certificateId: d.certificateId,
    studentId: '',
    studentName: d.studentName,
    registerNumber: d.registerNumber,
    department: d.department || '',
    college: d.college || 'Agni College of Technology',
    courseId: '',
    courseName: d.courseName,
    marks: d.marks,
    totalMarks: d.totalMarks || 100,
    percentage: d.percentage,
    status: 'issued',
    emailStatus: 'pending',
    signatoryName: d.signatoryName || 'Dr. S. Sundramoorthy',
    signatoryDesignation: d.signatoryDesignation || 'Head of Department & Coordinator, AGNI Academy',
    verificationSignature: '',
    issuedAt: d.issuedAt,
  };

  const verifyUrl = `${getBaseUrl(req)}/?verify=${encodeURIComponent(cert.certificateId)}`;
  const pdfBytes = await generateCertificatePdfBytes(cert, verifyUrl);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${cert.certificateId}.pdf"`);
  res.send(Buffer.from(pdfBytes));
});

const resendCertSchema = z.object({
  certificateId: z.string().min(4).max(64).regex(/^[a-zA-Z0-9_\-]+$/),
  studentId: z.string().min(1).max(128),
  recipientEmail: z.string().email().max(200),
  studentName: z.string().min(2).max(120),
  registerNumber: z.string().min(2).max(40),
  college: z.string().max(160).optional(),
  courseName: z.string().min(2).max(140),
  marks: z.number().min(0).max(1000),
  percentage: z.number().min(0).max(100),
  signatoryName: z.string().max(120).optional(),
  signatoryDesignation: z.string().max(140).optional(),
  issuedAt: z.string().max(64),
});

app.post('/api/certificates/email', async (req, res) => {
  const parsed = resendCertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid email dispatch payload.' });
    return;
  }

  const d = parsed.data;
  const cert: RegistryCertificate = certificateRegistry.get(d.certificateId) || {
    certificateId: d.certificateId,
    studentId: d.studentId,
    studentName: d.studentName,
    registerNumber: d.registerNumber,
    department: '',
    college: d.college || 'Agni College of Technology',
    courseId: '',
    courseName: d.courseName,
    marks: d.marks,
    totalMarks: 100,
    percentage: d.percentage,
    status: 'issued',
    emailStatus: 'pending',
    signatoryName: d.signatoryName || 'Dr. S. Sundramoorthy',
    signatoryDesignation: d.signatoryDesignation || 'Head of Department & Coordinator, AGNI Academy',
    verificationSignature: '',
    issuedAt: d.issuedAt,
  };

  const verifyUrl = `${getBaseUrl(req)}/?verify=${encodeURIComponent(cert.certificateId)}`;
  const pdfBytes = await generateCertificatePdfBytes(cert, verifyUrl);
  const emailResult = await sendResendEmail({
    to: d.recipientEmail,
    subject: `Course Completion Certificate — ${d.courseName} (${d.certificateId})`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:8px;">
      <h2 style="color:#0f2942;margin-top:0;">AGNI Academy Certificate Delivery</h2>
      <p style="color:#334155;">Dear ${d.studentName}, your verified PDF completion certificate for <strong>${d.courseName}</strong> (${d.percentage}%) is attached.</p>
      <p style="color:#334155;">Certificate ID: <strong>${d.certificateId}</strong></p>
      <p style="color:#334155;">Verification Link: <a href="${verifyUrl}" style="color:#0f2942;">${verifyUrl}</a></p>
    </div>`,
    attachment: {
      filename: `${d.certificateId}.pdf`,
      contentBase64: Buffer.from(pdfBytes).toString('base64'),
    },
  });

  if (certificateRegistry.has(d.certificateId)) {
    certificateRegistry.get(d.certificateId)!.emailStatus = emailResult.status;
  }

  const logEntry: EmailLogEntry = {
    id: `log-${crypto.randomBytes(6).toString('hex')}`,
    certificateId: d.certificateId,
    studentId: d.studentId,
    recipientEmail: d.recipientEmail,
    subject: `Course Completion Certificate — ${d.courseName}`,
    status: emailResult.status,
    provider: 'resend',
    messageId: emailResult.messageId,
    error: emailResult.error,
    createdAt: new Date().toISOString(),
  };
  emailAuditLogs.unshift(logEntry);

  res.json({ ok: emailResult.status === 'sent', status: emailResult.status, log: logEntry });
});

app.get('/api/certificates/verify/:certificateId', (req, res) => {
  const id = String(req.params.certificateId || '').trim();
  if (!/^[a-zA-Z0-9_\-]{4,64}$/.test(id)) {
    res.status(400).json({ found: false, error: 'Invalid certificate ID format.' });
    return;
  }

  const cert = certificateRegistry.get(id);
  if (!cert) {
    res.status(404).json({ found: false });
    return;
  }

  // Return PII-free verification payload (no email or mobile)
  res.json({
    found: true,
    certificate: {
      certificateId: cert.certificateId,
      studentName: cert.studentName,
      registerNumber: cert.registerNumber,
      courseName: cert.courseName,
      college: cert.college,
      percentage: cert.percentage,
      status: cert.status,
      signatoryName: cert.signatoryName,
      signatoryDesignation: cert.signatoryDesignation,
      issuedAt: cert.issuedAt,
    },
  });
});

// Mount Vite dev middleware in development or static dist in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`AGNI Academy server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
