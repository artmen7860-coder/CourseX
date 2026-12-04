import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UPI_ID,
  DEFAULT_COURSE_PRICE_INR,
  validateUpiTransactionId,
  calculateCourseProgress,
  formatDuration,
  formatInr,
  slugifyTitle,
  canWatchLesson,
  canTransitionPaymentStatus,
  reorderIds,
  moveIdInOrder,
  deriveLessonTitleFromFilename,
  canPublishCourse,
  formatWatermarkLabel,
  getWatermarkPositionClass,
  parseLessonCaptions,
  isValidVideoMagicHeader,
  parseHttpRangeHeader,
  sortCatalogCourses,
  filterPublicCourses,
  PUBLIC_ONLY_COURSE_SLUG,
} from './courseRules';
import {
  getBundledMediaVaultEntry,
  hasBundledMediaFallback,
  unmaskVaultBuffer,
} from '../server/bundledMediaVault';

test('UPI constants match required CourseX famX defaults', () => {
  assert.equal(UPI_ID, '8930773885@fam');
  assert.equal(DEFAULT_COURSE_PRICE_INR, 50);
});

test('validateUpiTransactionId normalizes valid UTRs and rejects invalid values', () => {
  assert.deepEqual(validateUpiTransactionId('  utr412899001234 '), {
    valid: true,
    normalized: 'UTR412899001234',
  });
  assert.equal(validateUpiTransactionId('').valid, false);
  assert.equal(validateUpiTransactionId('12345').valid, false);
  assert.equal(validateUpiTransactionId('UTR 123 456').valid, false);
  assert.equal(validateUpiTransactionId('TXN_9988-7766').valid, true);
});

test('calculateCourseProgress handles empty, partial, and deduplicated lessons', () => {
  assert.deepEqual(calculateCourseProgress(0, [1, 2]), {
    completedCount: 0,
    totalCount: 0,
    percentage: 0,
  });
  assert.deepEqual(calculateCourseProgress(4, [1, 1, 3]), {
    completedCount: 2,
    totalCount: 4,
    percentage: 50,
  });
  assert.deepEqual(calculateCourseProgress(3, [1, 2, 3, 4]), {
    completedCount: 3,
    totalCount: 3,
    percentage: 100,
  });
});

test('formatDuration and formatInr format cleanly', () => {
  assert.equal(formatDuration(75), '01:15');
  assert.equal(formatDuration(3665), '1:01:05');
  assert.equal(formatInr(50), '₹50');
  assert.equal(formatInr(1250), '₹1,250');
});

test('slugifyTitle builds clean URL slugs', () => {
  assert.equal(slugifyTitle('Full-Stack Web Engineering!'), 'full-stack-web-engineering');
});

test('canWatchLesson enforces enrollment and admin access', () => {
  assert.equal(canWatchLesson(false, false, 'student'), false);
  assert.equal(canWatchLesson(true, false, 'student'), true);
  assert.equal(canWatchLesson(false, true, 'student'), true);
  assert.equal(canWatchLesson(false, false, 'admin'), true);
});

test('canTransitionPaymentStatus allows only pending -> approved/rejected', () => {
  assert.equal(canTransitionPaymentStatus('pending', 'approved'), true);
  assert.equal(canTransitionPaymentStatus('pending', 'rejected'), true);
  assert.equal(canTransitionPaymentStatus('approved', 'rejected'), false);
  assert.equal(canTransitionPaymentStatus('rejected', 'approved'), false);
});

test('reorderIds and moveIdInOrder rearrange lesson sequences safely', () => {
  assert.deepEqual(reorderIds([10, 20, 30], 0, 2), [20, 30, 10]);
  assert.deepEqual(reorderIds([10, 20, 30], -1, 1), [10, 20, 30]);
  assert.deepEqual(moveIdInOrder([10, 20, 30], 20, 'up'), [20, 10, 30]);
  assert.deepEqual(moveIdInOrder([10, 20, 30], 20, 'down'), [10, 30, 20]);
  assert.deepEqual(moveIdInOrder([10, 20, 30], 10, 'up'), [10, 20, 30]);
});

test('deriveLessonTitleFromFilename cleans filenames into numbered lesson titles', () => {
  assert.equal(deriveLessonTitleFromFilename('intro_to_react-hooks.mp4', 1), '01. Intro to react hooks');
  assert.equal(deriveLessonTitleFromFilename('02-database_setup.webm', 2), '02 database setup');
  assert.equal(deriveLessonTitleFromFilename('', 3), '03. Video Lesson');
});

test('canPublishCourse blocks empty or pending-upload lessons and allows complete courses', () => {
  assert.equal(canPublishCourse([]).allowed, false);
  assert.equal(
    canPublishCourse([
      { video_status: 'ready', video_filename: 'lesson1.mp4' },
      { video_status: 'pending_upload', video_filename: '' },
    ]).allowed,
    false,
  );
  assert.deepEqual(
    canPublishCourse([
      { video_status: 'ready', video_filename: 'lesson1.mp4' },
      { video_status: 'ready', video_filename: 'lesson2.mp4' },
    ]),
    { allowed: true, readyCount: 2, totalCount: 2 },
  );
});

test('formatWatermarkLabel and getWatermarkPositionClass produce visible user watermark labels', () => {
  assert.equal(formatWatermarkLabel('student@coursex.in', 14), 'student@coursex.in • ID #14');
  assert.equal(formatWatermarkLabel('', 14), 'Student ID #14');
  assert.equal(formatWatermarkLabel('user@example.com', null), 'user@example.com');
  assert.equal(getWatermarkPositionClass(0), 'top-3 left-3');
  assert.equal(getWatermarkPositionClass(5), 'top-3 right-3');
});

test('parseLessonCaptions handles JSON arrays and newline text', () => {
  assert.deepEqual(parseLessonCaptions('["First", " Second ", ""]'), ['First', 'Second']);
  assert.deepEqual(parseLessonCaptions('Line 1\n\n Line 2 '), ['Line 1', 'Line 2']);
  assert.deepEqual(parseLessonCaptions(''), []);
});

test('isValidVideoMagicHeader verifies MP4/MOV/WEBM headers and rejects non-video bytes', () => {
  const mp4Bytes = Uint8Array.from([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70]); // ftyp
  const webmBytes = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]); // EBML
  const textBytes = Uint8Array.from([0x3c, 0x68, 0x74, 0x6d, 0x6c, 0x3e, 0x0a, 0x00]); // <html>
  assert.equal(isValidVideoMagicHeader(mp4Bytes, '.mp4'), true);
  assert.equal(isValidVideoMagicHeader(mp4Bytes, '.mov'), true);
  assert.equal(isValidVideoMagicHeader(webmBytes, '.webm'), true);
  assert.equal(isValidVideoMagicHeader(textBytes, '.mp4'), false);
  assert.equal(isValidVideoMagicHeader(mp4Bytes, '.webm'), false);
});

test('parseHttpRangeHeader parses open-ended, bounded, suffix, and invalid ranges safely', () => {
  const size = 37_197_488;
  const chunk = 2 * 1024 * 1024;
  assert.deepEqual(parseHttpRangeHeader(undefined, size, chunk), { kind: 'full' });
  assert.deepEqual(parseHttpRangeHeader('bytes=0-', size, chunk), {
    kind: 'partial',
    start: 0,
    end: chunk - 1,
    chunkSize: chunk,
  });
  assert.deepEqual(parseHttpRangeHeader('bytes=100-499', size, chunk), {
    kind: 'partial',
    start: 100,
    end: 499,
    chunkSize: 400,
  });
  assert.deepEqual(parseHttpRangeHeader('bytes=-65536', size, chunk), {
    kind: 'partial',
    start: size - 65536,
    end: size - 1,
    chunkSize: 65536,
  });
  assert.deepEqual(parseHttpRangeHeader(`bytes=${size}-`, size, chunk), { kind: 'invalid' });
  assert.deepEqual(parseHttpRangeHeader('bytes=500-100', size, chunk), { kind: 'invalid' });
  assert.deepEqual(parseHttpRangeHeader('bytes=abc-def', size, chunk), { kind: 'invalid' });
});

test('sortCatalogCourses keeps pinned course at the very top even when newer featured courses are added', () => {
  const courses = [
    { id: 1, is_pinned: false, is_featured: true, created_at: '2026-12-01 00:00:00' },
    { id: 14, is_pinned: true, is_featured: true, created_at: '2026-12-02 00:00:00' },
    { id: 99, is_pinned: false, is_featured: true, created_at: '2026-12-10 00:00:00' },
    { id: 100, is_pinned: false, is_featured: false, created_at: '2026-12-11 00:00:00' },
  ];
  const sorted = sortCatalogCourses(courses);
  assert.deepEqual(
    sorted.map((c) => c.id),
    [14, 99, 1, 100],
  );
});

test('filterPublicCourses hides other courses when public_visible_course_slug is active and preserves all when cleared', () => {
  const allCourses = [
    { id: 1, slug: 'fullstack-web-engineering-react-node' },
    { id: 14, slug: PUBLIC_ONLY_COURSE_SLUG },
  ];
  assert.deepEqual(
    filterPublicCourses(allCourses, PUBLIC_ONLY_COURSE_SLUG).map((c) => c.id),
    [14],
  );
  assert.deepEqual(
    filterPublicCourses(allCourses, '').map((c) => c.id),
    [1, 14],
  );
});

test('bundledMediaVault identifies AI Animation vault fallback and unmasks arbitrary range offsets', () => {
  assert.equal(hasBundledMediaFallback('ai-animation-free-hindi.mp4'), true);
  assert.equal(hasBundledMediaFallback('../ai-animation-free-hindi.mp4'), true);
  assert.equal(hasBundledMediaFallback('nonexistent.mp4'), false);
  const entry = getBundledMediaVaultEntry('ai-animation-free-hindi.mp4');
  assert.ok(entry);
  assert.equal(entry.publicPath, '/assets/vault/ai-animation-free-hindi.cxv');
  assert.equal(entry.byteLength, 37197488);

  const sample = Buffer.from('ftypisom-test-chunk-payload');
  const maskedAtZero = unmaskVaultBuffer(sample, 1024);
  const unmaskedAtOffset = unmaskVaultBuffer(maskedAtZero, 1024);
  assert.equal(unmaskedAtOffset.toString('utf8'), sample.toString('utf8'));
});



