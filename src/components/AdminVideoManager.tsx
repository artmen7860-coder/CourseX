import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import {
  deriveLessonTitleFromFilename,
  formatDuration,
  moveIdInOrder,
} from '../lib/courseRules';
import type { CourseSummary, LessonItem } from '../types/coursex';

interface QueuedBatchVideo {
  tempId: string;
  file: File;
  title: string;
  description: string;
  durationSeconds: number;
  isFreePreview: boolean;
}

interface AdminVideoManagerProps {
  courses: CourseSummary[];
  selectedCourseId: number;
  onSelectCourseId: (courseId: number) => void;
  lessons: LessonItem[];
  onRefreshLessons: (courseId: number) => Promise<void>;
  onReloadAdminData: () => Promise<void>;
  onFeedback: (fb: { type: 'ok' | 'err'; text: string } | null) => void;
}

function detectDurationSeconds(file: File): Promise<number> {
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

export function AdminVideoManager({
  courses,
  selectedCourseId,
  onSelectCourseId,
  lessons,
  onRefreshLessons,
  onReloadAdminData,
  onFeedback,
}: AdminVideoManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [batchQueue, setBatchQueue] = useState<QueuedBatchVideo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');

  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const [lessonEditForm, setLessonEditForm] = useState({
    title: '',
    description: '',
    durationSeconds: '180',
    isFreePreview: false,
  });
  const [replacementVideo, setReplacementVideo] = useState<File | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const handleSelectBatchFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const startIdx = lessons.length + batchQueue.length + 1;

    const added: QueuedBatchVideo[] = files.map((file, idx) => ({
      tempId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      title: deriveLessonTitleFromFilename(file.name, startIdx + idx),
      description: '',
      durationSeconds: 180,
      isFreePreview: false,
    }));

    setBatchQueue((prev) => [...prev, ...added]);
    if (fileInputRef.current) fileInputRef.current.value = '';

    added.forEach(async (item) => {
      const secs = await detectDurationSeconds(item.file);
      setBatchQueue((prev) =>
        prev.map((b) => (b.tempId === item.tempId ? { ...b, durationSeconds: secs } : b)),
      );
    });
  };

  const moveBatchItem = (idx: number, dir: 'up' | 'down') => {
    const nextIdx = dir === 'up' ? idx - 1 : idx + 1;
    setBatchQueue((prev) => {
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleUploadBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || batchQueue.length === 0) {
      onFeedback({ type: 'err', text: 'Select a target course and at least one video file.' });
      return;
    }
    if (batchQueue.some((b) => !b.title.trim())) {
      onFeedback({ type: 'err', text: 'Every queued video needs a lesson title.' });
      return;
    }

    setUploading(true);
    onFeedback(null);
    try {
      const startSort = lessons.length;
      for (let i = 0; i < batchQueue.length; i++) {
        const item = batchQueue[i];
        setUploadStatus(`Uploading lesson ${i + 1} of ${batchQueue.length}: ${item.title}...`);
        const fd = new FormData();
        fd.append('title', item.title.trim());
        fd.append('description', item.description.trim());
        fd.append('durationSeconds', String(Math.max(10, Math.round(item.durationSeconds || 180))));
        fd.append('sortOrder', String(startSort + i + 1));
        fd.append('isFreePreview', String(item.isFreePreview));
        fd.append('video', item.file);

        await apiRequest(`/api/admin/courses/${selectedCourseId}/lessons`, {
          method: 'POST',
          body: fd,
        });
      }
      setBatchQueue([]);
      setUploadStatus('');
      await onRefreshLessons(selectedCourseId);
      await onReloadAdminData();
      onFeedback({
        type: 'ok',
        text: `${batchQueue.length} protected video lesson${batchQueue.length > 1 ? 's' : ''} uploaded.`,
      });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Video upload failed.',
      });
    } finally {
      setUploading(false);
      setUploadStatus('');
    }
  };

  const handleReorderLesson = async (lessonId: number, direction: 'up' | 'down') => {
    const currentIds = lessons.map((l) => l.id);
    const nextIds = moveIdInOrder(currentIds, lessonId, direction);
    if (nextIds.every((id, idx) => id === currentIds[idx])) return;

    try {
      await apiRequest(`/api/admin/courses/${selectedCourseId}/lessons/reorder`, {
        method: 'PUT',
        body: JSON.stringify({ orderedLessonIds: nextIds }),
      });
      await onRefreshLessons(selectedCourseId);
      onFeedback({ type: 'ok', text: 'Lesson order saved.' });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update lesson order.',
      });
    }
  };

  const handleSaveEdit = async (lessonId: number) => {
    if (!lessonEditForm.title.trim()) {
      onFeedback({ type: 'err', text: 'Lesson title is required.' });
      return;
    }
    setSavingEdit(true);
    try {
      const fd = new FormData();
      fd.append('title', lessonEditForm.title.trim());
      fd.append('description', lessonEditForm.description.trim());
      fd.append('durationSeconds', lessonEditForm.durationSeconds || '180');
      fd.append('isFreePreview', String(lessonEditForm.isFreePreview));
      if (replacementVideo) fd.append('video', replacementVideo);

      await apiRequest(`/api/admin/lessons/${lessonId}`, { method: 'PUT', body: fd });
      setEditingLessonId(null);
      setReplacementVideo(null);
      await onRefreshLessons(selectedCourseId);
      await onReloadAdminData();
      onFeedback({ type: 'ok', text: 'Lesson updated.' });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update lesson.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteLesson = async (lessonId: number) => {
    try {
      await apiRequest(`/api/admin/lessons/${lessonId}`, { method: 'DELETE' });
      await onRefreshLessons(selectedCourseId);
      await onReloadAdminData();
      onFeedback({ type: 'ok', text: 'Lesson deleted.' });
    } catch (err) {
      onFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete lesson.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Manage Video Lessons</h1>
        <p className="mt-1 text-sm text-slate-400">
          Upload multiple protected video lessons, edit titles and notes, and arrange playback order.
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-5">
        <div>
          <label htmlFor="v-course-select" className="block text-xs font-medium text-slate-300 mb-1.5">
            Select Target Course
          </label>
          <select
            id="v-course-select"
            value={selectedCourseId}
            onChange={(e) => onSelectCourseId(Number(e.target.value))}
            className="w-full rounded-lg border border-white/15 bg-[#060913] px-3.5 py-2.5 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.is_published ? 'Published' : 'Draft'} · {c.lesson_count} lessons)
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleUploadBatch} className="space-y-4 border-t border-white/10 pt-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Batch Upload Video Lessons
              </h2>
              <p className="text-xs text-slate-400">
                Select one or more MP4, WEBM, or MOV files (max 250MB each).
              </p>
            </div>
            <label
              htmlFor="v-file-batch"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 self-start rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 py-2 text-xs font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/20"
            >
              <Upload className="h-4 w-4" />
              Choose Video Files
              <input
                ref={fileInputRef}
                id="v-file-batch"
                type="file"
                multiple
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(e) => handleSelectBatchFiles(e.target.files)}
                className="sr-only"
              />
            </label>
          </div>

          {batchQueue.length > 0 && (
            <div className="space-y-3">
              {batchQueue.map((item, idx) => (
                <div
                  key={item.tempId}
                  className="rounded-lg border border-white/15 bg-[#060913] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#A855F7]">
                      Queued #{lessons.length + idx + 1} · {item.file.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0 || uploading}
                        onClick={() => moveBatchItem(idx, 'up')}
                        aria-label={`Move queued video ${idx + 1} up`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/15 text-slate-300 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === batchQueue.length - 1 || uploading}
                        onClick={() => moveBatchItem(idx, 'down')}
                        aria-label={`Move queued video ${idx + 1} down`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/15 text-slate-300 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() =>
                          setBatchQueue((prev) => prev.filter((b) => b.tempId !== item.tempId))
                        }
                        aria-label={`Remove queued video ${item.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-rose-500/30 text-rose-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`vb-title-${item.tempId}`}
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Lesson Title
                      </label>
                      <input
                        id={`vb-title-${item.tempId}`}
                        type="text"
                        required
                        value={item.title}
                        onChange={(e) =>
                          setBatchQueue((prev) =>
                            prev.map((b) =>
                              b.tempId === item.tempId ? { ...b, title: e.target.value } : b,
                            ),
                          )
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`vb-desc-${item.tempId}`}
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Lesson Description
                      </label>
                      <input
                        id={`vb-desc-${item.tempId}`}
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          setBatchQueue((prev) =>
                            prev.map((b) =>
                              b.tempId === item.tempId ? { ...b, description: e.target.value } : b,
                            ),
                          )
                        }
                        placeholder="Summary of concepts in this video"
                        className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`vb-dur-${item.tempId}`}
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Duration (s)
                      </label>
                      <input
                        id={`vb-dur-${item.tempId}`}
                        type="number"
                        min={10}
                        value={item.durationSeconds}
                        onChange={(e) =>
                          setBatchQueue((prev) =>
                            prev.map((b) =>
                              b.tempId === item.tempId
                                ? { ...b, durationSeconds: Number(e.target.value) || 10 }
                                : b,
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
                        setBatchQueue((prev) =>
                          prev.map((b) =>
                            b.tempId === item.tempId ? { ...b, isFreePreview: e.target.checked } : b,
                          ),
                        )
                      }
                      className="accent-[#7C3AED]"
                    />
                    Free Preview Lesson
                  </label>
                </div>
              ))}
            </div>
          )}

          {uploadStatus && (
            <p className="text-xs font-medium text-[#38BDF8]">{uploadStatus}</p>
          )}

          <button
            type="submit"
            disabled={uploading || batchQueue.length === 0}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#7C3AED] px-5 py-2 text-sm font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {uploading
              ? 'Uploading Videos...'
              : batchQueue.length > 1
                ? `Upload ${batchQueue.length} Video Lessons`
                : 'Upload Video Lesson'}
          </button>
        </form>
      </div>

      {/* Course Lessons List with Reorder + Edit + Delete */}
      <div className="rounded-xl border border-white/10 bg-[#0B1120] p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">
            Course Lessons ({lessons.length})
          </h2>
          <span className="text-xs text-slate-400">Move Up / Down to arrange playlist order</span>
        </div>

        {lessons.length === 0 ? (
          <p className="text-sm text-slate-400">No video lessons uploaded for this course yet.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {lessons.map((l, idx) => {
              const isEditingThis = editingLessonId === l.id;
              return (
                <li key={l.id} className="py-3.5 space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        <span className="mr-2 font-mono text-xs text-[#38BDF8]">#{idx + 1}</span>
                        {l.title}
                      </p>
                      {l.description && (
                        <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{l.description}</p>
                      )}
                      <p className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums">
                        Order #{l.sort_order} · {formatDuration(l.duration_seconds)} · {l.video_filename}
                        {l.is_free_preview ? ' · Free Preview' : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorderLesson(l.id, 'up')}
                        aria-label={`Move up lesson ${l.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:border-white/35 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === lessons.length - 1}
                        onClick={() => handleReorderLesson(l.id, 'down')}
                        aria-label={`Move down lesson ${l.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:border-white/35 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditingThis) {
                            setEditingLessonId(null);
                            setReplacementVideo(null);
                          } else {
                            setEditingLessonId(l.id);
                            setLessonEditForm({
                              title: l.title,
                              description: l.description || '',
                              durationSeconds: String(l.duration_seconds || 180),
                              isFreePreview: Boolean(l.is_free_preview),
                            });
                            setReplacementVideo(null);
                          }
                        }}
                        aria-label={`Edit lesson ${l.title}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 px-2.5 text-xs font-semibold text-slate-200 hover:border-white/35"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLesson(l.id)}
                        aria-label={`Delete lesson ${l.title}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isEditingThis && (
                    <div className="rounded-lg border border-white/10 bg-[#060913] p-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`vm-edit-title-${l.id}`}
                          className="block text-[11px] font-medium text-slate-300 mb-1"
                        >
                          Lesson Title
                        </label>
                        <input
                          id={`vm-edit-title-${l.id}`}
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
                          htmlFor={`vm-edit-dur-${l.id}`}
                          className="block text-[11px] font-medium text-slate-300 mb-1"
                        >
                          Duration (Seconds)
                        </label>
                        <input
                          id={`vm-edit-dur-${l.id}`}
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
                          htmlFor={`vm-edit-desc-${l.id}`}
                          className="block text-[11px] font-medium text-slate-300 mb-1"
                        >
                          Lesson Description
                        </label>
                        <input
                          id={`vm-edit-desc-${l.id}`}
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
                          htmlFor={`vm-edit-file-${l.id}`}
                          className="block text-[11px] font-medium text-slate-300 mb-1"
                        >
                          Replace Video File (Optional)
                        </label>
                        <input
                          id={`vm-edit-file-${l.id}`}
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          onChange={(e) => setReplacementVideo(e.target.files?.[0] || null)}
                          className="w-full rounded-lg border border-white/15 bg-[#0B1120] px-2.5 py-1.5 text-[11px] text-slate-300"
                        />
                      </div>
                      <div className="flex items-end justify-between gap-3">
                        <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={lessonEditForm.isFreePreview}
                            onChange={(e) =>
                              setLessonEditForm((p) => ({ ...p, isFreePreview: e.target.checked }))
                            }
                            className="accent-[#7C3AED]"
                          />
                          Free Preview
                        </label>
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => handleSaveEdit(l.id)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {savingEdit ? 'Saving...' : 'Save Lesson'}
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
    </div>
  );
}
