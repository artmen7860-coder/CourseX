import type { PaymentStatus, UserRole } from '../lib/courseRules';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  bio: string;
  created_at: string;
}

export interface SiteSettings {
  site_name: string;
  tagline: string;
  hero_heading: string;
  hero_subheading: string;
  upi_id: string;
  qr_image_url: string;
  default_price_inr: string;
  support_email: string;
  support_phone: string;
  about_text: string;
  payment_instructions: string;
}

export interface PaymentRecord {
  id: number;
  user_id?: number;
  course_id: number;
  course_title: string;
  course_slug: string;
  course_thumbnail?: string;
  amount_inr: number;
  upi_id: string;
  transaction_id: string;
  status: PaymentStatus;
  admin_note: string;
  created_at: string;
  reviewed_at: string | null;
  user_name?: string;
  user_email?: string;
  user_phone?: string;
  screenshot_url?: string;
}

export interface CourseSummary {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  language?: string;
  instructor_name: string;
  price_inr: number;
  thumbnail_url: string;
  is_featured: boolean;
  is_pinned?: boolean;
  is_published?: boolean;
  coming_soon?: boolean;
  created_at: string;
  lesson_count: number;
  ready_lesson_count?: number;
  total_duration_seconds: number;
  enrolled?: boolean;
  student_count?: number;
  sales_count?: number;
  sales_revenue_inr?: number;
  what_you_learn?: string[];
  latest_payment?: PaymentRecord | null;
}

export interface LessonItem {
  id: number;
  course_id: number;
  title: string;
  description: string;
  sort_order: number;
  duration_seconds: number;
  is_free_preview: boolean;
  locked: boolean;
  watched_seconds?: number;
  completed?: boolean;
  video_filename?: string;
  video_status?: 'ready' | 'pending_upload';
  script_text?: string;
  production_plan?: string;
  captions?: string[];
  thumbnail_url?: string;
}

export interface EnrolledCourseItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  level: string;
  instructor_name: string;
  thumbnail_url: string;
  price_inr: number;
  unlocked_at: string;
  total_lessons: number;
  progress: {
    completedCount: number;
    totalCount: number;
    percentage: number;
  };
  last_lesson_id: number | null;
  last_watched_at: string | null;
}

export interface AdminOverviewStats {
  totalRevenueInr: number;
  pendingPayments: number;
  approvedPayments: number;
  rejectedPayments: number;
  totalStudents: number;
  totalCourses: number;
  totalLessons: number;
}

export interface AdminUserItem {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  created_at: string;
  enrolled_count: number;
  total_spent_inr: number;
  enrollments: Array<{
    user_id: number;
    course_id: number;
    course_title: string;
  }>;
}
