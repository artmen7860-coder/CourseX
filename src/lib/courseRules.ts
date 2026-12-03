export const UPI_ID = '8930773885@fam';
export const DEFAULT_COURSE_PRICE_INR = 50;
export const FAMX_QR_IMAGE_PATH = '/assets/aistudio/Screenshot_2026-12-01-11-15-13-63_969fab73.jpg';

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

