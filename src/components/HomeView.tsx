import { ArrowRight, BookOpen, CheckCircle2, ShieldCheck } from 'lucide-react';
import { HERO_CAMPUS_IMAGE } from '../data/catalog';
import type { AppView, Course, LectureVideo, StudentProfile } from '../types';

interface HomeViewProps {
  courses: Course[];
  videos: LectureVideo[];
  approvedDomains: string[];
  student: StudentProfile | null;
  onNavigate: (view: AppView) => void;
  onOpenCourse: (courseId: string) => void;
}

export function HomeView({
  courses,
  videos,
  approvedDomains,
  student,
  onNavigate,
  onOpenCourse,
}: HomeViewProps) {
  return (
    <div className="bg-slate-50">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-gold-700 mb-4">
              Institutional Learning Platform · Eligible domain @{approvedDomains[0] || 'act.edu.in'}
            </p>
            <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold text-navy-900 leading-[1.08] tracking-tight text-balance mb-6">
              Verified college education and instant certification.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
              Register with your institutional credentials, verify via Email or Mobile OTP, complete
              mandatory lecture videos with playback tracking, pass a randomized online MCQ
              examination, and receive a QR-verifiable PDF certificate by email.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate(student ? 'dashboard' : 'auth')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 transition-colors cursor-pointer"
              >
                {student ? 'Open student portal' : 'Register as a student'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('verify')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-navy-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Verify certificate
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden bg-navy-900 border border-slate-200">
              <img
                src={HERO_CAMPUS_IMAGE}
                alt="Modern college engineering atrium and lecture gallery"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-navy-950/20 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <p className="text-xs font-medium text-gold-200 mb-1">
                  Academic Integrity Standard
                </p>
                <p className="text-sm leading-relaxed text-slate-100">
                  Every assessment is unlocked only after completing mandatory lecture thresholds and
                  graded securely on the server with signed certificate issuance.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width summary strip below split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden mt-12">
          <div className="bg-white p-6">
            <p className="text-xs text-slate-500 mb-1">Authentication</p>
            <p className="text-lg font-semibold text-navy-900">Email &amp; Mobile OTP</p>
          </div>
          <div className="bg-white p-6">
            <p className="text-xs text-slate-500 mb-1">Video Requirement</p>
            <p className="text-lg font-semibold text-navy-900 tabular-nums">95% minimum</p>
          </div>
          <div className="bg-white p-6">
            <p className="text-xs text-slate-500 mb-1">Assessment Pass Mark</p>
            <p className="text-lg font-semibold text-navy-900 tabular-nums">50% or above</p>
          </div>
          <div className="bg-white p-6">
            <p className="text-xs text-slate-500 mb-1">Credential Format</p>
            <p className="text-lg font-semibold text-navy-900">PDF + QR Verification</p>
          </div>
        </div>
      </section>

      {/* Course Catalog */}
      <section className="max-w-7xl mx-auto px-6 py-14 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-serif-display text-3xl font-semibold text-navy-900 mb-2">
              Available Certification Courses
            </h2>
            <p className="text-sm text-slate-600">
              Watch all mandatory video lectures in sequence to unlock the final MCQ examination.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="text-sm font-semibold text-navy-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go to video learning centre
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {courses.map((course) => {
            const count = videos.filter((v) => v.courseId === course.id && v.mandatory).length;
            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                <div className="aspect-video bg-navy-900 relative overflow-hidden">
                  {course.thumbnailUrl ? (
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/80">
                      <BookOpen className="w-10 h-10" />
                    </div>
                  )}
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                    <span className="font-mono tabular-nums">{course.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.department}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-navy-900 mb-2">{course.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">
                    {course.description}
                  </p>
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {count} mandatory lecture{count === 1 ? '' : 's'} · Pass {course.passingMarksPercent}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id)}
                      className="font-semibold text-navy-900 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Open course
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Workflow Steps */}
      <section className="max-w-7xl mx-auto px-6 py-14 border-t border-slate-200">
        <h2 className="font-serif-display text-3xl font-semibold text-navy-900 mb-10">
          Student Eligibility &amp; Certification Workflow
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              step: '01. Institutional Registration',
              body: 'Submit your name, register number, department, year, college, email, and mobile number. Domain eligibility is verified against approved college domains.',
            },
            {
              step: '02. OTP Identity Verification',
              body: 'Verify your identity using Email OTP or Mobile OTP. Both methods use hashed, expiring one-time passwords linked to the same student profile.',
            },
            {
              step: '03. Mandatory Video Learning',
              body: 'Playback heartbeats record verified watch progress while seek validation prevents skipping ahead past unwatched segments.',
            },
            {
              step: '04. Exam & PDF Certificate',
              body: 'Pass the timed MCQ assessment with 50% or higher to receive a unique AGNI-2026 certificate PDF with embedded QR verification by email.',
            },
          ].map((item) => (
            <div key={item.step} className="pt-4 border-t border-slate-300">
              <h3 className="text-base font-semibold text-navy-900 mb-2">{item.step}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer Note */}
      <section className="max-w-7xl mx-auto px-6 py-10 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>Public QR verification validates directly against authoritative issued certificate records.</span>
        </div>
        <span>AGNI Academy · Approved domains: {approvedDomains.map((d) => `@${d}`).join(', ')}</span>
      </section>
    </div>
  );
}
