export type UserRole = 'student' | 'admin';

export type YearLevel = 'I Year' | 'II Year' | 'III Year' | 'IV Year' | 'PG';

export interface CollegeDomain {
  id: string;
  domain: string;
  collegeName: string;
  autoApprove: boolean;
  active: boolean;
  createdAt: string;
}

export interface StudentProfile {
  uid: string;
  name: string;
  registerNumber: string;
  department: string;
  year: YearLevel;
  college: string;
  email: string;
  mobile: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  domainApproved?: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department: string;
  description: string;
  instructor: string;
  thumbnailUrl?: string;
  signatoryName?: string;
  signatoryDesignation?: string;
  videoCompletionThreshold: number;
  passingMarksPercent: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export type VideoProvider = 'youtube' | 'mp4' | 'interactive';

export interface LectureVideo {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  provider: VideoProvider;
  videoUrl?: string;
  durationSeconds: number;
  orderIndex: number;
  mandatory: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VideoProgressRecord {
  id: string;
  studentId: string;
  courseId: string;
  videoId: string;
  watchedSeconds: number;
  durationSeconds: number;
  maxWatchedPosition: number;
  completionPercent: number;
  completed: boolean;
  heartbeatCount: number;
  updatedAt: string;
}

export interface QuestionItem {
  id: string;
  courseId: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  marks: number;
  explanation?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SanitizedQuestion {
  id: string;
  courseId: string;
  prompt: string;
  options: string[];
  marks: number;
}

export interface AssessmentConfig {
  id: string;
  courseId: string;
  title: string;
  durationMinutes: number;
  passingPercent: number;
  questionCount: number;
  shuffleQuestions: boolean;
  maxAttempts: number;
  updatedAt: string;
}

export interface TestAttempt {
  id: string;
  studentId: string;
  studentName?: string;
  registerNumber?: string;
  department?: string;
  courseId: string;
  courseName?: string;
  score: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  status: 'passed' | 'failed';
  verificationHash: string;
  submittedAt: string;
}

export type EmailDeliveryStatus = 'sent' | 'pending' | 'failed' | 'queued_no_key';

export interface CertificateRecord {
  certificateId: string;
  studentId: string;
  studentName: string;
  registerNumber: string;
  department?: string;
  college?: string;
  courseId: string;
  courseName: string;
  marks: number;
  percentage: number;
  status: 'issued' | 'revoked';
  emailStatus: EmailDeliveryStatus;
  signatoryName?: string;
  signatoryDesignation?: string;
  verificationSignature: string;
  issuedAt: string;
}

export interface PublicCertificateRecord {
  certificateId: string;
  studentName: string;
  registerNumber: string;
  courseName: string;
  college?: string;
  percentage: number;
  status: 'issued' | 'revoked';
  signatoryName?: string;
  signatoryDesignation?: string;
  issuedAt: string;
}

export interface EmailLogRecord {
  id: string;
  certificateId: string;
  studentId: string;
  recipientEmail: string;
  subject: string;
  status: EmailDeliveryStatus;
  provider: string;
  messageId?: string;
  error?: string;
  createdAt: string;
}

export type AppView =
  | 'home'
  | 'auth'
  | 'dashboard'
  | 'learn'
  | 'exam'
  | 'certificates'
  | 'verify'
  | 'admin';

export type AdminTab =
  | 'overview'
  | 'students'
  | 'courses'
  | 'questions'
  | 'reports'
  | 'certificates'
  | 'domains';
