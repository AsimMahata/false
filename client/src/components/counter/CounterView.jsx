import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, X, Hash, BarChart2, Layers } from 'lucide-react';
import { DateNavigation } from '../DateNavigation';
import { ConfirmModal } from '../ConfirmModal';
import { CounterCard } from './CounterCard';
import { CounterFormModal } from './CounterFormModal';
import { CounterIncrementModal } from './CounterIncrementModal';
import { CounterAnalyticsModal } from './CounterAnalyticsModal';
import { CounterSummaryPanel } from './CounterSummaryPanel';
import {
  fetchCounters,
  createCounter,
  updateCounter,
  deleteCounter,
  incrementCounter,
} from '../../api';

export function CounterView({ selectedDate, setSelectedDate }) {
  const [subTab, setSubTab] = useState('daily'); // 'daily' | 'summary'
  const [counters, setCounters] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summaryRefreshKey, setSummaryRefreshKey] = useState(0);

  // Modals state
  const [formModalState, setFormModalState] = useState({ open: false, counter: null });
  const [isFormSubmitting, setIsFormSubmitting] = useState(false);

  const [incrementTarget, setIncrementTarget] = useState(null);
  const [isIncrementSubmitting, setIsIncrementSubmitting] = useState(false);

  const [analyticsTarget, setAnalyticsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCounters = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchCounters(selectedDate, '');
      setCounters(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadCounters();
  }, [loadCounters]);

  const filteredCounters = searchQuery.trim()
    ? counters.filter((c) => {
        const needle = searchQuery.trim().toLowerCase();
        return (
          c.name.toLowerCase().includes(needle) ||
          (c.description && c.description.toLowerCase().includes(needle))
        );
      })
    : counters;

  const handleSaveCounter = async (payload) => {
    try {
      setIsFormSubmitting(true);
      setError(null);
      if (formModalState.counter) {
        const updated = await updateCounter(formModalState.counter.counter_id, payload);
        setCounters((prev) =>
          prev.map((c) =>
            c.counter_id === updated.counter_id ? { ...c, ...updated } : c
          )
        );
      } else {
        const created = await createCounter({ ...payload, date: selectedDate });
        setCounters((prev) => [...prev, created]);
      }
      setFormModalState({ open: false, counter: null });
      setSummaryRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsFormSubmitting(false);
    }
  };

  const handleConfirmIncrement = async (note) => {
    if (!incrementTarget) return;
    try {
      setIsIncrementSubmitting(true);
      setError(null);
      const res = await incrementCounter(incrementTarget.counter_id, {
        date: selectedDate,
        delta: 1,
        note,
      });

      setCounters((prev) =>
        prev.map((c) => {
          if (c.counter_id !== incrementTarget.counter_id) return c;
          return {
            ...c,
            day_count: res.day_count,
            total_count: res.total_count,
            last_incremented_at: res.event?.timestamp || new Date().toISOString(),
            day_events: res.event ? [res.event, ...(c.day_events || [])] : c.day_events,
          };
        })
      );
      setIncrementTarget(null);
      setSummaryRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsIncrementSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.counter_id;
    setDeleteTarget(null);
    try {
      setError(null);
      await deleteCounter(targetId);
      setCounters((prev) => prev.filter((c) => c.counter_id !== targetId));
      setSummaryRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Sub-Navigation: Daily Counters vs All-Time Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200/70 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setSubTab('daily')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              subTab === 'daily'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Daily Counters</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('summary')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              subTab === 'summary'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>All-Time Summary</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFormModalState({ open: true, counter: null })}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Counter</span>
        </button>
      </div>

      {/* Date Navigation */}
      <DateNavigation selectedDate={selectedDate} setSelectedDate={setSelectedDate} />

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-400 font-medium">
          {error}
        </div>
      )}

      {subTab === 'daily' ? (
        <div className="space-y-4">
          {/* Search Bar */}
          {counters.length > 0 && (
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search counters by name or description..."
                  aria-label="Search counters"
                  className="w-full pl-8 pr-8 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                {filteredCounters.length} of {counters.length}{' '}
                {counters.length === 1 ? 'counter' : 'counters'}
              </div>
            </div>
          )}

          {/* Counters List / Empty States */}
          {loading ? (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Loading counters for {selectedDate}...
            </div>
          ) : counters.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-3">
              <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 flex items-center justify-center mx-auto">
                <Hash className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  No counters yet
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                  Create your first counter to track daily counts, timestamps, and long-term streaks.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setFormModalState({ open: true, counter: null })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Counter</span>
                </button>
              </div>
            </div>
          ) : filteredCounters.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-2">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No counters match "{searchQuery}".
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-medium text-zinc-900 dark:text-zinc-100 underline underline-offset-2 cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredCounters.map((counter) => (
                <CounterCard
                  key={counter.counter_id}
                  counter={counter}
                  onRequestIncrement={(c) => setIncrementTarget(c)}
                  onOpenAnalytics={(c) => setAnalyticsTarget(c)}
                  onEdit={(c) => setFormModalState({ open: true, counter: c })}
                  onDelete={(c) => setDeleteTarget(c)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <CounterSummaryPanel
          selectedDate={selectedDate}
          refreshKey={summaryRefreshKey}
          onSelectCounterAnalytics={(c) => setAnalyticsTarget(c)}
        />
      )}

      {/* Create / Edit Counter Modal */}
      <CounterFormModal
        isOpen={formModalState.open}
        initialCounter={formModalState.counter}
        onSave={handleSaveCounter}
        onCancel={() => setFormModalState({ open: false, counter: null })}
        isSubmitting={isFormSubmitting}
      />

      {/* Required Confirmation Modal Before Increasing (+1) */}
      <CounterIncrementModal
        isOpen={Boolean(incrementTarget)}
        counter={incrementTarget}
        selectedDate={selectedDate}
        onConfirm={handleConfirmIncrement}
        onCancel={() => setIncrementTarget(null)}
        isSubmitting={isIncrementSubmitting}
      />

      {/* Per-Counter Analytics Modal */}
      <CounterAnalyticsModal
        isOpen={Boolean(analyticsTarget)}
        counter={analyticsTarget}
        selectedDate={selectedDate}
        onClose={() => setAnalyticsTarget(null)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Counter"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Its history will be preserved, but it will be hidden from active counters.`
            : ''
        }
        confirmText="Delete Counter"
        confirmVariant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
