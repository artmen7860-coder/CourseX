import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import {
  deriveLessonTitleFromFilename,
  formatDuration,
  formatInr,
  moveIdInOrder,
} from '../lib/courseRules';
import type { CourseSummary, LessonItem, SiteSettings } from '../types/coursex';

export interface QueuedLessonItem {
  tempId: string;
  file: File;
  title: string;
  description: string;
  durationSeconds: number;
  isFreePreview: boolean;
  uploadState: 'queued' | 'uploading' | 'done' | 'error';
  errorText?: string;
}

interface AdminCourseManagerProps {
  courses: CourseSummary[];
  settings: SiteSettings;
  onReloadAdminData: () => Promise<void>;
  onFeedback: (fb: { type: 'ok' | 'err'; text: string } | null) => void;
  onOpenCourseVideos: (courseId: number) => void;
}

function readVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const done = (secs: number) => {
      URL.revokeObjectURL(url);
      resolve(secs);
    };
    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) && video.duration >= 10 ? Math.round(video.duration) : 180;
      done(dur);
    };
    video.onerror = () => done(180);
    video.src = url;
  });
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 MB';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function AdminCourseManager({
  courses,
  settings,
  onReloadAdminData,
  onFeedback,
  onOpenCourseVideos,
}: AdminCourseManagerProps) {
  const formTopRef = useRef<HTMLFormElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const videosInputRef = useRef<HTMLInputElement | null>(null);

  const defaultPrice = settings.default_price_inr || '50';

  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    category: 'Development',
    level: 'All Levels',
    instructorName: '',
    priceInr: defaultPrice,
    isFeatured: false,
    whatYouLearn: '',
  });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [existingThumbnailUrl, setExistingThumbnailUrl] = useState<string>('');
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>('');

  // Multi-video upload queue for new lessons attached inside Course Upload
  const [queuedLessons, setQueuedLessons] = useState<QueuedLessonItem[]>([]);
  const [savingMode, setSavingMode] = useState<'draft' | 'publish' | null>(null);
  const [uploadProgressLabel, setUploadProgressLabel] = useState<string>('');

  // Persisted lessons when editing an existing course
  const [editingLessons, setEditingLessons] = useState<LessonItem[]>([]);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const [lessonEditForm, setLessonEditForm] = useState({
    title: '',
    description: '',
    durationSeconds: '180',
    isFreePreview: false,
  });
  const [lessonReplacementFile, setLessonReplacementFile] = useState<File | null>(null);
  const [savingLessonEdit, setSavingLessonEdit] = useState(false);

  // Course list filtering & inline delete confirmation
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [confirmDeleteCourseId, setConfirmDeleteCourseId] = useState<number | null>(null);

  useEffect(() => {
    if (!thumbnailFile) {
      setThumbnailPreviewUrl(existingThumbnailUrl);
      return;
    }
    const objUrl = URL.createObjectURL(thumbnailFile);
    setThumbnailPreviewUrl(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [thumbnailFile, existingThumbnailUrl]);

  const loadCourseLessons = async (courseId: number) => {
    setLoadingLessons(true);
    try {
      const res = await apiRequest<{ lessons: LessonItem[] }>(`/api/admin/courses/${courseId}/lessons`);
      setEditingLessons(res.lessons || []);
    } catch {
      setEditingLessons([]);
    } finally {
      setLoadingLessons(false);
    }
  };

  const resetForm = () => {
    setEditingCourseId(null);
    setCourseForm({
      title: '',
      subtitle: '',
      description: '',
      category: 'Development',
      level: 'All Levels',
      instructorName: '',
      priceInr: settings.default_price_inr || '50',
      isFeatured: false,
      whatYouLearn: '',
    });
    setThumbnailFile(null);
    setExistingThumbnailUrl('');
    setQueuedLessons([]);
    setEditingLessons([]);
    setEditingLessonId(null);
    setLessonReplacementFile(null);
    setUploadProgressLabel('');
    if (thumbInputRef.current) thumbInputRef.current.value = '';
    if (videosInputRef.current) videosInputRef.current.value = '';
  };

  const startEditingCourse = async (course: CourseSummary) => {
    onFeedback(null);
    setEditingCourseId(course.id);
    setCourseForm({
      title: course.title,
      subtitle: course.subtitle || '',
      description: course.description,
      category: course.category,
      level: course.level,
      instructorName: course.instructor_name,
      priceInr: String(course.price_inr),
      isFeatured: Boolean(course.is_featured),
      whatYouLearn: (course.what_you_learn || []).join('\n'),
    });
    setThumbnailFile(null);
    setExistingThumbnailUrl(course.thumbnail_url || '');
    setQueuedLessons([]);
    setEditingLessonId(null);
    setLessonReplacementFile(null);
    if (thumbInputRef.current) thumbInputRef.current.value = '';
    if (videosInputRef.current) videosInputRef.current.value = '';
    await loadCourseLessons(course.id);
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleQueueVideoFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const startOrder = editingLessons.length + queuedLessons.length + 1;

    const newItems: QueuedLessonItem[] = files.map((file, idx) => ({
      tempId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      title: deriveLessonTitleFromFilename(file.name, startOrder + idx),
      description: '',
      durationSeconds: 180,
      isFreePreview: false,
      uploadState: 'queued',
    }));

    setQueuedLessons((prev) => [...prev, ...newItems]);
    if (videosInputRef.current) videosInputRef.current.value = '';

    // Detect real durations asynchronously
    newItems.forEach(async (item) => {
      const detected = await readVideoDurationSeconds(item.file);
      setQueuedLessons((prev) =>
        prev.map((q) => (q.tempId === item.tempId ? { ...q, durationSeconds: detected } : q)),
      );
    });
  };

  const moveQueuedLesson = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    setQueuedLessons((prev) => {
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const removeQueuedLesson = (tempId: string) => {
    setQueuedLessons((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const submitCourse = async (publishNow: boolean) => {
    onFeedback(null);

    if (!courseForm.title.trim() || !courseForm.description.trim() || !courseForm.instructorName.trim()) {
      onFeedback({
        type: 'err',
        text: 'Course title, instructor name, and description are required.',
      });
      return;
    }

    const emptyQueued = queuedLessons.find((q) => !q.title.trim());
    if (emptyQueued) {
      onFeedback({
        type: 'err',
        text: 'Every queued video lesson must have a lesson title.',
      });
      return;
    }

    setSavingMode(publishNow ? 'publish' : 'draft');
    setUploadProgressLabel('Saving course details...');

    try {
      const fd = new FormData();
      fd.append('title', courseForm.title.trim());
      fd.append('subtitle', courseForm.subtitle.trim());
      fd.append('description', courseForm.description.trim());
      fd.append('category', courseForm.category.trim() || 'Development');
      fd.append('level', courseForm.level.trim() || 'All Levels');
      fd.append('instructorName', courseForm.instructorName.trim());
      fd.append('priceInr', courseForm.priceInr || defaultPrice);
      fd.append('isFeatured', String(courseForm.isFeatured));
      fd.append('isPublished', String(publishNow));
      fd.append('whatYouLearn', courseForm.whatYouLearn);
      if (thumbnailFile) {
        fd.append('thumbnail', thumbnailFile);
      }

      let targetCourseId = editingCourseId;
      if (editingCourseId) {
        await apiRequest(`/api/admin/courses/${editingCourseId}`, { method: 'PUT', body: fd });
      } else {
        const res = await apiRequest<{ course: { id: number } }>('/api/admin/courses', {
          method: 'POST',
          body: fd,
        });
        targetCourseId = res.course.id;
      }

      // Upload queued multi-video lessons sequentially in exact arranged order
      let uploadedCount = 0;
      const baseSortOrder = editingLessons.length;
      for (let i = 0; i < queuedLessons.length; i++) {
        const item = queuedLessons[i];
        setUploadProgressLabel(
          `Uploading video lesson ${i + 1} of ${queuedLessons.length}: ${item.title}...`,
        );
        setQueuedLessons((prev) =>
          prev.map((q) => (q.tempId === item.tempId ? { ...q, uploadState: 'uploading', errorText: undefined } : q)),
        );

        const vfd = new FormData();
        vfd.append('title', item.title.trim());
        vfd.append('description', item.description.trim());
        vfd.append('durationSeconds', String(Math.max(10, Math.round(item.durationSeconds || 180))));
        vfd.append('sortOrder', String(baseSortOrder + i + 1));
        vfd.append('isFreePreview', String(item.isFreePreview));
        vfd.append('video', item.file);

        try {
          await apiRequest(`/api/admin/courses/${targetCourseId}/lessons`, {
            method: 'POST',
            body: vfd,
          });
          uploadedCount++;
          setQueuedLessons((prev) =>
            prev.map((q) => (q.tempId === item.tempId ? { ...q, uploadState: 'done' } : q)),
          );
        } catch (lessonErr) {
          const msg = lessonErr instanceof Error ? lessonErr.message : 'Upload failed';
          setQueuedLessons((prev) =>
            prev.map((q) =>
              q.tempId === item.tempId ? { ...q, uploadState: 'error', errorText: msg } : q,
            ),
          );
          throw new Error(
            `Course saved, but lesson "${item.title}" failed to upload (${msg}). Fix and retry uploading remaining lessons.`,
          );
        }
      }

      await onReloadAdminData();

      const statusWord = publishNow ? 'published' : 'saved as Draft';
      const lessonNote =
        uploadedCount > 0 ? ` with ${uploadedCount} protected video lesson${uploadedCount > 1 ? 's' : ''}` : '';
      onFeedback({
        type: 'ok',
        text: editingCourseId
          ? `Course updated and ${statusWord}${lessonNote}.`
          : `Course created and ${statusWord}${lessonNote}.`,
      });
      resetForm();
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save course.',
      });
    } finally {
      setSavingMode(null);
      setUploadProgressLabel('');
    }
  };

  const handleToggleCourseStatus = async (course: CourseSummary) => {
    onFeedback(null);
    const nextPublished = !Boolean(course.is_published);
    try {
      await apiRequest(`/api/admin/courses/${course.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublished: nextPublished }),
      });
      await onReloadAdminData();
      onFeedback({
        type: 'ok',
        text: nextPublished
          ? `"${course.title}" is now Published and visible on Homepage & All Courses.`
          : `"${course.title}" moved to Drafts and hidden from students.`,
      });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Status update failed.',
      });
    }
  };

  const handleDeleteCourse = async (courseId: number) => {
    onFeedback(null);
    try {
      await apiRequest(`/api/admin/courses/${courseId}`, { method: 'DELETE' });
      if (editingCourseId === courseId) {
        resetForm();
      }
      setConfirmDeleteCourseId(null);
      await onReloadAdminData();
      onFeedback({ type: 'ok', text: 'Course and its uploaded media files were deleted.' });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    }
  };

  const handleReorderExistingLesson = async (lessonId: number, direction: 'up' | 'down') => {
    if (!editingCourseId) return;
    const currentIds = editingLessons.map((l) => l.id);
    const nextIds = moveIdInOrder(currentIds, lessonId, direction);
    if (nextIds.every((id, idx) => id === currentIds[idx])) return;

    try {
      const res = await apiRequest<{ lessons: LessonItem[] }>(
        `/api/admin/courses/${editingCourseId}/lessons/reorder`,
        {
          method: 'PUT',
          body: JSON.stringify({ orderedLessonIds: nextIds }),
        },
      );
      setEditingLessons(res.lessons || []);
      onFeedback({ type: 'ok', text: 'Lesson order updated.' });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to reorder lessons.',
      });
    }
  };

  const handleSaveLessonEdit = async (lessonId: number) => {
    if (!lessonEditForm.title.trim()) {
      onFeedback({ type: 'err', text: 'Lesson title cannot be empty.' });
      return;
    }
    setSavingLessonEdit(true);
    try {
      const fd = new FormData();
      fd.append('title', lessonEditForm.title.trim());
      fd.append('description', lessonEditForm.description.trim());
      fd.append('durationSeconds', lessonEditForm.durationSeconds || '180');
      fd.append('isFreePreview', String(lessonEditForm.isFreePreview));
      if (lessonReplacementFile) fd.append('video', lessonReplacementFile);

      await apiRequest(`/api/admin/lessons/${lessonId}`, {
        method: 'PUT',
        body: fd,
      });
      setEditingLessonId(null);
      setLessonReplacementFile(null);
      if (editingCourseId) {
        await loadCourseLessons(editingCourseId);
      }
      await onReloadAdminData();
      onFeedback({ type: 'ok', text: 'Lesson details updated.' });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update lesson.',
      });
    } finally {
      setSavingLessonEdit(false);
    }
  };

  const handleDeleteExistingLesson = async (lessonId: number) => {
    try {
      await apiRequest(`/api/admin/lessons/${lessonId}`, { method: 'DELETE' });
      if (editingCourseId) {
        await loadCourseLessons(editingCourseId);
      }
      await onReloadAdminData();
      onFeedback({ type: 'ok', text: 'Lesson deleted.' });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete lesson.',
      });
    }
  };

  const publishedCount = courses.filter((c) => Boolean(c.is_published ?? true)).length;
  const draftCount = courses.filter((c) => !Boolean(c.is_published ?? true)).length;
  const filteredCourses = courses.filter((c) => {
    const pub = Boolean(c.is_published ?? true);
    if (statusFilter === 'published') return pub;
    if (statusFilter === 'draft') return !pub;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Course Upload &amp; Management</h1>
        <p className="mt-1 text-sm text-slate-400">
          Create courses with custom thumbnails, ₹{defaultPrice} default pricing, and multi-video lesson playlists. Save as Draft or Publish straight to the catalog.
        </p>
      </div>

      {/* Course Upload / Editor Form */}
      <form
        ref={formTopRef}
        onSubmit={(e) => {
          e.preventDefault();
          submitCourse(true);
        }}
        className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-6"
      >
        <div className="flex flex-col gap-2 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {editingCourseId ? 'Edit Uploaded Course' : 'Upload New Course'}
            </h2>
            <p className="text-xs text-slate-400">
              {editingCourseId
                ? 'Update metadata, reorder existing lessons, attach additional videos, or switch Draft / Published status.'
                : 'Fill course details, attach a thumbnail and video lessons, arrange order, then Save as Draft or Publish.'}
            </p>
          </div>
          {editingCourseId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-white/30 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        {/* Section 1: Thumbnail & Core Metadata */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-2.5">
            <label htmlFor="c-thumb" className="block text-xs font-medium text-slate-300">
              Course Thumbnail (PNG, JPG, WEBP)
            </label>
            <div className="overflow-hidden rounded-xl border border-white/15 bg-[#060913] aspect-video flex items-center justify-center">
              {thumbnailPreviewUrl ? (
                <img
                  src={thumbnailPreviewUrl}
                  alt="Course thumbnail preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 px-4 text-center text-slate-400">
                  <ImagePlus className="h-7 w-7 text-[#A855F7]" />
                  <span className="text-xs">16:9 recommended thumbnail preview</span>
                </div>
              )}
            </div>
            <input
              ref={thumbInputRef}
              id="c-thumb"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-[#7C3AED]/20 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#A855F7]"
            />
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-title" className="block text-xs font-medium text-slate-300 mb-1">
                  Course Title
                </label>
                <input
                  id="c-title"
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="React & TypeScript Mastery"
                  className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="c-instructor" className="block text-xs font-medium text-slate-300 mb-1">
                  Instructor Name
                </label>
                <input
                  id="c-instructor"
                  type="text"
                  required
                  value={courseForm.instructorName}
                  onChange={(e) => setCourseForm((p) => ({ ...p, instructorName: e.target.value }))}
                  placeholder="Aarav Mehta"
                  className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="c-subtitle" className="block text-xs font-medium text-slate-300 mb-1">
                Short Subtitle
              </label>
              <input
                id="c-subtitle"
                type="text"
                value={courseForm.subtitle}
                onChange={(e) => setCourseForm((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="Concise summary displayed on homepage and catalog cards"
                className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="c-desc" className="block text-xs font-medium text-slate-300 mb-1">
                Course Description
              </label>
              <textarea
                id="c-desc"
                rows={3}
                required
                value={courseForm.description}
                onChange={(e) => setCourseForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Explain what students will build, skills covered, and prerequisites..."
                className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="c-cat" className="block text-xs font-medium text-slate-300 mb-1">
                  Category
                </label>
                <input
                  id="c-cat"
                  type="text"
                  list="coursex-categories"
                  value={courseForm.category}
                  onChange={(e) => setCourseForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                />
                <datalist id="coursex-categories">
                  <option value="Development" />
                  <option value="Design" />
                  <option value="AI & Automation" />
                  <option value="Creator Skills" />
                  <option value="Mobile Apps" />
                </datalist>
              </div>
              <div>
                <label htmlFor="c-level" className="block text-xs font-medium text-slate-300 mb-1">
                  Level
                </label>
                <input
                  id="c-level"
                  type="text"
                  value={courseForm.level}
                  onChange={(e) => setCourseForm((p) => ({ ...p, level: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="c-price" className="block text-xs font-medium text-slate-300 mb-1">
                  Course Price (INR ₹)
                </label>
                <input
                  id="c-price"
                  type="number"
                  min={1}
                  required
                  value={courseForm.priceInr}
                  onChange={(e) => setCourseForm((p) => ({ ...p, priceInr: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
              <div>
                <label htmlFor="c-learn" className="block text-xs font-medium text-slate-300 mb-1">
                  What Students Will Learn (one per line)
                </label>
                <textarea
                  id="c-learn"
                  rows={2}
                  value={courseForm.whatYouLearn}
                  onChange={(e) => setCourseForm((p) => ({ ...p, whatYouLearn: e.target.value }))}
                  placeholder="Build real-world projects&#10;Deploy secure web apps"
                  className="w-full rounded-lg border border-white/15 bg-[#060913] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
                />
              </div>

              <label className="inline-flex min-h-[40px] items-center gap-2.5 text-xs font-medium text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={courseForm.isFeatured}
                  onChange={(e) => setCourseForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                  className="h-4 w-4 accent-[#7C3AED]"
                />
                Feature this course on the Homepage
              </label>
            </div>
          </div>
        </div>

        {/* Section 2: Existing Uploaded Lessons (when editing) */}
        {editingCourseId && (
          <div className="border-t border-white/10 pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-white">
                Uploaded Course Lessons ({editingLessons.length})
              </h3>
              <span className="text-xs text-slate-400">
                Use Up / Down to arrange syllabus order
              </span>
            </div>

            {loadingLessons ? (
              <div className="h-20 animate-pulse rounded-lg bg-[#060913]" />
            ) : editingLessons.length === 0 ? (
              <p className="text-xs text-slate-400">
                No lessons uploaded for this course yet. Add video files below.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {editingLessons.map((lesson, idx) => {
                  const isEditingThis = editingLessonId === lesson.id;
                  return (
                    <li
                      key={lesson.id}
                      className="rounded-lg border border-white/10 bg-[#060913] p-3.5 space-y-3"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white">
                            <span className="mr-2 font-mono text-xs text-[#38BDF8]">
                              #{idx + 1}
                            </span>
                            {lesson.title}
                          </p>
                          {lesson.description && (
                            <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">
                              {lesson.description}
                            </p>
                          )}
                          <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                            {formatDuration(lesson.duration_seconds)} · {lesson.video_filename}
                            {lesson.is_free_preview ? ' · Free Preview' : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleReorderExistingLesson(lesson.id, 'up')}
                            aria-label={`Move up lesson ${lesson.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:border-white/35 disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === editingLessons.length - 1}
                            onClick={() => handleReorderExistingLesson(lesson.id, 'down')}
                            aria-label={`Move down lesson ${lesson.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:border-white/35 disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditingThis) {
                                setEditingLessonId(null);
                                setLessonReplacementFile(null);
                              } else {
                                setEditingLessonId(lesson.id);
                                setLessonEditForm({
                                  title: lesson.title,
                                  description: lesson.description || '',
                                  durationSeconds: String(lesson.duration_seconds || 180),
                                  isFreePreview: Boolean(lesson.is_free_preview),
                                });
                                setLessonReplacementFile(null);
                              }
                            }}
                            aria-label={`Edit lesson ${lesson.title}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 px-2.5 text-xs font-semibold text-slate-200 hover:border-white/35"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExistingLesson(lesson.id)}
                            aria-label={`Delete lesson ${lesson.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {isEditingThis && (
                        <div className="border-t border-white/10 pt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor={`edit-l-title-${lesson.id}`}
                              className="block text-[11px] font-medium text-slate-300 mb-1"
                            >
                              Lesson Title
                            </label>
                            <input
                              id={`edit-l-title-${lesson.id}`}
                              type="text"
                              value={lessonEditForm.title}
                              onChange={(e) =>
                                setLessonEditForm((p) => ({ ...p, title: e.target.value }))
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-l-dur-${lesson.id}`}
                              className="block text-[11px] font-medium text-slate-300 mb-1"
                            >
                              Duration (Seconds)
                            </label>
                            <input
                              id={`edit-l-dur-${lesson.id}`}
                              type="number"
                              min={10}
                              value={lessonEditForm.durationSeconds}
                              onChange={(e) =>
                                setLessonEditForm((p) => ({ ...p, durationSeconds: e.target.value }))
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 font-mono text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label
                              htmlFor={`edit-l-desc-${lesson.id}`}
                              className="block text-[11px] font-medium text-slate-300 mb-1"
                            >
                              Lesson Description
                            </label>
                            <input
                              id={`edit-l-desc-${lesson.id}`}
                              type="text"
                              value={lessonEditForm.description}
                              onChange={(e) =>
                                setLessonEditForm((p) => ({ ...p, description: e.target.value }))
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-l-file-${lesson.id}`}
                              className="block text-[11px] font-medium text-slate-300 mb-1"
                            >
                              Replace Video File (Optional)
                            </label>
                            <input
                              id={`edit-l-file-${lesson.id}`}
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime"
                              onChange={(e) => setLessonReplacementFile(e.target.files?.[0] || null)}
                              className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-2.5 py-1.5 text-[11px] text-slate-300"
                            />
                          </div>
                          <div className="flex items-end justify-between gap-3">
                            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={lessonEditForm.isFreePreview}
                                onChange={(e) =>
                                  setLessonEditForm((p) => ({
                                    ...p,
                                    isFreePreview: e.target.checked,
                                  }))
                                }
                                className="accent-[#7C3AED]"
                              />
                              Free Preview
                            </label>
                            <button
                              type="button"
                              disabled={savingLessonEdit}
                              onClick={() => handleSaveLessonEdit(lesson.id)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-60"
                            >
                              <Save className="h-3.5 w-3.5" />
                              {savingLessonEdit ? 'Saving...' : 'Save Lesson'}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Section 3: Multi-Video Lesson Queue Upload */}
        <div className="border-t border-white/10 pt-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Film className="h-4 w-4 text-[#38BDF8]" />
                {editingCourseId ? 'Attach Additional Video Lessons' : 'Upload Course Video Lessons'}
              </h3>
              <p className="text-xs text-slate-400">
                Select one or multiple MP4, WEBM, or MOV files, customize lesson titles &amp; descriptions, and arrange lesson order.
              </p>
            </div>
            <label
              htmlFor="c-videos"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 self-start rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 py-2 text-xs font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/20"
            >
              <Upload className="h-4 w-4" />
              Select Video Files
              <input
                ref={videosInputRef}
                id="c-videos"
                type="file"
                multiple
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(e) => handleQueueVideoFiles(e.target.files)}
                className="sr-only"
              />
            </label>
          </div>

          {queuedLessons.length > 0 && (
            <div className="space-y-3">
              {queuedLessons.map((item, idx) => (
                <div
                  key={item.tempId}
                  className="rounded-lg border border-white/15 bg-[#060913] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#A855F7]">
                        Lesson #{editingLessons.length + idx + 1}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-300 truncate max-w-[240px]">{item.file.name}</span>
                      <span className="font-mono text-slate-400">({formatBytes(item.file.size)})</span>
                      {item.uploadState === 'uploading' && (
                        <span className="text-[#38BDF8] font-semibold">Uploading...</span>
                      )}
                      {item.uploadState === 'done' && (
                        <span className="text-emerald-400 font-semibold">Uploaded</span>
                      )}
                      {item.uploadState === 'error' && (
                        <span className="text-rose-400 font-semibold">{item.errorText}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0 || savingMode !== null}
                        onClick={() => moveQueuedLesson(idx, 'up')}
                        aria-label={`Move queued lesson ${idx + 1} up`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:border-white/35 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === queuedLessons.length - 1 || savingMode !== null}
                        onClick={() => moveQueuedLesson(idx, 'down')}
                        aria-label={`Move queued lesson ${idx + 1} down`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:border-white/35 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={savingMode !== null}
                        onClick={() => removeQueuedLesson(item.tempId)}
                        aria-label={`Remove queued lesson ${item.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15 disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`q-title-${item.tempId}`}
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Lesson Title
                      </label>
                      <input
                        id={`q-title-${item.tempId}`}
                        type="text"
                        required
                        value={item.title}
                        onChange={(e) =>
                          setQueuedLessons((prev) =>
                            prev.map((q) =>
                              q.tempId === item.tempId ? { ...q, title: e.target.value } : q,
                            ),
                          )
                        }
                        placeholder="01. Lesson Title"
                        className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`q-desc-${item.tempId}`}
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Lesson Description
                      </label>
                      <input
                        id={`q-desc-${item.tempId}`}
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          setQueuedLessons((prev) =>
                            prev.map((q) =>
                              q.tempId === item.tempId ? { ...q, description: e.target.value } : q,
                            ),
                          )
                        }
                        placeholder="Topics covered in this video"
                        className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`q-dur-${item.tempId}`}
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Seconds
                      </label>
                      <input
                        id={`q-dur-${item.tempId}`}
                        type="number"
                        min={10}
                        value={item.durationSeconds}
                        onChange={(e) =>
                          setQueuedLessons((prev) =>
                            prev.map((q) =>
                              q.tempId === item.tempId
                                ? { ...q, durationSeconds: Number(e.target.value) || 10 }
                                : q,
                            ),
                          )
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 font-mono text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.isFreePreview}
                      onChange={(e) =>
                        setQueuedLessons((prev) =>
                          prev.map((q) =>
                            q.tempId === item.tempId ? { ...q, isFreePreview: e.target.checked } : q,
                          ),
                        )
                      }
                      className="accent-[#7C3AED]"
                    />
                    Allow as Free Preview lesson
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>

        {uploadProgressLabel && (
          <div className="rounded-lg border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-4 py-2.5 text-xs font-medium text-[#38BDF8]">
            {uploadProgressLabel}
          </div>
        )}

        {/* Section 4: Save Draft vs Publish Buttons */}
        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            disabled={savingMode !== null}
            onClick={() => submitCourse(false)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 bg-[#060913] px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-white/40 hover:text-white disabled:opacity-60"
          >
            <EyeOff className="h-4 w-4 text-amber-300" />
            {savingMode === 'draft'
              ? 'Saving Draft...'
              : editingCourseId
                ? 'Save Changes as Draft'
                : 'Save as Draft'}
          </button>

          <button
            type="button"
            disabled={savingMode !== null}
            onClick={() => submitCourse(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {savingMode === 'publish'
              ? 'Publishing...'
              : editingCourseId
                ? 'Update & Publish'
                : 'Publish Course'}
          </button>
        </div>
      </form>

      {/* Catalog List with Filter & Quick Draft/Publish + Delete Confirmation */}
      <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-base font-bold text-white">
            Uploaded Courses ({filteredCourses.length})
          </h2>

          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#060913] p-1">
            {(
              [
                { id: 'all', label: `All (${courses.length})` },
                { id: 'published', label: `Published (${publishedCount})` },
                { id: 'draft', label: `Drafts (${draftCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No courses found in this status filter.
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {filteredCourses.map((c) => {
              const isPublished = Boolean(c.is_published ?? true);
              const isConfirmingDelete = confirmDeleteCourseId === c.id;
              return (
                <div
                  key={c.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={c.thumbnail_url}
                      alt={c.title}
                      referrerPolicy="no-referrer"
                      className="h-14 w-24 rounded-lg object-cover shrink-0 border border-white/10"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-white truncate">{c.title}</p>
                        <span className="text-slate-600">·</span>
                        <span
                          className={`text-xs font-semibold ${
                            isPublished ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          {isPublished ? 'Published' : 'Draft'}
                        </span>
                        {c.is_featured && (
                          <>
                            <span className="text-slate-600">·</span>
                            <span className="text-xs font-medium text-[#38BDF8]">Featured</span>
                          </>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {c.instructor_name} · {formatInr(c.price_inr)} · {c.lesson_count} lessons ·{' '}
                        {c.student_count ?? 0} students
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleCourseStatus(c)}
                      aria-label={
                        isPublished ? `Move course ${c.title} to draft` : `Publish course ${c.title}`
                      }
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-white/35"
                    >
                      {isPublished ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                          Move to Draft
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-emerald-400" />
                          Publish
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => startEditingCourse(c)}
                      aria-label={`Edit course ${c.title}`}
                      className="inline-flex min-h-[34px] items-center rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-white/30"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenCourseVideos(c.id)}
                      aria-label={`Manage videos for ${c.title}`}
                      className="inline-flex min-h-[34px] items-center rounded-lg border border-[#7C3AED]/40 bg-[#7C3AED]/15 px-3 py-1.5 text-xs font-semibold text-[#A855F7] hover:bg-[#7C3AED]/25"
                    >
                      Videos
                    </button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(c.id)}
                          aria-label={`Confirm delete course ${c.title}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCourseId(null)}
                          className="inline-flex min-h-[34px] items-center rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCourseId(c.id)}
                        aria-label={`Delete course ${c.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
