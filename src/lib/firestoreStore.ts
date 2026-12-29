import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_APPROVED_DOMAINS,
  DEFAULT_ASSESSMENTS,
  DEFAULT_COURSES,
  DEFAULT_QUESTION_TEMPLATES,
  DEFAULT_VIDEOS,
} from '../data/catalog';
import type {
  AssessmentConfig,
  CertificateRecord,
  CollegeDomain,
  Course,
  EmailLogRecord,
  LectureVideo,
  PublicCertificateRecord,
  QuestionItem,
  StudentProfile,
  TestAttempt,
  VideoProgressRecord,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

export async function checkIsAdminInFirestore(uid: string, email?: string | null): Promise<boolean> {
  if (email && email.toLowerCase() === 'sundramoorthy.sh@act.edu.in') {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function loadApprovedDomains(): Promise<CollegeDomain[]> {
  try {
    const snap = await getDocs(query(collection(db, 'collegeDomains'), limit(50)));
    if (snap.empty) return DEFAULT_APPROVED_DOMAINS;
    return snap.docs.map((d) => d.data() as CollegeDomain);
  } catch {
    return DEFAULT_APPROVED_DOMAINS;
  }
}

export async function saveCollegeDomain(domain: CollegeDomain): Promise<void> {
  const path = `collegeDomains/${domain.id}`;
  try {
    await setDoc(doc(db, 'collegeDomains', domain.id), domain);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCollegeDomain(id: string): Promise<void> {
  const path = `collegeDomains/${id}`;
  try {
    await deleteDoc(doc(db, 'collegeDomains', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getStudentProfile(uid: string): Promise<StudentProfile | null> {
  const path = `students/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'students', uid));
    return snap.exists() ? (snap.data() as StudentProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listAllStudents(): Promise<StudentProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'students'), limit(200)));
    return snap.docs.map((d) => d.data() as StudentProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'students');
  }
}

export async function saveStudentProfile(profile: StudentProfile, isNew: boolean): Promise<void> {
  const path = `students/${profile.uid}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'students', profile.uid), profile);
    } else {
      await updateDoc(doc(db, 'students', profile.uid), {
        name: profile.name,
        registerNumber: profile.registerNumber,
        department: profile.department,
        year: profile.year,
        college: profile.college,
        mobile: profile.mobile,
        emailVerified: profile.emailVerified,
        mobileVerified: profile.mobileVerified,
        updatedAt: profile.updatedAt,
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function updateStudentStatusAsAdmin(
  uid: string,
  status: 'pending' | 'approved' | 'rejected',
): Promise<void> {
  const path = `students/${uid}`;
  try {
    await updateDoc(doc(db, 'students', uid), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadCourses(includeUnpublished = false): Promise<Course[]> {
  try {
    const q = includeUnpublished
      ? query(collection(db, 'courses'), limit(50))
      : query(collection(db, 'courses'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_COURSES;
    return snap.docs.map((d) => d.data() as Course);
  } catch {
    return DEFAULT_COURSES;
  }
}

export async function saveCourse(course: Course): Promise<void> {
  const path = `courses/${course.id}`;
  try {
    await setDoc(doc(db, 'courses', course.id), course);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCourseDoc(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadVideos(courseId?: string): Promise<LectureVideo[]> {
  try {
    const q = courseId
      ? query(collection(db, 'videos'), where('courseId', '==', courseId), limit(100))
      : query(collection(db, 'videos'), limit(200));
    const snap = await getDocs(q);
    if (snap.empty) {
      return courseId ? DEFAULT_VIDEOS.filter((v) => v.courseId === courseId) : DEFAULT_VIDEOS;
    }
    const items = snap.docs.map((d) => d.data() as LectureVideo);
    return items.sort((a, b) => a.orderIndex - b.orderIndex);
  } catch {
    return courseId ? DEFAULT_VIDEOS.filter((v) => v.courseId === courseId) : DEFAULT_VIDEOS;
  }
}

export async function saveVideo(video: LectureVideo): Promise<void> {
  const path = `videos/${video.id}`;
  try {
    await setDoc(doc(db, 'videos', video.id), video);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteVideoDoc(videoId: string): Promise<void> {
  const path = `videos/${videoId}`;
  try {
    await deleteDoc(doc(db, 'videos', videoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadStudentProgress(studentId: string): Promise<VideoProgressRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'videoProgress'), where('studentId', '==', studentId), limit(200)),
    );
    return snap.docs.map((d) => d.data() as VideoProgressRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'videoProgress');
  }
}

export async function upsertVideoProgress(record: VideoProgressRecord): Promise<void> {
  const path = `videoProgress/${record.id}`;
  try {
    await setDoc(doc(db, 'videoProgress', record.id), record, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadAssessments(): Promise<AssessmentConfig[]> {
  try {
    const snap = await getDocs(query(collection(db, 'assessments'), limit(50)));
    if (snap.empty) return DEFAULT_ASSESSMENTS;
    return snap.docs.map((d) => d.data() as AssessmentConfig);
  } catch {
    return DEFAULT_ASSESSMENTS;
  }
}

export async function saveAssessment(config: AssessmentConfig): Promise<void> {
  const path = `assessments/${config.id}`;
  try {
    await setDoc(doc(db, 'assessments', config.id), config);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listQuestionsAsAdmin(): Promise<QuestionItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'questions'), limit(200)));
    return snap.docs.map((d) => d.data() as QuestionItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function saveQuestionAsAdmin(question: QuestionItem): Promise<void> {
  const path = `questions/${question.id}`;
  try {
    await setDoc(doc(db, 'questions', question.id), question);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuestionAsAdmin(questionId: string): Promise<void> {
  const path = `questions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'questions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTestAttempt(attempt: TestAttempt): Promise<void> {
  const path = `testAttempts/${attempt.id}`;
  try {
    await setDoc(doc(db, 'testAttempts', attempt.id), attempt);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadStudentAttempts(studentId: string): Promise<TestAttempt[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'testAttempts'), where('studentId', '==', studentId), limit(100)),
    );
    return snap.docs.map((d) => d.data() as TestAttempt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testAttempts');
  }
}

export async function listAllAttemptsAsAdmin(): Promise<TestAttempt[]> {
  try {
    const snap = await getDocs(query(collection(db, 'testAttempts'), limit(300)));
    return snap.docs.map((d) => d.data() as TestAttempt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testAttempts');
  }
}

export async function saveIssuedCertificate(
  cert: CertificateRecord,
  publicCert: PublicCertificateRecord,
): Promise<void> {
  const certPath = `certificates/${cert.certificateId}`;
  const pubPath = `publicCertificates/${publicCert.certificateId}`;
  try {
    await setDoc(doc(db, 'certificates', cert.certificateId), cert);
    await setDoc(doc(db, 'publicCertificates', publicCert.certificateId), publicCert);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${certPath} | ${pubPath}`);
  }
}

export async function loadStudentCertificates(studentId: string): Promise<CertificateRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'certificates'), where('studentId', '==', studentId), limit(100)),
    );
    return snap.docs.map((d) => d.data() as CertificateRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'certificates');
  }
}

export async function listAllCertificatesAsAdmin(): Promise<CertificateRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'certificates'), limit(300)));
    return snap.docs.map((d) => d.data() as CertificateRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'certificates');
  }
}

export async function updateCertificateStatusAsAdmin(
  certificateId: string,
  status: 'issued' | 'revoked',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'certificates', certificateId), { status });
    await updateDoc(doc(db, 'publicCertificates', certificateId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `certificates/${certificateId}`);
  }
}

export async function updateCertificateEmailStatus(
  certificateId: string,
  emailStatus: CertificateRecord['emailStatus'],
): Promise<void> {
  try {
    await updateDoc(doc(db, 'certificates', certificateId), { emailStatus });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `certificates/${certificateId}`);
  }
}

export async function getPublicCertificateFromFirestore(
  certificateId: string,
): Promise<PublicCertificateRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'publicCertificates', certificateId));
    return snap.exists() ? (snap.data() as PublicCertificateRecord) : null;
  } catch {
    return null;
  }
}

export async function saveEmailLog(log: EmailLogRecord): Promise<void> {
  try {
    await setDoc(doc(db, 'emailLogs', log.id), log);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `emailLogs/${log.id}`);
  }
}

export async function listEmailLogsAsAdmin(): Promise<EmailLogRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'emailLogs'), limit(200)));
    return snap.docs.map((d) => d.data() as EmailLogRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'emailLogs');
  }
}

export async function seedInitialCatalogAsAdmin(): Promise<void> {
  const now = new Date().toISOString();
  for (const domain of DEFAULT_APPROVED_DOMAINS) {
    await setDoc(doc(db, 'collegeDomains', domain.id), domain);
  }
  for (const course of DEFAULT_COURSES) {
    await setDoc(doc(db, 'courses', course.id), course);
  }
  for (const video of DEFAULT_VIDEOS) {
    await setDoc(doc(db, 'videos', video.id), video);
  }
  for (const assess of DEFAULT_ASSESSMENTS) {
    await setDoc(doc(db, 'assessments', assess.id), assess);
  }
  for (const q of DEFAULT_QUESTION_TEMPLATES) {
    await setDoc(doc(db, 'questions', q.id), { ...q, createdAt: now, updatedAt: now });
  }
}
