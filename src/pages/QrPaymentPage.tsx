import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, ImagePlus, ShieldAlert, UploadCloud } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  FAMX_QR_IMAGE_PATH,
  formatInr,
  UPI_ID,
  validateUpiTransactionId,
} from '../lib/courseRules';
import type { CourseSummary } from '../types/coursex';

export function QrPaymentPage({ slug }: { slug: string }) {
  const { user, authLoading, settings, navigate } = useAuth();
  const [course, setCourse] = useState<CourseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const [transactionId, setTransactionId] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ course: CourseSummary }>(`/api/courses/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) setCourse(res.course);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load payment details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback selection copy
      const input = document.createElement('input');
      input.value = UPI_ID;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setError('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setScreenshotFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/pay/${slug}`)}`);
      return;
    }

    if (!course) return;

    const txCheck = validateUpiTransactionId(transactionId);
    if (!txCheck.valid) {
      setError(txCheck.error || 'Enter a valid UPI Transaction ID.');
      return;
    }

    if (!screenshotFile) {
      setError('Please upload your UPI payment screenshot before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('courseId', String(course.id));
      formData.append('transactionId', txCheck.normalized);
      formData.append('screenshot', screenshotFile);

      await apiRequest('/api/payments', {
        method: 'POST',
        body: formData,
      });

      navigate('/payments');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment proof.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-xl border border-white/10 bg-[#0B1120]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-white/10 bg-[#0B1120] p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">Sign In Required</h1>
          <p className="text-sm text-slate-300">
            Sign in to your CourseX student account before submitting your UPI payment screenshot.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/login?redirect=${encodeURIComponent(`/pay/${slug}`)}`)}
            className="w-full min-h-[44px] rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Course Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('/courses')}
          className="mt-4 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Courses
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(`/checkout/${course.slug}`)}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Checkout
      </button>

      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
          Step 2 of 2 · Official famX UPI Payment
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">
          Scan QR &amp; Pay {formatInr(course.price_inr)}
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Course: <strong className="text-white">{course.title}</strong>
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Exact Original Uploaded famX QR Code & UPI ID */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs text-slate-400">Amount to Pay</p>
                <p className="font-mono text-3xl font-extrabold text-white tabular-nums">
                  {formatInr(course.price_inr)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Payment Mode</p>
                <p className="text-sm font-semibold text-[#A855F7]">famX UPI QR Only</p>
              </div>
            </div>

            {/* Exact Unmodified famX QR Code */}
            <div className="mt-6 flex flex-col items-center">
              <div className="overflow-hidden rounded-xl border border-white/15 bg-[#120F0A] p-3">
                <img
                  src={FAMX_QR_IMAGE_PATH}
                  alt="CourseX Official famX UPI QR Code for 8930773885@fam"
                  referrerPolicy="no-referrer"
                  className="h-64 w-64 object-contain sm:h-72 sm:w-72"
                />
              </div>

              {/* Exact UPI ID + Copy Button */}
              <div className="mt-5 w-full rounded-lg border border-white/15 bg-[#060913] p-3.5">
                <p className="text-xs text-slate-400">Official UPI ID</p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <span className="font-mono text-base font-bold text-white select-all">
                    {UPI_ID}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#7C3AED] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#6D28D9]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy UPI ID
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Step-by-step instructions */}
            <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs leading-relaxed text-slate-300">
              <h2 className="text-sm font-semibold text-white">How to Pay</h2>
              <p>{settings.payment_instructions}</p>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-300 pt-1">
                <li>Open FamPay, Google Pay, PhonePe, or Paytm on your phone.</li>
                <li>Scan the famX QR code above or send {formatInr(course.price_inr)} to <span className="font-mono text-white">{UPI_ID}</span>.</li>
                <li>Take a screenshot of the completed payment confirmation screen.</li>
                <li>Upload the screenshot and enter your UPI Transaction ID / UTR on this page.</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Right: Upload Screenshot & UPI Transaction ID */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmitPayment}
            className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-5"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Submit Payment Proof
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Your payment status will be marked <strong>Pending</strong> until our admin checks your Transaction ID and screenshot.
              </p>
            </div>

            <div>
              <label htmlFor="upi-tx-id" className="block text-xs font-medium text-slate-300 mb-1.5">
                UPI Transaction ID / UTR Number
              </label>
              <input
                id="upi-tx-id"
                type="text"
                required
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="e.g. 432198765432"
                className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Find the 12-digit UTR / UPI Ref ID inside your UPI app receipt.
              </p>
            </div>

            <div>
              <label htmlFor="payment-screenshot" className="block text-xs font-medium text-slate-300 mb-1.5">
                Upload Payment Screenshot (PNG, JPG, WEBP)
              </label>
              <label
                htmlFor="payment-screenshot"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-[#060913] p-6 text-center transition-colors hover:border-[#7C3AED]"
              >
                {previewUrl ? (
                  <div className="space-y-3">
                    <img
                      src={previewUrl}
                      alt="Uploaded payment screenshot preview"
                      className="mx-auto max-h-52 rounded-lg object-contain border border-white/10"
                    />
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A855F7]">
                      <ImagePlus className="h-4 w-4" />
                      Change Screenshot ({screenshotFile?.name})
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <UploadCloud className="mx-auto h-8 w-8 text-[#A855F7]" />
                    <p className="text-sm font-medium text-white">
                      Tap to select payment screenshot
                    </p>
                    <p className="text-xs text-slate-400">Maximum size 8 MB</p>
                  </div>
                )}
                <input
                  id="payment-screenshot"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-[#060913] p-3.5 text-xs text-slate-300">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#38BDF8] mt-0.5" />
              <span>
                Courses never unlock automatically on upload. Admin verification ensures accurate enrollment for every learner.
              </span>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full min-h-[44px] items-center justify-center rounded-lg bg-[#7C3AED] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9] disabled:opacity-60"
            >
              {submitting ? 'Submitting for Verification...' : 'Submit Payment Proof'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
