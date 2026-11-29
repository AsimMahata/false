import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash2,
  History,
  Lock,
  Unlock,
  BookOpen,
  PenTool,
  Type,
  AlertCircle,
  UploadCloud,
  Palette,
  FileEdit,
} from 'lucide-react';
import { BBCodeRenderer } from './BBCodeRenderer';
import { DiaryEntryForm, getDiaryPaperClasses, getMoodStyle } from './DiaryEntryForm';
import { DiaryVersionHistoryModal } from './DiaryVersionHistoryModal';
import { UncommittedDraftsModal } from './UncommittedDraftsModal';
import { ConfirmModal } from '../ConfirmModal';
import {
  fetchDiaryEntry,
  createDiaryEntry,
  updateDiaryEntry,
  deleteDiaryEntry,
} from '../../api';
import { encryptStatement, decryptStatement } from '../../crypto/statementCrypto';
import {
  useUncommittedDrafts,
  deleteUncommittedDraft,
  clearAllUncommittedDrafts,
} from '../../utils/diaryDraftStorage';

const FONT_SIZE_STORAGE_KEY = 'false_diary_font_size';
const DIARY_DESIGN_STORAGE_KEY = 'false_diary_design';

const DIARY_DESIGNS = [
  { id: 'lined', label: 'Lined Paper', desc: 'Ruled notebook with margin' },
  { id: 'editorial', label: 'Editorial Serif', desc: 'Warm paper & serif type' },
  { id: 'minimal', label: 'Swiss Clean', desc: 'Crisp minimal sans-serif' },
  { id: 'mono', label: 'Typewriter', desc: 'Monospace journal' },
];

export const formatDateFriendly = (dateStr) => {
  if (!dateStr) return '';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

export function DiaryView({
  selectedDate,
  setSelectedDate,
  masterPassword,
  isUnlocked,
  onPromptUnlock,
  onDeleteConfirm,
}) {
  const [viewMode, setViewMode] = useState('read');

  const [fontSize, setFontSize] = useState(() => {
    try {
      return localStorage.getItem(FONT_SIZE_STORAGE_KEY) || 'normal';
    } catch {
      return 'normal';
    }
  });

  const [diaryDesign, setDiaryDesign] = useState(() => {
    try {
      return localStorage.getItem(DIARY_DESIGN_STORAGE_KEY) || 'lined';
    } catch {
      return 'lined';
    }
  });

  const [showDesignMenu, setShowDesignMenu] = useState(false);
  const designMenuRef = useRef(null);

  const [entry, setEntry] = useState(null);
  const [decryptedData, setDecryptedData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showUncommittedModal, setShowUncommittedModal] = useState(false);
  const [localConfirm, setLocalConfirm] = useState(null);

  const { draftList, count: uncommittedCount, getDraft } = useUncommittedDrafts();
  const currentDraft = getDraft(selectedDate);

  useEffect(() => {
    function handleOutside(e) {
      if (designMenuRef.current && !designMenuRef.current.contains(e.target)) {
        setShowDesignMenu(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSetFontSize = (sz) => {
    setFontSize(sz);
    try {
      localStorage.setItem(FONT_SIZE_STORAGE_KEY, sz);
    } catch {}
  };

  const handleSetDiaryDesign = (designId) => {
    setDiaryDesign(designId);
    setShowDesignMenu(false);
    try {
      localStorage.setItem(DIARY_DESIGN_STORAGE_KEY, designId);
    } catch {}
  };

  const getFontSizeClass = () => {
    if (fontSize === 'xl') return 'diary-handwriting-xl';
    if (fontSize === 'large') return 'diary-handwriting-large';
    return 'diary-handwriting-normal';
  };

  const handlePrevDay = () => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - 1);
    setSelectedDate(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    );
  };

  const handleNextDay = () => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + 1);
    setSelectedDate(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    );
  };

  const handleToday = () => {
    const dt = new Date();
    setSelectedDate(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    );
  };

  const isToday = () => {
    const dt = new Date();
    return (
      selectedDate ===
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    );
  };

  const decryptEntryContent = useCallback(async (contentEnvelope, password) => {
    if (!contentEnvelope || !password) return null;
    try {
      const plaintext = await decryptStatement(contentEnvelope, password);
      try {
        const parsed = JSON.parse(plaintext);
        return {
          title: parsed.title || '',
          mood: parsed.mood || '',
          body: parsed.body || '',
        };
      } catch {
        return {
          title: '',
          mood: '',
          body: plaintext,
        };
      }
    } catch (err) {
      return {
        title: '',
        mood: '',
        body: `[Decryption Error: ${err.message}]`,
        error: true,
      };
    }
  }, []);

  const loadEntry = useCallback(
    async (date, pwd) => {
      try {
        setIsLoading(true);
        setApiError(null);
        setDecryptedData(null);

        const data = await fetchDiaryEntry(date);
        setEntry(data);

        if (data && data.content && pwd) {
          const dec = await decryptEntryContent(data.content, pwd);
          setDecryptedData(dec);
        }
      } catch (err) {
        setApiError(err.message);
      } finally {
        setIsLoading(false);
      }
    },
    [decryptEntryContent]
  );

  useEffect(() => {
    loadEntry(selectedDate, masterPassword);
  }, [selectedDate, masterPassword, loadEntry]);

  useEffect(() => {
    setViewMode('read');
  }, [selectedDate]);

  const handleCommitEntry = async (formData) => {
    if (!masterPassword || !isUnlocked) {
      setApiError('Unlock with your master password before saving.');
      if (onPromptUnlock) onPromptUnlock();
      return;
    }

    try {
      setIsSubmitting(true);
      setApiError(null);

      const rawPayload = JSON.stringify({
        title: formData.title,
        mood: formData.mood || '',
        body: formData.body,
      });

      const envelope = await encryptStatement(rawPayload, masterPassword);

      let saved;
      if (entry && entry.entry_id) {
        saved = await updateDiaryEntry(entry.entry_id, envelope);
      } else {
        saved = await createDiaryEntry(selectedDate, envelope);
      }

      deleteUncommittedDraft(selectedDate);

      setEntry(saved);
      setDecryptedData({
        title: formData.title,
        mood: formData.mood || '',
        body: formData.body,
      });
      setViewMode('read');
    } catch (err) {
      setApiError(err.message);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommitDraftFromModal = async (draft) => {
    if (!masterPassword || !isUnlocked) {
      if (onPromptUnlock) onPromptUnlock();
      throw new Error('Unlock with your master password first.');
    }

    const rawPayload = JSON.stringify({
      title: draft.title,
      mood: draft.mood || '',
      body: draft.body,
    });

    const envelope = await encryptStatement(rawPayload, masterPassword);

    if (draft.entryId) {
      await updateDiaryEntry(draft.entryId, envelope);
    } else {
      await createDiaryEntry(draft.date, envelope);
    }

    deleteUncommittedDraft(draft.date);

    if (draft.date === selectedDate) {
      await loadEntry(selectedDate, masterPassword);
    }
  };

  const handleDeleteEntry = () => {
    if (!entry) return;

    const action = async () => {
      try {
        await deleteDiaryEntry(entry.entry_id);
        deleteUncommittedDraft(selectedDate);
        setEntry(null);
        setDecryptedData(null);
        setViewMode('read');
      } catch (err) {
        setApiError(err.message);
      }
    };

    if (onDeleteConfirm) {
      onDeleteConfirm({
        title: 'Delete Diary Entry',
        message: `Delete the diary entry for ${formatDateFriendly(selectedDate)}?`,
        confirmText: 'Delete entry',
        confirmVariant: 'danger',
        onConfirm: action,
      });
    } else {
      setLocalConfirm({
        title: 'Delete Diary Entry',
        message: `Delete the diary entry for ${formatDateFriendly(selectedDate)}?`,
        confirmText: 'Delete entry',
        confirmVariant: 'danger',
        onConfirm: () => {
          setLocalConfirm(null);
          action();
        },
      });
    }
  };

  const activeDisplayData = currentDraft
    ? {
        title: currentDraft.title,
        mood: currentDraft.mood,
        body: currentDraft.body,
        isDraft: true,
      }
    : decryptedData;

  const paperClasses = getDiaryPaperClasses(diaryDesign, getFontSizeClass());
  const paperPadding = diaryDesign === 'lined' ? 'p-6 sm:p-8 pl-16 sm:pl-20' : 'p-6 sm:p-10';
  const readMoodStyle = getMoodStyle(activeDisplayData?.mood, diaryDesign);

  return (
    <div className="space-y-3">
      {/* Compact Diary Toolbar */}
      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {formatDateFriendly(selectedDate)}
          </h2>
          {isToday() && (
            <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900">
              Today
            </span>
          )}
          {entry && !isLoading && (
            <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              {entry.current_version || 'v1'}
            </span>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Subtle Uncommitted Drafts Ping Icon */}
          <button
            type="button"
            onClick={() => setShowUncommittedModal(true)}
            className="relative p-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title={
              uncommittedCount > 0
                ? `${uncommittedCount} uncommitted local draft(s) — click to manage`
                : 'No uncommitted drafts'
            }
          >
            <FileEdit className="w-3.5 h-3.5" />
            {uncommittedCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
              </span>
            )}
          </button>

          {/* Date Navigation */}
          <div className="flex items-center gap-0.5 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-md">
            <button
              type="button"
              onClick={handlePrevDay}
              className="p-1 rounded hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
              title="Previous day"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {!isToday() && (
              <button
                type="button"
                onClick={handleToday}
                className="px-2 py-0.5 text-xs font-medium rounded hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
              >
                Today
              </button>
            )}
            <button
              type="button"
              onClick={handleNextDay}
              className="p-1 rounded hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
              title="Next day"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="px-1.5 py-0.5 text-xs rounded bg-transparent text-zinc-700 dark:text-zinc-300 cursor-pointer focus:outline-hidden"
            />
          </div>

          {/* Diary Design Switcher */}
          <div className="relative" ref={designMenuRef}>
            <button
              type="button"
              onClick={() => setShowDesignMenu((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Change diary paper design"
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {DIARY_DESIGNS.find((d) => d.id === diaryDesign)?.label || 'Design'}
              </span>
            </button>

            {showDesignMenu && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1 z-30">
                {DIARY_DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleSetDiaryDesign(d.id)}
                    className={`w-full text-left px-3 py-1.5 text-xs transition-colors cursor-pointer flex flex-col ${
                      diaryDesign === d.id
                        ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold'
                        : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    <span>{d.label}</span>
                    <span className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
                      {d.desc}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Font Size Selector */}
          <div className="flex items-center gap-0.5 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-md text-xs font-medium">
            <span className="px-1 text-zinc-400" title="Font size">
              <Type className="w-3 h-3" />
            </span>
            {[
              { id: 'normal', label: 'A' },
              { id: 'large', label: 'A+' },
              { id: 'xl', label: 'A++' },
            ].map((sz) => (
              <button
                key={sz.id}
                type="button"
                onClick={() => handleSetFontSize(sz.id)}
                className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                  fontSize === sz.id
                    ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {sz.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {apiError && (
        <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Main Journal Area */}
      {!isUnlocked ? (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <Lock className="w-5 h-5" />
          </div>
          <div className="max-w-sm mx-auto space-y-1">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Journal is locked
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Unlock with your master password to read and save entries.
            </p>
          </div>
          <button
            type="button"
            onClick={onPromptUnlock}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 cursor-pointer"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Unlock</span>
          </button>
        </div>
      ) : isLoading ? (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-12 text-center text-xs text-zinc-400 bg-white dark:bg-zinc-900 min-h-[480px] flex items-center justify-center">
          Loading entry...
        </div>
      ) : viewMode === 'write' ? (
        <DiaryEntryForm
          initialData={currentDraft || decryptedData || {}}
          onCommit={handleCommitEntry}
          onCancel={() => setViewMode('read')}
          isSubmitting={isSubmitting}
          date={selectedDate}
          fontSizeClass={getFontSizeClass()}
          diaryDesign={diaryDesign}
          entryId={entry?.entry_id || currentDraft?.entryId || null}
          currentVersion={entry?.current_version || currentDraft?.baseVersion || 'v1'}
        />
      ) : (
        <div className="space-y-2.5">
          {/* Read Mode Action Bar */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              {activeDisplayData?.mood && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium border ${
                    readMoodStyle
                      ? readMoodStyle.badgeClass
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  {readMoodStyle && (
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: readMoodStyle.dotColor }}
                    />
                  )}
                  {activeDisplayData.mood}
                </span>
              )}
              {activeDisplayData?.isDraft && (
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Local draft
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {currentDraft && (
                <button
                  type="button"
                  onClick={() => handleCommitEntry(currentDraft)}
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Saving...' : 'Save draft'}</span>
                </button>
              )}

              {entry && (
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>History ({entry.versions?.length || 1})</span>
                </button>
              )}

              {entry || currentDraft ? (
                <>
                  <button
                    type="button"
                    onClick={() => setViewMode('write')}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 text-xs font-semibold transition-opacity cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{currentDraft ? 'Edit draft' : 'Edit'}</span>
                  </button>

                  {entry && (
                    <button
                      type="button"
                      onClick={handleDeleteEntry}
                      className="p-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Delete entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setViewMode('write')}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 text-xs font-semibold transition-opacity cursor-pointer"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Write entry</span>
                </button>
              )}
            </div>
          </div>

          {/* Diary Page Surface */}
          <div
            className={`rounded-lg border border-zinc-200 dark:border-zinc-800 ${paperClasses} min-h-[540px] ${paperPadding} relative overflow-hidden transition-colors`}
          >
            {activeDisplayData ? (
              <div className="space-y-4">
                {activeDisplayData.title && (
                  <div className="border-b border-zinc-200/70 dark:border-zinc-700/60 pb-2">
                    <h1
                      className={`text-2xl font-semibold tracking-tight transition-colors ${
                        readMoodStyle ? readMoodStyle.titleClass : ''
                      }`}
                    >
                      {activeDisplayData.title}
                    </h1>
                  </div>
                )}

                <BBCodeRenderer text={activeDisplayData.body} />
              </div>
            ) : (
              <div className="py-24 text-center space-y-3">
                <div className="w-10 h-10 mx-auto rounded-lg bg-zinc-200/50 dark:bg-zinc-800/60 flex items-center justify-center opacity-70">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold">No entry for this day</h3>
                  <p className="text-xs opacity-70 max-w-xs mx-auto font-sans">
                    Start writing to create an encrypted entry for {formatDateFriendly(selectedDate)}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewMode('write')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 cursor-pointer font-sans"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Write entry</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showHistoryModal && entry && (
        <DiaryVersionHistoryModal
          entryId={entry.entry_id}
          masterPassword={masterPassword}
          onClose={() => setShowHistoryModal(false)}
          fontSizeClass={getFontSizeClass()}
        />
      )}

      <UncommittedDraftsModal
        isOpen={showUncommittedModal}
        onClose={() => setShowUncommittedModal(false)}
        draftList={draftList}
        onSelectDate={(dt) => setSelectedDate(dt)}
        onCommitDraft={handleCommitDraftFromModal}
        onDiscardDraft={(dt) => deleteUncommittedDraft(dt)}
        onDiscardAll={() => clearAllUncommittedDrafts()}
        isUnlocked={isUnlocked}
        onPromptUnlock={onPromptUnlock}
      />

      {localConfirm && (
        <ConfirmModal
          isOpen={Boolean(localConfirm)}
          title={localConfirm.title}
          message={localConfirm.message}
          confirmText={localConfirm.confirmText}
          confirmVariant={localConfirm.confirmVariant}
          onConfirm={localConfirm.onConfirm}
          onCancel={() => setLocalConfirm(null)}
        />
      )}
    </div>
  );
}

export default DiaryView;
