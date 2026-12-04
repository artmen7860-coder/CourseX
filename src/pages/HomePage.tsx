import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clapperboard,
  Cpu,
  Instagram,
  Layers,
  Mail,
  MapPin,
  Phone,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Video,
  Youtube,
} from 'lucide-react';
import { CourseCard } from '../components/CourseCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatInr, sortCatalogCourses } from '../lib/courseRules';
import type { CourseSummary } from '../types/coursex';

const FAQ_ITEMS = [
  {
    q: 'How do I unlock a course on CourseX?',
    a: 'Select any live course, proceed to Checkout, and pay ₹50 via the official famX QR code or UPI ID (8930773885@fam). Upload your payment screenshot along with your UPI Transaction ID. Once verified by our admin team, your course unlocks automatically in My Courses.',
  },
  {
    q: 'Are the creator & AI courses available in simple Hindi?',
    a: 'Yes. All 8 new creator and AI courses cover YouTube Shorts, Long-Form YouTube, Instagram Reels, Mobile Video Editing, Thumbnail Design, Channel SEO, and AI Content Creation in clear, step-by-step Hindi.',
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

const TRACK_SECTIONS = [
  {
    id: 'youtube-growth',
    category: 'YouTube Growth',
    eyebrow: 'Track 01 · YouTube Creator Skills',
    title: 'YouTube Growth Courses',
    subtitle: 'Shorts hooks, long-form audience retention, channel setup, and search-friendly SEO in Hindi.',
    icon: Youtube,
    accent: 'text-[#38BDF8]',
  },
  {
    id: 'instagram-growth',
    category: 'Instagram Growth',
    eyebrow: 'Track 02 · Short-Form & Profile Growth',
    title: 'Instagram Growth Courses',
    subtitle: 'Reels scripting, crisp mobile pacing, profile optimization, and consistent organic growth in Hindi.',
    icon: Instagram,
    accent: 'text-[#A855F7]',
  },
  {
    id: 'video-editing',
    category: 'Video Editing',
    eyebrow: 'Track 03 · Editing & Thumbnail Craft',
    title: 'Video Editing Courses',
    subtitle: 'Mobile timeline editing, captions, sound cleanup, and click-worthy thumbnail composition in Hindi.',
    icon: Clapperboard,
    accent: 'text-[#38BDF8]',
  },
  {
    id: 'ai-learning',
    category: 'AI Learning',
    eyebrow: 'Track 04 · AI Creator Workflows',
    title: 'AI Learning Courses',
    subtitle: 'Practical AI tools for topic brainstorming, Hindi script drafting, voice workflow, and thumbnails.',
    icon: Cpu,
    accent: 'text-[#A855F7]',
  },
] as const;

export function HomePage() {
  const { settings, navigate } = useAuth();
  const [publishedCourses, setPublishedCourses] = useState<CourseSummary[]>([]);
  const [roadmapCourses, setRoadmapCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreCategory, setExploreCategory] = useState('All');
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
    Promise.all([
      apiRequest<{ courses: CourseSummary[] }>('/api/courses'),
      apiRequest<{ courses: CourseSummary[] }>('/api/courses/roadmap').catch(() => ({ courses: [] })),
    ])
      .then(([pubRes, roadRes]) => {
        if (!active) return;
        setPublishedCourses(pubRes.courses || []);
        setRoadmapCourses(roadRes.courses || []);
      })
      .catch(() => {
        if (!active) return;
        setPublishedCourses([]);
        setRoadmapCourses([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const orderedPublishedCourses = useMemo(
    () => sortCatalogCourses(publishedCourses),
    [publishedCourses],
  );

  const allCatalogCourses = useMemo(
    () => sortCatalogCourses([...orderedPublishedCourses, ...roadmapCourses]),
    [orderedPublishedCourses, roadmapCourses],
  );

  const exploreCategories = useMemo(() => {
    const ordered = [
      'All',
      'AI Content Creation',
      'YouTube Growth',
      'Instagram Growth',
      'Video Editing',
      'AI Learning',
    ];
    const extras = new Set<string>();
    allCatalogCourses.forEach((c) => {
      if (c.category && !ordered.includes(c.category)) extras.add(c.category);
    });
    return [...ordered, ...Array.from(extras)];
  }, [allCatalogCourses]);

  const exploreFiltered = useMemo(() => {
    const q = exploreQuery.trim().toLowerCase();
    return allCatalogCourses.filter((c) => {
      if (exploreCategory !== 'All' && c.category !== exploreCategory) return false;
      if (q) {
        const hay = `${c.title} ${c.subtitle} ${c.category} ${c.instructor_name} ${c.language || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allCatalogCourses, exploreCategory, exploreQuery]);

  const popularCourses = useMemo(() => {
    const featured = orderedPublishedCourses.filter((c) => c.is_featured || c.is_pinned);
    const list = featured.length > 0 ? featured : orderedPublishedCourses;
    return list.slice(0, 3);
  }, [orderedPublishedCourses]);

  const newlyAddedCourses = useMemo(() => {
    const sorted = [...allCatalogCourses].sort((a, b) => {
      const pinDiff = Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
      if (pinDiff !== 0) return pinDiff;
      return b.id - a.id;
    });
    return sorted.slice(0, 3);
  }, [allCatalogCourses]);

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
    <div className="bg-[#060913] animate-page-enter">
      {/* 1. Hero Section */}
      <section className="relative border-b border-white/10 bg-gradient-to-b from-[#0B1226] via-[#070B18] to-[#060913]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold tracking-wide text-[#38BDF8]">
                {settings.tagline}
              </p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
                {settings.hero_heading}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {settings.hero_subheading}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('explore-courses');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                    else navigate('/courses');
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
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
                      Full Video Syllabus &amp; Progress Tracking
                    </p>
                  </div>
                  <span className="font-mono text-lg font-bold text-[#A855F7] tabular-nums">
                    {formatInr(Number(settings.default_price_inr || 50))}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
              <p className="font-mono text-xl font-bold text-white tabular-nums">
                {formatInr(Number(settings.default_price_inr || 50))}
              </p>
              <p className="mt-1 text-sm text-slate-300">Single affordable fee per course</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
              <p className="font-display text-xl font-bold text-white">Hindi &amp; English</p>
              <p className="mt-1 text-sm text-slate-300">Practical step-by-step video lessons</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
              <p className="font-display text-xl font-bold text-white">Verified UPI Access</p>
              <p className="mt-1 text-sm text-slate-300">Direct famX QR payment &amp; review</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
              <p className="font-display text-xl font-bold text-white">Permanent Library</p>
              <p className="mt-1 text-sm text-slate-300">Saved permanently in your student account</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Explore All Courses */}
      <section id="explore-courses" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 border-b border-white/10 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
              Interactive Catalog
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Explore All Courses
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={exploreQuery}
                onChange={(e) => setExploreQuery(e.target.value)}
                aria-label="Search CourseX catalog"
                placeholder="Search YouTube, Reels, AI..."
                className="w-full rounded-lg border border-white/15 bg-[#0B1120] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-[#0B1120] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-[#7C3AED] hover:text-white"
            >
              Full Catalog
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div
          className="mt-5 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter homepage courses by category"
        >
          {exploreCategories.map((cat) => {
            const active = exploreCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setExploreCategory(cat)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white'
                    : 'border border-white/10 bg-[#0B1120] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[360px] animate-pulse rounded-xl border border-white/10 bg-[#0B1120]"
              />
            ))}
          </div>
        ) : exploreFiltered.length === 0 ? (
          <div className="mt-8 rounded-xl border border-white/10 bg-[#0B1120] p-10 text-center">
            <p className="text-sm font-semibold text-white">No courses matched your current filter.</p>
            <button
              type="button"
              onClick={() => {
                setExploreQuery('');
                setExploreCategory('All');
              }}
              className="mt-3 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white"
            >
              Show All Courses
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {exploreFiltered.slice(0, 6).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Most Popular Courses */}
      <section className="border-t border-white/10 bg-[#080D1B]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                Featured Live Library
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Most Popular Courses
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A855F7] hover:text-white transition-colors self-start sm:self-auto"
            >
              View All Live Courses
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {popularCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Newly Added Courses */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A855F7]">
                Latest Curriculum Additions
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Newly Added Courses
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
            {newlyAddedCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* 5, 6, 7, 8. Creator & AI Learning Skill Track Sections */}
      {TRACK_SECTIONS.map((track, idx) => {
        const Icon = track.icon;
        const trackCourses = allCatalogCourses.filter(
          (c) =>
            c.category === track.category ||
            (track.id === 'ai-learning' && c.category === 'AI Content Creation'),
        );
        if (!loading && trackCourses.length === 0) return null;

        return (
          <section
            key={track.id}
            id={track.id}
            className={`border-t border-white/10 ${idx % 2 === 0 ? 'bg-[#080D1B]' : 'bg-[#060913]'}`}
          >
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className={`inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${track.accent}`}>
                    <Icon className="h-3.5 w-3.5" />
                    {track.eyebrow}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                    {track.title}
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-sm text-slate-400">{track.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setExploreCategory(track.category);
                    document.getElementById('explore-courses')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white self-start sm:self-auto"
                >
                  Filter {track.category}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {trackCourses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </div>
          </section>
        );
      })}

      {/* 9. Why Choose CourseX? */}
      <section id="about" className="border-t border-white/10 bg-[#080D1B]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                Why Choose CourseX?
              </p>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Structured Creator &amp; Tech Skills at ₹50
              </h2>
              <p className="text-base leading-relaxed text-slate-300">
                {settings.about_text}
              </p>
              <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
                  <Sparkles className="h-5 w-5 text-[#38BDF8]" />
                  <h3 className="mt-2 font-display text-sm font-semibold text-white">
                    Simple Hindi &amp; English Modules
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Bite-sized 2–5 minute practical lessons designed for clarity on phones and desktops.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
                  <Video className="h-5 w-5 text-[#A855F7]" />
                  <h3 className="mt-2 font-display text-sm font-semibold text-white">
                    Protected Lesson Streaming
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Videos stream safely only to verified student accounts with resume-where-you-left-off support.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
                  <ShieldCheck className="h-5 w-5 text-[#38BDF8]" />
                  <h3 className="mt-2 font-display text-sm font-semibold text-white">
                    Transparent famX Verification
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Direct ₹50 UPI payment via famX QR with screenshot &amp; UTR verification before unlocking.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1120] p-4">
                  <Layers className="h-5 w-5 text-[#A855F7]" />
                  <h3 className="mt-2 font-display text-sm font-semibold text-white">
                    Permanent Student Access
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Every approved course stays saved in your account under My Courses without recurring fees.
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
                    <span>Create your student account and pick any published skill course at ₹50.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#7C3AED]/20 font-mono text-xs font-bold text-[#A855F7]">
                      2
                    </span>
                    <span>
                      Scan our official famX QR code or pay via UPI ID{' '}
                      <span className="font-mono text-white">{settings.upi_id}</span>.
                    </span>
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

      {/* 10. Frequently Asked Questions */}
      <section id="faq" className="border-t border-white/10">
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
                <div key={item.q} className="rounded-xl border border-white/10 bg-[#0B1120]">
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

      {/* 11. Contact Us */}
      <section id="contact" className="border-t border-white/10 bg-[#080D1B]">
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
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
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
