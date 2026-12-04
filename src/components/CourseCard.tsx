import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Film, Pin } from 'lucide-react';
import { formatDuration, formatInr } from '../lib/courseRules';
import type { CourseSummary } from '../types/coursex';
import { useAuth } from '../context/AuthContext';

export function CourseCard({ course }: { course: CourseSummary }) {
  const { navigate } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

  const isUpcoming = course.coming_soon || course.is_published === false;

  const openDetails = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(`/courses/${course.slug}`);
  };

  const handlePrimaryAction = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isUpcoming) {
      navigate(`/courses/${course.slug}`);
      return;
    }
    if (course.enrolled) {
      navigate(`/learn/${course.slug}`);
    } else {
      navigate(`/checkout/${course.slug}`);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0B1120] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7C3AED]/70 hover:shadow-[0_14px_34px_-14px_rgba(124,58,237,0.45)]">
      <a
        href={`/courses/${course.slug}`}
        onClick={openDetails}
        className="relative aspect-video w-full overflow-hidden bg-[#0F172A] block"
      >
        {!imgFailed && course.thumbnail_url ? (
          <img
            src={course.thumbnail_url}
            alt={course.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full bg-[#060913] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1124] via-[#131B36] to-[#1E133A] p-6 text-center">
            <BookOpen className="h-10 w-10 text-[#A855F7] mb-2" />
            <span className="text-sm font-semibold text-slate-200 line-clamp-2">{course.title}</span>
          </div>
        )}
      </a>

      <div className="flex flex-1 flex-col p-5">
        {course.is_pinned && (
          <div className="mb-2 flex items-center gap-1.5">
            <span
              data-testid="pinned-course-badge"
              className="inline-flex items-center gap-1 rounded border border-[#A855F7]/50 bg-[#7C3AED]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E9D5FF]"
            >
              <Pin className="h-2.5 w-2.5" />
              PINNED · FEATURED
            </span>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold text-[#38BDF8]">{course.category}</span>
          {course.language && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-200">{course.language}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{course.lesson_count} Lessons</span>
        </div>

        <h3 className="mt-2.5 font-display text-lg font-bold leading-snug text-white">
          <a
            href={`/courses/${course.slug}`}
            onClick={openDetails}
            className="hover:text-[#A855F7] transition-colors"
          >
            {course.title}
          </a>
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-300">
          {course.subtitle || course.description}
        </p>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
          <span>
            Instructor: <strong className="font-medium text-slate-200">{course.instructor_name}</strong>
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatDuration(course.total_duration_seconds)}
          </span>
        </div>

        <div className="mt-auto pt-5">
          {isUpcoming && (
            <p className="mb-3 flex items-center gap-1.5 text-[11px] font-medium text-amber-300/90">
              <Film className="h-3.5 w-3.5 shrink-0" />
              Awaiting MP4 Video Upload ({course.ready_lesson_count ?? 0}/{course.lesson_count} Ready)
            </p>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex flex-col">
              <span className="text-xs text-slate-400">
                {isUpcoming ? 'Launch Fee' : 'Course Fee'}
              </span>
              <span className="font-mono text-xl font-bold text-white tabular-nums">
                {formatInr(course.price_inr)}
              </span>
            </div>

            {isUpcoming ? (
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 py-2 text-sm font-semibold text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/20"
              >
                View Syllabus
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : course.enrolled ? (
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-4 py-2 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-600/30"
              >
                <CheckCircle2 className="h-4 w-4" />
                Watch Course
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Buy Now
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
