import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CourseXLogo } from './CourseXLogo';

export function Navbar() {
  const { user, currentPath, navigate } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cleanPath = currentPath.split('?')[0];

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(path);
  };

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Courses', path: '/courses' },
    { label: 'My Courses', path: '/my-courses' },
    { label: 'Payments', path: '/payments' },
    { label: 'About', path: '/#about' },
  ];

  const primaryActionPath = user
    ? user.role === 'admin'
      ? '/admin'
      : '/profile'
    : '/login';

  const primaryActionLabel = user
    ? user.role === 'admin'
      ? 'Admin Console'
      : user.name.split(' ')[0] || 'Profile'
    : 'Sign In';

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060913]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] rounded-lg"
          aria-label="CourseX Home"
        >
          <CourseXLogo size={32} />
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const isActive =
              link.path === '/'
                ? cleanPath === '/'
                : !link.path.startsWith('/#') && cleanPath.startsWith(link.path);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => handleLink(e, link.path)}
                className={`whitespace-nowrap shrink-0 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] rounded px-1 py-1 ${
                  isActive
                    ? 'text-white underline decoration-[#7C3AED] decoration-2 underline-offset-8'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={primaryActionPath}
            onClick={(e) => handleLink(e, primaryActionPath)}
            className="hidden md:inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#6D28D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
          >
            {primaryActionLabel}
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#0B1120] text-slate-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#080D1B] px-4 py-4">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => handleLink(e, link.path)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-200 hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-2 pt-2 border-t border-white/10 flex flex-col gap-2">
              <a
                href={primaryActionPath}
                onClick={(e) => handleLink(e, primaryActionPath)}
                className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#7C3AED] px-4 text-sm font-semibold text-white hover:bg-[#6D28D9]"
              >
                {primaryActionLabel}
              </a>
              {!user && (
                <a
                  href="/register"
                  onClick={(e) => handleLink(e, '/register')}
                  className="flex min-h-[44px] items-center justify-center rounded-lg border border-white/15 px-4 text-sm font-medium text-slate-200 hover:bg-white/5"
                >
                  Create Student Account
                </a>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
