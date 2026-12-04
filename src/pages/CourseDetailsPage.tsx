import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Captions,
  CheckCircle2,
  Clock,
  Lock,
  Pin,
  PlayCircle,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDuration, formatInr } from '../lib/courseRules';
import type { CourseSummary, LessonItem } from '../types/coursex';

export function CourseDetailsPage({ slug }: { slug: string }) {
  const { navigate } = useAuth();
  const [course, setCourse] = useState<CourseSummary | null>(null);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiRequest<{ course: CourseSummary; lessons: LessonItem[] }>(`/api/courses/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) {
          setCourse(res.course);
          setLessons(res.lessons || []);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load course.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-80 animate-pulse rounded-xl border border-white/10 bg-[#0B1120]" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Course Unavailable</h1>
        <p className="mt-2 text-sm text-slate-400">{error || 'Course could not be found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/courses')}
          className="mt-6 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
        >
          Back to Courses
        </button>
      </div>
    );
  }

  const totalSeconds = lessons.reduce((acc, l) => acc + Number(l.duration_seconds || 0), 0);
  const latestPayment = course.latest_payment;
  const isPending = latestPayment?.status === 'pending';
  const isRejected = latestPayment?.status === 'rejected';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('/courses')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Courses
      </button>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main Course Info & Syllabus */}
        <div className="lg:col-span-8 space-y-8">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              {course.is_pinned && (
                <span
                  data-testid="pinned-course-badge"
                  className="inline-flex items-center gap-1 rounded border border-[#A855F7]/50 bg-[#7C3AED]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E9D5FF]"
                >
                  <Pin className="h-2.5 w-2.5" />
                  PINNED · FEATURED
                </span>
              )}
              <span className="font-semibold text-[#38BDF8]">{course.category}</span>
              {course.language && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-200">{course.language}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{course.level}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{lessons.length} Video Lessons</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDuration(totalSeconds)} Total</span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
              {course.title}
            </h1>
            {course.subtitle && (
              <p className="mt-3 text-base leading-relaxed text-slate-300">{course.subtitle}</p>
            )}

            <div className="mt-4 flex items-center gap-2 text-sm text-slate-300">
              <UserIcon className="h-4 w-4 text-[#A855F7]" />
              <span>
                Instructor: <strong className="text-white">{course.instructor_name}</strong>
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">About This Course</h2>
            <p className="text-sm leading-relaxed text-slate-300">{course.description}</p>

            {course.what_you_learn && course.what_you_learn.length > 0 && (
              <div className="pt-3 border-t border-white/10">
                <h3 className="text-sm font-semibold text-white mb-3">What You Will Learn</h3>
                <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {course.what_you_learn.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Video Captions */}
          {(() => {
            const allCaptions = lessons.flatMap((l) => l.captions || []);
            if (allCaptions.length === 0) return null;
            return (
              <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Captions className="h-5 w-5 text-[#38BDF8]" />
                  <h2 className="font-display text-lg font-bold text-white">Video Captions</h2>
                </div>
                <ol className="space-y-2.5">
                  {allCaptions.map((cap, idx) => (
                    <li
                      key={`${idx}-${cap}`}
                      className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#060913] px-4 py-3 text-sm text-slate-200"
                    >
                      <span className="font-mono text-xs font-bold text-[#A855F7] mt-0.5">
                        0{idx + 1}
                      </span>
                      <span>{cap}</span>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })()}

          {/* Syllabus */}
          <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <h2 className="font-display text-lg font-bold text-white">Course Curriculum</h2>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {lessons.length} lessons · {formatDuration(totalSeconds)}
              </span>
            </div>

            {lessons.length === 0 ? (
              <p className="py-6 text-sm text-slate-400">Lessons are being prepared for this course.</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {lessons.map((lesson) => {
                  const isPendingVideo = lesson.video_status === 'pending_upload';
                  return (
                    <li key={lesson.id} className="flex items-center justify-between gap-4 py-4">
                      <div className="flex items-start gap-3 min-w-0">
                        {isPendingVideo ? (
                          <Clock
                            className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                            aria-label="Video pending upload"
                          />
                        ) : lesson.locked ? (
                          <Lock
                            className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                            aria-label="Locked lesson"
                          />
                        ) : (
                          <PlayCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                            aria-label="Unlocked lesson"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white">{lesson.title}</p>
                          {lesson.description && (
                            <p className="mt-0.5 text-xs text-slate-400">{lesson.description}</p>
                          )}
                          {isPendingVideo && (
                            <p className="mt-1 text-[11px] font-medium text-amber-300/90">
                              Video upload in progress
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400 tabular-nums">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(lesson.duration_seconds)}
                        </span>
                        {!lesson.locked && !isPendingVideo && (
                          <button
                            type="button"
                            onClick={() => navigate(`/learn/${course.slug}/${lesson.id}`)}
                            className="rounded-md bg-[#7C3AED]/20 px-2.5 py-1 text-xs font-semibold text-[#A855F7] hover:bg-[#7C3AED]/30"
                          >
                            Watch
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Sticky Purchase Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 overflow-hidden rounded-xl border border-white/10 bg-[#0B1120]">
            <div className="aspect-video w-full bg-[#060913]">
              <img
                src={course.thumbnail_url}
                alt={course.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-xs text-slate-400">
                    {course.is_published === false ? 'Launch Enrollment Fee' : 'One-Time Enrollment'}
                  </span>
                  <p className="font-mono text-3xl font-extrabold text-white tabular-nums">
                    {formatInr(course.price_inr)}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#38BDF8]">
                  {course.is_published === false ? 'Coming Soon' : 'Lifetime Access'}
                </span>
              </div>

              {course.is_published === false ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
                    This course syllabus is ready ({course.ready_lesson_count ?? 0}/{lessons.length} MP4 videos uploaded). Purchasing will open as soon as all video lessons are published by the CourseX admin.
                  </div>
                  <button
                    type="button"
                    disabled
                    className="flex w-full min-h-[44px] items-center justify-center rounded-lg border border-white/15 bg-[#060913] px-5 py-2.5 text-sm font-semibold text-slate-400 cursor-not-allowed"
                  >
                    Awaiting Video Upload
                  </button>
                </div>
              ) : course.enrolled ? (
                <button
                  type="button"
                  onClick={() => navigate(`/learn/${course.slug}`)}
                  className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <PlayCircle className="h-4 w-4" />
                  Watch Course Now
                </button>
              ) : isPending ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
                    Your payment (UTR <span className="font-mono font-semibold">{latestPayment.transaction_id}</span>) is currently <strong>Pending Verification</strong>. Videos unlock automatically once approved by admin.
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/payments')}
                    className="flex w-full min-h-[44px] items-center justify-center rounded-lg border border-white/15 bg-[#060913] px-5 py-2.5 text-sm font-semibold text-white hover:border-white/30"
                  >
                    View Payment Status
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {isRejected && (
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                      Previous payment was rejected ({latestPayment.admin_note || 'Verification failed'}). You may submit a new verified payment below.
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/checkout/${course.slug}`)}
                    className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    Buy Now — {formatInr(course.price_inr)}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="space-y-2 border-t border-white/10 pt-4 text-xs text-slate-400">
                <p className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#A855F7] shrink-0" />
                  Official famX UPI payment verification
                </p>
                <p className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#38BDF8] shrink-0" />
                  Videos unlock after admin confirmation
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
