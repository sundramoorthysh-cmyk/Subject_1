import type {
  CertificateRecord,
  EmailLogRecord,
  PublicCertificateRecord,
  QuestionItem,
  SanitizedQuestion,
  StudentProfile,
  TestAttempt,
} from '../types';

export interface ServerConfig {
  approvedDomains: string[];
  emailConfigured: boolean;
  smsGatewayConfigured: boolean;
}

export async function fetchServerConfig(): Promise<ServerConfig> {
  const res = await fetch('/api/config');
  if (!res.ok) {
    return { approvedDomains: ['act.edu.in'], emailConfigured: false, smsGatewayConfigured: false };
  }
  return res.json();
}

export async function requestOtpApi(
  channel: 'email' | 'mobile',
  destination: string,
): Promise<{
  ok: boolean;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  domainApproved?: boolean;
  deliveryMode: 'email' | 'preview';
  previewCode?: string;
}> {
  const res = await fetch('/api/otp/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ channel, destination }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not send OTP.');
  return data;
}

export async function verifyOtpApi(
  channel: 'email' | 'mobile',
  destination: string,
  code: string,
): Promise<{
  ok: boolean;
  channel: 'email' | 'mobile';
  destination: string;
  verifiedAt: string;
  domainApproved?: boolean;
  verificationToken: string;
}> {
  const res = await fetch('/api/otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ channel, destination, code }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'OTP verification failed.');
  return data;
}

export async function startAssessmentSessionApi(params: {
  courseId: string;
  studentId: string;
  videoCompletionPassed: boolean;
  passingPercent?: number;
  durationMinutes?: number;
  shuffleQuestions?: boolean;
  customQuestions?: QuestionItem[];
}): Promise<{
  examSessionId: string;
  courseId: string;
  passingPercent: number;
  durationMinutes: number;
  expiresAt: string;
  questions: SanitizedQuestion[];
}> {
  const res = await fetch('/api/assessment/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...params,
      customQuestions: params.customQuestions?.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        marks: q.marks,
      })),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Unable to start examination session.');
  return data;
}

export async function submitAssessmentGradeApi(params: {
  examSessionId: string;
  courseId: string;
  courseTitle: string;
  signatoryName?: string;
  signatoryDesignation?: string;
  student: Pick<StudentProfile, 'uid' | 'name' | 'registerNumber' | 'department' | 'college' | 'email'>;
  answers: Record<string, number>;
  videoCompletionPassed: boolean;
}): Promise<{
  attempt: TestAttempt & { correctCount: number; questionCount: number; passingPercent: number };
  certificate: CertificateRecord | null;
  emailLog: EmailLogRecord | null;
}> {
  const res = await fetch('/api/assessment/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to grade examination.');
  return data;
}

export async function downloadCertificatePdfApi(cert: CertificateRecord): Promise<void> {
  const res = await fetch('/api/certificates/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      certificateId: cert.certificateId,
      studentName: cert.studentName,
      registerNumber: cert.registerNumber,
      department: cert.department,
      college: cert.college,
      courseName: cert.courseName,
      marks: cert.marks,
      percentage: cert.percentage,
      signatoryName: cert.signatoryName,
      signatoryDesignation: cert.signatoryDesignation,
      issuedAt: cert.issuedAt,
    }),
  });
  if (!res.ok) {
    throw new Error('Could not generate PDF certificate.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${cert.certificateId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function sendCertificateEmailApi(
  cert: CertificateRecord,
  recipientEmail: string,
): Promise<{ ok: boolean; status: CertificateRecord['emailStatus']; log: EmailLogRecord }> {
  const res = await fetch('/api/certificates/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      certificateId: cert.certificateId,
      studentId: cert.studentId,
      recipientEmail,
      studentName: cert.studentName,
      registerNumber: cert.registerNumber,
      college: cert.college,
      courseName: cert.courseName,
      marks: cert.marks,
      percentage: cert.percentage,
      signatoryName: cert.signatoryName,
      signatoryDesignation: cert.signatoryDesignation,
      issuedAt: cert.issuedAt,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.log) throw new Error(data.error || 'Email delivery request failed.');
  return data;
}

export async function verifyCertificateApi(
  certificateId: string,
): Promise<{ found: boolean; certificate?: PublicCertificateRecord; error?: string }> {
  const res = await fetch(`/api/certificates/verify/${encodeURIComponent(certificateId.trim())}`);
  const data = await res.json().catch(() => ({ found: false }));
  return data;
}
