import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthView } from './components/AuthView';
import { CertificatesView } from './components/CertificatesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { OnlineExamView } from './components/OnlineExamView';
import { StudentDashboard } from './components/StudentDashboard';
import { VerifyCertificateView } from './components/VerifyCertificateView';
import { VideoLearningCentre } from './components/VideoLearningCentre';
import {
  DEFAULT_APPROVED_DOMAINS,
  DEFAULT_ASSESSMENTS,
  DEFAULT_COURSES,
  DEFAULT_VIDEOS,
} from './data/catalog';
import { fetchServerConfig } from './lib/api';
import { auth, googleProvider } from './lib/firebase';
import {
  checkIsAdminInFirestore,
  deleteCollegeDomain,
  deleteCourseDoc,
  deleteQuestionAsAdmin,
  deleteVideoDoc,
  getStudentProfile,
  listAllAttemptsAsAdmin,
  listAllCertificatesAsAdmin,
  listAllStudents,
  listEmailLogsAsAdmin,
  listQuestionsAsAdmin,
  loadApprovedDomains,
  loadAssessments,
  loadCourses,
  loadStudentAttempts,
  loadStudentCertificates,
  loadStudentProgress,
  loadVideos,
  saveAssessment,
  saveCollegeDomain,
  saveCourse,
  saveEmailLog,
  saveIssuedCertificate,
  saveQuestionAsAdmin,
  saveStudentProfile,
  saveTestAttempt,
  saveVideo,
  seedInitialCatalogAsAdmin,
  updateCertificateEmailStatus,
  updateCertificateStatusAsAdmin,
  updateStudentStatusAsAdmin,
  upsertVideoProgress,
} from './lib/firestoreStore';
import type {
  AppView,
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
} from './types';

function AppShell() {
  const [view, setView] = useState<AppView>('home');
  const [verifyParam, setVerifyParam] = useState('');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [sessionMode, setSessionMode] = useState<'none' | 'firebase' | 'otp'>('none');

  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [videos, setVideos] = useState<LectureVideo[]>(DEFAULT_VIDEOS);
  const [assessments, setAssessments] = useState<AssessmentConfig[]>(DEFAULT_ASSESSMENTS);
  const [domains, setDomains] = useState<CollegeDomain[]>(DEFAULT_APPROVED_DOMAINS);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(DEFAULT_COURSES[0].id);

  const [progressMap, setProgressMap] = useState<Record<string, VideoProgressRecord>>({});
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);

  // Admin collections
  const [adminStudents, setAdminStudents] = useState<StudentProfile[]>([]);
  const [adminQuestions, setAdminQuestions] = useState<QuestionItem[]>([]);
  const [adminAttempts, setAdminAttempts] = useState<TestAttempt[]>([]);
  const [adminCertificates, setAdminCertificates] = useState<CertificateRecord[]>([]);
  const [adminEmailLogs, setAdminEmailLogs] = useState<EmailLogRecord[]>([]);

  // Check URL ?verify= parameter on arrival (for QR code scans)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const certId = params.get('verify');
    if (certId) {
      setVerifyParam(certId);
      setView('verify');
    }
  }, []);

  // Load initial public config & catalog
  useEffect(() => {
    void (async () => {
      try {
        await fetchServerConfig();
        const [loadedDomains, loadedCourses, loadedVideos, loadedAssessments] = await Promise.all([
          loadApprovedDomains(),
          loadCourses(false),
          loadVideos(),
          loadAssessments(),
        ]);
        setDomains(loadedDomains);
        setCourses(loadedCourses);
        setVideos(loadedVideos);
        setAssessments(loadedAssessments);
        if (loadedCourses[0]) {
          setSelectedCourseId((prev) =>
            loadedCourses.some((c) => c.id === prev) ? prev : loadedCourses[0].id,
          );
        }
      } catch {
        // default catalog remains available
      }
    })();
  }, []);

  const refreshAdminData = useCallback(async () => {
    try {
      const [stuList, allCourses, allVids, qList, allAtt, allCerts, logs, doms] = await Promise.all([
        listAllStudents(),
        loadCourses(true),
        loadVideos(),
        listQuestionsAsAdmin(),
        listAllAttemptsAsAdmin(),
        listAllCertificatesAsAdmin(),
        listEmailLogsAsAdmin(),
        loadApprovedDomains(),
      ]);
      setAdminStudents(stuList);
      setCourses(allCourses);
      setVideos(allVids);
      setAdminQuestions(qList);
      setAdminAttempts(allAtt);
      setAdminCertificates(allCerts);
      setAdminEmailLogs(logs);
      setDomains(doms);
    } catch {
      // handled in ErrorBoundary/console
    }
  }, []);

  const refreshStudentCloudData = useCallback(async (uid: string) => {
    const [profile, progList, attList, certList] = await Promise.all([
      getStudentProfile(uid),
      loadStudentProgress(uid),
      loadStudentAttempts(uid),
      loadStudentCertificates(uid),
    ]);
    if (profile) {
      setStudent(profile);
      setSessionMode('firebase');
    }
    const map: Record<string, VideoProgressRecord> = {};
    for (const p of progList) map[p.videoId] = p;
    setProgressMap(map);
    setAttempts(attList);
    setCertificates(certList);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setIsAdmin(false);
        return;
      }
      void (async () => {
        const adminFlag = await checkIsAdminInFirestore(user.uid, user.email);
        setIsAdmin(adminFlag);
        await refreshStudentCloudData(user.uid);
        if (adminFlag) {
          await refreshAdminData();
        }
      })();
    });
    return unsub;
  }, [refreshAdminData, refreshStudentCloudData]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const adminFlag = await checkIsAdminInFirestore(user.uid, user.email);
      setIsAdmin(adminFlag);
      const existing = await getStudentProfile(user.uid);
      if (existing) {
        setStudent(existing);
        setSessionMode('firebase');
        await refreshStudentCloudData(user.uid);
        setView(adminFlag ? 'admin' : 'dashboard');
      } else {
        setView('auth');
      }
      if (adminFlag) await refreshAdminData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteRegistration = async (profile: StudentProfile, mode: 'firebase' | 'otp') => {
    if (mode === 'firebase' && firebaseUser) {
      const existing = await getStudentProfile(firebaseUser.uid);
      await saveStudentProfile(profile, !existing);
      setSessionMode('firebase');
      if (isAdmin) await refreshAdminData();
    } else {
      setSessionMode('otp');
    }
    setStudent(profile);
    setView('dashboard');
  };

  const handleSignOut = async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setStudent(null);
    setSessionMode('none');
    setIsAdmin(false);
    setProgressMap({});
    setAttempts([]);
    setCertificates([]);
    setView('home');
  };

  const handleRecordProgress = (record: VideoProgressRecord) => {
    setProgressMap((prev) => {
      const existing = prev[record.videoId];
      if (existing && existing.completionPercent > record.completionPercent) {
        return prev;
      }
      return { ...prev, [record.videoId]: record };
    });

    if (sessionMode === 'firebase' && firebaseUser) {
      void upsertVideoProgress(record).catch((err) => {
        console.error('Failed to persist video progress:', err);
      });
    }
  };

  const handleExamCompleted = async (payload: {
    attempt: TestAttempt;
    certificate: CertificateRecord | null;
    emailLog: EmailLogRecord | null;
  }) => {
    setAttempts((prev) => [payload.attempt, ...prev]);
    if (payload.certificate) {
      setCertificates((prev) => [payload.certificate!, ...prev]);
    }

    if (sessionMode === 'firebase' && firebaseUser) {
      await saveTestAttempt(payload.attempt);
      if (payload.certificate) {
        const pubCert: PublicCertificateRecord = {
          certificateId: payload.certificate.certificateId,
          studentName: payload.certificate.studentName,
          registerNumber: payload.certificate.registerNumber,
          courseName: payload.certificate.courseName,
          college: payload.certificate.college,
          percentage: payload.certificate.percentage,
          status: payload.certificate.status,
          signatoryName: payload.certificate.signatoryName,
          signatoryDesignation: payload.certificate.signatoryDesignation,
          issuedAt: payload.certificate.issuedAt,
        };
        await saveIssuedCertificate(payload.certificate, pubCert);
      }
      if (payload.emailLog) {
        await saveEmailLog(payload.emailLog);
      }
      if (isAdmin) await refreshAdminData();
    }
  };

  const handleEmailDispatched = (
    certificateId: string,
    status: CertificateRecord['emailStatus'],
    log: EmailLogRecord,
  ) => {
    setCertificates((prev) =>
      prev.map((c) => (c.certificateId === certificateId ? { ...c, emailStatus: status } : c)),
    );
    if (sessionMode === 'firebase' && firebaseUser) {
      void updateCertificateEmailStatus(certificateId, status);
      void saveEmailLog(log);
    }
  };

  const activeCourse = courses.find((c) => c.id === selectedCourseId) || courses[0];
  const approvedDomainNames = domains.filter((d) => d.active).map((d) => d.domain);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        activeView={view}
        onNavigate={(next) => {
          if (next === 'dashboard' && !student) {
            setView('auth');
            return;
          }
          if (next === 'admin' && !isAdmin) {
            setView('auth');
            return;
          }
          setView(next);
        }}
        student={student}
        isAdmin={isAdmin}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1">
        {!authReady ? (
          <div className="max-w-7xl mx-auto px-6 py-20 text-center text-sm text-slate-500">
            Loading portal...
          </div>
        ) : view === 'home' ? (
          <HomeView
            courses={courses}
            videos={videos}
            approvedDomains={approvedDomainNames.length ? approvedDomainNames : ['act.edu.in']}
            student={student}
            onNavigate={setView}
            onOpenCourse={(courseId) => {
              setSelectedCourseId(courseId);
              setView('learn');
            }}
          />
        ) : view === 'auth' ? (
          <AuthView
            approvedDomains={approvedDomainNames.length ? approvedDomainNames : ['act.edu.in']}
            firebaseEmail={firebaseUser?.email || null}
            firebaseUid={firebaseUser?.uid || null}
            firebaseName={firebaseUser?.displayName || null}
            existingProfile={student}
            onGoogleSignIn={handleGoogleSignIn}
            onCompleteRegistration={handleCompleteRegistration}
            authError={authError}
            authLoading={authLoading}
          />
        ) : view === 'dashboard' && student ? (
          <StudentDashboard
            student={student}
            courses={courses}
            videos={videos}
            progressMap={progressMap}
            attempts={attempts}
            certificates={certificates}
            onOpenCourse={(courseId) => {
              setSelectedCourseId(courseId);
              setView('learn');
            }}
            onStartExam={(courseId) => {
              setSelectedCourseId(courseId);
              setView('exam');
            }}
            onNavigate={setView}
          />
        ) : view === 'learn' ? (
          <VideoLearningCentre
            student={student}
            courses={courses}
            selectedCourseId={selectedCourseId}
            onSelectCourse={setSelectedCourseId}
            videos={videos}
            progressMap={progressMap}
            onRecordProgress={handleRecordProgress}
            onStartExam={(courseId) => {
              setSelectedCourseId(courseId);
              setView('exam');
            }}
            onRequireLogin={() => setView('auth')}
          />
        ) : view === 'exam' && student && activeCourse ? (
          <OnlineExamView
            student={student}
            course={activeCourse}
            videos={videos}
            progressMap={progressMap}
            assessment={assessments.find((a) => a.courseId === activeCourse.id)}
            adminCustomQuestions={adminQuestions}
            onExamCompleted={handleExamCompleted}
            onBackToLectures={() => setView('learn')}
            onViewCertificates={() => setView('certificates')}
          />
        ) : view === 'certificates' ? (
          <CertificatesView
            student={student}
            certificates={certificates}
            onEmailDispatched={handleEmailDispatched}
            onVerifyCertificate={(id) => {
              setVerifyParam(id);
              setView('verify');
            }}
            onRequireLogin={() => setView('auth')}
          />
        ) : view === 'verify' ? (
          <VerifyCertificateView initialCertificateId={verifyParam} />
        ) : view === 'admin' && isAdmin ? (
          <AdminDashboard
            students={adminStudents}
            courses={courses}
            videos={videos}
            questions={adminQuestions}
            assessments={assessments}
            attempts={adminAttempts}
            certificates={adminCertificates}
            emailLogs={adminEmailLogs}
            domains={domains}
            onSeedCatalog={async () => {
              await seedInitialCatalogAsAdmin();
              await refreshAdminData();
            }}
            onUpdateStudentStatus={async (uid, status) => {
              await updateStudentStatusAsAdmin(uid, status);
              await refreshAdminData();
            }}
            onSaveCourse={async (c) => {
              await saveCourse(c);
              await refreshAdminData();
            }}
            onDeleteCourse={async (id) => {
              await deleteCourseDoc(id);
              await refreshAdminData();
            }}
            onSaveVideo={async (v) => {
              await saveVideo(v);
              await refreshAdminData();
            }}
            onDeleteVideo={async (id) => {
              await deleteVideoDoc(id);
              await refreshAdminData();
            }}
            onSaveQuestion={async (q) => {
              await saveQuestionAsAdmin(q);
              await refreshAdminData();
            }}
            onDeleteQuestion={async (id) => {
              await deleteQuestionAsAdmin(id);
              await refreshAdminData();
            }}
            onSaveAssessment={async (a) => {
              await saveAssessment(a);
              const updated = await loadAssessments();
              setAssessments(updated);
            }}
            onToggleCertificateStatus={async (certId, status) => {
              await updateCertificateStatusAsAdmin(certId, status);
              await refreshAdminData();
            }}
            onSaveDomain={async (d) => {
              await saveCollegeDomain(d);
              await refreshAdminData();
            }}
            onDeleteDomain={async (id) => {
              await deleteCollegeDomain(id);
              await refreshAdminData();
            }}
          />
        ) : (
          <HomeView
            courses={courses}
            videos={videos}
            approvedDomains={approvedDomainNames.length ? approvedDomainNames : ['act.edu.in']}
            student={student}
            onNavigate={setView}
            onOpenCourse={(courseId) => {
              setSelectedCourseId(courseId);
              setView('learn');
            }}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
