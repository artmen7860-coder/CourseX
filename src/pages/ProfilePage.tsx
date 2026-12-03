import React, { useEffect, useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { User } from '../types/coursex';

export function ProfilePage() {
  const { user, authLoading, logout, navigate, setUserState } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'idle' | 'success' | 'error'; text?: string }>({
    type: 'idle',
  });

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setBio(user.bio || '');
    }
  }, [user]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-white/10 bg-[#0B1120] p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">User Profile</h1>
          <p className="text-sm text-slate-300">Sign in to manage your CourseX account profile.</p>
          <button
            type="button"
            onClick={() => navigate('/login?redirect=/profile')}
            className="w-full min-h-[44px] rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: 'idle' });
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          phone,
          bio,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      setUserState(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setStatus({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            Account Settings
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">User Profile</h1>
          <p className="mt-1 text-sm text-slate-400">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/20 self-start sm:self-auto"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <form onSubmit={handleSave} className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
              Mobile / WhatsApp
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-300 mb-1.5">
            Learning Goals / Bio
          </label>
          <textarea
            id="profile-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share what skills you are building on CourseX..."
            className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
          />
        </div>

        <div className="border-t border-white/10 pt-5">
          <h2 className="text-sm font-semibold text-white mb-3">Change Password (Optional)</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-curr-pass" className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Password
              </label>
              <input
                id="profile-curr-pass"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="profile-new-pass" className="block text-xs font-medium text-slate-300 mb-1.5">
                New Password
              </label>
              <input
                id="profile-new-pass"
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {status.text && (
          <p className={`text-sm ${status.type === 'success' ? 'text-emerald-400' : 'text-rose-400'}`}>
            {status.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
