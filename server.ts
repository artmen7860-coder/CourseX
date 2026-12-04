import 'dotenv/config';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import multer from 'multer';
import path from 'node:path';
import {
  calculateCourseProgress,
  canPublishCourse,
  canTransitionPaymentStatus,
  canWatchLesson,
  DEFAULT_COURSE_PRICE_INR,
  DEFAULT_VIDEO_CHUNK_BYTES,
  FAMX_QR_IMAGE_PATH,
  filterPublicCourses,
  isValidVideoMagicHeader,
  parseHttpRangeHeader,
  parseLessonCaptions,
  PUBLIC_ONLY_COURSE_SLUG,
  slugifyTitle,
  UPI_ID,
  validateUpiTransactionId,
} from './src/lib/courseRules.ts';
import {
  attachOptionalAuth,
  clearSessionCookie,
  MEDIA_TOKEN_TTL_SECONDS,
  requireAdmin,
  requireAuth,
  setSessionCookie,
  signMediaToken,
  signSessionToken,
  verifyCsrfForCookieMutations,
  verifyMediaToken,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import {
  getBundledMediaVaultEntry,
  hasBundledMediaFallback,
  unmaskVaultBuffer,
} from './src/server/bundledMediaVault.ts';
import {
  db,
  getSiteSettings,
  initDatabase,
  IS_SERVERLESS,
  resolveConfinedPath,
  resolveLessonVideoPath,
  SCREENSHOTS_DIR,
  THUMBNAILS_DIR,
  VIDEOS_DIR,
} from './src/server/db.ts';
import { HINDI_COURSES_SEED } from './src/server/hindiCoursesSeed.ts';

initDatabase();

const SEEDED_HINDI_SLUGS = new Set(HINDI_COURSES_SEED.map((c) => c.slug));

function getPublicVisibleCourseSlug(): string {
  const settings = getSiteSettings();
  if (Object.prototype.hasOwnProperty.call(settings, 'public_visible_course_slug')) {
    return (settings.public_visible_course_slug || '').trim();
  }
  return PUBLIC_ONLY_COURSE_SLUG;
}

function verifyCoursePublishReadiness(courseId: number) {
  const lessons = db
    .prepare('SELECT id, video_filename, video_status FROM lessons WHERE course_id = ?')
    .all(courseId) as Array<{ id: number; video_filename: string; video_status: string }>;

  const verifiedLessons = lessons.map((l) => {
    const resolved = l.video_filename ? resolveLessonVideoPath(l.video_filename) : null;
    const fileExists =
      Boolean(resolved && fs.existsSync(resolved) && fs.statSync(resolved).size > 0) ||
      Boolean(l.video_filename && hasBundledMediaFallback(l.video_filename));
    return {
      video_filename: fileExists ? l.video_filename : '',
      video_status: fileExists && l.video_status === 'ready' ? 'ready' : 'pending_upload',
    };
  });

  return canPublishCourse(verifiedLessons);
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

const IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'application/octet-stream',
  '',
]);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v']);

function verifyUploadedVideoSignature(filePath: string, originalFilename: string): boolean {
  try {
    const ext = path.extname(originalFilename || '').toLowerCase();
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
    fs.closeSync(fd);
    if (bytesRead < 8) return false;
    return isValidVideoMagicHeader(buf.subarray(0, bytesRead), ext);
  } catch {
    return false;
  }
}

function optimizeMp4ForStreaming(filePath: string, originalFilename: string): void {
  const ext = path.extname(originalFilename || filePath).toLowerCase();
  if (ext !== '.mp4' && ext !== '.m4v' && ext !== '.mov') return;
  const tmpPath = `${filePath}.faststart${ext}`;
  try {
    execFileSync(
      'ffmpeg',
      ['-y', '-i', filePath, '-c', 'copy', '-movflags', '+faststart', tmpPath],
      { stdio: 'ignore', timeout: 30_000 },
    );
    if (fs.existsSync(tmpPath) && fs.statSync(tmpPath).size > 0) {
      fs.renameSync(tmpPath, filePath);
    }
  } catch {
    if (fs.existsSync(tmpPath)) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // ignore cleanup error
      }
    }
  }
}

function probeVideoDurationSeconds(filePath: string): number | null {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { encoding: 'utf8', timeout: 10_000 },
    ).trim();
    const parsed = Number(out);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.max(1, Math.round(parsed));
    }
  } catch {
    // ignore ffprobe unavailability
  }
  return null;
}

function createStorage(destDir: string, allowedMimes: Set<string>, allowedExts: Set<string>) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, destDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = allowedExts.has(ext) ? ext : '';
      cb(null, `${Date.now()}-${crypto.randomUUID()}${safeExt}`);
    },
  });
}

function makeFileFilter(allowedMimes: Set<string>, allowedExts: Set<string>, label: string) {
  return (_req: express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (!allowedExts.has(ext) || !allowedMimes.has(mime)) {
      cb(new Error(`Invalid ${label} file format.`));
      return;
    }
    cb(null, true);
  };
}

const uploadScreenshot = multer({
  storage: createStorage(SCREENSHOTS_DIR, IMAGE_MIME_TYPES, IMAGE_EXTS),
  fileFilter: makeFileFilter(IMAGE_MIME_TYPES, IMAGE_EXTS, 'screenshot image (PNG, JPG, WEBP)'),
  limits: { fileSize: 8 * 1024 * 1024 },
});

const uploadThumbnail = multer({
  storage: createStorage(THUMBNAILS_DIR, IMAGE_MIME_TYPES, IMAGE_EXTS),
  fileFilter: makeFileFilter(IMAGE_MIME_TYPES, IMAGE_EXTS, 'thumbnail image (PNG, JPG, WEBP)'),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const uploadVideo = multer({
  storage: createStorage(VIDEOS_DIR, VIDEO_MIME_TYPES, VIDEO_EXTS),
  fileFilter: makeFileFilter(VIDEO_MIME_TYPES, VIDEO_EXTS, 'video (MP4, WEBM, MOV)'),
  limits: { fileSize: 500 * 1024 * 1024 },
});

// Serve uploaded public thumbnails with strict confinement
app.get('/api/thumbnails/:filename', (req, res) => {
  const resolved = resolveConfinedPath(THUMBNAILS_DIR, req.params.filename);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Thumbnail not found.' });
    return;
  }
  res.sendFile(resolved);
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/settings', (_req, res) => {
  res.json({ settings: getSiteSettings() });
});

app.post('/api/contact', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();

  if (!name || !email || !subject || !message) {
    res.status(400).json({ error: 'All contact fields are required.' });
    return;
  }
  if (!email.includes('@')) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  db.prepare(
    `INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)`,
  ).run(name, email, subject, message);

  res.status(201).json({ ok: true, message: 'Message received. Our team will respond shortly.' });
});

// ---- AUTH ROUTES ----
app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const phone = String(req.body?.phone || '').trim();

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'student', ?)`,
    )
    .run(name, email, passwordHash, phone);

  const user = db
    .prepare('SELECT id, name, email, role, phone, bio, created_at FROM users WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as {
    id: number;
    name: string;
    email: string;
    role: 'student' | 'admin';
    phone: string;
    bio: string;
    created_at: string;
  };

  const token = signSessionToken(user);
  setSessionCookie(res, req, token);
  res.status(201).json({ user, token });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db
    .prepare(
      'SELECT id, name, email, password_hash, role, phone, bio, created_at FROM users WHERE email = ?',
    )
    .get(email) as
    | {
        id: number;
        name: string;
        email: string;
        password_hash: string;
        role: 'student' | 'admin';
        phone: string;
        bio: string;
        created_at: string;
      }
    | undefined;

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone,
    bio: row.bio,
    created_at: row.created_at,
  };
  const token = signSessionToken(user);
  setSessionCookie(res, req, token);
  res.json({ user, token });
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

app.get('/api/auth/me', attachOptionalAuth, (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.json({ user: null, token: null });
    return;
  }
  const token = signSessionToken(req.authUser);
  res.json({ user: req.authUser, token });
});

app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const name = String(req.body?.name || user.name).trim();
  const phone = String(req.body?.phone ?? user.phone).trim();
  const bio = String(req.body?.bio ?? user.bio).trim();
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }

  if (newPassword) {
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const existingRow = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(user.id) as { password_hash: string };
    if (!currentPassword || !bcrypt.compareSync(currentPassword, existingRow.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    const newHash = bcrypt.hashSync(newPassword, 10);
    db.prepare(`UPDATE users SET name = ?, phone = ?, bio = ?, password_hash = ? WHERE id = ?`).run(
      name,
      phone,
      bio,
      newHash,
      user.id,
    );
  } else {
    db.prepare(`UPDATE users SET name = ?, phone = ?, bio = ? WHERE id = ?`).run(
      name,
      phone,
      bio,
      user.id,
    );
  }

  const updated = db
    .prepare('SELECT id, name, email, role, phone, bio, created_at FROM users WHERE id = ?')
    .get(user.id);
  res.json({ user: updated });
});

// ---- PUBLIC COURSE CATALOG ----
app.get('/api/courses', attachOptionalAuth, (req: AuthenticatedRequest, res) => {
  const category = String(req.query.category || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const featured = req.query.featured === '1';

  const courses = db
    .prepare(
      `SELECT
        c.id, c.slug, c.title, c.subtitle, c.description, c.category, c.level, c.language,
        c.instructor_name, c.price_inr, c.thumbnail_url, c.is_featured, c.is_pinned, c.is_published, c.created_at,
        COUNT(l.id) AS lesson_count,
        SUM(CASE WHEN l.video_status = 'ready' AND COALESCE(TRIM(l.video_filename), '') != '' THEN 1 ELSE 0 END) AS ready_lesson_count,
        COALESCE(SUM(l.duration_seconds), 0) AS total_duration_seconds
      FROM courses c
      LEFT JOIN lessons l ON l.course_id = c.id
      WHERE c.is_published = 1
      GROUP BY c.id
      ORDER BY c.is_pinned DESC, c.is_featured DESC, c.created_at DESC, c.id DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  let enrolledCourseIds = new Set<number>();
  if (req.authUser) {
    const enrolled = db
      .prepare('SELECT course_id FROM enrollments WHERE user_id = ?')
      .all(req.authUser.id) as Array<{ course_id: number }>;
    enrolledCourseIds = new Set(enrolled.map((e) => e.course_id));
  }

  const publicOnlySlug = getPublicVisibleCourseSlug();
  const visibleRows = filterPublicCourses(
    courses as Array<Record<string, unknown> & { slug: string }>,
    publicOnlySlug,
  );

  const filtered = visibleRows
    .filter((c) => {
      if (featured && Number(c.is_featured) !== 1) return false;
      if (category && category !== 'All' && String(c.category) !== category) return false;
      if (q) {
        const hay = `${c.title} ${c.subtitle} ${c.category} ${c.instructor_name} ${c.language || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .map((c) => ({
      ...c,
      is_featured: Number(c.is_featured) === 1,
      is_pinned: Number(c.is_pinned) === 1,
      is_published: Number(c.is_published) === 1,
      ready_lesson_count: Number(c.ready_lesson_count || 0),
      enrolled: req.authUser ? req.authUser.role === 'admin' || enrolledCourseIds.has(Number(c.id)) : false,
    }));

  res.json({ courses: filtered });
});

// Upcoming seeded Hindi curriculum tracks awaiting real MP4 video upload (never leaks private admin Drafts)
app.get('/api/courses/roadmap', (_req, res) => {
  const publicOnlySlug = getPublicVisibleCourseSlug();
  if (publicOnlySlug) {
    res.json({ courses: [] });
    return;
  }

  const courses = db
    .prepare(
      `SELECT
        c.id, c.slug, c.title, c.subtitle, c.description, c.category, c.level, c.language,
        c.instructor_name, c.price_inr, c.thumbnail_url, c.is_featured, c.is_pinned, c.is_published, c.created_at,
        COUNT(l.id) AS lesson_count,
        SUM(CASE WHEN l.video_status = 'ready' AND COALESCE(TRIM(l.video_filename), '') != '' THEN 1 ELSE 0 END) AS ready_lesson_count,
        COALESCE(SUM(l.duration_seconds), 0) AS total_duration_seconds
      FROM courses c
      LEFT JOIN lessons l ON l.course_id = c.id
      WHERE c.is_published = 0
      GROUP BY c.id
      ORDER BY c.is_pinned DESC, c.id ASC`,
    )
    .all() as Array<Record<string, unknown>>;

  const upcoming = courses
    .filter((c) => SEEDED_HINDI_SLUGS.has(String(c.slug)))
    .map((c) => ({
      ...c,
      is_featured: Number(c.is_featured) === 1,
      is_pinned: Number(c.is_pinned) === 1,
      is_published: false,
      coming_soon: true,
      ready_lesson_count: Number(c.ready_lesson_count || 0),
      enrolled: false,
    }));

  res.json({ courses: upcoming });
});

app.get('/api/courses/:slug', attachOptionalAuth, (req: AuthenticatedRequest, res) => {
  const course = db
    .prepare(
      `SELECT id, slug, title, subtitle, description, category, level, language,
              instructor_name, price_inr, thumbnail_url, is_featured, is_pinned, is_published,
              what_you_learn, created_at
       FROM courses WHERE slug = ?`,
    )
    .get(req.params.slug) as Record<string, unknown> | undefined;

  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const publicOnlySlug = getPublicVisibleCourseSlug();
  if (publicOnlySlug && String(course.slug) !== publicOnlySlug && req.authUser?.role !== 'admin') {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const isPublished = Number(course.is_published) === 1;
  const isSeededUpcoming = !isPublished && SEEDED_HINDI_SLUGS.has(String(course.slug));
  if (!isPublished && !isSeededUpcoming) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  // Never expose video_filename or internal production scripts to public endpoints
  const lessons = db
    .prepare(
      `SELECT id, course_id, title, description, sort_order, duration_seconds, video_status, captions_json, thumbnail_url, is_free_preview
       FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC`,
    )
    .all(Number(course.id)) as Array<Record<string, unknown>>;

  let enrolled = false;
  let latestPayment: Record<string, unknown> | null = null;
  if (req.authUser && isPublished) {
    if (req.authUser.role === 'admin') {
      enrolled = true;
    } else {
      const enr = db
        .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
        .get(req.authUser.id, Number(course.id));
      enrolled = Boolean(enr);
    }
    latestPayment =
      (db
        .prepare(
          `SELECT id, amount_inr, upi_id, transaction_id, status, admin_note, created_at, reviewed_at
           FROM payments WHERE user_id = ? AND course_id = ? ORDER BY id DESC LIMIT 1`,
        )
        .get(req.authUser.id, Number(course.id)) as Record<string, unknown> | undefined) || null;
  }

  let parsedLearning: string[] = [];
  try {
    parsedLearning = JSON.parse(String(course.what_you_learn || '[]'));
  } catch {
    parsedLearning = [];
  }

  const readyLessonCount = lessons.filter((l) => l.video_status === 'ready').length;

  res.json({
    course: {
      ...course,
      is_featured: Number(course.is_featured) === 1,
      is_pinned: Number(course.is_pinned) === 1,
      is_published: isPublished,
      coming_soon: !isPublished,
      ready_lesson_count: readyLessonCount,
      what_you_learn: parsedLearning,
      enrolled,
      latest_payment: latestPayment,
    },
    lessons: lessons.map(({ captions_json, ...l }) => ({
      ...l,
      captions: parseLessonCaptions(captions_json),
      is_free_preview: Number(l.is_free_preview) === 1,
      locked: !isPublished || !canWatchLesson(enrolled, Number(l.is_free_preview) === 1, req.authUser?.role),
    })),
  });
});

// ---- STUDENT PAYMENTS & DASHBOARD ----
app.post(
  '/api/payments',
  requireAuth,
  (req: AuthenticatedRequest, res, next) => {
    uploadScreenshot.single('screenshot')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Screenshot upload failed.' });
        return;
      }
      next();
    });
  },
  (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const courseId = Number(req.body?.courseId);
    const txCheck = validateUpiTransactionId(String(req.body?.transactionId || ''));

    const cleanupFile = () => {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    };

    if (!Number.isInteger(courseId) || courseId <= 0) {
      cleanupFile();
      res.status(400).json({ error: 'Invalid course selected.' });
      return;
    }

    if (!txCheck.valid) {
      cleanupFile();
      res.status(400).json({ error: txCheck.error });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'Please upload your UPI payment screenshot.' });
      return;
    }

    const course = db
      .prepare('SELECT id, title, price_inr, is_published FROM courses WHERE id = ?')
      .get(courseId) as { id: number; title: string; price_inr: number; is_published: number } | undefined;

    if (!course || course.is_published !== 1) {
      cleanupFile();
      res.status(404).json({ error: 'Course not available for purchase.' });
      return;
    }

    const alreadyEnrolled = db
      .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
      .get(user.id, courseId);
    if (alreadyEnrolled) {
      cleanupFile();
      res.status(400).json({ error: 'You already own this course.' });
      return;
    }

    const existingPending = db
      .prepare(
        `SELECT id FROM payments WHERE user_id = ? AND course_id = ? AND status = 'pending'`,
      )
      .get(user.id, courseId);
    if (existingPending) {
      cleanupFile();
      res.status(409).json({
        error: 'You already have a pending payment under verification for this course.',
      });
      return;
    }

    const duplicateTx = db
      .prepare('SELECT id FROM payments WHERE transaction_id = ?')
      .get(txCheck.normalized);
    if (duplicateTx) {
      cleanupFile();
      res.status(409).json({
        error: 'This UPI Transaction ID has already been submitted.',
      });
      return;
    }

    // Server determines price and UPI ID, always starts as 'pending', never unlocks course
    const info = db
      .prepare(
        `INSERT INTO payments (user_id, course_id, amount_inr, upi_id, transaction_id, screenshot_filename, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      )
      .run(
        user.id,
        course.id,
        course.price_inr,
        UPI_ID,
        txCheck.normalized,
        req.file.filename,
      );

    const created = db
      .prepare(
        `SELECT p.id, p.course_id, c.title AS course_title, c.slug AS course_slug,
                p.amount_inr, p.upi_id, p.transaction_id, p.status, p.created_at
         FROM payments p JOIN courses c ON c.id = p.course_id
         WHERE p.id = ?`,
      )
      .get(Number(info.lastInsertRowid));

    res.status(201).json({ payment: created });
  },
);

app.get('/api/student/payments', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT p.id, p.course_id, c.title AS course_title, c.slug AS course_slug,
              c.thumbnail_url AS course_thumbnail, p.amount_inr, p.upi_id,
              p.transaction_id, p.status, p.admin_note, p.created_at, p.reviewed_at
       FROM payments p
       JOIN courses c ON c.id = p.course_id
       WHERE p.user_id = ?
       ORDER BY p.id DESC`,
    )
    .all(req.authUser!.id);
  res.json({ payments: rows });
});

app.get('/api/payments/:id/screenshot', requireAuth, (req: AuthenticatedRequest, res) => {
  const paymentId = Number(req.params.id);
  const row = db
    .prepare('SELECT user_id, screenshot_filename FROM payments WHERE id = ?')
    .get(paymentId) as { user_id: number; screenshot_filename: string } | undefined;

  if (!row) {
    res.status(404).json({ error: 'Payment record not found.' });
    return;
  }

  if (req.authUser!.role !== 'admin' && req.authUser!.id !== row.user_id) {
    res.status(403).json({ error: 'Access denied to this screenshot.' });
    return;
  }

  const resolved = resolveConfinedPath(SCREENSHOTS_DIR, row.screenshot_filename);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Screenshot file missing.' });
    return;
  }

  res.sendFile(resolved);
});

app.get('/api/student/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;

  const enrolledRows = db
    .prepare(
      `SELECT c.id, c.slug, c.title, c.subtitle, c.category, c.level, c.instructor_name,
              c.thumbnail_url, c.price_inr, e.unlocked_at,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total_lessons
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       WHERE e.user_id = ?
       ORDER BY e.unlocked_at DESC, e.id DESC`,
    )
    .all(userId) as Array<Record<string, unknown>>;

  const progressRows = db
    .prepare(
      `SELECT course_id, lesson_id, watched_seconds, completed, updated_at
       FROM lesson_progress WHERE user_id = ?`,
    )
    .all(userId) as Array<{
    course_id: number;
    lesson_id: number;
    watched_seconds: number;
    completed: number;
    updated_at: string;
  }>;

  const enrolledCourses = enrolledRows.map((course) => {
    const cid = Number(course.id);
    const totalLessons = Number(course.total_lessons || 0);
    const courseProgress = progressRows.filter((p) => p.course_id === cid);
    const completedIds = courseProgress.filter((p) => p.completed === 1).map((p) => p.lesson_id);
    const summary = calculateCourseProgress(totalLessons, completedIds);
    const latestProgress = [...courseProgress].sort((a, b) =>
      b.updated_at.localeCompare(a.updated_at),
    )[0];
    return {
      ...course,
      progress: summary,
      last_lesson_id: latestProgress?.lesson_id || null,
      last_watched_at: latestProgress?.updated_at || null,
    };
  });

  const payments = db
    .prepare(
      `SELECT p.id, p.course_id, c.title AS course_title, c.slug AS course_slug,
              p.amount_inr, p.upi_id, p.transaction_id, p.status, p.admin_note,
              p.created_at, p.reviewed_at
       FROM payments p
       JOIN courses c ON c.id = p.course_id
       WHERE p.user_id = ?
       ORDER BY p.id DESC`,
    )
    .all(userId);

  const continueWatching = enrolledCourses.find((c) => c.progress.percentage < 100) || enrolledCourses[0] || null;

  res.json({
    enrolledCourses,
    payments,
    continueWatching,
  });
});

// ---- SECURE VIDEO PLAYER & STREAMING ----
app.get('/api/courses/:slug/player', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const course = db
    .prepare(
      `SELECT id, slug, title, subtitle, description, category, level,
              instructor_name, price_inr, thumbnail_url
       FROM courses WHERE slug = ?`,
    )
    .get(req.params.slug) as Record<string, unknown> | undefined;

  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const courseId = Number(course.id);
  const enrolledRow = db
    .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
    .get(user.id, courseId);
  const enrolled = user.role === 'admin' || Boolean(enrolledRow);

  const lessons = db
    .prepare(
      `SELECT id, course_id, title, description, sort_order, duration_seconds, video_status, captions_json, thumbnail_url, is_free_preview
       FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC`,
    )
    .all(courseId) as Array<Record<string, unknown>>;

  const progressRows = db
    .prepare(
      `SELECT lesson_id, watched_seconds, completed, updated_at
       FROM lesson_progress WHERE user_id = ? AND course_id = ?`,
    )
    .all(user.id, courseId) as Array<{
    lesson_id: number;
    watched_seconds: number;
    completed: number;
    updated_at: string;
  }>;

  const progressMap: Record<number, { watched_seconds: number; completed: boolean }> = {};
  const completedIds: number[] = [];
  for (const row of progressRows) {
    progressMap[row.lesson_id] = {
      watched_seconds: Number(row.watched_seconds || 0),
      completed: row.completed === 1,
    };
    if (row.completed === 1) {
      completedIds.push(row.lesson_id);
    }
  }

  res.json({
    course,
    enrolled,
    lessons: lessons.map(({ captions_json, ...l }) => {
      const lid = Number(l.id);
      const isPreview = Number(l.is_free_preview) === 1;
      const unlocked = canWatchLesson(enrolled, isPreview, user.role);
      return {
        ...l,
        captions: parseLessonCaptions(captions_json),
        is_free_preview: isPreview,
        locked: !unlocked,
        watched_seconds: progressMap[lid]?.watched_seconds || 0,
        completed: progressMap[lid]?.completed || false,
      };
    }),
    progress: calculateCourseProgress(lessons.length, completedIds),
  });
});

app.get('/api/lessons/:lessonId/playback', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const lessonId = Number(req.params.lessonId);
  const lesson = db
    .prepare('SELECT id, course_id, title, video_filename, video_status, is_free_preview FROM lessons WHERE id = ?')
    .get(lessonId) as
    | {
        id: number;
        course_id: number;
        title: string;
        video_filename: string;
        video_status: string;
        is_free_preview: number;
      }
    | undefined;

  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }

  const enrolledRow = db
    .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
    .get(user.id, lesson.course_id);
  const enrolled = Boolean(enrolledRow);
  const allowed = canWatchLesson(enrolled, lesson.is_free_preview === 1, user.role);

  if (!allowed) {
    res.status(403).json({
      error: 'This lesson is locked. Complete payment and wait for admin verification to unlock.',
    });
    return;
  }

  const videoPath = lesson.video_filename ? resolveLessonVideoPath(lesson.video_filename) : null;
  const hasDiskVideo = Boolean(
    videoPath && fs.existsSync(videoPath) && fs.statSync(videoPath).size > 0,
  );
  const vaultEntry =
    !hasDiskVideo && lesson.video_filename ? getBundledMediaVaultEntry(lesson.video_filename) : null;

  if (lesson.video_status !== 'ready' || (!hasDiskVideo && !vaultEntry)) {
    res.status(404).json({ error: 'Video file has not been uploaded for this lesson yet.' });
    return;
  }

  const mediaToken = signMediaToken(user.id, lesson.id, lesson.course_id);
  const expiresAt = new Date(Date.now() + MEDIA_TOKEN_TTL_SECONDS * 1000).toISOString();
  res.json({
    streamUrl: `/api/videos/stream?token=${encodeURIComponent(mediaToken)}`,
    expiresAt,
    expiresInSeconds: MEDIA_TOKEN_TTL_SECONDS,
  });
});

function applyVideoStreamCorsHeaders(req: express.Request, res: express.Response): void {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      if (new URL(origin).host === host) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type');
        res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');
      }
    } catch {
      // ignore invalid origin
    }
  }
  res.setHeader('Vary', 'Origin, Range');
}

app.options('/api/videos/stream', (req, res) => {
  applyVideoStreamCorsHeaders(req, res);
  res.status(204).end();
});

function buildSameOriginAssetUrl(req: express.Request, publicPath: string): string | null {
  const rawHost = String(
    req.headers['x-forwarded-host'] || req.headers.host || process.env.VERCEL_URL || '',
  )
    .split(',')[0]
    .trim();
  if (!rawHost || !/^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)) {
    return null;
  }
  const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const proto = rawProto === 'http' ? 'http' : 'https';
  return `${proto}://${rawHost}${publicPath}`;
}

app.get('/api/videos/stream', async (req, res) => {
  applyVideoStreamCorsHeaders(req, res);

  const token = String(req.query.token || '');
  const payload = verifyMediaToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired video playback token.' });
    return;
  }

  const user = db
    .prepare('SELECT id, role FROM users WHERE id = ?')
    .get(payload.uid) as { id: number; role: string } | undefined;
  const lesson = db
    .prepare(
      'SELECT id, course_id, video_filename, video_status, is_free_preview FROM lessons WHERE id = ? AND course_id = ?',
    )
    .get(payload.lid, payload.cid) as
    | {
        id: number;
        course_id: number;
        video_filename: string;
        video_status: string;
        is_free_preview: number;
      }
    | undefined;

  if (!user || !lesson) {
    res.status(404).json({ error: 'Video resource not found.' });
    return;
  }

  const enrolledRow = db
    .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
    .get(user.id, lesson.course_id);
  if (!canWatchLesson(Boolean(enrolledRow), lesson.is_free_preview === 1, user.role)) {
    res.status(403).json({ error: 'Unauthorized video access.' });
    return;
  }

  const videoPath = lesson.video_filename ? resolveLessonVideoPath(lesson.video_filename) : null;
  const hasDiskVideo = Boolean(videoPath && fs.existsSync(videoPath) && fs.statSync(videoPath).size > 0);
  const vaultEntry =
    !hasDiskVideo && lesson.video_filename ? getBundledMediaVaultEntry(lesson.video_filename) : null;

  if (lesson.video_status !== 'ready' || (!hasDiskVideo && !vaultEntry)) {
    res.status(404).json({ error: 'Video file missing on server.' });
    return;
  }

  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Accept-Ranges', 'bytes');

  if (hasDiskVideo && videoPath) {
    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const ext = path.extname(videoPath).toLowerCase();
    const contentType =
      ext === '.webm'
        ? 'video/webm'
        : ext === '.mov'
          ? 'video/quicktime'
          : ext === '.m4v'
            ? 'video/x-m4v'
            : 'video/mp4';

    const parsedRange = parseHttpRangeHeader(req.headers.range, fileSize);
    if (parsedRange.kind === 'invalid') {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }

    if (parsedRange.kind === 'partial' || IS_SERVERLESS) {
      const start = parsedRange.kind === 'partial' ? parsedRange.start : 0;
      const end =
        parsedRange.kind === 'partial'
          ? parsedRange.end
          : Math.min(fileSize - 1, DEFAULT_VIDEO_CHUNK_BYTES - 1);
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Content-Length': chunkSize,
        'Content-Type': contentType,
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(videoPath, { start, end });
      res.on('close', () => stream.destroy());
      stream.on('error', () => {
        if (!res.headersSent) {
          res.status(500).end();
        } else {
          res.end();
        }
      });
      stream.pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': contentType,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(videoPath);
    res.on('close', () => stream.destroy());
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).end();
      } else {
        res.end();
      }
    });
    stream.pipe(res);
    return;
  }

  // Serverless CDN-backed masked vault streaming
  if (!vaultEntry) {
    res.status(404).json({ error: 'Video file missing on server.' });
    return;
  }
  const fileSize = vaultEntry.byteLength;
  const parsedRange = parseHttpRangeHeader(req.headers.range, fileSize);
  if (parsedRange.kind === 'invalid') {
    res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
    return;
  }

  const start = parsedRange.kind === 'partial' ? parsedRange.start : 0;
  const end =
    parsedRange.kind === 'partial'
      ? parsedRange.end
      : Math.min(fileSize - 1, DEFAULT_VIDEO_CHUNK_BYTES - 1);
  const chunkSize = end - start + 1;

  if (req.method === 'HEAD') {
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Content-Length': chunkSize,
      'Content-Type': vaultEntry.contentType,
    });
    res.end();
    return;
  }

  const assetUrl = buildSameOriginAssetUrl(req, vaultEntry.publicPath);
  if (!assetUrl) {
    res.status(500).json({ error: 'Unable to resolve media origin.' });
    return;
  }

  try {
    const upstreamHeaders: Record<string, string> = {
      Range: `bytes=${start}-${end}`,
    };
    if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) {
      upstreamHeaders['x-vercel-protection-bypass'] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    }

    const upstream = await fetch(assetUrl, { headers: upstreamHeaders });
    if (upstream.status !== 206 && upstream.status !== 200) {
      res.status(502).json({ error: 'Unable to retrieve protected video segment.' });
      return;
    }

    const rawBuf = new Uint8Array(await upstream.arrayBuffer());
    const sliced =
      upstream.status === 200 && rawBuf.length > chunkSize
        ? rawBuf.subarray(start, end + 1)
        : rawBuf;
    const unmasked = unmaskVaultBuffer(sliced, start);

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${start + unmasked.length - 1}/${fileSize}`,
      'Content-Length': unmasked.length,
      'Content-Type': vaultEntry.contentType,
    });
    res.end(unmasked);
  } catch {
    if (!res.headersSent) {
      res.status(502).json({ error: 'Protected video stream timed out. Please retry.' });
    } else {
      res.end();
    }
  }
});

app.post('/api/lessons/:lessonId/progress', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const lessonId = Number(req.params.lessonId);
  const watchedSeconds = Math.max(0, Number(req.body?.watchedSeconds || 0));
  const completed = Boolean(req.body?.completed);

  const lesson = db
    .prepare('SELECT id, course_id FROM lessons WHERE id = ?')
    .get(lessonId) as { id: number; course_id: number } | undefined;
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }

  const enrolled = db
    .prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
    .get(user.id, lesson.course_id);
  if (!enrolled && user.role !== 'admin') {
    res.status(403).json({ error: 'Course is locked.' });
    return;
  }

  db.prepare(
    `INSERT INTO lesson_progress (user_id, course_id, lesson_id, watched_seconds, completed, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, lesson_id) DO UPDATE SET
       watched_seconds = excluded.watched_seconds,
       completed = CASE WHEN excluded.completed = 1 THEN 1 ELSE excluded.completed END,
       updated_at = datetime('now')`,
  ).run(user.id, lesson.course_id, lesson.id, watchedSeconds, completed ? 1 : 0);

  res.json({ ok: true });
});

// ---- ADMIN AUTH & BOOTSTRAP ----
app.get('/api/admin/status', (_req, res) => {
  const countRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'`)
    .get() as { cnt: number };
  const envPasscodeConfigured = Boolean((process.env.ADMIN_PASSWORD || '').trim());
  res.json({
    adminExists: countRow.cnt > 0,
    envPasscodeConfigured,
  });
});

app.post('/api/admin/bootstrap', (req, res) => {
  if (!verifyCsrfForCookieMutations(req, res)) return;

  const envPasscode = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPasscode) {
    res.status(403).json({ error: 'Admin password is already managed by environment configuration.' });
    return;
  }

  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Owner name is required.' });
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Valid admin email is required.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
    return;
  }

  const claimTx = db.transaction(() => {
    const countRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'`)
      .get() as { cnt: number };
    if (countRow.cnt > 0) {
      return { conflict: 'An owner admin account has already been claimed.' };
    }
    const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const hash = bcrypt.hashSync(password, 10);
    if (existingEmail) {
      db.prepare(`UPDATE users SET name = ?, password_hash = ?, role = 'admin' WHERE email = ?`).run(
        name,
        hash,
        email,
      );
      const user = db
        .prepare('SELECT id, name, email, role, phone, bio, created_at FROM users WHERE email = ?')
        .get(email);
      return { user };
    }
    const info = db
      .prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')`)
      .run(name, email, hash);
    const user = db
      .prepare('SELECT id, name, email, role, phone, bio, created_at FROM users WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    return { user };
  });

  const outcome = claimTx() as { conflict?: string; user?: unknown };
  if (outcome.conflict) {
    res.status(409).json({ error: outcome.conflict });
    return;
  }

  const user = outcome.user as {
    id: number;
    name: string;
    email: string;
    role: 'admin';
    phone: string;
    bio: string;
    created_at: string;
  };
  const token = signSessionToken(user);
  setSessionCookie(res, req, token);
  res.status(201).json({ user, token });
});

app.post('/api/admin/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const envPasscode = (process.env.ADMIN_PASSWORD || '').trim();

  if (!email || !password) {
    res.status(400).json({ error: 'Admin email and password are required.' });
    return;
  }

  if (envPasscode) {
    const expectedBuf = Buffer.from(envPasscode);
    const providedBuf = Buffer.from(password);
    const matchesEnv =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (matchesEnv) {
      let row = db
        .prepare('SELECT id, name, email, role, phone, bio, created_at FROM users WHERE email = ?')
        .get(email) as
        | {
            id: number;
            name: string;
            email: string;
            role: 'student' | 'admin';
            phone: string;
            bio: string;
            created_at: string;
          }
        | undefined;
      if (!row) {
        const hash = bcrypt.hashSync(password, 10);
        const info = db
          .prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')`)
          .run('CourseX Owner', email, hash);
        row = db
          .prepare('SELECT id, name, email, role, phone, bio, created_at FROM users WHERE id = ?')
          .get(Number(info.lastInsertRowid)) as typeof row;
      } else if (row.role !== 'admin') {
        db.prepare(`UPDATE users SET role = 'admin' WHERE id = ?`).run(row.id);
        row.role = 'admin';
      }
      const token = signSessionToken({ id: row!.id, email: row!.email, role: 'admin' });
      setSessionCookie(res, req, token);
      res.json({ user: row, token });
      return;
    }
  }

  const adminRow = db
    .prepare(
      `SELECT id, name, email, password_hash, role, phone, bio, created_at
       FROM users WHERE email = ? AND role = 'admin'`,
    )
    .get(email) as
    | {
        id: number;
        name: string;
        email: string;
        password_hash: string;
        role: 'admin';
        phone: string;
        bio: string;
        created_at: string;
      }
    | undefined;

  if (!adminRow || !bcrypt.compareSync(password, adminRow.password_hash)) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }

  const user = {
    id: adminRow.id,
    name: adminRow.name,
    email: adminRow.email,
    role: adminRow.role,
    phone: adminRow.phone,
    bio: adminRow.bio,
    created_at: adminRow.created_at,
  };
  const token = signSessionToken(user);
  setSessionCookie(res, req, token);
  res.json({ user, token });
});

// ---- ADMIN DASHBOARD & MANAGEMENT ----
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const revenueRow = db
    .prepare(`SELECT COALESCE(SUM(amount_inr), 0) AS total FROM payments WHERE status = 'approved'`)
    .get() as { total: number };
  const pendingRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM payments WHERE status = 'pending'`)
    .get() as { cnt: number };
  const approvedRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM payments WHERE status = 'approved'`)
    .get() as { cnt: number };
  const rejectedRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM payments WHERE status = 'rejected'`)
    .get() as { cnt: number };
  const usersRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'student'`)
    .get() as { cnt: number };
  const coursesRow = db.prepare(`SELECT COUNT(*) AS cnt FROM courses`).get() as { cnt: number };
  const lessonsRow = db.prepare(`SELECT COUNT(*) AS cnt FROM lessons`).get() as { cnt: number };

  const recentPayments = db
    .prepare(
      `SELECT p.id, p.amount_inr, p.transaction_id, p.status, p.created_at,
              u.name AS user_name, u.email AS user_email, c.title AS course_title
       FROM payments p
       JOIN users u ON u.id = p.user_id
       JOIN courses c ON c.id = p.course_id
       ORDER BY p.id DESC LIMIT 6`,
    )
    .all();

  res.json({
    stats: {
      totalRevenueInr: revenueRow.total,
      pendingPayments: pendingRow.cnt,
      approvedPayments: approvedRow.cnt,
      rejectedPayments: rejectedRow.cnt,
      totalStudents: usersRow.cnt,
      totalCourses: coursesRow.cnt,
      totalLessons: lessonsRow.cnt,
    },
    recentPayments,
  });
});

app.get('/api/admin/courses', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.video_status = 'ready' AND COALESCE(TRIM(l.video_filename), '') != '') AS ready_lesson_count,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS student_count,
              (SELECT COUNT(*) FROM payments p WHERE p.course_id = c.id AND p.status = 'approved') AS sales_count,
              (SELECT COALESCE(SUM(p.amount_inr), 0) FROM payments p WHERE p.course_id = c.id AND p.status = 'approved') AS sales_revenue_inr
       FROM courses c
       ORDER BY c.is_pinned DESC, c.id DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    courses: rows.map((r) => {
      let whatYouLearn: string[] = [];
      try {
        whatYouLearn = JSON.parse(String(r.what_you_learn || '[]'));
      } catch {
        whatYouLearn = [];
      }
      return {
        ...r,
        is_featured: Number(r.is_featured) === 1,
        is_pinned: Number(r.is_pinned) === 1,
        is_published: Number(r.is_published) === 1,
        lesson_count: Number(r.lesson_count || 0),
        ready_lesson_count: Number(r.ready_lesson_count || 0),
        student_count: Number(r.student_count || 0),
        sales_count: Number(r.sales_count || 0),
        sales_revenue_inr: Number(r.sales_revenue_inr || 0),
        what_you_learn: whatYouLearn,
      };
    }),
  });
});

app.post(
  '/api/admin/courses',
  requireAdmin,
  (req, res, next) => {
    uploadThumbnail.single('thumbnail')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Thumbnail upload failed.' });
        return;
      }
      next();
    });
  },
  (req, res) => {
    const title = String(req.body?.title || '').trim();
    const subtitle = String(req.body?.subtitle || '').trim();
    const description = String(req.body?.description || '').trim();
    const category = String(req.body?.category || 'Development').trim();
    const level = String(req.body?.level || 'All Levels').trim();
    const language = String(req.body?.language || 'Hindi').trim() || 'Hindi';
    const instructorName = String(req.body?.instructorName || '').trim();
    const rawPrice = req.body?.priceInr;
    const settings = getSiteSettings();
    const defaultPrice = Number(settings.default_price_inr || DEFAULT_COURSE_PRICE_INR);
    const priceInr =
      rawPrice !== undefined && rawPrice !== '' ? Math.max(1, Math.round(Number(rawPrice))) : defaultPrice;
    const isFeatured = req.body?.isFeatured === 'true' || req.body?.isFeatured === true ? 1 : 0;
    const isPublished =
      req.body?.isPublished === 'true' || req.body?.isPublished === true ? 1 : 0;

    if (isPublished === 1) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400).json({
        error: 'Upload at least 1 MP4/WEBM/MOV video lesson before publishing this course.',
      });
      return;
    }

    let whatYouLearn: string[] = [];
    if (typeof req.body?.whatYouLearn === 'string') {
      try {
        const parsed = JSON.parse(req.body.whatYouLearn);
        if (Array.isArray(parsed)) whatYouLearn = parsed.map((x) => String(x).trim()).filter(Boolean);
      } catch {
        whatYouLearn = req.body.whatYouLearn
          .split('\n')
          .map((x: string) => x.trim())
          .filter(Boolean);
      }
    }

    if (!title || !description || !instructorName) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400).json({ error: 'Course title, description, and instructor name are required.' });
      return;
    }

    let thumbnailUrl = String(req.body?.thumbnailUrl || '').trim();
    if (req.file) {
      thumbnailUrl = `/api/thumbnails/${req.file.filename}`;
    } else if (!thumbnailUrl) {
      thumbnailUrl = '/src/assets/images/thumb_fullstack_web_1796177026307.jpg';
    }

    let slug = slugifyTitle(title);
    const existingSlug = db.prepare('SELECT id FROM courses WHERE slug = ?').get(slug);
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const info = db
      .prepare(
        `INSERT INTO courses (
          slug, title, subtitle, description, category, level, language, instructor_name,
          price_inr, thumbnail_url, is_featured, is_published, what_you_learn
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        slug,
        title,
        subtitle,
        description,
        category,
        level,
        language,
        instructorName,
        priceInr,
        thumbnailUrl,
        isFeatured,
        0,
        JSON.stringify(whatYouLearn),
      );

    const created = db.prepare('SELECT * FROM courses WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ course: created });
  },
);

app.put(
  '/api/admin/courses/:id',
  requireAdmin,
  (req, res, next) => {
    uploadThumbnail.single('thumbnail')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Thumbnail upload failed.' });
        return;
      }
      next();
    });
  },
  (req, res) => {
    const courseId = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as
      | Record<string, unknown>
      | undefined;

    if (!existing) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    const title = String(req.body?.title || existing.title).trim();
    const subtitle = String(req.body?.subtitle ?? existing.subtitle).trim();
    const description = String(req.body?.description || existing.description).trim();
    const category = String(req.body?.category || existing.category).trim();
    const level = String(req.body?.level || existing.level).trim();
    const language = String(req.body?.language || existing.language || 'English').trim();
    const instructorName = String(req.body?.instructorName || existing.instructor_name).trim();
    const priceInr =
      req.body?.priceInr !== undefined && req.body?.priceInr !== ''
        ? Math.max(1, Math.round(Number(req.body.priceInr)))
        : Number(existing.price_inr);
    const isFeatured =
      req.body?.isFeatured !== undefined
        ? req.body.isFeatured === 'true' || req.body.isFeatured === true || req.body.isFeatured === 1
          ? 1
          : 0
        : Number(existing.is_featured);
    const isPinned =
      req.body?.isPinned !== undefined
        ? req.body.isPinned === 'true' || req.body.isPinned === true || req.body.isPinned === 1
          ? 1
          : 0
        : Number(existing.is_pinned || 0);
    const isPublished =
      req.body?.isPublished !== undefined
        ? req.body.isPublished === 'true' ||
          req.body.isPublished === true ||
          req.body.isPublished === 1
          ? 1
          : 0
        : Number(existing.is_published);

    if (isPublished === 1) {
      const readiness = verifyCoursePublishReadiness(courseId);
      if (!readiness.allowed) {
        if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(400).json({ error: readiness.reason });
        return;
      }
    }

    let thumbnailUrl = String(req.body?.thumbnailUrl || existing.thumbnail_url).trim();
    if (req.file) {
      thumbnailUrl = `/api/thumbnails/${req.file.filename}`;
      const oldThumb = String(existing.thumbnail_url || '');
      if (oldThumb.startsWith('/api/thumbnails/')) {
        const oldPath = resolveConfinedPath(
          THUMBNAILS_DIR,
          oldThumb.slice('/api/thumbnails/'.length),
        );
        if (oldPath && fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }

    let whatYouLearn = String(existing.what_you_learn || '[]');
    if (req.body?.whatYouLearn !== undefined) {
      if (Array.isArray(req.body.whatYouLearn)) {
        whatYouLearn = JSON.stringify(req.body.whatYouLearn);
      } else if (typeof req.body.whatYouLearn === 'string') {
        try {
          const parsed = JSON.parse(req.body.whatYouLearn);
          whatYouLearn = JSON.stringify(Array.isArray(parsed) ? parsed : []);
        } catch {
          whatYouLearn = JSON.stringify(
            req.body.whatYouLearn
              .split('\n')
              .map((s: string) => s.trim())
              .filter(Boolean),
          );
        }
      }
    }

    db.prepare(
      `UPDATE courses SET
        title = ?, subtitle = ?, description = ?, category = ?, level = ?, language = ?,
        instructor_name = ?, price_inr = ?, thumbnail_url = ?, is_featured = ?, is_pinned = ?,
        is_published = ?, what_you_learn = ?, updated_at = datetime('now')
       WHERE id = ?`,
    ).run(
      title,
      subtitle,
      description,
      category,
      level,
      language,
      instructorName,
      priceInr,
      thumbnailUrl,
      isFeatured,
      isPinned,
      isPublished,
      whatYouLearn,
      courseId,
    );

    const updated = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
    res.json({ course: updated });
  },
);

app.patch('/api/admin/courses/:id/status', requireAdmin, (req, res) => {
  const courseId = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
  if (!existing) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  const isPublished = Boolean(req.body?.isPublished) ? 1 : 0;
  if (isPublished === 1) {
    const readiness = verifyCoursePublishReadiness(courseId);
    if (!readiness.allowed) {
      res.status(400).json({ error: readiness.reason });
      return;
    }
  }
  db.prepare(`UPDATE courses SET is_published = ?, updated_at = datetime('now') WHERE id = ?`).run(
    isPublished,
    courseId,
  );
  res.json({ ok: true, is_published: isPublished === 1 });
});

app.delete('/api/admin/courses/:id', requireAdmin, (req, res) => {
  const courseId = Number(req.params.id);
  const course = db
    .prepare('SELECT thumbnail_url FROM courses WHERE id = ?')
    .get(courseId) as { thumbnail_url: string } | undefined;
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const lessons = db
    .prepare('SELECT video_filename FROM lessons WHERE course_id = ?')
    .all(courseId) as Array<{ video_filename: string }>;

  db.prepare('DELETE FROM courses WHERE id = ?').run(courseId);

  if (course.thumbnail_url && course.thumbnail_url.startsWith('/api/thumbnails/')) {
    const thumbPath = resolveConfinedPath(
      THUMBNAILS_DIR,
      course.thumbnail_url.slice('/api/thumbnails/'.length),
    );
    if (thumbPath && fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
  }

  for (const l of lessons) {
    if (l.video_filename && !l.video_filename.startsWith('seed-')) {
      const p = resolveConfinedPath(VIDEOS_DIR, l.video_filename);
      if (p && fs.existsSync(p)) fs.unlinkSync(p);
    }
  }

  res.json({ ok: true });
});

app.get('/api/admin/courses/:id/lessons', requireAdmin, (req, res) => {
  const courseId = Number(req.params.id);
  const lessons = db
    .prepare(
      `SELECT id, course_id, title, description, sort_order, duration_seconds,
              video_filename, video_status, script_text, production_plan, captions_json, thumbnail_url, is_free_preview, created_at
       FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC`,
    )
    .all(courseId) as Array<Record<string, unknown>>;
  res.json({
    lessons: lessons.map(({ captions_json, ...l }) => ({
      ...l,
      captions: parseLessonCaptions(captions_json),
    })),
  });
});

app.post(
  '/api/admin/courses/:id/lessons',
  requireAdmin,
  (req, res, next) => {
    uploadVideo.single('video')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Video upload failed.' });
        return;
      }
      next();
    });
  },
  (req, res) => {
    const courseId = Number(req.params.id);
    const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
    if (!course) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const scriptText = String(req.body?.scriptText || '').trim();
    const productionPlan = String(req.body?.productionPlan || '').trim();
    const captions = parseLessonCaptions(req.body?.captions ?? req.body?.captionsJson ?? '');
    const durationSeconds = Math.max(10, Math.round(Number(req.body?.durationSeconds || 180)));
    const isFreePreview =
      req.body?.isFreePreview === 'true' || req.body?.isFreePreview === true ? 1 : 0;

    if (!title) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400).json({ error: 'Lesson title is required.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Please upload a video file (MP4, WEBM, or MOV).' });
      return;
    }
    if (!verifyUploadedVideoSignature(req.file.path, req.file.originalname)) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400).json({ error: 'Invalid or corrupted video file. Please upload a real MP4, MOV, or WEBM file.' });
      return;
    }
    optimizeMp4ForStreaming(req.file.path, req.file.originalname);
    const probedDuration = probeVideoDurationSeconds(req.file.path);
    const finalDurationSeconds = req.body?.durationSeconds
      ? durationSeconds
      : probedDuration || durationSeconds;

    const maxOrder = db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM lessons WHERE course_id = ?')
      .get(courseId) as { max_order: number };
    const sortOrder = req.body?.sortOrder ? Number(req.body.sortOrder) : maxOrder.max_order + 1;

    const info = db
      .prepare(
        `INSERT INTO lessons (
          course_id, title, description, sort_order, duration_seconds,
          video_filename, video_status, script_text, production_plan, captions_json, is_free_preview
        ) VALUES (?, ?, ?, ?, ?, ?, 'ready', ?, ?, ?, ?)`,
      )
      .run(
        courseId,
        title,
        description,
        sortOrder,
        finalDurationSeconds,
        req.file.filename,
        scriptText,
        productionPlan,
        JSON.stringify(captions),
        isFreePreview,
      );

    db.prepare(`UPDATE courses SET updated_at = datetime('now') WHERE id = ?`).run(courseId);
    const created = db.prepare('SELECT * FROM lessons WHERE id = ?').get(Number(info.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({
      lesson: {
        ...created,
        captions,
      },
    });
  },
);

app.put('/api/admin/courses/:id/lessons/reorder', requireAdmin, (req, res) => {
  const courseId = Number(req.params.id);
  const orderedLessonIds = Array.isArray(req.body?.orderedLessonIds)
    ? req.body.orderedLessonIds.map((x: unknown) => Number(x)).filter((n: number) => Number.isInteger(n) && n > 0)
    : [];

  const existing = db
    .prepare('SELECT id FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC')
    .all(courseId) as Array<{ id: number }>;

  if (existing.length === 0) {
    res.json({ lessons: [] });
    return;
  }

  const existingSet = new Set(existing.map((l) => l.id));
  const validOrdered = orderedLessonIds.filter((id: number) => existingSet.has(id));
  if (validOrdered.length !== existing.length || new Set(validOrdered).size !== existing.length) {
    res.status(400).json({ error: 'Lesson order list must match all lessons in this course.' });
    return;
  }

  const updateOrder = db.prepare('UPDATE lessons SET sort_order = ? WHERE id = ? AND course_id = ?');
  const tx = db.transaction(() => {
    validOrdered.forEach((lessonId: number, index: number) => {
      updateOrder.run(index + 1, lessonId, courseId);
    });
  });
  tx();

  const updatedLessons = db
    .prepare(
      `SELECT id, course_id, title, description, sort_order, duration_seconds,
              video_filename, video_status, script_text, production_plan, captions_json, thumbnail_url, is_free_preview, created_at
       FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC`,
    )
    .all(courseId) as Array<Record<string, unknown>>;
  res.json({
    lessons: updatedLessons.map(({ captions_json, ...l }) => ({
      ...l,
      captions: parseLessonCaptions(captions_json),
    })),
  });
});

app.put(
  '/api/admin/lessons/:lessonId',
  requireAdmin,
  (req, res, next) => {
    uploadVideo.single('video')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Video upload failed.' });
        return;
      }
      next();
    });
  },
  (req, res) => {
    const lessonId = Number(req.params.lessonId);
    const existing = db
      .prepare('SELECT * FROM lessons WHERE id = ?')
      .get(lessonId) as
      | {
          id: number;
          course_id: number;
          title: string;
          description: string;
          sort_order: number;
          duration_seconds: number;
          video_filename: string;
          video_status: string;
          script_text: string;
          production_plan: string;
          captions_json: string;
          is_free_preview: number;
        }
      | undefined;

    if (!existing) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }

    if (req.file && !verifyUploadedVideoSignature(req.file.path, req.file.originalname)) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400).json({ error: 'Invalid or corrupted video file. Please upload a real MP4, MOV, or WEBM file.' });
      return;
    }
    if (req.file) {
      optimizeMp4ForStreaming(req.file.path, req.file.originalname);
    }

    const title = String(req.body?.title || existing.title).trim();
    const description = String(req.body?.description ?? existing.description).trim();
    const scriptText = String(req.body?.scriptText ?? existing.script_text ?? '').trim();
    const productionPlan = String(req.body?.productionPlan ?? existing.production_plan ?? '').trim();
    const captions =
      req.body?.captions !== undefined || req.body?.captionsJson !== undefined
        ? parseLessonCaptions(req.body?.captions ?? req.body?.captionsJson ?? '')
        : parseLessonCaptions(existing.captions_json);
    const durationSeconds =
      req.body?.durationSeconds !== undefined && req.body?.durationSeconds !== ''
        ? Math.max(10, Math.round(Number(req.body.durationSeconds)))
        : existing.duration_seconds;
    const sortOrder =
      req.body?.sortOrder !== undefined && req.body?.sortOrder !== ''
        ? Math.max(1, Math.round(Number(req.body.sortOrder)))
        : existing.sort_order;
    const isFreePreview =
      req.body?.isFreePreview !== undefined
        ? req.body.isFreePreview === 'true' || req.body.isFreePreview === true || req.body.isFreePreview === 1
          ? 1
          : 0
        : existing.is_free_preview;

    let videoFilename = existing.video_filename;
    let videoStatus = existing.video_status || (videoFilename ? 'ready' : 'pending_upload');
    if (req.file) {
      videoFilename = req.file.filename;
      videoStatus = 'ready';
      if (existing.video_filename && !existing.video_filename.startsWith('seed-')) {
        const oldPath = resolveConfinedPath(VIDEOS_DIR, existing.video_filename);
        if (oldPath && fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }

    db.prepare(
      `UPDATE lessons
       SET title = ?, description = ?, sort_order = ?, duration_seconds = ?,
           video_filename = ?, video_status = ?, script_text = ?, production_plan = ?, captions_json = ?, is_free_preview = ?
       WHERE id = ?`,
    ).run(
      title,
      description,
      sortOrder,
      durationSeconds,
      videoFilename,
      videoStatus,
      scriptText,
      productionPlan,
      JSON.stringify(captions),
      isFreePreview,
      lessonId,
    );

    db.prepare(`UPDATE courses SET updated_at = datetime('now') WHERE id = ?`).run(existing.course_id);
    const updated = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId) as Record<string, unknown>;
    res.json({
      lesson: {
        ...updated,
        captions,
      },
    });
  },
);

app.post(
  '/api/admin/lessons/:lessonId/thumbnail',
  requireAdmin,
  (req, res, next) => {
    uploadThumbnail.single('thumbnail')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Thumbnail upload failed.' });
        return;
      }
      next();
    });
  },
  (req, res) => {
    const lessonId = Number(req.params.lessonId);
    const existing = db
      .prepare('SELECT id, course_id, thumbnail_url FROM lessons WHERE id = ?')
      .get(lessonId) as { id: number; course_id: number; thumbnail_url: string } | undefined;

    if (!existing) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'Please select a thumbnail image (PNG, JPG, or WEBP).' });
      return;
    }

    const newThumbnailUrl = `/api/thumbnails/${req.file.filename}`;
    const applyToCourse =
      req.body?.applyToCourse === 'true' ||
      req.body?.applyToCourse === true ||
      req.body?.applyToCourse === '1';

    const courseRow = db
      .prepare('SELECT id, thumbnail_url FROM courses WHERE id = ?')
      .get(existing.course_id) as { id: number; thumbnail_url: string } | undefined;

    db.prepare('UPDATE lessons SET thumbnail_url = ? WHERE id = ?').run(newThumbnailUrl, lessonId);
    if (applyToCourse && courseRow) {
      db.prepare(`UPDATE courses SET thumbnail_url = ?, updated_at = datetime('now') WHERE id = ?`).run(
        newThumbnailUrl,
        courseRow.id,
      );
    } else {
      db.prepare(`UPDATE courses SET updated_at = datetime('now') WHERE id = ?`).run(existing.course_id);
    }

    // Safely remove obsolete custom uploaded thumbnail files no longer referenced
    const maybeCleanupThumb = (oldUrl: string) => {
      if (!oldUrl || !oldUrl.startsWith('/api/thumbnails/')) return;
      const usedByCourse = db
        .prepare('SELECT 1 FROM courses WHERE thumbnail_url = ? LIMIT 1')
        .get(oldUrl);
      const usedByLesson = db
        .prepare('SELECT 1 FROM lessons WHERE thumbnail_url = ? LIMIT 1')
        .get(oldUrl);
      if (!usedByCourse && !usedByLesson) {
        const oldPath = resolveConfinedPath(
          THUMBNAILS_DIR,
          oldUrl.slice('/api/thumbnails/'.length),
        );
        if (oldPath && fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    };
    maybeCleanupThumb(existing.thumbnail_url);
    if (applyToCourse && courseRow) {
      maybeCleanupThumb(courseRow.thumbnail_url);
    }

    const updated = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId) as Record<string, unknown>;
    res.json({
      lesson: {
        ...updated,
        captions: parseLessonCaptions(updated.captions_json),
      },
      courseThumbnailUrl: applyToCourse ? newThumbnailUrl : courseRow?.thumbnail_url || '',
    });
  },
);

app.delete('/api/admin/lessons/:lessonId', requireAdmin, (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const lesson = db
    .prepare('SELECT video_filename FROM lessons WHERE id = ?')
    .get(lessonId) as { video_filename: string } | undefined;

  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }

  db.prepare('DELETE FROM lessons WHERE id = ?').run(lessonId);
  if (lesson.video_filename && !lesson.video_filename.startsWith('seed-')) {
    const p = resolveConfinedPath(VIDEOS_DIR, lesson.video_filename);
    if (p && fs.existsSync(p)) fs.unlinkSync(p);
  }

  res.json({ ok: true });
});

// ---- ADMIN PAYMENTS ----
app.get('/api/admin/payments', requireAdmin, (req, res) => {
  const statusFilter = String(req.query.status || '').trim();
  const rows = db
    .prepare(
      `SELECT p.id, p.user_id, p.course_id, p.amount_inr, p.upi_id, p.transaction_id,
              p.status, p.admin_note, p.created_at, p.reviewed_at,
              u.name AS user_name, u.email AS user_email, u.phone AS user_phone,
              c.title AS course_title, c.slug AS course_slug
       FROM payments p
       JOIN users u ON u.id = p.user_id
       JOIN courses c ON c.id = p.course_id
       ORDER BY CASE WHEN p.status = 'pending' THEN 0 ELSE 1 END, p.id DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  const filtered =
    statusFilter && statusFilter !== 'all'
      ? rows.filter((r) => r.status === statusFilter)
      : rows;

  res.json({
    payments: filtered.map((p) => ({
      ...p,
      screenshot_url: `/api/payments/${p.id}/screenshot`,
    })),
  });
});

app.post('/api/admin/payments/:id/approve', requireAdmin, (req: AuthenticatedRequest, res) => {
  const paymentId = Number(req.params.id);
  const adminNote = String(req.body?.adminNote || 'Payment verified and course unlocked.').trim();

  const tx = db.transaction(() => {
    const payment = db
      .prepare('SELECT * FROM payments WHERE id = ?')
      .get(paymentId) as
      | { id: number; user_id: number; course_id: number; status: 'pending' | 'approved' | 'rejected' }
      | undefined;

    if (!payment) {
      return { status: 404, error: 'Payment not found.' };
    }
    if (!canTransitionPaymentStatus(payment.status, 'approved')) {
      return { status: 400, error: `Cannot approve a payment already marked ${payment.status}.` };
    }

    db.prepare(
      `UPDATE payments
       SET status = 'approved', admin_note = ?, reviewed_by = ?, reviewed_at = datetime('now')
       WHERE id = ?`,
    ).run(adminNote, req.authUser!.id, paymentId);

    db.prepare(
      `INSERT OR IGNORE INTO enrollments (user_id, course_id, payment_id) VALUES (?, ?, ?)`,
    ).run(payment.user_id, payment.course_id, payment.id);

    return { status: 200 };
  });

  const outcome = tx();
  if (outcome.status !== 200) {
    res.status(outcome.status).json({ error: outcome.error });
    return;
  }
  res.json({ ok: true, status: 'approved' });
});

app.post('/api/admin/payments/:id/reject', requireAdmin, (req: AuthenticatedRequest, res) => {
  const paymentId = Number(req.params.id);
  const adminNote = String(
    req.body?.adminNote || 'Transaction ID or payment screenshot could not be verified.',
  ).trim();

  const payment = db
    .prepare('SELECT id, status FROM payments WHERE id = ?')
    .get(paymentId) as { id: number; status: 'pending' | 'approved' | 'rejected' } | undefined;

  if (!payment) {
    res.status(404).json({ error: 'Payment not found.' });
    return;
  }
  if (!canTransitionPaymentStatus(payment.status, 'rejected')) {
    res.status(400).json({ error: `Cannot reject a payment already marked ${payment.status}.` });
    return;
  }

  db.prepare(
    `UPDATE payments
     SET status = 'rejected', admin_note = ?, reviewed_by = ?, reviewed_at = datetime('now')
     WHERE id = ?`,
  ).run(adminNote, req.authUser!.id, paymentId);

  res.json({ ok: true, status: 'rejected' });
});

// ---- ADMIN USERS & ACCESS CONTROL ----
app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.phone, u.created_at,
              COUNT(DISTINCT e.course_id) AS enrolled_count,
              COALESCE(SUM(CASE WHEN p.status = 'approved' THEN p.amount_inr ELSE 0 END), 0) AS total_spent_inr
       FROM users u
       LEFT JOIN enrollments e ON e.user_id = u.id
       LEFT JOIN payments p ON p.user_id = u.id
       GROUP BY u.id
       ORDER BY u.id DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  const enrollments = db
    .prepare(
      `SELECT e.user_id, e.course_id, c.title AS course_title
       FROM enrollments e JOIN courses c ON c.id = e.course_id`,
    )
    .all() as Array<{ user_id: number; course_id: number; course_title: string }>;

  res.json({
    users: users.map((u) => ({
      ...u,
      enrollments: enrollments.filter((e) => e.user_id === Number(u.id)),
    })),
  });
});

app.post('/api/admin/users/:userId/enroll', requireAdmin, (req, res) => {
  const userId = Number(req.params.userId);
  const courseId = Number(req.body?.courseId);

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
  if (!user || !course) {
    res.status(404).json({ error: 'User or course not found.' });
    return;
  }

  db.prepare(`INSERT OR IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)`).run(
    userId,
    courseId,
  );
  res.json({ ok: true });
});

app.delete('/api/admin/users/:userId/enroll/:courseId', requireAdmin, (req, res) => {
  const userId = Number(req.params.userId);
  const courseId = Number(req.params.courseId);
  db.prepare(`DELETE FROM enrollments WHERE user_id = ? AND course_id = ?`).run(userId, courseId);
  res.json({ ok: true });
});

// ---- ADMIN WEBSITE SETTINGS ----
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const allowedKeys = [
    'site_name',
    'tagline',
    'hero_heading',
    'hero_subheading',
    'default_price_inr',
    'support_email',
    'support_phone',
    'about_text',
    'payment_instructions',
  ];

  const upsert = db.prepare(
    `INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
  );

  const tx = db.transaction(() => {
    for (const key of allowedKeys) {
      if (req.body?.[key] !== undefined) {
        let val = String(req.body[key]).trim();
        if (key === 'default_price_inr') {
          val = String(Math.max(1, Math.round(Number(val) || DEFAULT_COURSE_PRICE_INR)));
        }
        upsert.run(key, val);
      }
    }
    // Always preserve exact UPI ID and QR code path
    upsert.run('upi_id', UPI_ID);
    upsert.run('qr_image_url', FAMX_QR_IMAGE_PATH);
  });
  tx();

  res.json({ settings: getSiteSettings() });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);

  if (!isProd && !IS_SERVERLESS) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!IS_SERVERLESS) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CourseX server running on http://localhost:${port}`);
  });
}

if (!IS_SERVERLESS) {
  startServer();
}

export default app;

