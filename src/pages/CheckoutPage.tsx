import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDuration, formatInr } from '../lib/courseRules';
import type { CourseSummary, LessonItem } from '../types/coursex';

export function CheckoutPage({ slug }: { slug: string }) {
  const { user, authLoading, settings, navigate } = useAuth();
  const [course, setCourse] = useState<CourseSummary | null>(null);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ course: CourseSummary; lessons: LessonItem[] }>(`/api/courses/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) {
          setCourse(res.course);
          setLessons(res.lessons || []);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load checkout.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading || authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-xl border border-white/10 bg-[#0B1120]" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Checkout Unavailable</h1>
        <p className="mt-2 text-sm text-slate-400">{error || 'Course not found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/courses')}
          className="mt-6 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Browse Courses
        </button>
      </div>
    );
  }

  const totalDuration = lessons.reduce((acc, l) => acc + Number(l.duration_seconds || 0), 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(`/courses/${course.slug}`)}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Course Details
      </button>

      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
          Step 1 of 2 · Order Summary
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">Checkout</h1>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6">
            <h2 className="font-display text-base font-bold text-white">Selected Course</h2>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row">
              <img
                src={course.thumbnail_url}
                alt={course.title}
                referrerPolicy="no-referrer"
                className="h-28 w-full rounded-lg object-cover sm:w-40 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#38BDF8]">{course.category} · {course.level}</p>
                <h3 className="mt-1 font-display text-lg font-bold text-white">{course.title}</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Instructor: <span className="text-slate-200">{course.instructor_name}</span>
                </p>
                <p className="mt-2 font-mono text-xs text-slate-400 tabular-nums">
                  {lessons.length} video lessons · {formatDuration(totalDuration)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-white">Payment Method</h2>
            <div className="rounded-lg border border-[#7C3AED]/40 bg-[#7C3AED]/10 p-4">
              <p className="text-sm font-semibold text-white">Direct famX UPI QR Payment Only</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                You will scan our official famX QR code (<span className="font-mono text-white">{settings.upi_id}</span>), pay {formatInr(course.price_inr)}, and upload your screenshot + Transaction ID for manual admin approval.
              </p>
            </div>

            {!user && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                Please sign in or create a CourseX student account to attach this purchase permanently to your profile.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-white">Payment Summary</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-300">
                <span>Course Price</span>
                <span className="font-mono tabular-nums">{formatInr(course.price_inr)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Platform Fee</span>
                <span className="font-mono tabular-nums">₹0</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
                <span>Total Payable</span>
                <span className="font-mono text-xl text-[#A855F7] tabular-nums">
                  {formatInr(course.price_inr)}
                </span>
              </div>
            </div>

            {course.enrolled ? (
              <button
                type="button"
                onClick={() => navigate(`/learn/${course.slug}`)}
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-4 w-4" />
                Already Unlocked · Watch Course
              </button>
            ) : !user ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => navigate(`/login?redirect=${encodeURIComponent(`/pay/${course.slug}`)}`)}
                  className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#7C3AED] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9]"
                >
                  Sign In to Pay {formatInr(course.price_inr)}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/register?redirect=${encodeURIComponent(`/pay/${course.slug}`)}`)}
                  className="flex w-full min-h-[44px] items-center justify-center rounded-lg border border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/5"
                >
                  Create Student Account
                </button>
              </div>
            ) : course.latest_payment?.status === 'pending' ? (
              <button
                type="button"
                onClick={() => navigate('/payments')}
                className="flex w-full min-h-[44px] items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 px-5 py-3 text-sm font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                Payment Pending · View Status
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate(`/pay/${course.slug}`)}
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#7C3AED] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9]"
              >
                Proceed to UPI QR Payment
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4 text-xs text-slate-400">
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#A855F7] shrink-0" />
                Manual verification protects your payment
              </p>
              <p className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#38BDF8] shrink-0" />
                Course unlocks immediately after admin approval
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
