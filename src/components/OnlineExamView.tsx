import { Award, CheckCircle2, Clock, Lock, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { startAssessmentSessionApi, submitAssessmentGradeApi } from '../lib/api';
import type {
  AssessmentConfig,
  CertificateRecord,
  Course,
  EmailLogRecord,
  LectureVideo,
  QuestionItem,
  SanitizedQuestion,
  StudentProfile,
  TestAttempt,
  VideoProgressRecord,
} from '../types';

interface OnlineExamViewProps {
  student: StudentProfile;
  course: Course;
  videos: LectureVideo[];
  progressMap: Record<string, VideoProgressRecord>;
  assessment?: AssessmentConfig;
  adminCustomQuestions?: QuestionItem[];
  onExamCompleted: (payload: {
    attempt: TestAttempt;
    certificate: CertificateRecord | null;
    emailLog: EmailLogRecord | null;
  }) => Promise<void>;
  onBackToLectures: () => void;
  onViewCertificates: () => void;
}

export function OnlineExamView({
  student,
  course,
  videos,
  progressMap,
  assessment,
  adminCustomQuestions,
  onExamCompleted,
  onBackToLectures,
  onViewCertificates,
}: OnlineExamViewProps) {
  const mandatory = videos.filter((v) => v.courseId === course.id && v.mandatory);
  const completedCount = mandatory.filter(
    (v) => (progressMap[v.id]?.completionPercent || 0) >= course.videoCompletionThreshold,
  ).length;
  const videoPassed = mandatory.length > 0 && completedCount === mandatory.length;

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<SanitizedQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState((assessment?.durationMinutes || 15) * 60);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    attempt: TestAttempt & { correctCount: number; questionCount: number; passingPercent: number };
    certificate: CertificateRecord | null;
  } | null>(null);

  const handleStart = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await startAssessmentSessionApi({
        courseId: course.id,
        studentId: student.uid,
        videoCompletionPassed: videoPassed,
        passingPercent: assessment?.passingPercent ?? course.passingMarksPercent,
        durationMinutes: assessment?.durationMinutes ?? 15,
        shuffleQuestions: assessment?.shuffleQuestions ?? true,
        customQuestions: adminCustomQuestions?.filter((q) => q.courseId === course.id),
      });
      setSessionId(res.examSessionId);
      setQuestions(res.questions);
      setAnswers({});
      setCurrentIndex(0);
      setSecondsLeft(res.durationMinutes * 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start exam.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!sessionId || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const graded = await submitAssessmentGradeApi({
        examSessionId: sessionId,
        courseId: course.id,
        courseTitle: course.title,
        signatoryName: course.signatoryName,
        signatoryDesignation: course.signatoryDesignation,
        student: {
          uid: student.uid,
          name: student.name,
          registerNumber: student.registerNumber,
          department: student.department,
          college: student.college,
          email: student.email,
        },
        answers,
        videoCompletionPassed: videoPassed,
      });
      setResult({ attempt: graded.attempt, certificate: graded.certificate });
      await onExamCompleted({
        attempt: graded.attempt,
        certificate: graded.certificate,
        emailLog: graded.emailLog,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not grade examination.');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!sessionId || result || secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          void handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, result, secondsLeft > 0]);

  if (!videoPassed || student.status !== 'approved') {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-slate-400 mx-auto" />
          <h1 className="font-serif-display text-2xl font-semibold text-navy-900">
            Examination Locked
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {student.status !== 'approved'
              ? 'Your college eligibility must be approved before taking the certification assessment.'
              : `You have completed ${completedCount} of ${mandatory.length} mandatory videos for ${course.title}. Reach ${course.videoCompletionThreshold}% on every mandatory lecture to unlock this exam.`}
          </p>
          <button
            type="button"
            onClick={onBackToLectures}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
          >
            Return to video lectures
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    const { attempt, certificate } = result;
    return (
      <div className="max-w-2xl mx-auto px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="flex items-start gap-4">
            {attempt.passed ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0" />
            ) : (
              <ShieldAlert className="w-8 h-8 text-rose-700 shrink-0" />
            )}
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1">
                {attempt.passed ? 'Eligible · Assessment Passed' : 'Not eligible · Below Pass Mark'}
              </p>
              <h1 className="font-serif-display text-3xl font-semibold text-navy-900">
                {attempt.passed ? 'Congratulations — you passed' : 'Assessment not passed'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {course.title} · Graded securely on server
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Marks Scored</p>
              <p className="text-xl font-semibold text-navy-900 font-mono tabular-nums mt-0.5">
                {attempt.score}/{attempt.totalMarks}
              </p>
            </div>
            <div className="bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Percentage</p>
              <p
                className={`text-xl font-semibold font-mono tabular-nums mt-0.5 ${
                  attempt.passed ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {attempt.percentage}%
              </p>
            </div>
            <div className="bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Required Pass</p>
              <p className="text-xl font-semibold text-navy-900 font-mono tabular-nums mt-0.5">
                {attempt.passingPercent}%
              </p>
            </div>
          </div>

          {certificate ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-2 text-sm text-emerald-900">
              <div className="flex items-center gap-2 font-semibold">
                <Award className="w-4 h-4" />
                <span>Certificate issued: {certificate.certificateId}</span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">
                {certificate.emailStatus === 'sent'
                  ? `The PDF certificate with QR verification has been emailed to ${student.email}.`
                  : `Your PDF certificate is ready to download immediately. Automatic email delivery status: ${certificate.emailStatus.replace(/_/g, ' ')}.`}
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              A score of {attempt.passingPercent}% or above is required to qualify for a completion
              certificate. Review the lectures and try again.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {certificate ? (
              <button
                type="button"
                onClick={onViewCertificates}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
              >
                Open &amp; download certificate
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setSessionId(null);
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
              >
                Retake examination
              </button>
            )}
            <button
              type="button"
              onClick={onBackToLectures}
              className="px-5 py-2.5 text-sm font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              Back to lectures
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!sessionId) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div>
            <p className="text-xs text-slate-500 mb-1">
              {course.code} · {student.registerNumber}
            </p>
            <h1 className="font-serif-display text-3xl font-semibold text-navy-900 mb-2">
              {assessment?.title || `${course.title} Examination`}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Questions are randomized and served without answer keys. Marks are calculated on the
              server immediately after submission.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-100 text-xs">
            <div>
              <p className="text-slate-500">Duration</p>
              <p className="text-base font-semibold text-navy-900 tabular-nums mt-0.5">
                {assessment?.durationMinutes || 15} min
              </p>
            </div>
            <div>
              <p className="text-slate-500">Pass Mark</p>
              <p className="text-base font-semibold text-navy-900 tabular-nums mt-0.5">
                {assessment?.passingPercent || course.passingMarksPercent}%
              </p>
            </div>
            <div>
              <p className="text-slate-500">Format</p>
              <p className="text-base font-semibold text-navy-900 mt-0.5">Online MCQ</p>
            </div>
          </div>

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleStart()}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Preparing exam...' : 'Begin examination'}
            </button>
            <button
              type="button"
              onClick={onBackToLectures}
              className="px-5 py-2.5 text-sm font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeQ = questions[currentIndex];
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-6">
      {/* Top Exam Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-semibold text-navy-900">{course.title}</h1>
          <p className="text-xs text-slate-500 tabular-nums">
            Answered {answeredCount}/{questions.length} · Pass mark {assessment?.passingPercent || course.passingMarksPercent}%
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-base font-semibold tabular-nums text-navy-900">
          <Clock className="w-4 h-4 text-gold-700" />
          <span>
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span>{activeQ.marks} marks</span>
          </div>

          <h2 className="text-lg font-semibold text-navy-900 leading-relaxed">{activeQ.prompt}</h2>

          <div className="space-y-3">
            {activeQ.options.map((opt, idx) => {
              const selected = answers[activeQ.id] === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [activeQ.id]: idx }))}
                  className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                    selected
                      ? 'bg-navy-50 border-navy-900 text-navy-900 font-medium'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="font-mono text-xs mr-3 text-slate-500">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="px-4 py-2 text-xs font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="px-5 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
              >
                Next question
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit()}
                className="px-6 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Grading...' : 'Submit examination'}
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-navy-900">Question Navigator</h3>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isAnswered = answers[q.id] !== undefined;
              const isCurr = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-10 text-xs font-mono font-semibold tabular-nums rounded-lg border transition-colors cursor-pointer ${
                    isCurr
                      ? 'border-navy-900 bg-navy-900 text-white'
                      : isAnswered
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="w-full py-2.5 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Finish & submit exam'}
          </button>
        </aside>
      </div>
    </div>
  );
}
