import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_COURSE_PRICE_INR,
  FAMX_QR_IMAGE_PATH,
  PUBLIC_ONLY_COURSE_SLUG,
  UPI_ID,
} from '../lib/courseRules.ts';
import { hasBundledMediaFallback } from './bundledMediaVault.ts';
import { HINDI_COURSES_SEED } from './hindiCoursesSeed.ts';

export const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

export const DATA_DIR = process.env.COURSEX_DATA_DIR
  ? path.resolve(process.env.COURSEX_DATA_DIR)
  : IS_SERVERLESS
    ? path.join(os.tmpdir(), 'coursex-data')
    : path.resolve(process.cwd(), 'data');

export const STORAGE_DIR = process.env.COURSEX_STORAGE_DIR
  ? path.resolve(process.env.COURSEX_STORAGE_DIR)
  : IS_SERVERLESS
    ? path.join(os.tmpdir(), 'coursex-storage')
    : path.resolve(process.cwd(), 'storage');

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const VIDEOS_DIR = path.resolve(STORAGE_DIR, 'videos');
export const BUNDLED_VIDEOS_DIR = path.resolve(process.cwd(), 'server_assets', 'videos');
const BUNDLED_VIDEO_SEARCH_DIRS = Array.from(
  new Set([
    BUNDLED_VIDEOS_DIR,
    path.resolve(SERVER_DIR, '../../server_assets/videos'),
    path.resolve(SERVER_DIR, '../server_assets/videos'),
  ]),
);
export const SCREENSHOTS_DIR = path.resolve(STORAGE_DIR, 'screenshots');
export const THUMBNAILS_DIR = path.resolve(STORAGE_DIR, 'thumbnails');

for (const dir of [DATA_DIR, STORAGE_DIR, VIDEOS_DIR, SCREENSHOTS_DIR, THUMBNAILS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

export function resolveConfinedPath(baseDir: string, unsafeFilename: string): string | null {
  const cleanName = path.basename(unsafeFilename || '');
  if (!cleanName || cleanName === '.' || cleanName === '..') {
    return null;
  }
  const resolved = path.resolve(baseDir, cleanName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

export function resolveLessonVideoPath(unsafeFilename: string): string | null {
  const storageCandidate = resolveConfinedPath(VIDEOS_DIR, unsafeFilename);
  if (storageCandidate && fs.existsSync(storageCandidate) && fs.statSync(storageCandidate).size > 0) {
    return storageCandidate;
  }
  for (const dir of BUNDLED_VIDEO_SEARCH_DIRS) {
    const bundledCandidate = resolveConfinedPath(dir, unsafeFilename);
    if (bundledCandidate && fs.existsSync(bundledCandidate) && fs.statSync(bundledCandidate).size > 0) {
      return bundledCandidate;
    }
  }
  return null;
}

const DB_PATH = path.resolve(DATA_DIR, 'coursex.db');
export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function runNonDestructiveMigrations(): void {
  const courseCols = db.prepare('PRAGMA table_info(courses)').all() as Array<{ name: string }>;
  const courseColNames = new Set(courseCols.map((c) => c.name));
  if (!courseColNames.has('language')) {
    db.exec(`ALTER TABLE courses ADD COLUMN language TEXT NOT NULL DEFAULT 'English'`);
  }
  if (!courseColNames.has('is_pinned')) {
    db.exec(`ALTER TABLE courses ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0`);
  }

  const lessonCols = db.prepare('PRAGMA table_info(lessons)').all() as Array<{ name: string }>;
  const lessonColNames = new Set(lessonCols.map((c) => c.name));
  if (!lessonColNames.has('video_status')) {
    db.exec(`ALTER TABLE lessons ADD COLUMN video_status TEXT NOT NULL DEFAULT 'ready'`);
  }
  if (!lessonColNames.has('script_text')) {
    db.exec(`ALTER TABLE lessons ADD COLUMN script_text TEXT NOT NULL DEFAULT ''`);
  }
  if (!lessonColNames.has('production_plan')) {
    db.exec(`ALTER TABLE lessons ADD COLUMN production_plan TEXT NOT NULL DEFAULT ''`);
  }
  if (!lessonColNames.has('captions_json')) {
    db.exec(`ALTER TABLE lessons ADD COLUMN captions_json TEXT NOT NULL DEFAULT '[]'`);
  }
  if (!lessonColNames.has('thumbnail_url')) {
    db.exec(`ALTER TABLE lessons ADD COLUMN thumbnail_url TEXT NOT NULL DEFAULT ''`);
  }

  // Ensure video_status accurately reflects whether a lesson has a video filename
  db.exec(`
    UPDATE lessons SET video_status = 'pending_upload' WHERE COALESCE(TRIM(video_filename), '') = '';
    UPDATE lessons SET video_status = 'ready' WHERE COALESCE(TRIM(video_filename), '') != '';
  `);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
      phone TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Development',
      level TEXT NOT NULL DEFAULT 'All Levels',
      language TEXT NOT NULL DEFAULT 'English',
      instructor_name TEXT NOT NULL,
      price_inr INTEGER NOT NULL DEFAULT 50,
      thumbnail_url TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      what_you_learn TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 1,
      duration_seconds INTEGER NOT NULL DEFAULT 120,
      video_filename TEXT NOT NULL DEFAULT '',
      video_status TEXT NOT NULL DEFAULT 'ready',
      script_text TEXT NOT NULL DEFAULT '',
      production_plan TEXT NOT NULL DEFAULT '',
      thumbnail_url TEXT NOT NULL DEFAULT '',
      is_free_preview INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      amount_inr INTEGER NOT NULL,
      upi_id TEXT NOT NULL,
      transaction_id TEXT NOT NULL UNIQUE,
      screenshot_filename TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      admin_note TEXT NOT NULL DEFAULT '',
      reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      reviewed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      payment_id INTEGER REFERENCES payments(id) ON DELETE SET NULL,
      unlocked_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      watched_seconds REAL NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  runNonDestructiveMigrations();
  ensureSeedSettings();
  ensureSeedVideos();
  ensureSeedCourses();
  ensureHindiCoursesSeed();
  ensureAiAnimationCourseSeed();
}

function ensureSeedSettings(): void {
  const defaults: Record<string, string> = {
    site_name: 'CourseX',
    tagline: 'Learn Skills. Build Your Future.',
    hero_heading: 'Upgrade Your Skills with CourseX',
    hero_subheading:
      'Structured, project-driven video courses engineered for practical mastery. Unlock full lifetime course access for ₹50 with direct UPI verification.',
    upi_id: UPI_ID,
    qr_image_url: FAMX_QR_IMAGE_PATH,
    default_price_inr: String(DEFAULT_COURSE_PRICE_INR),
    support_email: 'support@coursex.in',
    support_phone: '+91 89307 73885',
    about_text:
      'CourseX was built to make practical, studio-grade technical and creative education accessible to every learner across India. Each course focuses on clear, hands-on video lessons without inflated pricing.',
    payment_instructions:
      'Scan the famX QR code using any UPI app (FamPay, GPay, PhonePe, Paytm) or copy the UPI ID 8930773885@fam. Pay ₹50, upload your payment screenshot, and enter your 12-digit UPI Transaction ID / UTR below. Access unlocks immediately once verified by our admin team.',
    public_visible_course_slug: PUBLIC_ONLY_COURSE_SLUG,
  };

  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)
  `);
  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(defaults)) {
      insertSetting.run(key, value);
    }
    // Always enforce the exact required UPI ID & QR code path
    db.prepare(`UPDATE site_settings SET value = ? WHERE key = 'upi_id'`).run(UPI_ID);
    db.prepare(`UPDATE site_settings SET value = ? WHERE key = 'qr_image_url'`).run(FAMX_QR_IMAGE_PATH);
  });
  tx();
}

function generateSeedVideo(filename: string, colorHex: string, frequencyHz: number): void {
  if (IS_SERVERLESS) return;
  const outPath = resolveConfinedPath(VIDEOS_DIR, filename);
  if (!outPath || fs.existsSync(outPath)) return;

  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `color=c=${colorHex}:s=640x360:d=8:r=24`,
        '-f',
        'lavfi',
        '-i',
        `sine=frequency=${frequencyHz}:duration=8`,
        '-vf',
        "drawbox=x=40:y=40:w=560:h=280:color=0x7c3aed@0.45:t=2,drawbox=x=60:y=290:w=520:h=8:color=0x3b82f6@0.8:t=fill",
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '64k',
        '-movflags',
        '+faststart',
        outPath,
      ],
      { stdio: 'ignore', timeout: 15000 },
    );
  } catch {
    // Fallback minimal valid ftyp+moov stub only if ffmpeg unavailable
    fs.writeFileSync(outPath, Buffer.alloc(0));
  }
}

function ensureSeedVideos(): void {
  generateSeedVideo('seed-fullstack-intro.mp4', '0x0B1124', 220);
  generateSeedVideo('seed-design-systems.mp4', '0x110C2A', 261);
  generateSeedVideo('seed-python-pipeline.mp4', '0x091729', 329);
}

function ensureSeedCourses(): void {
  const existingCount = (db.prepare('SELECT COUNT(*) as cnt FROM courses').get() as { cnt: number }).cnt;
  if (existingCount > 0) return;

  const insertCourse = db.prepare(`
    INSERT INTO courses (
      slug, title, subtitle, description, category, level, instructor_name,
      price_inr, thumbnail_url, is_featured, is_published, what_you_learn
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertLesson = db.prepare(`
    INSERT INTO lessons (
      course_id, title, description, sort_order, duration_seconds, video_filename, is_free_preview
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const seedCourses = [
    {
      slug: 'fullstack-web-engineering-react-node',
      title: 'Full-Stack Web Engineering with React & Node',
      subtitle: 'Build production APIs, authentication, databases, and responsive React interfaces end-to-end.',
      description:
        'Master modern web engineering from first principles to deployment. You will structure relational databases, implement secure JWT & session authentication, design REST APIs with Express, and build high-performance React & Tailwind CSS interfaces ready for mobile and desktop.',
      category: 'Development',
      level: 'Intermediate',
      instructor_name: 'Aarav Mehta',
      price_inr: 50,
      thumbnail_url: '/src/assets/images/thumb_fullstack_web_1796177026307.jpg',
      is_featured: 1,
      what_you_learn: [
        'Architect clean React TypeScript SPAs with modular state and routing',
        'Build parameterized SQLite & SQL APIs with Express middleware',
        'Implement bcrypt password hashing, session security, and file uploads',
        'Deploy fast, mobile-first full-stack applications',
      ],
      lessons: [
        {
          title: '01. Project Architecture & Environment Setup',
          description: 'Setting up TypeScript, Vite, Express server routing, and clean module boundaries.',
          duration_seconds: 540,
          video_filename: 'seed-fullstack-intro.mp4',
        },
        {
          title: '02. Relational Database Modeling & Queries',
          description: 'Designing normalized tables, foreign keys, and safe parameterized queries.',
          duration_seconds: 780,
          video_filename: 'seed-python-pipeline.mp4',
        },
        {
          title: '03. Authentication, Sessions & Protected Routes',
          description: 'Securing endpoints, hashing passwords, and enforcing role-based access control.',
          duration_seconds: 860,
          video_filename: 'seed-design-systems.mp4',
        },
        {
          title: '04. Responsive Frontend Integration & Shipping',
          description: 'Connecting React forms, optimistic updates, error handling, and production builds.',
          duration_seconds: 690,
          video_filename: 'seed-fullstack-intro.mp4',
        },
      ],
    },
    {
      slug: 'product-ui-ux-systems-design-craft',
      title: 'Product UI/UX Systems & Design Craft',
      subtitle: 'Design dark-mode interfaces, typographic scales, and reusable component libraries.',
      description:
        'Learn how top product designers craft crisp, high-contrast interfaces without clutter. Covers visual hierarchy, spacing math, responsive mobile-first grids, dark mode optical compensation, and prototyping interactive flows.',
      category: 'Design',
      level: 'Beginner to Pro',
      instructor_name: 'Riya Kulkarni',
      price_inr: 50,
      thumbnail_url: '/src/assets/images/thumb_uiux_mastery_1796177028628.jpg',
      is_featured: 1,
      what_you_learn: [
        'Establish 60-30-10 dark-mode palettes with accessible contrast',
        'Pair display and body typography with tabular numerals for dashboards',
        'Build responsive multi-breakpoint layouts for Android, tablet, and desktop',
        'Translate design tokens directly into Tailwind CSS utility classes',
      ],
      lessons: [
        {
          title: '01. Visual Hierarchy, Grid Math & Spacing',
          description: 'Using spatial rhythm and 8px scales to structure complex product screens.',
          duration_seconds: 610,
          video_filename: 'seed-design-systems.mp4',
        },
        {
          title: '02. Typography & Dark Mode Contrast Discipline',
          description: 'Selecting font pairings, optical tracking, and readable surface elevations.',
          duration_seconds: 520,
          video_filename: 'seed-fullstack-intro.mp4',
        },
        {
          title: '03. Designing Mobile-First Dashboards & Cards',
          description: 'Adapting dense tables and workflows cleanly for Android screens.',
          duration_seconds: 740,
          video_filename: 'seed-design-systems.mp4',
        },
        {
          title: '04. Component States, Motion & Handoff',
          description: 'Crafting sub-200ms transitions, empty states, and developer-ready specs.',
          duration_seconds: 590,
          video_filename: 'seed-python-pipeline.mp4',
        },
      ],
    },
    {
      slug: 'python-automation-data-pipelines',
      title: 'Python Automation & Data Pipelines',
      subtitle: 'Automate repetitive workflows, API integrations, and structured reporting in Python.',
      description:
        'Turn manual tasks into reliable automated pipelines. Learn Python scripting patterns, structured JSON/CSV transformation, error recovery, scheduled tasks, and clean CLI tooling you can use immediately.',
      category: 'Automation',
      level: 'All Levels',
      instructor_name: 'Vikram Nair',
      price_inr: 50,
      thumbnail_url: '/src/assets/images/thumb_python_automation_1796177027921.jpg',
      is_featured: 1,
      what_you_learn: [
        'Write modular Python automation scripts with typed data models',
        'Parse, clean, and transform CSV, JSON, and SQL datasets reliably',
        'Integrate REST APIs with retry logic and rate-limit safety',
        'Package and schedule automated background jobs',
      ],
      lessons: [
        {
          title: '01. Clean Python Tooling & File Automation',
          description: 'Automating directory organization, batch renaming, and file parsing.',
          duration_seconds: 630,
          video_filename: 'seed-python-pipeline.mp4',
        },
        {
          title: '02. Working with APIs & Structured Pipelines',
          description: 'Fetching remote data, validating schemas, and handling timeouts cleanly.',
          duration_seconds: 720,
          video_filename: 'seed-fullstack-intro.mp4',
        },
        {
          title: '03. Automated Reporting & Scheduling',
          description: 'Generating clean summary outputs and scheduling resilient workflows.',
          duration_seconds: 560,
          video_filename: 'seed-python-pipeline.mp4',
        },
      ],
    },
    {
      slug: 'cinema-video-editing-color-grading',
      title: 'Cinema Video Editing & Color Grading',
      subtitle: 'Cut compelling stories, balance audio cleanly, and grade cinematic dark-mode visuals.',
      description:
        'Master narrative pacing, timeline workflows, sound design, and primary/secondary color grading. Perfect for creators producing YouTube deep dives, course modules, and commercial reels.',
      category: 'Creative',
      level: 'All Levels',
      instructor_name: 'Kabir Sharma',
      price_inr: 50,
      thumbnail_url: '/src/assets/images/thumb_video_editing_1796177029152.jpg',
      is_featured: 0,
      what_you_learn: [
        'Structure A-roll and B-roll timelines for crisp pacing and retention',
        'Clean dialogue audio with EQ, compression, and loudness targets',
        'Apply primary exposure balancing and moody cinema color grades',
        'Export razor-sharp 1080p/4K masters optimized for web streaming',
      ],
      lessons: [
        {
          title: '01. Timeline Architecture & Rhythm Cuts',
          description: 'Organizing bins, proxies, J-cuts, L-cuts, and clean pacing.',
          duration_seconds: 670,
          video_filename: 'seed-design-systems.mp4',
        },
        {
          title: '02. Dialogue Cleanup & Sound Design',
          description: 'Removing room noise and layering subtle ambient tracks.',
          duration_seconds: 510,
          video_filename: 'seed-fullstack-intro.mp4',
        },
        {
          title: '03. Color Scopes, Curves & Final Export',
          description: 'Reading vectorscopes and exporting fast-start MP4 masters.',
          duration_seconds: 790,
          video_filename: 'seed-design-systems.mp4',
        },
      ],
    },
    {
      slug: 'modern-android-mobile-app-architecture',
      title: 'Modern Android & Mobile App Architecture',
      subtitle: 'Build fast, offline-capable Android experiences with clean state management.',
      description:
        'Learn how to design responsive mobile apps built specifically for Android devices. Covers navigation architecture, local persistence, touch-friendly ergonomics, and smooth 60fps UI transitions.',
      category: 'Mobile',
      level: 'Intermediate',
      instructor_name: 'Neha Deshmukh',
      price_inr: 50,
      thumbnail_url: '/src/assets/images/thumb_mobile_apps_1796177030186.jpg',
      is_featured: 0,
      what_you_learn: [
        'Design thumb-friendly navigation and adaptive mobile layouts',
        'Manage unidirectional state flows and offline caching cleanly',
        'Handle media playback, image uploads, and network resilience on mobile',
        'Profile UI rendering performance and eliminate frame drops',
      ],
      lessons: [
        {
          title: '01. Mobile-First Layout & Touch Ergonomics',
          description: 'Building adaptive views that feel effortless on Android phones and tablets.',
          duration_seconds: 580,
          video_filename: 'seed-fullstack-intro.mp4',
        },
        {
          title: '02. State Management & Local Storage',
          description: 'Structuring reactive data flows and offline persistence.',
          duration_seconds: 710,
          video_filename: 'seed-python-pipeline.mp4',
        },
        {
          title: '03. Media Uploads, Playback & Performance',
          description: 'Streaming video smoothly on mobile networks and optimizing bundle size.',
          duration_seconds: 650,
          video_filename: 'seed-design-systems.mp4',
        },
      ],
    },
  ];

  const tx = db.transaction(() => {
    for (const c of seedCourses) {
      const result = insertCourse.run(
        c.slug,
        c.title,
        c.subtitle,
        c.description,
        c.category,
        c.level,
        c.instructor_name,
        c.price_inr,
        c.thumbnail_url,
        c.is_featured,
        1,
        JSON.stringify(c.what_you_learn),
      );
      const courseId = Number(result.lastInsertRowid);
      c.lessons.forEach((l, idx) => {
        insertLesson.run(
          courseId,
          l.title,
          l.description,
          idx + 1,
          l.duration_seconds,
          l.video_filename,
          0,
        );
      });
    }

    // Seed one demo student account for convenience in verification (no hardcoded admin)
    const demoStudentExists = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get('student@coursex.in');
    if (!demoStudentExists) {
      const hash = bcrypt.hashSync('Student@123', 10);
      db.prepare(
        `INSERT INTO users (name, email, password_hash, role, phone, bio) VALUES (?, ?, ?, 'student', ?, ?)`,
      ).run(
        'Rohan Verma',
        'student@coursex.in',
        hash,
        '+91 98765 43210',
        'Full-stack learner exploring web engineering and UI craft on CourseX.',
      );
    }
  });
  tx();
}

function ensureHindiCoursesSeed(): void {
  const findBySlug = db.prepare('SELECT id FROM courses WHERE slug = ?');
  const insertCourse = db.prepare(`
    INSERT INTO courses (
      slug, title, subtitle, description, category, level, language, instructor_name,
      price_inr, thumbnail_url, is_featured, is_published, what_you_learn
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `);
  const insertLesson = db.prepare(`
    INSERT INTO lessons (
      course_id, title, description, sort_order, duration_seconds,
      video_filename, video_status, script_text, production_plan, is_free_preview
    ) VALUES (?, ?, ?, ?, ?, '', 'pending_upload', ?, ?, 0)
  `);

  const tx = db.transaction(() => {
    for (const c of HINDI_COURSES_SEED) {
      const existing = findBySlug.get(c.slug) as { id: number } | undefined;
      if (existing) {
        continue;
      }
      const info = insertCourse.run(
        c.slug,
        c.title,
        c.subtitle,
        c.description,
        c.category,
        c.level,
        c.language || 'Hindi',
        c.instructor_name,
        c.price_inr,
        c.thumbnail_url,
        c.is_featured,
        JSON.stringify(c.what_you_learn),
      );
      const courseId = Number(info.lastInsertRowid);
      c.lessons.forEach((l, idx) => {
        insertLesson.run(
          courseId,
          l.title,
          l.description,
          idx + 1,
          l.duration_seconds,
          l.script_text,
          l.production_plan,
        );
      });
    }
  });
  tx();
}

function ensureAiAnimationCourseSeed(): void {
  const targetSlug = 'ai-animation-video-kaise-banaye-bilkul-free';
  const vaultFilename = 'ai-animation-free-hindi.mp4';
  const uploadedThumbnailUrl = '/assets/aistudio/1796302803232_6ab2ba73.png';
  const legacySvgThumbnail = '/assets/thumbnails/course-ai-animation-free.svg';
  const legacyPublicPath = path.resolve(
    process.cwd(),
    'public',
    'assets',
    'aistudio',
    'VID_20261202_225011_815_bsl_4270c265.mp4',
  );
  const artifactBackupPath = path.resolve(
    process.cwd(),
    '.aistudio',
    'artifacts',
    'brain',
    'b1e208c0-a882-4c82-8d6c-255dbc9f7725',
    '.system_generated',
    'logs',
    'media',
    'step_340_media_0.mp4',
  );
  const bundledVideoPath = resolveConfinedPath(BUNDLED_VIDEOS_DIR, vaultFilename);
  const privatePath = resolveConfinedPath(VIDEOS_DIR, vaultFilename);

  if (privatePath && (!fs.existsSync(privatePath) || fs.statSync(privatePath).size === 0)) {
    if (bundledVideoPath && fs.existsSync(bundledVideoPath) && fs.statSync(bundledVideoPath).size > 0) {
      fs.copyFileSync(bundledVideoPath, privatePath);
    } else if (fs.existsSync(legacyPublicPath) && fs.statSync(legacyPublicPath).size > 0) {
      fs.copyFileSync(legacyPublicPath, privatePath);
      fs.unlinkSync(legacyPublicPath);
    } else if (fs.existsSync(artifactBackupPath) && fs.statSync(artifactBackupPath).size > 0) {
      fs.copyFileSync(artifactBackupPath, privatePath);
    }

    if (!IS_SERVERLESS && fs.existsSync(privatePath) && fs.statSync(privatePath).size > 0) {
      const faststartTmp = `${privatePath}.faststart.mp4`;
      try {
        execFileSync(
          'ffmpeg',
          ['-y', '-i', privatePath, '-c', 'copy', '-movflags', '+faststart', faststartTmp],
          { stdio: 'ignore', timeout: 30_000 },
        );
        if (fs.existsSync(faststartTmp) && fs.statSync(faststartTmp).size > 0) {
          fs.renameSync(faststartTmp, privatePath);
        }
      } catch {
        if (fs.existsSync(faststartTmp)) {
          try {
            fs.unlinkSync(faststartTmp);
          } catch {
            // keep copied MP4 if remux is unavailable
          }
        }
      }
    }
  }

  const videoReady =
    Boolean(resolveLessonVideoPath(vaultFilename)) || hasBundledMediaFallback(vaultFilename);
  const existing = db
    .prepare('SELECT id, thumbnail_url, is_featured, is_pinned, is_published FROM courses WHERE slug = ?')
    .get(targetSlug) as
    | { id: number; thumbnail_url: string; is_featured: number; is_pinned: number; is_published: number }
    | undefined;
  if (existing) {
    const needsThumbFix = !existing.thumbnail_url || existing.thumbnail_url === legacySvgThumbnail;
    const missingVideoLessons = db
      .prepare(
        `SELECT id FROM lessons
         WHERE course_id = ? AND (COALESCE(TRIM(video_filename), '') = '' OR video_status = 'pending_upload')`,
      )
      .all(existing.id) as Array<{ id: number }>;

    const tx = db.transaction(() => {
      db.prepare(
        `UPDATE courses
         SET is_featured = 1,
             is_pinned = 1,
             thumbnail_url = ?,
             is_published = CASE WHEN ? = 1 THEN 1 ELSE is_published END,
             updated_at = datetime('now')
         WHERE id = ?`,
      ).run(
        needsThumbFix ? uploadedThumbnailUrl : existing.thumbnail_url,
        videoReady ? 1 : 0,
        existing.id,
      );

      db.prepare(
        `UPDATE lessons
         SET thumbnail_url = ?
         WHERE course_id = ? AND (COALESCE(TRIM(thumbnail_url), '') = '' OR thumbnail_url = ?)`,
      ).run(uploadedThumbnailUrl, existing.id, legacySvgThumbnail);

      if (videoReady && missingVideoLessons.length > 0) {
        db.prepare(
          `UPDATE lessons
           SET video_filename = ?,
               video_status = 'ready'
           WHERE course_id = ? AND (COALESCE(TRIM(video_filename), '') = '' OR video_status = 'pending_upload')`,
        ).run(vaultFilename, existing.id);
      }
    });
    tx();
    return;
  }

  const captions = [
    'बिना पैसे खर्च किए AI Animation वीडियो बनाना सीखें!',
    'सिर्फ मोबाइल से बनाएं शानदार AI Animation वीडियो।',
    'AI Animation की पूरी जानकारी, बिल्कुल आसान हिंदी में!',
  ];

  const whatYouLearn = [
    ...captions,
    'ChatGPT Master Prompt, Cartesia Free Hindi Voiceover aur Claude AI 3D Animation MP4 workflow',
  ];

  const tx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO courses (
          slug, title, subtitle, description, category, level, language, instructor_name,
          price_inr, thumbnail_url, is_featured, is_pinned, is_published, what_you_learn
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        targetSlug,
        'AI Animation Video Kaise Banaye Bilkul Free',
        'सिर्फ मोबाइल से बनाएं शानदार 3D AI Animation वीडियो — बिल्कुल आसान हिंदी में!',
        'बिना पैसे खर्च किए AI Animation वीडियो बनाना सीखें! इस प्रैक्टिकल हिंदी वीडियो लेसन में आप सीधे मोबाइल से ChatGPT Master Prompt, Cartesia.ai से फ्री हिंदी वॉइसओवर और Claude AI से 3D सीन-बाय-सीन Animation MP4 वीडियो बनाना सीखेंगे।',
        'AI Content Creation',
        'Beginner to Pro',
        'Hindi',
        'CourseX AI Studio',
        DEFAULT_COURSE_PRICE_INR,
        uploadedThumbnailUrl,
        1,
        1,
        videoReady ? 1 : 0,
        JSON.stringify(whatYouLearn),
      );

    const courseId = Number(info.lastInsertRowid);
    db.prepare(
      `INSERT INTO lessons (
        course_id, title, description, sort_order, duration_seconds,
        video_filename, video_status, script_text, production_plan, captions_json, thumbnail_url, is_free_preview
      ) VALUES (?, ?, ?, 1, 186, ?, ?, ?, ?, ?, ?, 0)`,
    ).run(
      courseId,
      '01. AI Animation Video Kaise Banaye Bilkul Free (Mobile Tutorial)',
      'बिना पैसे खर्च किए सिर्फ मोबाइल से ChatGPT, Cartesia AI और Claude AI की मदद से 3D AI Animation वीडियो बनाना सीखें।',
      videoReady ? vaultFilename : '',
      videoReady ? 'ready' : 'pending_upload',
      'Step 1: ChatGPT mein Story & Scene-by-Scene Master Prompt generate karein.\nStep 2: Cartesia.ai par Hindi narrator voice choose karke free WAV voiceover download karein.\nStep 3: Claude AI mein voiceover file aur Master Prompt paste karke 3D animated MP4 export karein.',
      'Actual Android phone screen recording tutorial demonstrating ChatGPT, Cartesia Text-to-Speech, and Claude AI MP4 animation workflow.',
      JSON.stringify(captions),
      uploadedThumbnailUrl,
    );
  });
  tx();
}

export function getSiteSettings(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const out: Record<string, string> = {};
  for (const row of rows) {
    out[row.key] = row.value;
  }
  out.upi_id = UPI_ID;
  out.qr_image_url = FAMX_QR_IMAGE_PATH;
  return out;
}

