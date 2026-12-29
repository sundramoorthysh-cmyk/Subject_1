import {
  Award,
  BookOpen,
  Database,
  Download,
  FileSpreadsheet,
  Globe,
  HelpCircle,
  LayoutDashboard,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { DEPARTMENTS } from '../data/catalog';
import { downloadCertificatePdfApi } from '../lib/api';
import type {
  AdminTab,
  AssessmentConfig,
  CertificateRecord,
  CollegeDomain,
  Course,
  EmailLogRecord,
  LectureVideo,
  QuestionItem,
  StudentProfile,
  TestAttempt,
  VideoProvider,
} from '../types';

interface AdminDashboardProps {
  students: StudentProfile[];
  courses: Course[];
  videos: LectureVideo[];
  questions: QuestionItem[];
  assessments: AssessmentConfig[];
  attempts: TestAttempt[];
  certificates: CertificateRecord[];
  emailLogs: EmailLogRecord[];
  domains: CollegeDomain[];
  onSeedCatalog: () => Promise<void>;
  onUpdateStudentStatus: (uid: string, status: 'approved' | 'rejected' | 'pending') => Promise<void>;
  onSaveCourse: (course: Course) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  onSaveVideo: (video: LectureVideo) => Promise<void>;
  onDeleteVideo: (videoId: string) => Promise<void>;
  onSaveQuestion: (q: QuestionItem) => Promise<void>;
  onDeleteQuestion: (qId: string) => Promise<void>;
  onSaveAssessment: (a: AssessmentConfig) => Promise<void>;
  onToggleCertificateStatus: (certId: string, status: 'issued' | 'revoked') => Promise<void>;
  onSaveDomain: (d: CollegeDomain) => Promise<void>;
  onDeleteDomain: (id: string) => Promise<void>;
}

export function AdminDashboard({
  students,
  courses,
  videos,
  questions,
  assessments,
  attempts,
  certificates,
  emailLogs,
  domains,
  onSeedCatalog,
  onUpdateStudentStatus,
  onSaveCourse,
  onDeleteCourse,
  onSaveVideo,
  onDeleteVideo,
  onSaveQuestion,
  onDeleteQuestion,
  onSaveAssessment,
  onToggleCertificateStatus,
  onSaveDomain,
  onDeleteDomain,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [notice, setNotice] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Student filters
  const [studentQuery, setStudentQuery] = useState('');
  const [studentFilter, setStudentFilter] = useState<'all' | 'approved' | 'pending' | 'rejected'>('all');

  // New Course Form
  const [cCode, setCCode] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cDept, setCDept] = useState('ECE');
  const [cInstructor, setCInstructor] = useState('Dr. S. Sundramoorthy');
  const [cThreshold, setCThreshold] = useState(95);
  const [cPass, setCPass] = useState(50);

  // New Video Form
  const [vCourseId, setVCourseId] = useState(courses[0]?.id || '');
  const [vTitle, setVTitle] = useState('');
  const [vProvider, setVProvider] = useState<VideoProvider>('youtube');
  const [vUrl, setVUrl] = useState('');
  const [vDuration, setVDuration] = useState(300);
  const [vMandatory, setVMandatory] = useState(true);

  // New Question Form
  const [qCourseId, setQCourseId] = useState(courses[0]?.id || '');
  const [qPrompt, setQPrompt] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState(0);
  const [qMarks, setQMarks] = useState(10);

  // New Domain Form
  const [dDomain, setDDomain] = useState('');
  const [dCollege, setDCollege] = useState('');
  const [dAuto, setDAuto] = useState(true);

  const nav: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
    { id: 'courses', label: 'Courses & Videos', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'questions', label: 'Questions & Exam', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'reports', label: 'Marks Reports', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'certificates', label: 'Certificates & Logs', icon: <Award className="w-4 h-4" /> },
    { id: 'domains', label: 'College Domains', icon: <Globe className="w-4 h-4" /> },
  ];

  const handleSeed = async () => {
    setSeeding(true);
    setNotice(null);
    try {
      await onSeedCatalog();
      setNotice('Default catalog (@act.edu.in domain, 3 courses, 6 lectures, assessments & questions) saved to Firestore.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Seeding failed.');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cCode.trim() || !cTitle.trim()) return;
    const now = new Date().toISOString();
    const id = cCode.trim().toLowerCase().replace(/[^a-z0-9_\-]/g, '-');
    await onSaveCourse({
      id,
      code: cCode.trim().toUpperCase(),
      title: cTitle.trim(),
      department: cDept,
      description: `${cTitle.trim()} — institutional online module with mandatory lectures and certification exam.`,
      instructor: cInstructor.trim() || 'Faculty Coordinator',
      signatoryName: 'Dr. S. Sundramoorthy',
      signatoryDesignation: 'Head of Department & Coordinator, AGNI Academy',
      videoCompletionThreshold: cThreshold,
      passingMarksPercent: cPass,
      published: true,
      createdAt: now,
      updatedAt: now,
    });
    setCCode('');
    setCTitle('');
    setNotice('Course saved to Firestore.');
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCourse = vCourseId || courses[0]?.id;
    if (!targetCourse || !vTitle.trim()) return;
    const now = new Date().toISOString();
    const count = videos.filter((v) => v.courseId === targetCourse).length;
    await onSaveVideo({
      id: `vid-${Date.now()}`,
      courseId: targetCourse,
      title: vTitle.trim(),
      description: 'Mandatory lecture recording.',
      provider: vProvider,
      videoUrl: vUrl.trim(),
      durationSeconds: Math.max(10, Number(vDuration) || 60),
      orderIndex: count + 1,
      mandatory: vMandatory,
      createdAt: now,
      updatedAt: now,
    });
    setVTitle('');
    setVUrl('');
    setNotice('Lecture video added.');
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCourse = qCourseId || courses[0]?.id;
    if (!targetCourse || !qPrompt.trim() || !qOpt0.trim() || !qOpt1.trim() || !qOpt2.trim() || !qOpt3.trim()) {
      return;
    }
    const now = new Date().toISOString();
    await onSaveQuestion({
      id: `q-${Date.now()}`,
      courseId: targetCourse,
      prompt: qPrompt.trim(),
      options: [qOpt0.trim(), qOpt1.trim(), qOpt2.trim(), qOpt3.trim()],
      correctOptionIndex: qCorrect,
      marks: Math.max(1, Number(qMarks) || 10),
      createdAt: now,
      updatedAt: now,
    });
    setQPrompt('');
    setQOpt0('');
    setQOpt1('');
    setQOpt2('');
    setQOpt3('');
    setNotice('MCQ added to question bank.');
  };

  const handleCreateDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = dDomain.trim().toLowerCase().replace(/^@/, '');
    if (!cleaned || !dCollege.trim()) return;
    await onSaveDomain({
      id: `domain-${cleaned.replace(/[^a-z0-9]/g, '-')}`,
      domain: cleaned,
      collegeName: dCollege.trim(),
      autoApprove: dAuto,
      active: true,
      createdAt: new Date().toISOString(),
    });
    setDDomain('');
    setDCollege('');
    setNotice(`Approved domain @${cleaned} added.`);
  };

  const exportCsv = () => {
    const header = ['Attempt ID', 'Student', 'Register No', 'Department', 'Course', 'Score', 'Total', 'Percentage', 'Status', 'Submitted At'];
    const rows = attempts.map((a) => [
      a.id,
      a.studentName || a.studentId,
      a.registerNumber || '',
      a.department || '',
      a.courseName || a.courseId,
      String(a.score),
      String(a.totalMarks),
      String(a.percentage),
      a.status,
      a.submittedAt,
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agni-academy-marks-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredStudents = students.filter((s) => {
    const matchesStatus = studentFilter === 'all' || s.status === studentFilter;
    const q = studentQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.registerNumber.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const passedCount = attempts.filter((a) => a.passed).length;
  const failedCount = attempts.length - passedCount;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="px-3 py-2 mb-2 border-b border-slate-100">
            <p className="text-xs text-slate-500">Administration</p>
            <p className="font-serif-display text-lg font-semibold text-navy-900">Control Panel</p>
          </div>
          {nav.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-lg transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-navy-900 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {notice && (
            <div className="text-xs text-navy-900 bg-navy-50 border border-navy-100 rounded-lg px-4 py-3">
              {notice}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif-display text-3xl font-semibold text-navy-900">
                    Platform Overview
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Manage student eligibility, mandatory course videos, MCQ banks, and certificates.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeed()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Database className="w-4 h-4" />
                  {seeding ? 'Syncing...' : 'Sync default catalog to Firestore'}
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-white p-5">
                  <p className="text-xs text-slate-500">Students</p>
                  <p className="text-2xl font-semibold text-navy-900 tabular-nums mt-1">{students.length}</p>
                </div>
                <div className="bg-white p-5">
                  <p className="text-xs text-slate-500">Pending Approval</p>
                  <p className="text-2xl font-semibold text-amber-700 tabular-nums mt-1">
                    {students.filter((s) => s.status === 'pending').length}
                  </p>
                </div>
                <div className="bg-white p-5">
                  <p className="text-xs text-slate-500">Courses</p>
                  <p className="text-2xl font-semibold text-navy-900 tabular-nums mt-1">{courses.length}</p>
                </div>
                <div className="bg-white p-5">
                  <p className="text-xs text-slate-500">Certificates</p>
                  <p className="text-2xl font-semibold text-emerald-700 tabular-nums mt-1">
                    {certificates.filter((c) => c.status === 'issued').length}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-semibold text-navy-900">Examination Pass Rate Summary</h2>
                {attempts.length === 0 ? (
                  <p className="text-sm text-slate-500">No examination attempts recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>Passed (≥ 50%): {passedCount}</span>
                      <span>Not eligible (&lt; 50%): {failedCount}</span>
                    </div>
                    <div className="h-4 bg-slate-100 rounded-lg overflow-hidden flex">
                      <div
                        className="bg-emerald-600 h-full"
                        style={{ width: `${(passedCount / attempts.length) * 100}%` }}
                      />
                      <div
                        className="bg-rose-500 h-full"
                        style={{ width: `${(failedCount / attempts.length) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'students' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h1 className="font-serif-display text-2xl font-semibold text-navy-900">
                  Student Management
                </h1>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['all', 'approved', 'pending', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStudentFilter(st)}
                      className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md cursor-pointer ${
                        studentFilter === st ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="search"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Search by name, register number, email, or department..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">Student</th>
                      <th className="py-2.5 pr-4 font-medium">Register No.</th>
                      <th className="py-2.5 pr-4 font-medium">Dept / Year</th>
                      <th className="py-2.5 pr-4 font-medium">Status</th>
                      <th className="py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No matching students found.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => (
                        <tr key={s.uid} className="hover:bg-slate-50">
                          <td className="py-3 pr-4">
                            <p className="font-medium text-navy-900">{s.name}</p>
                            <p className="text-xs text-slate-500">{s.email}</p>
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs tabular-nums text-slate-700">
                            {s.registerNumber}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-600">
                            {s.department} · {s.year}
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium capitalize">
                            <span
                              className={
                                s.status === 'approved'
                                  ? 'text-emerald-700'
                                  : s.status === 'rejected'
                                    ? 'text-rose-700'
                                    : 'text-amber-700'
                              }
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="py-3 text-right space-x-2 whitespace-nowrap">
                            {s.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => void onUpdateStudentStatus(s.uid, 'approved')}
                                className="px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-300 rounded hover:bg-emerald-50 cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {s.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => void onUpdateStudentStatus(s.uid, 'rejected')}
                                className="px-2.5 py-1 text-xs font-semibold text-rose-800 border border-rose-300 rounded hover:bg-rose-50 cursor-pointer"
                              >
                                Reject
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'courses' && (
            <div className="space-y-6">
              {/* Create Course */}
              <form onSubmit={handleCreateCourse} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-semibold text-navy-900">Create / Update Course</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={cCode}
                    onChange={(e) => setCCode(e.target.value)}
                    placeholder="Code (e.g. ME2301)"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    required
                    value={cTitle}
                    onChange={(e) => setCTitle(e.target.value)}
                    placeholder="Course Title"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg sm:col-span-2"
                  />
                  <select
                    value={cDept}
                    onChange={(e) => setCDept(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={cThreshold}
                    onChange={(e) => setCThreshold(Number(e.target.value))}
                    placeholder="Video % (95)"
                    className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={cPass}
                    onChange={(e) => setCPass(Number(e.target.value))}
                    placeholder="Pass % (50)"
                    className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <input
                    value={cInstructor}
                    onChange={(e) => setCInstructor(e.target.value)}
                    placeholder="Instructor name"
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save course
                  </button>
                </div>
              </form>

              {/* Add Video */}
              <form onSubmit={handleCreateVideo} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-semibold text-navy-900">Add Mandatory Lecture Video</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={vCourseId || courses[0]?.id || ''}
                    onChange={(e) => setVCourseId(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                    ))}
                  </select>
                  <input
                    required
                    value={vTitle}
                    onChange={(e) => setVTitle(e.target.value)}
                    placeholder="Lecture title"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <select
                    value={vProvider}
                    onChange={(e) => setVProvider(e.target.value as VideoProvider)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="youtube">YouTube URL</option>
                    <option value="mp4">Direct MP4 URL</option>
                    <option value="interactive">Interactive Lecture Deck</option>
                  </select>
                  <input
                    value={vUrl}
                    onChange={(e) => setVUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="number"
                    min={10}
                    max={36000}
                    value={vDuration}
                    onChange={(e) => setVDuration(Number(e.target.value))}
                    placeholder="Duration (seconds)"
                    className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                  <label className="flex items-center gap-2 text-sm text-slate-700 px-1">
                    <input
                      type="checkbox"
                      checked={vMandatory}
                      onChange={(e) => setVMandatory(e.target.checked)}
                    />
                    Mandatory for exam unlock
                  </label>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add video
                </button>
              </form>

              {/* List */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-semibold text-navy-900">Published Courses &amp; Videos</h2>
                <div className="divide-y divide-slate-200">
                  {courses.map((c) => (
                    <div key={c.id} className="py-4 space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-navy-900">
                            <span className="font-mono text-xs mr-2">{c.code}</span>
                            {c.title}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            Watch threshold {c.videoCompletionThreshold}% · Pass mark {c.passingMarksPercent}% · {c.instructor}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onDeleteCourse(c.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                          aria-label={`Delete ${c.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <ul className="pl-4 space-y-1 text-xs text-slate-600">
                        {videos.filter((v) => v.courseId === c.id).map((v) => (
                          <li key={v.id} className="flex items-center justify-between gap-2">
                            <span>
                              {v.title} · {v.provider} · {v.durationSeconds}s · {v.mandatory ? 'Mandatory' : 'Optional'}
                            </span>
                            <button
                              type="button"
                              onClick={() => void onDeleteVideo(v.id)}
                              className="text-slate-400 hover:text-rose-700 cursor-pointer"
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'questions' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateQuestion} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-semibold text-navy-900">Add MCQ Question</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={qCourseId || courses[0]?.id || ''}
                    onChange={(e) => setQCourseId(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={qMarks}
                    onChange={(e) => setQMarks(Number(e.target.value))}
                    placeholder="Marks"
                    className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Enter MCQ question prompt..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required value={qOpt0} onChange={(e) => setQOpt0(e.target.value)} placeholder="Option A" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input required value={qOpt1} onChange={(e) => setQOpt1(e.target.value)} placeholder="Option B" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input required value={qOpt2} onChange={(e) => setQOpt2(e.target.value)} placeholder="Option C" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input required value={qOpt3} onChange={(e) => setQOpt3(e.target.value)} placeholder="Option D" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="text-xs text-slate-600 flex items-center gap-2">
                    Correct option:
                    <select
                      value={qCorrect}
                      onChange={(e) => setQCorrect(Number(e.target.value))}
                      className="px-2.5 py-1.5 border border-slate-300 rounded"
                    >
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </label>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
                  >
                    Add question
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-semibold text-navy-900">Test Settings</h2>
                <div className="divide-y divide-slate-100">
                  {assessments.map((a) => (
                    <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-medium text-navy-900">{a.title}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {a.durationMinutes} min · Pass {a.passingPercent}% · Max {a.maxAttempts} attempts · Shuffle {a.shuffleQuestions ? 'On' : 'Off'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void onSaveAssessment({
                            ...a,
                            shuffleQuestions: !a.shuffleQuestions,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                      >
                        Toggle shuffle
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="text-base font-semibold text-navy-900">
                  Saved Firestore Question Bank ({questions.length})
                </h2>
                {questions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Click “Sync default catalog to Firestore” in Overview to populate starter MCQs.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {questions.map((q) => (
                      <div key={q.id} className="py-3 flex items-start justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-navy-900">{q.prompt}</p>
                          <p className="text-xs text-slate-500 mt-1 tabular-nums">
                            {q.courseId.toUpperCase()} · {q.marks} marks · Correct: Option {String.fromCharCode(65 + q.correctOptionIndex)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onDeleteQuestion(q.id)}
                          className="text-xs text-rose-700 hover:underline shrink-0 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-serif-display text-2xl font-semibold text-navy-900">
                  Marks &amp; Performance Reports
                </h1>
                <button
                  type="button"
                  disabled={attempts.length === 0}
                  onClick={exportCsv}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">Student</th>
                      <th className="py-2.5 pr-4 font-medium">Course</th>
                      <th className="py-2.5 pr-4 font-medium text-right">Score</th>
                      <th className="py-2.5 pr-4 font-medium text-right">%</th>
                      <th className="py-2.5 font-medium">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attempts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No assessment attempts recorded yet.
                        </td>
                      </tr>
                    ) : (
                      attempts.map((a) => (
                        <tr key={a.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-4">
                            <p className="font-medium text-navy-900">{a.studentName || a.studentId}</p>
                            <p className="text-xs font-mono text-slate-500 tabular-nums">{a.registerNumber}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-700">{a.courseName || a.courseId}</td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs">
                            {a.score}/{a.totalMarks}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums font-semibold">
                            {a.percentage}%
                          </td>
                          <td className="py-3 text-xs font-semibold">
                            <span className={a.passed ? 'text-emerald-700' : 'text-rose-700'}>
                              {a.passed ? 'Eligible' : 'Not eligible'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'certificates' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h1 className="font-serif-display text-2xl font-semibold text-navy-900">
                  Certificate Management
                </h1>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 pr-4 font-medium">Certificate ID</th>
                        <th className="py-2.5 pr-4 font-medium">Student</th>
                        <th className="py-2.5 pr-4 font-medium">Course</th>
                        <th className="py-2.5 pr-4 font-medium">Status</th>
                        <th className="py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {certificates.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-500">
                            No certificates issued yet.
                          </td>
                        </tr>
                      ) : (
                        certificates.map((c) => (
                          <tr key={c.certificateId}>
                            <td className="py-3 pr-4 font-mono text-xs font-semibold tabular-nums text-navy-900">
                              {c.certificateId}
                            </td>
                            <td className="py-3 pr-4">
                              <p className="font-medium text-navy-900">{c.studentName}</p>
                              <p className="text-xs font-mono text-slate-500">{c.registerNumber}</p>
                            </td>
                            <td className="py-3 pr-4 text-xs text-slate-700">
                              {c.courseName} · {c.percentage}%
                            </td>
                            <td className="py-3 pr-4 text-xs font-semibold capitalize">
                              <span className={c.status === 'issued' ? 'text-emerald-700' : 'text-rose-700'}>
                                {c.status}
                              </span>
                            </td>
                            <td className="py-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => void downloadCertificatePdfApi(c)}
                                className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                              >
                                PDF
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void onToggleCertificateStatus(
                                    c.certificateId,
                                    c.status === 'issued' ? 'revoked' : 'issued',
                                  )
                                }
                                className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                              >
                                {c.status === 'issued' ? 'Revoke' : 'Restore'}
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="text-base font-semibold text-navy-900">Email Delivery Audit Logs</h2>
                {emailLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">No certificate email delivery records logged yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {emailLogs.map((l) => (
                      <div key={l.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-medium text-navy-900">
                            {l.certificateId} → {l.recipientEmail}
                          </p>
                          {l.error && <p className="text-slate-500 mt-0.5">{l.error}</p>}
                        </div>
                        <span className="font-mono text-slate-700">{l.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'domains' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateDomain} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h1 className="font-serif-display text-2xl font-semibold text-navy-900">
                  Approved College Domains
                </h1>
                <p className="text-xs text-slate-600">
                  Institutional email domains listed here receive automatic eligibility approval upon verification.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={dDomain}
                    onChange={(e) => setDDomain(e.target.value)}
                    placeholder="e.g. act.edu.in"
                    className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                  <input
                    required
                    value={dCollege}
                    onChange={(e) => setDCollege(e.target.value)}
                    placeholder="Institution Name"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={dAuto}
                      onChange={(e) => setDAuto(e.target.checked)}
                    />
                    Auto-approve verified students
                  </label>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
                  >
                    Add domain
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {domains.map((d) => (
                  <div key={d.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-mono font-semibold text-navy-900">@{d.domain}</p>
                      <p className="text-xs text-slate-500">
                        {d.collegeName} · Auto-approve: {d.autoApprove ? 'Enabled' : 'Disabled'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteDomain(d.id)}
                      className="text-xs text-rose-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
