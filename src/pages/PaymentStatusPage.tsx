import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatInr } from '../lib/courseRules';
import type { PaymentRecord } from '../types/coursex';

function StatusIndicator({ status }: { status: PaymentRecord['status'] }) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
        <CheckCircle2 className="h-4 w-4" />
        Approved · Unlocked
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
        <XCircle className="h-4 w-4" />
        Rejected · Locked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
      <Clock className="h-4 w-4" />
      Pending Admin Review
    </span>
  );
}

export function PaymentStatusPage() {
  const { user, authLoading, navigate } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    apiRequest<{ payments: PaymentRecord[] }>('/api/student/payments')
      .then((res) => {
        if (active) setPayments(res.payments || []);
      })
      .catch(() => {
        if (active) setPayments([]);
      })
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
          <h1 className="font-display text-2xl font-bold text-white">Payment Status</h1>
          <p className="text-sm text-slate-300">
            Sign in to view your submitted UPI payments and approval status.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login?redirect=/payments')}
            className="w-full min-h-[44px] rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            Verification Tracker
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Payment Status &amp; History</h1>
          <p className="mt-1 text-sm text-slate-300">
            Courses automatically unlock in My Courses as soon as your famX UPI payment is approved.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/my-courses')}
          className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-white/15 bg-[#0B1120] px-4 py-2 text-sm font-semibold text-white hover:border-white/30 self-start sm:self-auto"
        >
          Go to My Courses
        </button>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-white/10 bg-[#0B1120]" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/10 bg-[#0B1120] p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-bold text-white">No payment submissions yet</h2>
          <p className="text-sm text-slate-400">
            Enroll in any course for ₹50 via famX UPI to track your verification status here.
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
        <div className="mt-8 space-y-4">
          {payments.map((payment) => (
            <article
              key={payment.id}
              className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#0B1120] p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusIndicator status={payment.status} />
                  <span className="text-xs text-slate-500">·</span>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {new Date(payment.created_at).toLocaleString('en-IN')}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-white">{payment.course_title}</h2>
                <p className="text-xs text-slate-300">
                  Amount: <strong className="font-mono text-white">{formatInr(payment.amount_inr)}</strong>
                  <span className="mx-2 text-slate-500">·</span>
                  UTR: <strong className="font-mono text-white">{payment.transaction_id}</strong>
                  <span className="mx-2 text-slate-500">·</span>
                  UPI: <span className="font-mono text-slate-300">{payment.upi_id}</span>
                </p>
                {payment.admin_note && (
                  <p className="text-xs text-slate-400">Admin Note: {payment.admin_note}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={`/api/payments/${payment.id}/screenshot`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-white/30"
                >
                  Screenshot
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                {payment.status === 'approved' ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/learn/${payment.course_slug}`)}
                    className="inline-flex min-h-[38px] items-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    Watch Course
                  </button>
                ) : payment.status === 'rejected' ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/pay/${payment.course_slug}`)}
                    className="inline-flex min-h-[38px] items-center rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                  >
                    Retry Payment
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
