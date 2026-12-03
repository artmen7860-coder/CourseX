import React from 'react';
import { useAuth } from '../context/AuthContext';
import { CourseXLogo } from './CourseXLogo';

export function Footer() {
  const { settings, navigate } = useAuth();

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="border-t border-white/10 bg-[#050811] text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <a
              href="/"
              onClick={(e) => go(e, '/')}
              className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] rounded"
            >
              <CourseXLogo size={30} />
            </a>
            <p className="text-sm font-medium text-slate-200">{settings.tagline}</p>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              {settings.about_text}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="/courses" onClick={(e) => go(e, '/courses')} className="hover:text-white transition-colors">
                  All Courses
                </a>
              </li>
              <li>
                <a href="/my-courses" onClick={(e) => go(e, '/my-courses')} className="hover:text-white transition-colors">
                  Student Dashboard
                </a>
              </li>
              <li>
                <a href="/payments" onClick={(e) => go(e, '/payments')} className="hover:text-white transition-colors">
                  Payment Status
                </a>
              </li>
              <li>
                <a href="/profile" onClick={(e) => go(e, '/profile')} className="hover:text-white transition-colors">
                  User Profile
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Support & Administration</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="/#contact" onClick={(e) => go(e, '/#contact')} className="hover:text-white transition-colors">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="/#faq" onClick={(e) => go(e, '/#faq')} className="hover:text-white transition-colors">
                  Frequently Asked Questions
                </a>
              </li>
              <li className="text-slate-300 font-mono text-xs pt-1">{settings.support_email}</li>
              <li className="pt-2">
                <a
                  href="/admin/login"
                  onClick={(e) => go(e, '/admin/login')}
                  className="text-slate-300 underline decoration-white/20 underline-offset-4 hover:text-white transition-colors"
                >
                  Admin Portal
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.site_name}. All rights reserved.</p>
          <p>Direct UPI Enrollment · {settings.upi_id}</p>
        </div>
      </div>
    </footer>
  );
}
