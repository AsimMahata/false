import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Plus } from 'lucide-react';
import { getCounterIcon } from './counterIcons';
import { DEFAULT_COUNTER_COLOR, hexToRgba } from './counterColors';

export function CounterIncrementModal({
  isOpen,
  counter,
  selectedDate,
  onConfirm,
  onCancel,
  isSubmitting = false,
}) {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNote('');
    }
  }, [isOpen, counter?.counter_id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen || !counter) return null;

  const IconComp = getCounterIcon(counter.icon);
  const color = counter.color || DEFAULT_COUNTER_COLOR;
  const currentDayCount = counter.day_count ?? 0;
  const nextDayCount = currentDayCount + 1;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(note.trim());
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-2xs"
      onClick={() => !isSubmitting && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="counter-increment-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-zinc-900 rounded-lg max-w-sm w-full p-5 shadow-2xl border border-zinc-200 dark:border-zinc-800 transition-colors"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: hexToRgba(color, 0.14),
                borderColor: hexToRgba(color, 0.35),
                color,
              }}
            >
              <IconComp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="counter-increment-modal-title"
                className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-tight truncate"
              >
                Confirm Increment
              </h3>
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300 truncate mt-0.5">
                {counter.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Count Transition Preview */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Date
              </div>
              <div className="text-xs font-mono font-medium text-zinc-800 dark:text-zinc-200 tabular-nums mt-0.5">
                {selectedDate}
              </div>
            </div>

            <div className="flex items-center gap-2 tabular-nums">
              <span className="text-lg font-semibold text-zinc-500 dark:text-zinc-400">
                {currentDayCount}
              </span>
              <ArrowRight className="w-4 h-4 text-zinc-400" />
              <span
                className="text-xl font-bold px-2 py-0.5 rounded-md border"
                style={{
                  color,
                  backgroundColor: hexToRgba(color, 0.12),
                  borderColor: hexToRgba(color, 0.3),
                }}
              >
                {nextDayCount}
              </span>
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="increment-note-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Note <span className="text-zinc-400 font-normal">(optional)</span>
            </label>
            <input
              id="increment-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              placeholder="e.g., Breakfast, Lunch, 500ml"
              autoFocus
              className="w-full px-3 py-2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold text-white shadow-xs transition-opacity cursor-pointer hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: color }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Saving...' : 'Confirm (+1)'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
