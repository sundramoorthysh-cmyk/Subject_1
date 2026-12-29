import { Award, Lock, PlayCircle } from 'lucide-react';
import type {
  AppView,
  CertificateRecord,
  Course,
  LectureVideo,
  StudentProfile,
  TestAttempt,
  VideoProgressRecord,
} from '../types';

interface StudentDashboardProps {
  student: StudentProfile;
  courses: Course[];
  videos: LectureVideo[];
  progressMap: Record<string, VideoProgressRecord>;
  attempts: TestAttempt[];
  certificates: CertificateRecord[];
  onOpenCourse: (courseId: string) => void;
  onStartExam: (courseId: string) => void;
  onNavigate: (view: AppView) => void;
}

export function StudentDashboard({
  student,
  courses,
  videos,
  progressMap,
  attempts,
  certificates,
  onOpenCourse,
  onStartExam,
  onNavigate,
}: StudentDashboardProps) {
  const statusText =
    student.status === 'approved'
      ? 'Approved'
      : student.status === 'rejected'
        ? 'Rejected'
        : 'Pending admin approval';

  const statusTone =
    student.status === 'approved'
      ? 'text-emerald-700'
      : student.status === 'rejected'
        ? 'text-rose-700'
        : 'text-amber-700';

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Header Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            {student.college} · {student.department} · {student.year}
          </p>
          <h1 className="font-serif-display text-3xl font-semibold text-navy-900 mb-2">
            {student.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-mono tabular-nums">Reg. {student.registerNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{student.email}</span>
            <span aria-hidden="true">·</span>
            <span>Email {student.emailVerified ? 'verified' : 'unverified'}</span>
            <span aria-hidden="true">·</span>
            <span>Mobile {student.mobileVerified ? 'verified' : 'unverified'}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Account eligibility</p>
            <p className={`text-sm font-semibold ${statusTone}`}>{statusText}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="px-4 py-2 text-xs font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Update profile / OTP
          </button>
        </div>
      </section>

      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500 mb-1">Enrolled Courses</p>
          <p className="text-2xl font-semibold text-navy-900 tabular-nums">{courses.length}</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500 mb-1">Mandatory Lectures Completed</p>
          <p className="text-2xl font-semibold text-navy-900 tabular-nums">
            {videos.filter((v) => v.mandatory && progressMap[v.id]?.completed).length}/
            {videos.filter((v) => v.mandatory).length}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500 mb-1">Exam Attempts</p>
          <p className="text-2xl font-semibold text-navy-900 tabular-nums">{attempts.length}</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500 mb-1">Certificates Issued</p>
          <p className="text-2xl font-semibold text-navy-900 tabular-nums">{certificates.length}</p>
        </div>
      </section>

      {/* Course Progress Table/List */}
      <section>
        <h2 className="font-serif-display text-2xl font-semibold text-navy-900 mb-5">
          Course Progress &amp; Examination Eligibility
        </h2>
        <div className="space-y-4">
          {courses.map((course) => {
            const mandatory = videos.filter((v) => v.courseId === course.id && v.mandatory);
            const completedCount = mandatory.filter(
              (v) => (progressMap[v.id]?.completionPercent || 0) >= course.videoCompletionThreshold,
            ).length;
            const avgPercent =
              mandatory.length > 0
                ? Math.round(
                    mandatory.reduce((acc, v) => acc + (progressMap[v.id]?.completionPercent || 0), 0) /
                      mandatory.length,
                  )
                : 0;
            const eligibleForExam =
              student.status === 'approved' &&
              mandatory.length > 0 &&
              completedCount === mandatory.length;
            const cert = certificates.find((c) => c.courseId === course.id && c.status === 'issued');
            const latestAttempt = attempts
              .filter((a) => a.courseId === course.id)
              .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];

            return (
              <div
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-mono">{course.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.department}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Threshold {course.videoCompletionThreshold}%</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Pass {course.passingMarksPercent}%</span>
                  </div>
                  <h3 className="text-lg font-semibold text-navy-900 mb-2">{course.title}</h3>

                  <div className="max-w-md">
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                      <span>
                        Videos completed: {completedCount}/{mandatory.length}
                      </span>
                      <span>{avgPercent}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          completedCount === mandatory.length ? 'bg-emerald-600' : 'bg-navy-900'
                        }`}
                        style={{ width: `${avgPercent}%` }}
                      />
                    </div>
                  </div>

                  {latestAttempt && (
                    <p className="text-xs text-slate-500 mt-2.5 tabular-nums">
                      Latest exam: {latestAttempt.percentage}% —{' '}
                      <span className={latestAttempt.passed ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                        {latestAttempt.passed ? 'Eligible (Passed)' : 'Not eligible (Below pass mark)'}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenCourse(course.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4" />
                    Watch lectures
                  </button>

                  {cert ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('certificates')}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
                    >
                      <Award className="w-4 h-4" />
                      View certificate
                    </button>
                  ) : eligibleForExam ? (
                    <button
                      type="button"
                      onClick={() => onStartExam(course.id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 transition-colors cursor-pointer"
                    >
                      Take examination
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-500 bg-slate-100 rounded-lg cursor-not-allowed"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {student.status !== 'approved' ? 'Awaiting approval' : 'Exam locked'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
