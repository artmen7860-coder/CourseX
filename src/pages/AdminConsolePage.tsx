import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  CreditCard,
  Eye,
  Film,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { AdminCourseManager } from '../components/AdminCourseManager';
import { AdminVideoManager } from '../components/AdminVideoManager';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatInr, UPI_ID } from '../lib/courseRules';
import type {
  AdminOverviewStats,
  AdminUserItem,
  CourseSummary,
  LessonItem,
  PaymentRecord,
  SiteSettings,
} from '../types/coursex';

type AdminTab = 'dashboard' | 'courses' | 'videos' | 'payments' | 'users' | 'settings';

export function AdminConsolePage({ activeTab }: { activeTab: AdminTab }) {
  const { user, authLoading, settings, refreshSettings, logout, navigate } = useAuth();

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [recentPayments, setRecentPayments] = useState<PaymentRecord[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number>(0);

  const [paymentFilter, setPaymentFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [screenshotModalUrl, setScreenshotModalUrl] = useState<string | null>(null);
  const [rejectingPaymentId, setRejectingPaymentId] = useState<number | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const loadAllAdminData = useCallback(async () => {
    try {
      const [overviewRes, coursesRes, paymentsRes, usersRes] = await Promise.all([
        apiRequest<{ stats: AdminOverviewStats; recentPayments: PaymentRecord[] }>('/api/admin/overview'),
        apiRequest<{ courses: CourseSummary[] }>('/api/admin/courses'),
        apiRequest<{ payments: PaymentRecord[] }>('/api/admin/payments'),
        apiRequest<{ users: AdminUserItem[] }>('/api/admin/users'),
      ]);
      setStats(overviewRes.stats);
      setRecentPayments(overviewRes.recentPayments || []);
      setCourses(coursesRes.courses || []);
      setPayments(paymentsRes.payments || []);
      setUsers(usersRes.users || []);
      setSelectedCourseId((prev) => prev || coursesRes.courses?.[0]?.id || 0);
    } catch {
      // handled by auth guard
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'admin') return;
    loadAllAdminData();
  }, [user, authLoading, loadAllAdminData]);

  const refreshSelectedCourseLessons = useCallback(
    async (courseId: number) => {
      if (!courseId || !user || user.role !== 'admin') return;
      try {
        const res = await apiRequest<{ lessons: LessonItem[] }>(
          `/api/admin/courses/${courseId}/lessons`,
        );
        setLessons(res.lessons || []);
      } catch {
        setLessons([]);
      }
    },
    [user],
  );

  useEffect(() => {
    if (!selectedCourseId || !user || user.role !== 'admin') return;
    refreshSelectedCourseLessons(selectedCourseId);
  }, [selectedCourseId, user, refreshSelectedCourseLessons]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-xl border border-white/10 bg-[#0B1120]" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-white/10 bg-[#0B1120] p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">Administrator Access Required</h1>
          <p className="text-sm text-slate-300">
            This management area is protected and accessible only to the CourseX website owner.
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin/login')}
            className="w-full min-h-[44px] rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Go to Admin Login
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; path: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', path: '/admin', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'courses', label: 'Manage Courses', path: '/admin/courses', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'videos', label: 'Manage Videos', path: '/admin/videos', icon: <Film className="h-4 w-4" /> },
    { id: 'payments', label: 'Manage Payments', path: '/admin/payments', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'users', label: 'Manage Users', path: '/admin/users', icon: <Users className="h-4 w-4" /> },
    { id: 'settings', label: 'Website Settings', path: '/admin/settings', icon: <Settings className="h-4 w-4" /> },
  ];


  const handlePaymentDecision = async (
    paymentId: number,
    decision: 'approve' | 'reject',
    customNote?: string,
  ) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/payments/${paymentId}/${decision}`, {
        method: 'POST',
        body: JSON.stringify({
          adminNote:
            customNote?.trim() ||
            (decision === 'approve'
              ? 'Payment verified against famX account. Course unlocked.'
              : 'Transaction ID or screenshot could not be verified.'),
        }),
      });
      setRejectingPaymentId(null);
      setRejectNote('');
      setFeedback({
        type: 'ok',
        text:
          decision === 'approve'
            ? 'Payment approved and course unlocked for the student.'
            : 'Payment rejected. Course remains locked.',
      });
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
    }
  };

  const handleToggleUserCourse = async (userId: number, courseId: number, currentlyEnrolled: boolean) => {
    setFeedback(null);
    try {
      if (currentlyEnrolled) {
        await apiRequest(`/api/admin/users/${userId}/enroll/${courseId}`, { method: 'DELETE' });
      } else {
        await apiRequest(`/api/admin/users/${userId}/enroll`, {
          method: 'POST',
          body: JSON.stringify({ courseId }),
        });
      }
      await loadAllAdminData();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Access update failed.' });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      await refreshSettings();
      setFeedback({ type: 'ok', text: 'Website settings saved.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save settings.' });
    }
  };

  const filteredPayments =
    paymentFilter === 'all' ? payments : payments.filter((p) => p.status === paymentFilter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4 space-y-2">
            <div className="border-b border-white/10 px-3 pb-3 mb-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                Owner Console
              </p>
              <p className="mt-0.5 text-sm font-bold text-white truncate">{user.name}</p>
            </div>

            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col" aria-label="Admin navigation">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      navigate(item.path);
                    }}
                    className={`flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#7C3AED] text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-white/10 pt-3 mt-3">
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {feedback && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 text-sm ${
                feedback.type === 'ok'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-white">Admin Dashboard</h1>
                  <p className="mt-1 text-sm text-slate-400">
                    Overview of CourseX revenue, pending UPI verifications, students, and courses.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/admin/courses')}
                  className="inline-flex min-h-[42px] items-center gap-2 self-start rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                >
                  <BookOpen className="h-4 w-4" />
                  Upload New Course
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-5">
                  <p className="text-xs text-slate-400">Total Revenue</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-white tabular-nums">
                    {formatInr(stats?.totalRevenueInr || 0)}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-5">
                  <p className="text-xs text-slate-400">Pending Payments</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-amber-300 tabular-nums">
                    {stats?.pendingPayments ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-5">
                  <p className="text-xs text-slate-400">Approved Payments</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                    {stats?.approvedPayments ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-5">
                  <p className="text-xs text-slate-400">Registered Students</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-white tabular-nums">
                    {stats?.totalStudents ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-5">
                  <p className="text-xs text-slate-400">Total Courses</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-white tabular-nums">
                    {stats?.totalCourses ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-5">
                  <p className="text-xs text-slate-400">Video Lessons</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-white tabular-nums">
                    {stats?.totalLessons ?? 0}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      Course Sales &amp; Video Readiness
                    </h2>
                    <p className="text-xs text-slate-400">
                      Approved UPI sales per course and lesson MP4 upload status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/videos')}
                    className="text-xs font-semibold text-[#38BDF8] hover:text-white"
                  >
                    Upload Course Videos
                  </button>
                </div>

                {courses.length === 0 ? (
                  <p className="text-sm text-slate-400">No courses created yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-xs text-slate-400">
                          <th className="py-2 pr-4 font-medium">Course</th>
                          <th className="py-2 pr-4 font-medium">Track</th>
                          <th className="py-2 pr-4 font-medium">Videos</th>
                          <th className="py-2 pr-4 font-medium text-right">Sales</th>
                          <th className="py-2 pr-4 font-medium text-right">Revenue</th>
                          <th className="py-2 pl-4 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {courses.map((c) => {
                          const readyCount = c.ready_lesson_count ?? c.lesson_count;
                          const allReady = c.lesson_count > 0 && readyCount === c.lesson_count;
                          return (
                            <tr key={c.id}>
                              <td className="py-3 pr-4 font-medium text-white">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedCourseId(c.id);
                                    navigate('/admin/videos');
                                  }}
                                  className="text-left hover:text-[#A855F7] transition-colors"
                                >
                                  {c.title}
                                </button>
                              </td>
                              <td className="py-3 pr-4 text-xs text-slate-300">
                                {c.category}
                                {c.language ? ` · ${c.language}` : ''}
                              </td>
                              <td className="py-3 pr-4 font-mono text-xs tabular-nums">
                                <span className={allReady ? 'text-emerald-400' : 'text-amber-300'}>
                                  {readyCount}/{c.lesson_count} Ready
                                </span>
                              </td>
                              <td className="py-3 pr-4 text-right font-mono text-slate-200 tabular-nums">
                                {c.sales_count ?? 0}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono text-white tabular-nums">
                                {formatInr(c.sales_revenue_inr ?? 0)}
                              </td>
                              <td className="py-3 pl-4 text-xs font-semibold">
                                <span className={c.is_published ? 'text-emerald-400' : 'text-amber-300'}>
                                  {c.is_published ? 'Published' : 'Draft'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                  <h2 className="font-display text-base font-bold text-white">Recent Payment Requests</h2>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/payments')}
                    className="text-xs font-semibold text-[#A855F7] hover:text-white"
                  >
                    Manage All Payments
                  </button>
                </div>
                {recentPayments.length === 0 ? (
                  <p className="text-sm text-slate-400">No payment requests submitted yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-xs text-slate-400">
                          <th className="py-2 pr-4 font-medium">Student</th>
                          <th className="py-2 pr-4 font-medium">Course</th>
                          <th className="py-2 pr-4 font-medium">UTR</th>
                          <th className="py-2 pr-4 font-medium text-right">Amount</th>
                          <th className="py-2 pl-4 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {recentPayments.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3 pr-4 text-white">{p.user_name}</td>
                            <td className="py-3 pr-4 text-slate-300">{p.course_title}</td>
                            <td className="py-3 pr-4 font-mono text-xs text-slate-300">{p.transaction_id}</td>
                            <td className="py-3 pr-4 text-right font-mono text-white tabular-nums">
                              {formatInr(p.amount_inr)}
                            </td>
                            <td className="py-3 pl-4 text-xs font-semibold capitalize">
                              <span
                                className={
                                  p.status === 'approved'
                                    ? 'text-emerald-400'
                                    : p.status === 'rejected'
                                      ? 'text-rose-400'
                                      : 'text-amber-300'
                                }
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
              </div>
            </div>
          )}

          {/* TAB 2: MANAGE COURSES */}
          {activeTab === 'courses' && (
            <AdminCourseManager
              courses={courses}
              settings={settings}
              onReloadAdminData={loadAllAdminData}
              onFeedback={setFeedback}
              onOpenCourseVideos={(courseId) => {
                setSelectedCourseId(courseId);
                navigate('/admin/videos');
              }}
            />
          )}

          {/* TAB 3: MANAGE VIDEOS */}
          {activeTab === 'videos' && (
            <AdminVideoManager
              courses={courses}
              selectedCourseId={selectedCourseId}
              onSelectCourseId={setSelectedCourseId}
              lessons={lessons}
              onRefreshLessons={refreshSelectedCourseLessons}
              onReloadAdminData={loadAllAdminData}
              onFeedback={setFeedback}
            />
          )}

          {/* TAB 4: MANAGE PAYMENTS */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-white">Manage Payments</h1>
                  <p className="mt-1 text-sm text-slate-400">
                    Inspect uploaded famX screenshots and Transaction IDs before unlocking courses.
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B1120] p-1">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setPaymentFilter(tab)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                        paymentFilter === tab
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPayments.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-10 text-center text-sm text-slate-400">
                  No payments in this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPayments.map((p) => (
                    <article
                      key={p.id}
                      className="rounded-xl border border-white/10 bg-[#0B1120] p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`font-bold uppercase ${
                              p.status === 'approved'
                                ? 'text-emerald-400'
                                : p.status === 'rejected'
                                  ? 'text-rose-400'
                                  : 'text-amber-300'
                            }`}
                          >
                            {p.status}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="font-mono text-white font-semibold">{formatInr(p.amount_inr)}</span>
                          <span className="text-slate-500">·</span>
                          <span className="font-mono text-slate-300">UTR: {p.transaction_id}</span>
                        </div>
                        <h2 className="font-display text-base font-bold text-white">{p.course_title}</h2>
                        <p className="text-xs text-slate-300">
                          Student: <strong>{p.user_name}</strong> ({p.user_email})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {p.screenshot_url && (
                          <button
                            type="button"
                            onClick={() => setScreenshotModalUrl(p.screenshot_url!)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2 text-xs font-semibold text-white hover:border-white/30"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#38BDF8]" />
                            View Screenshot
                          </button>
                        )}
                        {p.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePaymentDecision(p.id, 'approve')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve &amp; Unlock
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingPaymentId(rejectingPaymentId === p.id ? null : p.id);
                                setRejectNote('');
                              }}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                      {rejectingPaymentId === p.id && (
                        <div className="w-full border-t border-white/10 pt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={rejectNote}
                            onChange={(e) => setRejectNote(e.target.value)}
                            placeholder="Optional rejection reason (e.g. UTR mismatch)"
                            className="flex-1 rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-xs text-white focus:border-rose-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handlePaymentDecision(p.id, 'reject', rejectNote)}
                            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                          >
                            Confirm Rejection
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: MANAGE USERS */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Manage Users &amp; Access</h1>
                <p className="mt-1 text-sm text-slate-400">
                  View registered learners and manually grant or revoke course access.
                </p>
              </div>

              <div className="space-y-4">
                {users.map((u) => {
                  const enrolledIds = new Set(u.enrollments.map((e) => e.course_id));
                  return (
                    <article key={u.id} className="rounded-xl border border-white/10 bg-[#0B1120] p-5 space-y-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-bold text-white">
                            {u.name} <span className="ml-2 text-xs font-normal text-[#38BDF8] capitalize">{u.role}</span>
                          </p>
                          <p className="text-xs text-slate-400">
                            {u.email} {u.phone ? `· ${u.phone}` : ''}
                          </p>
                        </div>
                        <p className="font-mono text-xs text-slate-300 tabular-nums">
                          {u.enrolled_count} unlocked · Spent {formatInr(u.total_spent_inr)}
                        </p>
                      </div>

                      {u.role !== 'admin' && (
                        <div className="border-t border-white/10 pt-3">
                          <p className="text-xs font-medium text-slate-400 mb-2">Toggle Course Access:</p>
                          <div className="flex flex-wrap gap-2">
                            {courses.map((c) => {
                              const hasAccess = enrolledIds.has(c.id);
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => handleToggleUserCourse(u.id, c.id, hasAccess)}
                                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    hasAccess
                                      ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-rose-500/20 hover:text-rose-200 hover:border-rose-500/40'
                                      : 'border border-white/15 bg-[#060913] text-slate-300 hover:border-[#7C3AED] hover:text-white'
                                  }`}
                                >
                                  {hasAccess ? `Unlocked: ${c.title}` : `Grant: ${c.title}`}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: WEBSITE SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Website Settings</h1>
                <p className="mt-1 text-sm text-slate-400">
                  Update CourseX branding copy, default pricing, and support details. Official famX UPI ID remains locked to {UPI_ID}.
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="s-name" className="block text-xs font-medium text-slate-300 mb-1">
                      Website Name
                    </label>
                    <input
                      id="s-name"
                      type="text"
                      value={settingsForm.site_name}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, site_name: e.target.value }))}
                      className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-tagline" className="block text-xs font-medium text-slate-300 mb-1">
                      Tagline
                    </label>
                    <input
                      id="s-tagline"
                      type="text"
                      value={settingsForm.tagline}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, tagline: e.target.value }))}
                      className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="s-hero" className="block text-xs font-medium text-slate-300 mb-1">
                    Hero Heading
                  </label>
                  <input
                    id="s-hero"
                    type="text"
                    value={settingsForm.hero_heading}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, hero_heading: e.target.value }))}
                    className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="s-subhero" className="block text-xs font-medium text-slate-300 mb-1">
                    Hero Subheading
                  </label>
                  <textarea
                    id="s-subhero"
                    rows={2}
                    value={settingsForm.hero_subheading}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, hero_subheading: e.target.value }))}
                    className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="s-price" className="block text-xs font-medium text-slate-300 mb-1">
                      Default Course Price (₹)
                    </label>
                    <input
                      id="s-price"
                      type="number"
                      min={1}
                      value={settingsForm.default_price_inr}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, default_price_inr: e.target.value }))}
                      className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 font-mono text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-email" className="block text-xs font-medium text-slate-300 mb-1">
                      Support Email
                    </label>
                    <input
                      id="s-email"
                      type="email"
                      value={settingsForm.support_email}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, support_email: e.target.value }))}
                      className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-upi" className="block text-xs font-medium text-slate-300 mb-1">
                      Official famX UPI ID (Locked)
                    </label>
                    <input
                      id="s-upi"
                      type="text"
                      readOnly
                      value={UPI_ID}
                      className="w-full rounded-lg border border-white/10 bg-[#060913]/60 px-3 py-2 font-mono text-sm text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="s-about" className="block text-xs font-medium text-slate-300 mb-1">
                    About Us Copy
                  </label>
                  <textarea
                    id="s-about"
                    rows={3}
                    value={settingsForm.about_text}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, about_text: e.target.value }))}
                    className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="min-h-[44px] rounded-lg bg-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
                >
                  Save Website Settings
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Payment Screenshot Lightbox Modal */}
      {screenshotModalUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Payment screenshot preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setScreenshotModalUrl(null)}
        >
          <div
            className="max-w-xl w-full rounded-xl border border-white/15 bg-[#0B1120] p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Uploaded Payment Screenshot</h3>
              <button
                type="button"
                onClick={() => setScreenshotModalUrl(null)}
                aria-label="Close screenshot preview"
                className="rounded-lg p-1.5 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={screenshotModalUrl}
              alt="Student UPI payment proof screenshot"
              className="max-h-[70vh] w-full rounded-lg object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
