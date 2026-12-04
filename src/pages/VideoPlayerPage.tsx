import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Captions,
  CheckCircle2,
  Circle,
  Loader2,
  Lock,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCw,
  ShieldCheck,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  formatDuration,
  formatWatermarkLabel,
  getWatermarkPositionClass,
} from '../lib/courseRules';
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

interface PlaybackTokenResponse {
  streamUrl: string;
  expiresAt?: string;
  expiresInSeconds?: number;
}

export function VideoPlayerPage({ slug, lessonIdParam }: { slug: string; lessonIdParam?: number }) {
  const { user, authLoading, navigate } = useAuth();
  const [data, setData] = useState<PlayerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeLessonId, setActiveLessonId] = useState<number | null>(lessonIdParam || null);
  const [streamUrl, setStreamUrl] = useState<string>('');
  const [streamError, setStreamError] = useState<string>('');
  const [tokenTtlMinutes, setTokenTtlMinutes] = useState<number>(5);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resumeTimeRef = useRef<number | null>(null);
  const shouldResumePlayRef = useRef<boolean>(false);
  const retryAttemptsRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlaybackStarted, setHasPlaybackStarted] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isStreamLoading, setIsStreamLoading] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showCaptions, setShowCaptions] = useState(true);
  const [watermarkStep, setWatermarkStep] = useState(0);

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

  // Rotate visible user watermark corner periodically across dark & bright frames
  useEffect(() => {
    if (!streamUrl) return;
    const interval = window.setInterval(() => {
      setWatermarkStep((prev) => (prev + 1) % 4);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [streamUrl]);

  const activeLesson = data?.lessons.find((l) => l.id === activeLessonId) || null;
  const activeThumbnailUrl = activeLesson?.thumbnail_url || data?.course.thumbnail_url || '';

  const fetchSignedPlayback = useCallback(
    async (lessonId: number, preserveTime = false) => {
      try {
        if (preserveTime && videoRef.current) {
          resumeTimeRef.current = videoRef.current.currentTime;
          shouldResumePlayRef.current = !videoRef.current.paused;
        }
        const res = await apiRequest<PlaybackTokenResponse>(
          `/api/lessons/${lessonId}/playback`,
        );
        setStreamUrl(res.streamUrl);
        if (res.expiresInSeconds) {
          setTokenTtlMinutes(Math.max(1, Math.round(res.expiresInSeconds / 60)));
        }
        setStreamError('');
        return res.expiresInSeconds || 300;
      } catch (err) {
        setStreamUrl('');
        setStreamError(err instanceof Error ? err.message : 'Unable to load video stream.');
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    if (!activeLesson || activeLesson.locked) {
      setStreamUrl('');
      setIsStreamLoading(false);
      return;
    }
    if (activeLesson.video_status === 'pending_upload') {
      setStreamUrl('');
      setIsStreamLoading(false);
      setStreamError('Video file has not been uploaded for this lesson yet.');
      return;
    }

    let cancelled = false;
    let refreshTimer: number | undefined;
    resumeTimeRef.current = null;
    shouldResumePlayRef.current = false;
    retryAttemptsRef.current = 0;
    setStreamError('');
    setIsPlaying(false);
    setHasPlaybackStarted(false);
    setIsStreamLoading(true);
    setIsBuffering(false);
    setBufferedPercent(0);
    setCurrentTime(0);
    setDuration(0);

    const scheduleRefresh = async (preserveTime: boolean) => {
      const ttlSeconds = await fetchSignedPlayback(activeLesson.id, preserveTime);
      if (cancelled || !ttlSeconds) return;
      // Renew signed token silently ~45s before expiration
      const refreshMs = Math.max(30_000, (ttlSeconds - 45) * 1000);
      refreshTimer = window.setTimeout(() => {
        if (!cancelled) {
          scheduleRefresh(true);
        }
      }, refreshMs);
    };

    scheduleRefresh(false);

    return () => {
      cancelled = true;
      if (refreshTimer) window.clearTimeout(refreshTimer);
    };
  }, [activeLesson?.id, activeLesson?.locked, activeLesson?.video_status, fetchSignedPlayback]);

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

  const updateBufferedProgress = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || !vid.duration || !Number.isFinite(vid.duration)) return;
    if (vid.buffered.length === 0) {
      setBufferedPercent(0);
      return;
    }
    try {
      let maxBufferedEnd = 0;
      for (let i = 0; i < vid.buffered.length; i++) {
        maxBufferedEnd = Math.max(maxBufferedEnd, vid.buffered.end(i));
      }
      const pct = Math.min(100, Math.max(0, Math.round((maxBufferedEnd / vid.duration) * 100)));
      setBufferedPercent(pct);
    } catch {
      // ignore out-of-range buffered checks
    }
  }, []);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      setHasPlaybackStarted(true);
      vid.play().catch((err) => {
        if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
          return;
        }
        setStreamError('Unable to start playback on this browser. Tap Retry Playback or check audio/video permissions.');
      });
    } else {
      vid.pause();
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.muted || vid.volume === 0) {
      const restoredVolume = volume > 0 ? volume : 0.8;
      vid.muted = false;
      vid.volume = restoredVolume;
      setIsMuted(false);
      setVolume(restoredVolume);
    } else {
      vid.muted = true;
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    const nextVolume = Math.min(1, Math.max(0, Number(e.target.value)));
    setVolume(nextVolume);
    setIsMuted(nextVolume === 0);
    if (vid) {
      vid.volume = nextVolume;
      vid.muted = nextVolume === 0;
    }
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
    const container = containerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    const vid = videoRef.current as
      | (HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
          webkitRequestFullscreen?: () => Promise<void> | void;
        })
      | null;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    if (document.fullscreenElement || doc.webkitFullscreenElement) {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen();
      }
      return;
    }

    if (container?.requestFullscreen) {
      container.requestFullscreen().catch(() => {
        if (vid?.webkitEnterFullscreen) {
          vid.webkitEnterFullscreen();
        }
      });
    } else if (container?.webkitRequestFullscreen) {
      container.webkitRequestFullscreen();
    } else if (vid?.webkitEnterFullscreen) {
      vid.webkitEnterFullscreen();
    } else if (vid?.requestFullscreen) {
      vid.requestFullscreen().catch(() => {});
    }
  };

  const handleManualRetry = () => {
    if (!activeLesson || activeLesson.locked) return;
    retryAttemptsRef.current = 0;
    setStreamError('');
    setIsStreamLoading(true);
    setIsBuffering(false);
    fetchSignedPlayback(activeLesson.id, true);
  };

  const blockContextAndShortcuts = (e: React.MouseEvent | React.DragEvent) => {
    e.preventDefault();
  };

  const handlePlayerKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && ['s', 'u', 'p'].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  };

  const watermarkText = useMemo(
    () => formatWatermarkLabel(user?.email, user?.id),
    [user?.email, user?.id],
  );
  const watermarkPosClass = getWatermarkPositionClass(watermarkStep);

  const lessonCaptions = activeLesson?.captions || [];
  const activeCaption = useMemo(() => {
    if (lessonCaptions.length === 0) return '';
    const total = duration || activeLesson?.duration_seconds || 180;
    const slice = Math.max(4, total / lessonCaptions.length);
    const idx = Math.min(lessonCaptions.length - 1, Math.floor(currentTime / slice));
    return lessonCaptions[idx] || lessonCaptions[0];
  }, [lessonCaptions, currentTime, duration, activeLesson?.duration_seconds]);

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
            Only approved students can watch lessons in this course. Complete your ₹{data.course.price_inr} famX UPI payment or wait for admin verification if you have already uploaded your payment screenshot.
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
          {/* Protected Video Stage */}
          <div className="lg:col-span-8 space-y-4">
            <div
              ref={containerRef}
              tabIndex={0}
              onKeyDown={handlePlayerKeyDown}
              onContextMenu={blockContextAndShortcuts}
              onDragStart={blockContextAndShortcuts}
              className="relative overflow-hidden rounded-xl border border-white/10 bg-black select-none focus:outline-none"
            >
              {activeLesson?.locked ? (
                <div className="flex aspect-video flex-col items-center justify-center p-6 text-center">
                  <Lock className="h-10 w-10 text-[#A855F7] mb-3" />
                  <p className="text-base font-bold text-white">Lesson Locked</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Purchase and await admin payment approval to watch.
                  </p>
                </div>
              ) : streamError ? (
                <div className="flex aspect-video min-h-[260px] flex-col items-center justify-center gap-3 p-6 text-center bg-[#060913]">
                  <AlertTriangle className="h-9 w-9 text-rose-400" />
                  <p className="max-w-md text-sm font-semibold text-rose-200">{streamError}</p>
                  <button
                    type="button"
                    onClick={handleManualRetry}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Retry Playback
                  </button>
                </div>
              ) : streamUrl ? (
                <div className="relative flex flex-col">
                  <div className="relative bg-black">
                    <video
                      ref={videoRef}
                      key={streamUrl}
                      src={streamUrl}
                      poster={activeThumbnailUrl}
                      preload="auto"
                      controlsList="nodownload noplaybackrate"
                      disablePictureInPicture
                      disableRemotePlayback
                      draggable={false}
                      playsInline
                      onContextMenu={blockContextAndShortcuts}
                      onDragStart={blockContextAndShortcuts}
                      onClick={togglePlay}
                      onLoadStart={() => {
                        setIsStreamLoading(true);
                        setIsBuffering(false);
                      }}
                      onWaiting={() => setIsBuffering(true)}
                      onPlaying={() => {
                        setHasPlaybackStarted(true);
                        setIsPlaying(true);
                        setIsStreamLoading(false);
                        setIsBuffering(false);
                      }}
                      onPlay={() => {
                        setHasPlaybackStarted(true);
                        setIsPlaying(true);
                      }}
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
                      onProgress={updateBufferedProgress}
                      onLoadedData={() => {
                        setIsStreamLoading(false);
                        setIsBuffering(false);
                        updateBufferedProgress();
                      }}
                      onCanPlay={() => {
                        setIsStreamLoading(false);
                        setIsBuffering(false);
                        updateBufferedProgress();
                      }}
                      onVolumeChange={() => {
                        if (!videoRef.current) return;
                        setIsMuted(videoRef.current.muted || videoRef.current.volume === 0);
                        setVolume(videoRef.current.volume);
                      }}
                      onLoadedMetadata={() => {
                        const vid = videoRef.current;
                        if (!vid || !activeLesson) return;
                        setDuration(vid.duration || 0);
                        vid.playbackRate = playbackRate;
                        vid.volume = volume;
                        vid.muted = isMuted;
                        setIsStreamLoading(false);
                        updateBufferedProgress();
                        if (resumeTimeRef.current !== null && resumeTimeRef.current > 0) {
                          vid.currentTime = resumeTimeRef.current;
                          resumeTimeRef.current = null;
                          if (shouldResumePlayRef.current) {
                            shouldResumePlayRef.current = false;
                            vid.play().catch(() => {});
                          }
                        } else if (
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
                          updateBufferedProgress();
                        }
                      }}
                      onError={() => {
                        const vid = videoRef.current;
                        const mediaErrCode = vid?.error?.code;
                        if (activeLesson && !activeLesson.locked && retryAttemptsRef.current < 1) {
                          retryAttemptsRef.current += 1;
                          fetchSignedPlayback(activeLesson.id, true);
                          return;
                        }
                        setIsPlaying(false);
                        setIsStreamLoading(false);
                        setIsBuffering(false);
                        if (mediaErrCode === 2) {
                          setStreamError(
                            'Network interruption while loading video stream. Check your internet connection and tap Retry Playback.',
                          );
                        } else if (mediaErrCode === 3) {
                          setStreamError(
                            'Video stream decoding failed on this device. Please tap Retry Playback or try updating your browser.',
                          );
                        } else if (mediaErrCode === 4) {
                          setStreamError(
                            'This video format or signed playback link could not be loaded by your browser. Tap Retry Playback to request a fresh link.',
                          );
                        } else {
                          setStreamError(
                            'Unable to play this video right now. Tap Retry Playback to refresh your secure access link.',
                          );
                        }
                      }}
                      onEnded={() => {
                        setIsPlaying(false);
                        if (activeLesson && videoRef.current) {
                          saveProgress(activeLesson.id, videoRef.current.duration || 0, true);
                        }
                      }}
                      className="aspect-video min-h-[240px] w-full max-h-[72vh] bg-black object-contain cursor-pointer select-none"
                    />

                    {/* Pre-Playback Thumbnail Image (Uncropped until user clicks Play) */}
                    {!hasPlaybackStarted && activeThumbnailUrl && (
                      <img
                        data-testid="video-preplay-thumbnail"
                        src={activeThumbnailUrl}
                        alt={activeLesson?.title || data.course.title}
                        draggable={false}
                        onClick={togglePlay}
                        className="absolute inset-0 z-10 h-full w-full cursor-pointer bg-black object-contain select-none"
                      />
                    )}

                    {/* Loading / Buffering Progress Overlay */}
                    {(isBuffering || (hasPlaybackStarted && isStreamLoading)) && (
                      <div
                        data-testid="video-loading-indicator"
                        className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/55 backdrop-blur-[1px]"
                      >
                        <Loader2 className="h-8 w-8 animate-spin text-[#A855F7]" />
                        <span className="rounded-md bg-black/75 px-3 py-1 font-mono text-xs font-semibold text-white border border-white/10">
                          {isStreamLoading ? 'Loading secure stream...' : 'Buffering video...'}
                          {bufferedPercent > 0 ? ` (${bufferedPercent}% loaded)` : ''}
                        </span>
                      </div>
                    )}

                    {/* Center Play Overlay when paused */}
                    {!isPlaying && !(hasPlaybackStarted && (isStreamLoading || isBuffering)) && (
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label="Play lesson video"
                        className="absolute inset-0 z-20 m-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-[#7C3AED]/95 text-white shadow-2xl transition-transform hover:scale-105 hover:bg-[#6D28D9]"
                      >
                        <Play className="ml-0.5 h-7 w-7 fill-current" />
                      </button>
                    )}

                    {/* Personalized Dynamic Visible User Watermark */}
                    <div
                      data-testid="video-user-watermark"
                      aria-hidden="true"
                      className={`pointer-events-none select-none absolute z-20 rounded-md border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-white/75 backdrop-blur-[2px] transition-all duration-500 ${watermarkPosClass}`}
                    >
                      {watermarkText}
                    </div>

                    {/* Subtle Diagonal Secondary Center-Corner Security Watermark */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden opacity-[0.09]"
                    >
                      <span className="-rotate-12 font-mono text-sm font-bold tracking-widest text-white sm:text-base">
                        {watermarkText}
                      </span>
                    </div>

                    {/* Optional On-Video Hindi Caption Overlay */}
                    {showCaptions && activeCaption && (
                      <div className="pointer-events-none select-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 max-w-[90%] rounded-md bg-black/75 px-3.5 py-1.5 text-center text-xs font-semibold text-white shadow-lg border border-white/10 sm:text-sm">
                        {activeCaption}
                      </div>
                    )}
                  </div>

                  {/* Custom Player Controls (No Download Control) */}
                  <div className="border-t border-white/10 bg-[#080D1B] px-3 py-3 space-y-2 sm:px-4">
                    {/* Seek & Buffered Progress Track */}
                    <div className="relative flex h-5 items-center">
                      <div className="pointer-events-none absolute inset-x-0 h-1.5 overflow-hidden rounded-full bg-white/15">
                        <div
                          data-testid="video-buffered-bar"
                          className="absolute inset-y-0 left-0 bg-[#38BDF8]/45 transition-all duration-300"
                          style={{ width: `${bufferedPercent}%` }}
                        />
                        <div
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#7C3AED] to-[#A855F7]"
                          style={{
                            width: `${
                              duration > 0
                                ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={duration || 100}
                        step={0.1}
                        value={currentTime}
                        onChange={handleSeek}
                        aria-label="Seek video timeline"
                        className="relative z-10 w-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow [&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={togglePlay}
                          aria-label={isPlaying ? 'Pause video' : 'Play video'}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
                        >
                          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </button>

                        <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B1120] px-2 py-1">
                          <button
                            type="button"
                            onClick={toggleMute}
                            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                            className="inline-flex h-7 w-7 items-center justify-center text-slate-200 hover:text-white"
                          >
                            {isMuted || volume === 0 ? (
                              <VolumeX className="h-4 w-4" />
                            ) : volume < 0.5 ? (
                              <Volume1 className="h-4 w-4" />
                            ) : (
                              <Volume2 className="h-4 w-4" />
                            )}
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={isMuted ? 0 : volume}
                            onChange={handleVolumeChange}
                            aria-label="Volume level"
                            className="w-14 sm:w-20 accent-[#38BDF8] cursor-pointer"
                          />
                        </div>

                        <span className="font-mono text-xs text-slate-300 tabular-nums">
                          {formatDuration(currentTime)} /{' '}
                          {formatDuration(duration || activeLesson?.duration_seconds || 0)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          data-testid="video-buffer-percent"
                          className="font-mono text-[11px] text-slate-400 tabular-nums"
                        >
                          {bufferedPercent}%<span className="hidden sm:inline"> buffered</span>
                        </span>
                        {lessonCaptions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowCaptions((p) => !p)}
                            aria-label={showCaptions ? 'Hide captions' : 'Show captions'}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                              showCaptions
                                ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                                : 'border-white/10 bg-[#0B1120] text-slate-300 hover:text-white'
                            }`}
                          >
                            <Captions className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">CC</span>
                          </button>
                        )}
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
                          aria-label={isFullscreen ? 'Exit fullscreen' : 'Toggle fullscreen'}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0B1120] text-slate-200 hover:text-white"
                        >
                          {isFullscreen ? (
                            <Minimize className="h-4 w-4" />
                          ) : (
                            <Maximize className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex aspect-video min-h-[260px] flex-col items-center justify-center gap-2 text-sm text-slate-400">
                  <Loader2 className="h-7 w-7 animate-spin text-[#A855F7]" />
                  <span>Loading protected video stream...</span>
                </div>
              )}
            </div>

            {/* Active Protection Disclosure */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1120] px-4 py-2.5 text-xs text-slate-400">
              <div className="flex items-start gap-2 text-slate-300">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
                <span>
                  Protected private stream · {tokenTtlMinutes}-min expiring link · No-download controls &amp; context-menu disabled · Watermarked for{' '}
                  <strong className="font-mono text-white break-all">{watermarkText}</strong>
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                Browser players cannot block OS/hardware screen recording
              </span>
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

            {/* Video Captions Card */}
            {lessonCaptions.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-[#0B1120] p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Captions className="h-4 w-4 text-[#38BDF8]" />
                  <span>Video Highlights &amp; Hindi Captions</span>
                </div>
                <ol className="space-y-2">
                  {lessonCaptions.map((caption, idx) => (
                    <li
                      key={`${idx}-${caption}`}
                      className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-slate-200"
                    >
                      <span className="font-mono text-xs font-bold text-[#A855F7] mt-0.5">
                        0{idx + 1}
                      </span>
                      <span>{caption}</span>
                    </li>
                  ))}
                </ol>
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
