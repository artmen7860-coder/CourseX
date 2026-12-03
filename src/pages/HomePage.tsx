import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Mail,
  MapPin,
  Phone,
  Play,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { CourseCard } from '../components/CourseCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatInr } from '../lib/courseRules';
import type { CourseSummary } from '../types/coursex';

const FAQ_ITEMS = [
  {
    q: 'How do I unlock a course on CourseX?',
    a: 'Select any course, proceed to Checkout, and pay ₹50 via the official famX QR code or UPI ID (8930773885@fam). Upload your payment screenshot along with your UPI Transaction ID. Once verified by our admin team, your course unlocks automatically in My Courses.',
  },
  {
    q: 'Why does payment status show Pending after uploading my screenshot?',
    a: 'Every UPI payment is manually checked against our famX account by the CourseX admin team to keep transactions authentic and secure. Courses unlock as soon as your Transaction ID and screenshot are approved.',
  },
  {
    q: 'Can I watch courses on my Android phone, tablet, and laptop?',
    a: 'Yes. CourseX is designed mobile-first with an adaptive video player, fullscreen playback, lesson checklist, and automatic watch-progress syncing across all your devices.',
  },
  {
    q: 'How long do I keep access to a purchased course?',
    a: 'Once your payment is approved, the course stays permanently in your CourseX account under My Courses along with all future lesson updates.',
  },
];

export function HomePage() {
  const { settings, navigate } = useAuth();
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [contactStatus, setContactStatus] = useState<{
    type: 'idle' | 'submitting' | 'success' | 'error';
    text?: string;
  }>({ type: 'idle' });

  useEffect(() => {
    let active = true;
    apiRequest<{ courses: CourseSummary[] }>('/api/courses')
      .then((res) => {
        if (active) setCourses(res.courses || []);
      })
      .catch(() => {
        if (active) setCourses([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const featuredCourses = courses.filter((c) => c.is_featured).slice(0, 3);
  const recentCourses = [...courses]
    .sort((a, b) => b.id - a.id)
    .slice(0, 3);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactStatus({ type: 'submitting' });
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify(contactForm),
      });
      setContactStatus({ type: 'success', text: res.message });
      setContactForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send message.',
      });
    }
  };

  return (
    <div className="bg-[#060913]">
      {/* Hero Section */}
      <section className="relative border-b border-white/10 bg-gradient-to-b from-[#0B1226] via-[#070B18] to-[#060913]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold tracking-wide text-[#38BDF8]">
                {settings.tagline}
              </p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">
                {settings.hero_heading}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {settings.hero_subheading}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/courses')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9]"
                >
                  Explore Courses
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/my-courses')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-[#0B1120] px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white"
                >
                  <Play className="h-4 w-4 text-[#A855F7]" />
                  My Learning
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl border border-white/10 bg-[#0B1120]">
                <img
                  src="/src/assets/images/hero_coursex_studio_1796177027081.jpg"
                  alt="CourseX modern developer and creator learning workstation"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060913]/85 via-transparent to-transparent" />
                <div className="hidden sm:flex absolute bottom-4 left-4 right-4 items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#060913]/85 px-4 py-3 backdrop-blur-md">
                  <div>
                    <p className="text-xs text-slate-400">Standard Course Access</p>
                    <p className="font-display text-sm font-semibold text-white">
                      Full Video Syllabus & Progress Tracking
                    </p>
                  </div>
                  <span className="font-mono text-lg font-bold text-[#A855F7] tabular-nums">
                    {formatInr(Number(settings.default_price_inr || 50))}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column value strip below hero split */}
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
              <p className="font-mono text-xl font-bold text-white tabular-nums">
                {formatInr(Number(settings.default_price_inr || 50))}
              </p>
              <p className="mt-1 text-sm text-slate-300">Single affordable fee per course</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
              <p className="font-display text-xl font-bold text-white">HD Video Lessons</p>
              <p className="mt-1 text-sm text-slate-300">Structured playlists with resume support</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
              <p className="font-display text-xl font-bold text-white">Verified UPI Access</p>
              <p className="mt-1 text-sm text-slate-300">Direct famX QR payment & review</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
              <p className="font-display text-xl font-bold text-white">Permanent Library</p>
              <p className="mt-1 text-sm text-slate-300">Saved permanently in your student account</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
              Curated Curriculum
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Featured Courses
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A855F7] hover:text-white transition-colors self-start sm:self-auto"
          >
            Explore All Courses
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[380px] animate-pulse rounded-xl border border-white/10 bg-[#0B1120]"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>

      {/* Recently Added Courses */}
      <section className="border-t border-white/10 bg-[#080D1B]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A855F7]">
                Fresh Releases
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Recently Added Courses
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white transition-colors self-start sm:self-auto"
            >
              Browse Full Catalog
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recentCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* About Us */}
      <section id="about" className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                About CourseX
              </p>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Practical skills without inflated pricing
              </h2>
              <p className="text-base leading-relaxed text-slate-300">
                {settings.about_text}
              </p>
              <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
                  <Video className="h-5 w-5 text-[#38BDF8]" />
                  <h3 className="mt-2 font-display text-sm font-semibold text-white">
                    Protected Lesson Streaming
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Lessons stream securely only to verified, enrolled student accounts with saved progress.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
                  <ShieldCheck className="h-5 w-5 text-[#A855F7]" />
                  <h3 className="mt-2 font-display text-sm font-semibold text-white">
                    Transparent UPI Verification
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Direct ₹50 UPI payments via famX QR with manual UTR verification before unlocking.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 sm:p-8 space-y-5">
                <h3 className="font-display text-lg font-bold text-white">
                  How Enrollment Works
                </h3>
                <ol className="space-y-4 text-sm text-slate-300">
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#7C3AED]/20 font-mono text-xs font-bold text-[#A855F7]">
                      1
                    </span>
                    <span>Create your student account and pick any skill course at ₹50.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#7C3AED]/20 font-mono text-xs font-bold text-[#A855F7]">
                      2
                    </span>
                    <span>Scan our official famX QR code or pay via UPI ID <span className="font-mono text-white">{settings.upi_id}</span>.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#7C3AED]/20 font-mono text-xs font-bold text-[#A855F7]">
                      3
                    </span>
                    <span>Upload your payment screenshot and Transaction ID — status shows Pending.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#7C3AED]/20 font-mono text-xs font-bold text-[#A855F7]">
                      4
                    </span>
                    <span>Once approved by the CourseX admin, your full video syllabus unlocks permanently.</span>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="border-t border-white/10 bg-[#080D1B]">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A855F7]">
              Common Questions
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-white/10 bg-[#0B1120]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white hover:text-[#A855F7] transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#A855F7]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-slate-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Us */}
      <section id="contact" className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                Contact Us
              </p>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Questions about a course or payment?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Reach out if you need help with your UPI payment verification, course syllabus, or account access.
              </p>
              <div className="space-y-3 pt-2 text-sm text-slate-300">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-[#A855F7]" />
                  <span>{settings.support_email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-[#38BDF8]" />
                  <span className="font-mono">{settings.support_phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span>Online Learning Studio · India</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Rohan Verma"
                      className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={contactForm.subject}
                    onChange={(e) => setContactForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="Payment verification or course question"
                    className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={contactForm.message}
                    onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder="Write your message here..."
                    className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>

                {contactStatus.text && (
                  <p
                    className={`text-sm ${
                      contactStatus.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {contactStatus.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={contactStatus.type === 'submitting'}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9] disabled:opacity-60"
                >
                  {contactStatus.type === 'submitting' ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
