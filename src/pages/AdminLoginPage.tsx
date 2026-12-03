import React, { useEffect, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { CourseXLogo } from '../components/CourseXLogo';

export function AdminLoginPage() {
  const { user, adminLogin, adminBootstrap, navigate } = useAuth();
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);

  const [name, setName] = useState('CourseX Owner');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{ adminExists: boolean; envPasscodeConfigured: boolean }>('/api/admin/status')
      .then((res) => {
        if (active) {
          setNeedsBootstrap(!res.adminExists && !res.envPasscodeConfigured);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (user?.role === 'admin') {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
        <div className="rounded-xl border border-white/10 bg-[#0B1120] p-8 text-center space-y-4">
          <ShieldCheck className="mx-auto h-10 w-10 text-emerald-400" />
          <h1 className="font-display text-2xl font-bold text-white">Signed In as Admin</h1>
          <p className="text-sm text-slate-300">{user.email}</p>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="w-full min-h-[44px] rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Open Admin Dashboard
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (needsBootstrap) {
        await adminBootstrap({ name, email, password });
      } else {
        await adminLogin(email, password);
      }
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 sm:p-8">
        <div className="mb-6">
          <CourseXLogo size={28} />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            {needsBootstrap ? 'Claim Owner Admin Access' : 'Admin Portal Sign In'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {needsBootstrap
              ? 'First-run setup: create your owner administrator account to manage courses, videos, and UPI payment approvals.'
              : 'Restricted to the CourseX platform owner.'}
          </p>
        </div>

        {statusLoading ? (
          <div className="h-44 animate-pulse rounded-lg bg-[#060913]" />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {needsBootstrap && (
              <div>
                <label htmlFor="admin-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Owner Name
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@coursex.in"
                className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                {needsBootstrap ? 'Create Admin Password (min. 8 characters)' : 'Admin Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={needsBootstrap ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9] disabled:opacity-60"
            >
              {submitting
                ? 'Authenticating...'
                : needsBootstrap
                  ? 'Claim Admin Account'
                  : 'Sign In to Admin Console'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
