export const UPI_ID = '8930773885@fam';
export const DEFAULT_COURSE_PRICE_INR = 50;
export const FAMX_QR_IMAGE_PATH = '/assets/aistudio/Screenshot_2026-12-01-11-15-13-63_969fab73.jpg';
export const PUBLIC_ONLY_COURSE_SLUG = 'ai-animation-video-kaise-banaye-bilkul-free';

export type UserRole = 'student' | 'admin';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface TransactionValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function validateUpiTransactionId(raw: string): TransactionValidationResult {
  const normalized = (raw || '').trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      normalized,
      error: 'Please enter your UPI Transaction ID / UTR reference number.',
    };
  }
  if (normalized.length < 6 || normalized.length > 40) {
    return {
      valid: false,
      normalized,
      error: 'UPI Transaction ID must be between 6 and 40 characters.',
    };
  }
  if (!/^[A-Z0-9_-]+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Transaction ID can only contain letters, numbers, hyphens, and underscores.',
    };
  }
  return { valid: true, normalized };
}

export interface CourseProgressSummary {
  completedCount: number;
  totalCount: number;
  percentage: number;
}

export function calculateCourseProgress(
  totalLessons: number,
  completedLessonIds: Iterable<number>,
): CourseProgressSummary {
  const totalCount = Math.max(0, Math.floor(totalLessons));
  if (totalCount === 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }
  const uniqueCompleted = new Set<number>();
  for (const id of completedLessonIds) {
    if (Number.isInteger(id) && id > 0) {
      uniqueCompleted.add(id);
    }
  }
  const completedCount = Math.min(totalCount, uniqueCompleted.size);
  const percentage = Math.round((completedCount / totalCount) * 100);
  return { completedCount, totalCount, percentage };
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : DEFAULT_COURSE_PRICE_INR;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function slugifyTitle(title: string): string {
  const base = (title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `course-${Date.now()}`;
}

export function canWatchLesson(
  enrolled: boolean,
  isFreePreview: boolean,
  userRole?: string,
): boolean {
  if (userRole === 'admin') return true;
  if (enrolled) return true;
  return Boolean(isFreePreview);
}

export function canTransitionPaymentStatus(
  current: PaymentStatus,
  next: 'approved' | 'rejected',
): boolean {
  return current === 'pending' && (next === 'approved' || next === 'rejected');
}

export function reorderIds(currentIds: number[], fromIndex: number, toIndex: number): number[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= currentIds.length ||
    toIndex >= currentIds.length ||
    fromIndex === toIndex
  ) {
    return [...currentIds];
  }
  const next = [...currentIds];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function moveIdInOrder(
  currentIds: number[],
  targetId: number,
  direction: 'up' | 'down',
): number[] {
  const idx = currentIds.indexOf(targetId);
  if (idx === -1) return [...currentIds];
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  return reorderIds(currentIds, idx, targetIdx);
}

export function deriveLessonTitleFromFilename(filename: string, orderNumber = 1): string {
  const withoutExt = (filename || '')
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const prefix = String(orderNumber).padStart(2, '0');
  if (!withoutExt) return `${prefix}. Video Lesson`;
  const capitalized = withoutExt.charAt(0).toUpperCase() + withoutExt.slice(1);
  return /^\d+[\.\-\s]/.test(capitalized) ? capitalized : `${prefix}. ${capitalized}`;
}

export interface PublishReadinessResult {
  allowed: boolean;
  readyCount: number;
  totalCount: number;
  reason?: string;
}

export function canPublishCourse(
  lessons: Array<{ video_status?: string | null; video_filename?: string | null }>,
): PublishReadinessResult {
  const totalCount = lessons.length;
  if (totalCount === 0) {
    return {
      allowed: false,
      readyCount: 0,
      totalCount: 0,
      reason: 'Upload at least 1 MP4/WEBM/MOV video lesson before publishing this course.',
    };
  }
  let readyCount = 0;
  for (const lesson of lessons) {
    const hasFilename = Boolean((lesson.video_filename || '').trim());
    const statusOk = lesson.video_status ? lesson.video_status === 'ready' : true;
    if (hasFilename && statusOk) {
      readyCount++;
    }
  }
  if (readyCount < totalCount) {
    return {
      allowed: false,
      readyCount,
      totalCount,
      reason: `Cannot publish yet: ${readyCount}/${totalCount} lessons have uploaded MP4/WEBM/MOV video files.`,
    };
  }
  return { allowed: true, readyCount, totalCount };
}

export function formatWatermarkLabel(email?: string | null, userId?: number | null): string {
  const cleanEmail = (email || '').trim();
  const hasValidId = typeof userId === 'number' && Number.isInteger(userId) && userId > 0;
  if (cleanEmail && hasValidId) {
    return `${cleanEmail} • ID #${userId}`;
  }
  if (cleanEmail) {
    return cleanEmail;
  }
  if (hasValidId) {
    return `Student ID #${userId}`;
  }
  return 'CourseX Protected Stream';
}

const WATERMARK_POSITIONS = [
  'top-3 left-3',
  'top-3 right-3',
  'bottom-16 right-3',
  'bottom-16 left-3',
] as const;

export function getWatermarkPositionClass(stepIndex: number): string {
  const safeIdx = Math.abs(Math.floor(stepIndex)) % WATERMARK_POSITIONS.length;
  return WATERMARK_POSITIONS[safeIdx];
}

export function parseLessonCaptions(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // fall back to newline split
    }
  }
  return trimmed
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function isValidVideoMagicHeader(headerBytes: Uint8Array, ext: string): boolean {
  if (!headerBytes || headerBytes.length < 8) return false;
  const cleanExt = (ext || '').toLowerCase();
  if (cleanExt === '.webm') {
    // EBML header: 0x1A 0x45 0xDF 0xA3
    return (
      headerBytes[0] === 0x1a &&
      headerBytes[1] === 0x45 &&
      headerBytes[2] === 0xdf &&
      headerBytes[3] === 0xa3
    );
  }
  if (cleanExt === '.mp4' || cleanExt === '.m4v' || cleanExt === '.mov') {
    // ISO Base Media / QuickTime box signatures at offset 4..7
    const boxType = String.fromCharCode(
      headerBytes[4],
      headerBytes[5],
      headerBytes[6],
      headerBytes[7],
    );
    return boxType === 'ftyp' || boxType === 'moov' || boxType === 'mdat' || boxType === 'wide';
  }
  return false;
}

export const DEFAULT_VIDEO_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB chunk keeps 206 responses well below Cloud Run 32 MB limit

export type ParsedByteRangeResult =
  | { kind: 'full' }
  | { kind: 'partial'; start: number; end: number; chunkSize: number }
  | { kind: 'invalid' };

export function parseHttpRangeHeader(
  rangeHeader: string | undefined | null,
  fileSize: number,
  maxChunkBytes: number = DEFAULT_VIDEO_CHUNK_BYTES,
): ParsedByteRangeResult {
  if (!Number.isFinite(fileSize) || fileSize <= 0) {
    return { kind: 'invalid' };
  }
  const raw = (rangeHeader || '').trim();
  if (!raw) {
    return { kind: 'full' };
  }

  // Suffix byte range: bytes=-<suffixLength>
  const suffixMatch = /^bytes=-(\d+)$/.exec(raw);
  if (suffixMatch) {
    const suffixLength = Number(suffixMatch[1]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
      return { kind: 'invalid' };
    }
    const start = Math.max(0, fileSize - suffixLength);
    const maxEnd = Math.min(fileSize - 1, start + Math.max(1, maxChunkBytes) - 1);
    return {
      kind: 'partial',
      start,
      end: maxEnd,
      chunkSize: maxEnd - start + 1,
    };
  }

  // Explicit or open-ended range: bytes=<start>- or bytes=<start>-<end>
  const match = /^bytes=(\d+)-(\d*)$/.exec(raw);
  if (!match) {
    return { kind: 'invalid' };
  }
  const start = Number(match[1]);
  if (!Number.isSafeInteger(start) || start < 0 || start >= fileSize) {
    return { kind: 'invalid' };
  }

  const hasExplicitEnd = match[2].length > 0;
  const requestedEnd = hasExplicitEnd ? Number(match[2]) : fileSize - 1;
  if (!Number.isSafeInteger(requestedEnd) || requestedEnd < start) {
    return { kind: 'invalid' };
  }

  const clampedEnd = Math.min(requestedEnd, fileSize - 1);
  const safeMaxEnd = Math.min(clampedEnd, start + Math.max(1, maxChunkBytes) - 1);
  return {
    kind: 'partial',
    start,
    end: safeMaxEnd,
    chunkSize: safeMaxEnd - start + 1,
  };
}

export interface SortableCourseItem {
  id: number;
  is_pinned?: boolean | number;
  is_featured?: boolean | number;
  created_at?: string;
}

export function sortCatalogCourses<T extends SortableCourseItem>(courses: T[]): T[] {
  return [...courses].sort((a, b) => {
    const pinDiff = Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
    if (pinDiff !== 0) return pinDiff;

    const featDiff = Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured));
    if (featDiff !== 0) return featDiff;

    const dateDiff = String(b.created_at || '').localeCompare(String(a.created_at || ''));
    if (dateDiff !== 0) return dateDiff;

    return Number(b.id) - Number(a.id);
  });
}

export function filterPublicCourses<T extends { slug: string }>(
  courses: T[],
  onlyVisibleSlug?: string | null,
): T[] {
  const cleanSlug = (onlyVisibleSlug || '').trim();
  if (!cleanSlug) return [...courses];
  return courses.filter((course) => course.slug === cleanSlug);
}


