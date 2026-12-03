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
} from './courseRules';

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

