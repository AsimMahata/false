import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  Eye,
  PenTool,
  Columns,
  Smile,
  AlertCircle,
  Trash2,
  X,
} from 'lucide-react';
import { BBCodeToolbar } from './BBCodeToolbar';
import { BBCodeRenderer } from './BBCodeRenderer';
import { ConfirmModal } from '../ConfirmModal';
import {
  getUncommittedDraft,
  saveUncommittedDraft,
  deleteUncommittedDraft,
} from '../../utils/diaryDraftStorage';

export const MOODS = [
  {
    id: 'calm',
    label: 'Calm',
    dotColor: '#0284c7',
    paperTitleClass: 'text-sky-700',
    adaptiveTitleClass: 'text-sky-700 dark:text-sky-400',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  },
  {
    id: 'grateful',
    label: 'Grateful',
    dotColor: '#d97706',
    paperTitleClass: 'text-amber-700',
    adaptiveTitleClass: 'text-amber-700 dark:text-amber-400',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  {
    id: 'peaceful',
    label: 'Peaceful',
    dotColor: '#0d9488',
    paperTitleClass: 'text-teal-700',
    adaptiveTitleClass: 'text-teal-700 dark:text-teal-400',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800',
  },
  {
    id: 'reflective',
    label: 'Reflective',
    dotColor: '#4f46e5',
    paperTitleClass: 'text-indigo-700',
    adaptiveTitleClass: 'text-indigo-700 dark:text-indigo-400',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
  },
  {
    id: 'productive',
    label: 'Productive',
    dotColor: '#059669',
    paperTitleClass: 'text-emerald-700',
    adaptiveTitleClass: 'text-emerald-700 dark:text-emerald-400',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  {
    id: 'thoughtful',
    label: 'Thoughtful',
    dotColor: '#7c3aed',
    paperTitleClass: 'text-violet-700',
    adaptiveTitleClass: 'text-violet-700 dark:text-violet-400',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
  },
  {
    id: 'inspired',
    label: 'Inspired',
    dotColor: '#ea580c',
    paperTitleClass: 'text-orange-700',
    adaptiveTitleClass: 'text-orange-700 dark:text-orange-400',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  },
  {
    id: 'motivated',
    label: 'Motivated',
    dotColor: '#dc2626',
    paperTitleClass: 'text-red-700',
    adaptiveTitleClass: 'text-red-700 dark:text-red-400',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  },
  {
    id: 'tired',
    label: 'Tired',
    dotColor: '#be185d',
    paperTitleClass: 'text-pink-700',
    adaptiveTitleClass: 'text-pink-700 dark:text-pink-400',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800',
  },
];

export function getMoodStyle(moodLabel, diaryDesign = 'lined') {
  if (!moodLabel) return null;
  const normalized = moodLabel.replace(/^[^\w]+/, '').trim().toLowerCase();
  const found = MOODS.find(
    (m) => m.id === normalized || m.label.toLowerCase() === normalized
  );
  if (!found) return null;
  return {
    ...found,
    titleClass: diaryDesign === 'lined' ? found.paperTitleClass : found.adaptiveTitleClass,
  };
}

export function getDiaryPaperClasses(diaryDesign = 'lined', fontSizeClass = 'diary-handwriting-normal') {
  switch (diaryDesign) {
    case 'editorial':
      return `diary-theme-editorial ${fontSizeClass}`;
    case 'minimal':
      return `diary-theme-minimal ${fontSizeClass}`;
    case 'mono':
      return `diary-theme-mono ${fontSizeClass}`;
    case 'lined':
    default:
      return `diary-theme-lined diary-font-lined ${fontSizeClass}`;
  }
}

export function DiaryEntryForm({
  initialData = {},
  onCommit,
  onCancel,
  isSubmitting = false,
  date,
  fontSizeClass = 'diary-handwriting-normal',
  diaryDesign = 'lined',
  entryId = null,
  currentVersion = 'v1',
}) {
  const existingDraft = getUncommittedDraft(date);

  const [title, setTitle] = useState(
    existingDraft ? existingDraft.title : initialData.title || ''
  );
  const [mood, setMood] = useState(
    existingDraft ? existingDraft.mood ?? '' : initialData.mood ?? ''
  );
  const [body, setBody] = useState(
    existingDraft ? existingDraft.body : initialData.body || ''
  );

  const [activeTab, setActiveTab] = useState('split'); // 'write' | 'split' | 'preview'
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [error, setError] = useState(null);
  const [lastSavedTime, setLastSavedTime] = useState(
    existingDraft?.updatedAt || null
  );

  const textareaRef = useRef(null);
  const moodPickerRef = useRef(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    function handleOutside(e) {
      if (moodPickerRef.current && !moodPickerRef.current.contains(e.target)) {
        setShowMoodPicker(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Auto-resize textarea height to fit content smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.max(520, el.scrollHeight)}px`;
    }
  }, [body, activeTab]);

  // Real-time auto-save to localStorage on every change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const updated = saveUncommittedDraft(date, {
      entryId: entryId || existingDraft?.entryId || null,
      baseVersion: currentVersion || existingDraft?.baseVersion || null,
      title,
      mood,
      body,
    });

    if (updated?.updatedAt) {
      setLastSavedTime(updated.updatedAt);
    }
  }, [title, mood, body, date, entryId, currentVersion]);

  const getCommitButtonLabel = () => {
    if (isSubmitting) return 'Saving...';
    if (entryId) {
      const numMatch = currentVersion?.match(/^v(\d+)$/);
      const nextNum = numMatch ? parseInt(numMatch[1], 10) + 1 : 2;
      return `Save changes (v${nextNum})`;
    }
    return 'Save entry (v1)';
  };

  const handleCommitSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!body.trim()) {
      setError('Write something before saving.');
      return;
    }
    setError(null);
    try {
      await onCommit({
        title: title.trim(),
        mood: mood.trim(),
        body,
      });
      deleteUncommittedDraft(date);
    } catch (err) {
      setError(err.message || 'Failed to save diary entry');
    }
  };

  const handleDiscardDraft = () => {
    setShowDiscardConfirm(true);
  };

  const confirmDiscardDraft = () => {
    setShowDiscardConfirm(false);
    deleteUncommittedDraft(date);
    if (onCancel) {
      onCancel();
    } else {
      setTitle(initialData.title || '');
      setMood(initialData.mood || '');
      setBody(initialData.body || '');
    }
  };

  const formatSavedTime = (isoStr) => {
    if (!isoStr) return '';
    try {
      return new Date(isoStr).toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const paperClasses = getDiaryPaperClasses(diaryDesign, fontSizeClass);
  const paperPadding = diaryDesign === 'lined' ? 'p-6 pl-16' : 'p-6 sm:px-8';
  const moodStyle = getMoodStyle(mood, diaryDesign);

  return (
    <form onSubmit={handleCommitSubmit} className="space-y-2.5">
      {/* Compact Top Bar: Title + Optional Mood + Mode Switcher */}
      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <input
          type="text"
          placeholder="Entry title (optional)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={`flex-1 min-w-0 px-2.5 py-1 text-sm font-semibold bg-transparent placeholder-zinc-400 focus:outline-hidden transition-colors ${
            moodStyle ? moodStyle.adaptiveTitleClass : 'text-zinc-900 dark:text-zinc-100'
          }`}
        />

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          {/* Optional Mood Picker */}
          <div className="relative" ref={moodPickerRef}>
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => setShowMoodPicker((prev) => !prev)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer ${
                  moodStyle
                    ? moodStyle.badgeClass
                    : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
                title="Set mood (optional)"
              >
                {moodStyle ? (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: moodStyle.dotColor }}
                  />
                ) : (
                  <Smile className="w-3.5 h-3.5" />
                )}
                <span>{mood || 'Default mood'}</span>
              </button>
              {mood && (
                <button
                  type="button"
                  onClick={() => setMood('')}
                  className="ml-0.5 p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                  title="Reset to default"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {showMoodPicker && (
              <div className="absolute right-0 top-full mt-1 w-56 p-2 bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 z-30">
                <div className="flex items-center justify-between px-1 pb-1.5 mb-1.5 border-b border-zinc-100 dark:border-zinc-800">
                  <span className="text-[11px] font-medium text-zinc-500">Mood (optional)</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMood('');
                      setShowMoodPicker(false);
                    }}
                    className={`text-[11px] px-1.5 py-0.5 rounded cursor-pointer ${
                      !mood
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium'
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    Default
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MOODS.map((m) => {
                    const isSelected = mood === m.label;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setMood((prev) => (prev === m.label ? '' : m.label));
                          setShowMoodPicker(false);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs border transition-colors cursor-pointer ${
                          isSelected
                            ? `${m.badgeClass} font-semibold`
                            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: m.dotColor }}
                        />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-0.5 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-md">
            <button
              type="button"
              onClick={() => setActiveTab('write')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'write'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <PenTool className="w-3 h-3" />
              <span>Write</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('split')}
              className={`hidden md:flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'split'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Columns className="w-3 h-3" />
              <span>Split</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Preview</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Editor & Preview Workspace */}
      <div className="rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800">
        {activeTab !== 'preview' && (
          <BBCodeToolbar
            textareaRef={textareaRef}
            value={body}
            onChange={(newVal) => setBody(newVal)}
          />
        )}

        <div
          className={`grid ${
            activeTab === 'split'
              ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800'
              : 'grid-cols-1'
          }`}
        >
          {/* Textarea Editor */}
          {activeTab !== 'preview' && (
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Start writing..."
                className={`w-full min-h-[520px] ${paperPadding} ${paperClasses} placeholder-zinc-400/70 focus:outline-hidden resize-none block`}
                style={{
                  lineHeight: diaryDesign === 'lined' ? '32px' : undefined,
                }}
              />
            </div>
          )}

          {/* Live Preview Panel */}
          {(activeTab === 'preview' || activeTab === 'split') && (
            <div className={`min-h-[520px] ${paperPadding} ${paperClasses} relative overflow-y-auto`}>
              {(title || mood) && (
                <div className="mb-4 pb-2 border-b border-zinc-200/70 dark:border-zinc-700/60 flex items-center justify-between gap-2">
                  {title ? (
                    <h3 className={`text-xl font-semibold tracking-tight transition-colors ${moodStyle ? moodStyle.titleClass : ''}`}>
                      {title}
                    </h3>
                  ) : (
                    <span />
                  )}
                  {mood && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border ${
                        moodStyle ? moodStyle.badgeClass : 'bg-zinc-200/60 dark:bg-zinc-800/80 border-transparent'
                      }`}
                    >
                      {moodStyle && (
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: moodStyle.dotColor }}
                        />
                      )}
                      {mood}
                    </span>
                  )}
                </div>
              )}

              <BBCodeRenderer text={body} />
            </div>
          )}
        </div>
      </div>

      {/* Compact Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span>
            Saved locally{lastSavedTime ? ` at ${formatSavedTime(lastSavedTime)}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDiscardDraft}
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Discard</span>
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-3 py-1.5 rounded-md text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              Keep as draft
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !body.trim()}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>{getCommitButtonLabel()}</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={showDiscardConfirm}
        title="Discard local draft"
        message={`Discard local draft for ${date}? This reverts to the saved entry.`}
        confirmText="Discard draft"
        confirmVariant="danger"
        onConfirm={confirmDiscardDraft}
        onCancel={() => setShowDiscardConfirm(false)}
      />
    </form>
  );
}

export default DiaryEntryForm;
