import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CourseCard } from '../components/CourseCard';
import { apiRequest } from '../lib/api';
import { sortCatalogCourses } from '../lib/courseRules';
import type { CourseSummary } from '../types/coursex';

export function CoursesPage() {
  const [publishedCourses, setPublishedCourses] = useState<CourseSummary[]>([]);
  const [roadmapCourses, setRoadmapCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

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

  const allCourses = useMemo(
    () => [...publishedCourses, ...roadmapCourses],
    [publishedCourses, roadmapCourses],
  );

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    allCourses.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [allCourses]);

  const filterList = (list: CourseSummary[]) => {
    const q = query.trim().toLowerCase();
    return list.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (q) {
        const hay = `${c.title} ${c.subtitle} ${c.instructor_name} ${c.category} ${c.language || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  const filteredLive = useMemo(
    () => sortCatalogCourses(filterList(publishedCourses)),
    [publishedCourses, category, query],
  );
  const filteredUpcoming = useMemo(
    () => sortCatalogCourses(filterList(roadmapCourses)),
    [roadmapCourses, category, query],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-page-enter space-y-12">
      <div>
        <div className="flex flex-col gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
              Course Catalog
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              All Video Courses
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Browse every CourseX skill track. Purchase any published course via famX UPI and unlock all lessons permanently upon verification.
            </p>
          </div>

          <div className="w-full md:w-80">
            <label htmlFor="course-search" className="sr-only">
              Search courses
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="course-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search courses, Hindi tracks, instructors..."
                className="w-full rounded-lg border border-white/15 bg-[#0B1120] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Category filter buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter courses by category">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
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
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-[380px] animate-pulse rounded-xl border border-white/10 bg-[#0B1120]"
            />
          ))}
        </div>
      ) : filteredLive.length === 0 && filteredUpcoming.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#0B1120] p-10 text-center">
          <p className="text-base font-semibold text-white">No courses matched your search.</p>
          <p className="mt-1 text-sm text-slate-400">Try clearing filters or searching another skill.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="mt-4 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {filteredLive.length > 0 && (
            <section aria-label="Published live courses">
              <div className="mb-5 flex items-baseline justify-between">
                <h2 className="font-display text-xl font-bold text-white">Available Now</h2>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {filteredLive.length} published
                </span>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredLive.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </section>
          )}

          {filteredUpcoming.length > 0 && (
            <section aria-label="Upcoming Hindi courses awaiting video upload" className="border-t border-white/10 pt-10">
              <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Upcoming Hindi Creator &amp; AI Courses
                  </h2>
                  <p className="text-xs text-slate-400">
                    Structured 5-lesson syllabi prepared. Purchasing opens automatically once the video lessons finish uploading.
                  </p>
                </div>
                <span className="font-mono text-xs text-amber-300 tabular-nums">
                  {filteredUpcoming.length} awaiting upload
                </span>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredUpcoming.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
