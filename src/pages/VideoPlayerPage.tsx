import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Lock,
  Maximize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDuration } from '../lib/courseRules';
import type { CourseSummary, LessonItem } from '../types/coursex';

interface PlayerResponse {
  course: CourseSummary;
  enrolled: boolean;
  lessons: LessonItem[];
  progress: {
    completedCount: number;
    totalCount: number;
    percentage: number;
  };
}

export function VideoPlayerPage({ slug, lessonIdParam }: { slug: string; lessonIdParam?: number }) {
  const { user, authLoading, navigate } = useAuth();
  const [data, setData] = useState<PlayerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeLessonId, setActiveLessonId] = useState<number | null>(lessonIdParam || null);
  const [streamUrl, setStreamUrl] = useState<string>('');
  const [streamError, setStreamError] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  const loadPlayerData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<PlayerResponse>(`/api/courses/${encodeURIComponent(slug)}/player`);
      setData(res);
      const targetId =
        lessonIdParam && res.lessons.some((l) => l.id === lessonIdParam)
          ? lessonIdParam
          : res.lessons[0]?.id || null;
      setActiveLessonId(targetId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load course player.');
    } finally {
      setLoading(false);
    }
  }, [slug, lessonIdParam]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    loadPlayerData();
  }, [user, authLoading, loadPlayerData]);

  const activeLesson = data?.lessons.find((l) => l.id === activeLessonId) || null;

  useEffect(() => {
    if (!activeLesson || activeLesson.locked) {
      setStreamUrl('');
      return;
    }
    let active = true;
    setStreamError('');
    setIsPlaying(false);
    apiRequest<{ streamUrl: string }>(`/api/lessons/${activeLesson.id}/playback`)
      .then((res) => {
        if (active) setStreamUrl(res.streamUrl);
      })
      .catch((err) => {
        if (active) {
          setStreamUrl('');
          setStreamError(err instanceof Error ? err.message : 'Unable to load video stream.');
        }
      });
    return () => {
      active = false;
    };
  }, [activeLesson?.id, activeLesson?.locked]);

  const saveProgress = useCallback(
    async (lessonId: number, watchedSeconds: number, completed: boolean) => {
      try {
        await apiRequest(`/api/lessons/${lessonId}/progress`, {
          method: 'POST',
          body: JSON.stringify({ watchedSeconds, completed }),
        });
        setData((prev) => {
          if (!prev) return prev;
          const updatedLessons = prev.lessons.map((l) =>
            l.id === lessonId
              ? {
                  ...l,
                  watched_seconds: watchedSeconds,
                  completed: completed ? true : l.completed,
                }
              : l,
          );
          const completedCount = updatedLessons.filter((l) => l.completed).length;
          const totalCount = updatedLessons.length;
          return {
            ...prev,
            lessons: updatedLessons,
            progress: {
              completedCount,
              totalCount,
              percentage: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
            },
          };
        });
      } catch {
        // non-blocking
      }
    },
    [],
  );

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    const val = Number(e.target.value);
    if (vid && Number.isFinite(val)) {
      vid.currentTime = val;
      setCurrentTime(val);
    }
  };

  const cycleSpeed = () => {
    const speeds = [1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    setPlaybackRate(next);
    if (videoRef.current) {
      videoRef.current.playbackRate = next;
    }
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="h-[520px] animate-pulse rounded-xl border border-white/10 bg-[#0B1120]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-white/10 bg-[#0B1120] p-8 space-y-4">
          <Lock className="mx-auto h-9 w-9 text-[#A855F7]" />
          <h1 className="font-display text-2xl font-bold text-white">Sign In Required</h1>
          <p className="text-sm text-slate-300">
            Please sign in to access purchased CourseX video lessons.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/login?redirect=${encodeURIComponent(`/learn/${slug}`)}`)}
            className="w-full min-h-[44px] rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
          >
            Sign In to Watch
          </button>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Player Unavailable</h1>
        <p className="mt-2 text-sm text-slate-400">{error || 'Course not found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/my-courses')}
          className="mt-5 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to My Courses
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate('/my-courses')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Courses
          </button>
          <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
            {data.course.title}
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-slate-400">Progress</p>
            <p className="font-mono text-sm font-bold text-white tabular-nums">
              {data.progress.completedCount}/{data.progress.totalCount} ({data.progress.percentage}%)
            </p>
          </div>
          <div className="h-2 w-28 overflow-hidden rounded-full bg-[#0B1120] border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#38BDF8] to-[#7C3AED]"
              style={{ width: `${data.progress.percentage}%` }}
            />
          </div>
        </div>
      </div>

      {!data.enrolled ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#0B1120] p-10 text-center space-y-4">
          <Lock className="mx-auto h-10 w-10 text-[#A855F7]" />
          <h2 className="font-display text-2xl font-bold text-white">Course Locked</h2>
          <p className="mx-auto max-w-lg text-sm text-slate-300">
            Only approved students can watch lessons in this course. Complete your ₹50 famX UPI payment or wait for admin verification if you have already uploaded your payment screenshot.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/checkout/${data.course.slug}`)}
              className="min-h-[44px] rounded-lg bg-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9]"
            >
              Unlock Course
            </button>
            <button
              type="button"
              onClick={() => navigate('/payments')}
              className="min-h-[44px] rounded-lg border border-white/15 bg-[#060913] px-5 py-2.5 text-sm font-semibold text-white hover:border-white/30"
            >
              Check Payment Status
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Video Stage */}
          <div className="lg:col-span-8 space-y-4">
            <div
              ref={containerRef}
              className="overflow-hidden rounded-xl border border-white/10 bg-black"
            >
              {activeLesson?.locked ? (
                <div className="flex aspect-video flex-col items-center justify-center p-6 text-center">
                  <Lock className="h-10 w-10 text-[#A855F7] mb-3" />
                  <p className="text-base font-bold text-white">Lesson Locked</p>
                  <p className="mt-1 text-xs text-slate-400">Purchase and unlock this course to watch.</p>
                </div>
              ) : streamError ? (
                <div className="flex aspect-video flex-col items-center justify-center p-6 text-center">
                  <p className="text-sm font-semibold text-rose-300">{streamError}</p>
                </div>
              ) : streamUrl ? (
                <div className="relative">
                  <video
                    ref={videoRef}
                    key={streamUrl}
                    src={streamUrl}
                    poster={data.course.thumbnail_url}
                    controlsList="nodownload"
                    playsInline
                    onClick={togglePlay}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => {
                      setIsPlaying(false);
                      if (activeLesson && videoRef.current) {
                        saveProgress(
                          activeLesson.id,
                          videoRef.current.currentTime,
                          Boolean(activeLesson.completed),
                        );
                      }
                    }}
                    onLoadedMetadata={() => {
                      const vid = videoRef.current;
                      if (!vid || !activeLesson) return;
                      setDuration(vid.duration || 0);
                      vid.playbackRate = playbackRate;
                      if (
                        activeLesson.watched_seconds &&
                        activeLesson.watched_seconds > 1 &&
                        activeLesson.watched_seconds < (vid.duration || 9999) - 1
                      ) {
                        vid.currentTime = activeLesson.watched_seconds;
                      }
                    }}
                    onTimeUpdate={() => {
                      if (videoRef.current) {
                        setCurrentTime(videoRef.current.currentTime);
                      }
                    }}
                    onEnded={() => {
                      setIsPlaying(false);
                      if (activeLesson && videoRef.current) {
                        saveProgress(activeLesson.id, videoRef.current.duration || 0, true);
                      }
                    }}
                    className="aspect-video w-full bg-black cursor-pointer"
                  />

                  {/* Custom Sleek Player Controls */}
                  <div className="border-t border-white/10 bg-[#080D1B] px-4 py-3 space-y-2">
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      step={0.1}
                      value={currentTime}
                      onChange={handleSeek}
                      aria-label="Seek video timeline"
                      className="w-full accent-[#7C3AED] cursor-pointer"
                    />

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={togglePlay}
                          aria-label={isPlaying ? 'Pause video' : 'Play video'}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
                        >
                          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </button>

                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0B1120] text-slate-200 hover:text-white"
                        >
                          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                        </button>

                        <span className="font-mono text-xs text-slate-300 tabular-nums">
                          {formatDuration(currentTime)} / {formatDuration(duration || activeLesson?.duration_seconds || 0)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={cycleSpeed}
                          aria-label="Change playback speed"
                          className="rounded-lg border border-white/10 bg-[#0B1120] px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:text-white"
                        >
                          {playbackRate}x
                        </button>
                        <button
                          type="button"
                          onClick={handleFullscreen}
                          aria-label="Toggle fullscreen"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0B1120] text-slate-200 hover:text-white"
                        >
                          <Maximize className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center text-sm text-slate-400">
                  Loading protected video stream...
                </div>
              )}
            </div>

            {/* Active Lesson Details & Complete Toggle */}
            {activeLesson && (
              <div className="rounded-xl border border-white/10 bg-[#0B1120] p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">{activeLesson.title}</h2>
                  {activeLesson.description && (
                    <p className="mt-1 text-sm text-slate-300">{activeLesson.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      saveProgress(activeLesson.id, currentTime, !activeLesson.completed)
                    }
                    className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                      activeLesson.completed
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'bg-[#7C3AED] text-white hover:bg-[#6D28D9]'
                    }`}
                  >
                    {activeLesson.completed ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Completed
                      </>
                    ) : (
                      <>
                        <Circle className="h-4 w-4" />
                        Mark Complete
                      </>
                    )}
                  </button>
                  {(() => {
                    const idx = data.lessons.findIndex((l) => l.id === activeLesson.id);
                    const nextLesson = idx >= 0 ? data.lessons[idx + 1] : null;
                    if (!nextLesson) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveLessonId(nextLesson.id);
                          navigate(`/learn/${data.course.slug}/${nextLesson.id}`);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-[#060913] px-4 py-2 text-xs font-semibold text-white hover:border-white/30"
                      >
                        Next Lesson
                      </button>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Lesson Playlist Sidebar */}
          <aside className="lg:col-span-4 rounded-xl border border-white/10 bg-[#0B1120] p-4 h-fit">
            <div className="border-b border-white/10 pb-3 mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white">Lesson Playlist</h2>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {data.lessons.length} lessons
              </span>
            </div>

            <ul className="space-y-1.5">
              {data.lessons.map((lesson) => {
                const isActive = lesson.id === activeLesson?.id;
                return (
                  <li key={lesson.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveLessonId(lesson.id);
                        navigate(`/learn/${data.course.slug}/${lesson.id}`);
                      }}
                      className={`flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors ${
                        isActive
                          ? 'bg-[#7C3AED]/20 border border-[#7C3AED]/50'
                          : 'border border-transparent hover:bg-white/5'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {lesson.locked ? (
                          <Lock className="h-4 w-4 text-slate-400" />
                        ) : lesson.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Play className={`h-4 w-4 ${isActive ? 'text-[#A855F7]' : 'text-slate-400'}`} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-white">
                          {lesson.title}
                        </span>
                        <span className="mt-1 block font-mono text-[11px] text-slate-400 tabular-nums">
                          {formatDuration(lesson.duration_seconds)}
                          {lesson.completed ? ' · Completed' : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
