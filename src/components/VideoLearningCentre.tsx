import { AlertTriangle, CheckCircle2, Lock, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LECTURE_SLIDES } from '../data/catalog';
import type { Course, LectureVideo, StudentProfile, VideoProgressRecord } from '../types';

interface VideoLearningCentreProps {
  student: StudentProfile | null;
  courses: Course[];
  selectedCourseId: string;
  onSelectCourse: (courseId: string) => void;
  videos: LectureVideo[];
  progressMap: Record<string, VideoProgressRecord>;
  onRecordProgress: (record: VideoProgressRecord) => void;
  onStartExam: (courseId: string) => void;
  onRequireLogin: () => void;
}

function extractYouTubeId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/);
  return match ? match[1] : null;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function VideoLearningCentre({
  student,
  courses,
  selectedCourseId,
  onSelectCourse,
  videos,
  progressMap,
  onRecordProgress,
  onStartExam,
  onRequireLogin,
}: VideoLearningCentreProps) {
  const course = courses.find((c) => c.id === selectedCourseId) || courses[0];
  const courseVideos = videos
    .filter((v) => v.courseId === course?.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const [activeVideoId, setActiveVideoId] = useState<string>(courseVideos[0]?.id || '');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [maxWatched, setMaxWatched] = useState(0);
  const [seekWarning, setSeekWarning] = useState<string | null>(null);
  const [heartbeatNote, setHeartbeatNote] = useState<string | null>(null);

  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const tickRef = useRef<number | null>(null);
  const heartbeatCounterRef = useRef<number>(0);

  const activeVideo = courseVideos.find((v) => v.id === activeVideoId) || courseVideos[0];

  useEffect(() => {
    const first = courseVideos[0]?.id || '';
    if (!courseVideos.some((v) => v.id === activeVideoId)) {
      setActiveVideoId(first);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id, videos.length]);

  // Restore saved progress position whenever switching video
  useEffect(() => {
    setPlaying(false);
    setSeekWarning(null);
    if (!activeVideo) {
      setCurrentTime(0);
      setMaxWatched(0);
      return;
    }
    const existing = progressMap[activeVideo.id];
    const savedMax = existing?.maxWatchedPosition || 0;
    setCurrentTime(savedMax);
    setMaxWatched(savedMax);
    heartbeatCounterRef.current = existing?.heartbeatCount || 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVideo?.id]);

  const commitProgress = (posSeconds: number, force = false) => {
    if (!student || !course || !activeVideo) return;
    const duration = Math.max(1, activeVideo.durationSeconds);
    const clampedMax = Math.min(duration, Math.max(maxWatched, posSeconds));
    const pct = Math.min(100, Math.round((clampedMax / duration) * 100));
    const completed = pct >= course.videoCompletionThreshold;

    heartbeatCounterRef.current += 1;
    const shouldSave = force || completed || heartbeatCounterRef.current % 3 === 0 || pct === 100;
    if (!shouldSave) return;

    const record: VideoProgressRecord = {
      id: `${student.uid}_${activeVideo.id}`,
      studentId: student.uid,
      courseId: course.id,
      videoId: activeVideo.id,
      watchedSeconds: Math.round(clampedMax),
      durationSeconds: duration,
      maxWatchedPosition: Math.round(clampedMax),
      completionPercent: pct,
      completed,
      heartbeatCount: heartbeatCounterRef.current,
      updatedAt: new Date().toISOString(),
    };
    onRecordProgress(record);
    setHeartbeatNote(`Progress saved at ${pct}%`);
  };

  // Interactive lecture deck / YouTube fallback playback timer (1x real-time enforced)
  useEffect(() => {
    if (!playing || !activeVideo || activeVideo.provider === 'mp4') {
      if (tickRef.current) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
      return;
    }

    tickRef.current = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = Math.min(activeVideo.durationSeconds, prev + 1);
        setMaxWatched((prevMax) => {
          const updatedMax = Math.max(prevMax, next);
          if (student && course && (next % 5 === 0 || next >= activeVideo.durationSeconds)) {
            const pct = Math.min(100, Math.round((updatedMax / Math.max(1, activeVideo.durationSeconds)) * 100));
            const completed = pct >= course.videoCompletionThreshold;
            heartbeatCounterRef.current += 1;
            onRecordProgress({
              id: `${student.uid}_${activeVideo.id}`,
              studentId: student.uid,
              courseId: course.id,
              videoId: activeVideo.id,
              watchedSeconds: Math.round(updatedMax),
              durationSeconds: activeVideo.durationSeconds,
              maxWatchedPosition: Math.round(updatedMax),
              completionPercent: pct,
              completed,
              heartbeatCount: heartbeatCounterRef.current,
              updatedAt: new Date().toISOString(),
            });
            setHeartbeatNote(`Progress synced: ${pct}%`);
          }
          return updatedMax;
        });

        if (next >= activeVideo.durationSeconds) {
          setPlaying(false);
        }
        return next;
      });
    }, 1000);

    return () => {
      if (tickRef.current) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, activeVideo?.id, student?.uid, course?.videoCompletionThreshold]);

  // Enforce anti-skip seek protection on custom scrubber & MP4 video
  const handleScrub = (requestedTime: number) => {
    if (!activeVideo) return;
    if (requestedTime > maxWatched + 1.5) {
      setSeekWarning('Skipping ahead is disabled for mandatory lectures. Watch sequentially to record progress.');
      if (htmlVideoRef.current) {
        htmlVideoRef.current.currentTime = maxWatched;
      }
      return;
    }
    setSeekWarning(null);
    setCurrentTime(requestedTime);
    if (htmlVideoRef.current) {
      htmlVideoRef.current.currentTime = requestedTime;
    }
  };

  const handleTogglePlay = () => {
    if (!student) {
      onRequireLogin();
      return;
    }
    setSeekWarning(null);
    if (playing) {
      setPlaying(false);
      commitProgress(currentTime, true);
    } else {
      setPlaying(true);
    }
  };

  if (!course) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 text-center text-sm text-slate-600">
        No courses are published yet.
      </div>
    );
  }

  const mandatoryVideos = courseVideos.filter((v) => v.mandatory);
  const completedMandatory = mandatoryVideos.filter(
    (v) => (progressMap[v.id]?.completionPercent || 0) >= course.videoCompletionThreshold,
  );
  const allMandatoryComplete =
    mandatoryVideos.length > 0 && completedMandatory.length === mandatoryVideos.length;
  const activeDuration = Math.max(1, activeVideo?.durationSeconds || 1);
  const livePercent = Math.min(
    100,
    Math.round((Math.max(maxWatched, progressMap[activeVideo?.id || '']?.maxWatchedPosition || 0) / activeDuration) * 100),
  );

  const ytId = activeVideo?.provider === 'youtube' ? extractYouTubeId(activeVideo.videoUrl) : null;
  const slides = activeVideo ? LECTURE_SLIDES[activeVideo.id] : undefined;
  const activeSlideIndex = slides && slides.length > 0 ? Math.min(slides.length - 1, Math.floor((currentTime / activeDuration) * slides.length)) : 0;
  const activeSlide = slides?.[activeSlideIndex];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header & Course Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            Video Learning Centre · Minimum watch threshold{' '}
            <span className="font-mono tabular-nums">{course.videoCompletionThreshold}%</span>
          </p>
          <h1 className="font-serif-display text-3xl font-semibold text-navy-900">{course.title}</h1>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {courses.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCourse(c.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                c.id === course.id
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {c.code}
            </button>
          ))}
        </div>
      </div>

      {/* Two-zone Learning Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Lecture Player */}
        <div className="lg:col-span-8 space-y-4">
          {activeVideo ? (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {/* Stage */}
              <div className="aspect-video bg-navy-950 relative flex flex-col justify-between">
                {ytId ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : activeVideo.provider === 'mp4' && activeVideo.videoUrl ? (
                  <video
                    ref={htmlVideoRef}
                    src={activeVideo.videoUrl}
                    onTimeUpdate={(e) => {
                      const vid = e.currentTarget;
                      if (vid.currentTime > maxWatched + 2) {
                        vid.currentTime = maxWatched;
                        setSeekWarning('Skipping ahead is disabled for mandatory lectures.');
                        return;
                      }
                      setCurrentTime(vid.currentTime);
                      setMaxWatched((m) => Math.max(m, vid.currentTime));
                      commitProgress(vid.currentTime);
                    }}
                    onSeeking={(e) => {
                      const vid = e.currentTarget;
                      if (vid.currentTime > maxWatched + 1.5) {
                        vid.currentTime = maxWatched;
                        setSeekWarning('Seeking past unwatched video content is not permitted.');
                      }
                    }}
                    onEnded={() => commitProgress(activeVideo.durationSeconds, true)}
                    controls
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <div className="w-full h-full p-6 sm:p-10 flex flex-col justify-between text-white">
                    <div className="flex items-center justify-between text-xs text-gold-200">
                      <span>{course.code} · {course.department}</span>
                      <span className="font-mono tabular-nums">
                        Slide {activeSlideIndex + 1}/{slides?.length || 1}
                      </span>
                    </div>

                    <div className="my-auto max-w-2xl">
                      <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-white mb-4">
                        {activeSlide ? activeSlide.title : activeVideo.title}
                      </h2>
                      {activeSlide ? (
                        <ul className="space-y-2 text-sm text-slate-200 leading-relaxed mb-5">
                          {activeSlide.points.map((pt) => (
                            <li key={pt} className="flex items-start gap-2.5">
                              <span className="text-gold-200 mt-0.5">—</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-200 leading-relaxed mb-5">
                          {activeVideo.description || 'Mandatory recorded course module.'}
                        </p>
                      )}
                      {activeSlide?.formula && (
                        <div className="inline-block font-mono text-sm sm:text-base text-gold-200 bg-navy-900 border border-navy-700 rounded-lg px-4 py-2 tabular-nums">
                          {activeSlide.formula}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>Instructor: {course.instructor}</span>
                      <span className="font-mono tabular-nums">1x Playback Enforced</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Controls & Anti-Skip Tracker */}
              <div className="p-5 sm:p-6 space-y-4 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-navy-900">{activeVideo.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{activeVideo.description}</p>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-navy-900 font-semibold shrink-0">
                    {livePercent}% watched
                  </div>
                </div>

                {/* Scrubber with locked range indicator */}
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-navy-900 text-white hover:bg-navy-800 transition-colors shrink-0 cursor-pointer"
                      aria-label={playing ? 'Pause lecture' : 'Play lecture'}
                    >
                      {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </button>
                    <div className="flex-1">
                      <input
                        type="range"
                        min={0}
                        max={activeDuration}
                        step={1}
                        value={currentTime}
                        onChange={(e) => handleScrub(Number(e.target.value))}
                        aria-label="Lecture playback timeline"
                        className="w-full accent-navy-900 cursor-pointer"
                      />
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 mt-1">
                        <span>{formatClock(currentTime)}</span>
                        <span>Verified up to {formatClock(maxWatched)}</span>
                        <span>{formatClock(activeDuration)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleScrub(0)}
                      className="p-2 text-slate-600 hover:text-navy-900 border border-slate-200 rounded-lg cursor-pointer"
                      aria-label="Restart lecture"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  {ytId && (
                    <p className="text-xs text-slate-500">
                      For embedded YouTube videos, click Play above while watching so playback
                      heartbeats verify your sequential watch time.
                    </p>
                  )}

                  {seekWarning && (
                    <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{seekWarning}</span>
                    </div>
                  )}

                  {!student && (
                    <div className="flex items-center justify-between gap-3 text-xs text-navy-900 bg-navy-50 border border-navy-100 rounded-lg px-3.5 py-2.5">
                      <span>Sign in and verify your student account to save watch progress.</span>
                      <button
                        type="button"
                        onClick={onRequireLogin}
                        className="font-semibold underline whitespace-nowrap cursor-pointer"
                      >
                        Login now
                      </button>
                    </div>
                  )}

                  {heartbeatNote && student && (
                    <p className="text-xs text-slate-500">{heartbeatNote}</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              No lectures added for this course yet.
            </div>
          )}
        </div>

        {/* Right: Syllabus Checklist & Exam Gate */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-900">Course Syllabus</h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {completedMandatory.length}/{mandatoryVideos.length} done
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {courseVideos.map((vid) => {
                const prog = progressMap[vid.id];
                const pct = prog?.completionPercent || 0;
                const done = pct >= course.videoCompletionThreshold;
                const isActive = vid.id === activeVideo?.id;
                return (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => setActiveVideoId(vid.id)}
                    className={`w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors cursor-pointer ${
                      isActive ? 'bg-navy-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className={`text-sm leading-snug ${isActive ? 'font-semibold text-navy-900' : 'font-medium text-slate-800'}`}>
                          {vid.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 tabular-nums">
                          {vid.mandatory ? 'Mandatory' : 'Optional'} · {formatClock(vid.durationSeconds)} · {pct}%
                        </p>
                      </div>
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Play className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-navy-900 mb-1">Online Examination Gate</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Complete every mandatory video to at least{' '}
                <span className="font-mono tabular-nums font-medium">{course.videoCompletionThreshold}%</span>{' '}
                to unlock the timed MCQ examination. Passing score:{' '}
                <span className="font-mono tabular-nums font-medium">{course.passingMarksPercent}%</span>.
              </p>
            </div>

            {allMandatoryComplete && student?.status === 'approved' ? (
              <button
                type="button"
                onClick={() => onStartExam(course.id)}
                className="w-full py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 transition-colors cursor-pointer"
              >
                Start final examination
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-slate-500 bg-slate-100 rounded-lg cursor-not-allowed"
              >
                <Lock className="w-4 h-4" />
                {!student
                  ? 'Sign in to unlock'
                  : student.status !== 'approved'
                    ? 'Awaiting college approval'
                    : `Complete ${mandatoryVideos.length - completedMandatory.length} remaining`}
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
