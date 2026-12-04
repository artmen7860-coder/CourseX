import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, Play, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatInr } from '../lib/courseRules';
import type { EnrolledCourseItem, PaymentRecord } from '../types/coursex';

export function MyCoursesPage() {
  const { user, authLoading, navigate } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourseItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [continueWatching, setContinueWatching] = useState<EnrolledCourseItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    apiRequest<{
      enrolledCourses: EnrolledCourseItem[];
      payments: PaymentRecord[];
      continueWatching: EnrolledCourseItem | null;
    }>('/api/student/dashboard')
      .then((res) => {
        if (active) {
          setEnrolledCourses(res.enrolledCourses || []);
          setPayments(res.payments || []);
          setContinueWatching(res.continueWatching || null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-white/10 bg-[#0B1120] p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">Student Dashboard</h1>
          <p className="text-sm text-slate-300">
            Sign in to access your purchased courses, continue watching, and review payment history.
          </p>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate('/login?redirect=/my-courses')}
              className="flex-1 min-h-[44px] rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/register?redirect=/my-courses')}
              className="flex-1 min-h-[44px] rounded-lg border border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/5"
            >
              Register
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pendingPayments = payments.filter((p) => p.status === 'pending');

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            Student Dashboard
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Track your active courses, resume lessons, and inspect payment approvals.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#0B1120] px-4 py-2 text-sm font-semibold text-white hover:border-white/30"
          >
            <UserIcon className="h-4 w-4 text-[#A855F7]" />
            Profile
          </button>
          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Browse Courses
          </button>
        </div>
      </div>

      {/* Pending Payments Notice */}
      {pendingPayments.length > 0 && (
        <section aria-label="Pending payments" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <h2 className="text-sm font-bold text-white">
                  {pendingPayments.length} Pending Payment{pendingPayments.length > 1 ? 's' : ''} Awaiting Verification
                </h2>
                <p className="mt-0.5 text-xs text-amber-100/90">
                  {pendingPayments.map((p) => `${p.course_title} (UTR: ${p.transaction_id})`).join(' · ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/payments')}
              className="whitespace-nowrap shrink-0 rounded-lg border border-amber-300/30 bg-[#060913]/60 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-[#060913]"
            >
              View Payment Status
            </button>
          </div>
        </section>
      )}

      {/* Continue Watching */}
      {continueWatching && (
        <section aria-label="Continue watching" className="rounded-xl border border-white/10 bg-[#0B1120] p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A855F7]">
            Continue Watching
          </p>
          <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <img
                src={continueWatching.thumbnail_url}
                alt={continueWatching.title}
                referrerPolicy="no-referrer"
                className="h-28 w-full rounded-lg object-cover sm:w-48 shrink-0"
              />
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {continueWatching.title}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Instructor: {continueWatching.instructor_name} ·{' '}
                  <span className="font-mono text-slate-200 tabular-nums">
                    {continueWatching.progress.completedCount} / {continueWatching.progress.totalCount} lessons completed ({continueWatching.progress.percentage}%)
                  </span>
                </p>
                <div className="mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-[#060913]">
                  <div
                    className="h-full bg-gradient-to-r from-[#38BDF8] to-[#7C3AED]"
                    style={{ width: `${continueWatching.progress.percentage}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate(
                  continueWatching.last_lesson_id
                    ? `/learn/${continueWatching.slug}/${continueWatching.last_lesson_id}`
                    : `/learn/${continueWatching.slug}`,
                )
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
            >
              <Play className="h-4 w-4" />
              Resume Course
            </button>
          </div>
        </section>
      )}

      {/* Purchased Courses Grid */}
      <section aria-label="Purchased courses">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">Purchased Courses</h2>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {enrolledCourses.length} unlocked
          </span>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl border border-white/10 bg-[#0B1120]" />
            ))}
          </div>
        ) : enrolledCourses.length === 0 ? (
          <div className="mt-6 rounded-xl border border-white/10 bg-[#0B1120] p-10 text-center space-y-3">
            <BookOpen className="mx-auto h-9 w-9 text-[#A855F7]" />
            <h3 className="font-display text-lg font-bold text-white">No unlocked courses yet</h3>
            <p className="mx-auto max-w-md text-sm text-slate-400">
              Once you purchase a course for ₹50 and our admin approves your UPI payment, your course will appear permanently here.
            </p>
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className="mt-2 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
            >
              Explore Courses
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {enrolledCourses.map((course) => (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0B1120]"
              >
                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  referrerPolicy="no-referrer"
                  className="aspect-video w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs text-[#38BDF8] font-medium">
                    {course.category} · {course.level}
                  </p>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                    {course.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">Instructor: {course.instructor_name}</p>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                      <span>Course Progress</span>
                      <span className="font-mono font-semibold text-white">
                        {course.progress.percentage}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#060913]">
                      <div
                        className="h-full bg-gradient-to-r from-[#38BDF8] to-[#7C3AED]"
                        style={{ width: `${course.progress.percentage}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {course.progress.completedCount} of {course.progress.totalCount} lessons completed
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/learn/${course.slug}`)}
                    className="mt-5 flex w-full min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6D28D9]"
                  >
                    <Play className="h-4 w-4" />
                    {course.progress.percentage > 0 ? 'Continue Learning' : 'Start Learning'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Recent Payment History Table */}
      <section aria-label="Payment history" className="rounded-xl border border-white/10 bg-[#0B1120] p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="font-display text-lg font-bold text-white">Payment History</h2>
          <button
            type="button"
            onClick={() => navigate('/payments')}
            className="text-xs font-semibold text-[#A855F7] hover:text-white"
          >
            Full Payment Tracker
          </button>
        </div>

        {payments.length === 0 ? (
          <p className="py-6 text-sm text-slate-400">No payments recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Course</th>
                  <th className="py-2.5 pr-4 font-medium">Transaction ID</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                  <th className="py-2.5 pl-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {payments.slice(0, 5).map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-medium text-white">{p.course_title}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-300">{p.transaction_id}</td>
                    <td className="py-3 pr-4 text-right font-mono text-white tabular-nums">
                      {formatInr(p.amount_inr)}
                    </td>
                    <td className="py-3 pl-4">
                      <span
                        className={`text-xs font-semibold capitalize ${
                          p.status === 'approved'
                            ? 'text-emerald-400'
                            : p.status === 'rejected'
                              ? 'text-rose-400'
                              : 'text-amber-300'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
