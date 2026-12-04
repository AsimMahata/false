import React, { useState, useEffect } from 'react';
import { X, RefreshCw, Clock, Calendar, BarChart2, Flame, Award } from 'lucide-react';
import { fetchCounterAnalytics } from '../../api';
import { getCounterIcon } from './counterIcons';
import { DEFAULT_COUNTER_COLOR, hexToRgba } from './counterColors';

const TABS = [
  { id: 'events', label: 'Timeline' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

function formatEventTime(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export function CounterAnalyticsModal({
  isOpen,
  counter,
  selectedDate,
  onClose,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('events');

  const loadAnalytics = async () => {
    if (!counter?.counter_id) return;
    try {
      setLoading(true);
      setError(null);
      const res = await fetchCounterAnalytics(counter.counter_id, selectedDate);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && counter?.counter_id) {
      setActiveTab('events');
      loadAnalytics();
    }
  }, [isOpen, counter?.counter_id, selectedDate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !counter) return null;

  const IconComp = getCounterIcon(counter.icon);
  const color = counter.color || DEFAULT_COUNTER_COLOR;
  const summary = data?.summary;

  const renderProportionList = (items, getLabel, getSubLabel) => {
    if (!items || items.length === 0) {
      return (
        <div className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
          No recorded increments yet.
        </div>
      );
    }
    const maxCount = Math.max(...items.map((i) => i.count), 1);

    return (
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {items.map((item, idx) => {
          const pct = Math.round((item.count / maxCount) * 100);
          return (
            <div key={idx} className="py-2.5 flex items-center gap-3">
              <div className="w-36 shrink-0">
                <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200 tabular-nums">
                  {getLabel(item)}
                </div>
                {getSubLabel && (
                  <div className="text-[10px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                    {getSubLabel(item)}
                  </div>
                )}
              </div>
              <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
              <div className="w-12 text-right text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {item.count}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-2xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="counter-analytics-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-zinc-900 rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-zinc-200 dark:border-zinc-800 transition-colors"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: hexToRgba(color, 0.14),
                borderColor: hexToRgba(color, 0.35),
                color,
              }}
            >
              <IconComp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="counter-analytics-modal-title"
                className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-tight truncate"
              >
                {counter.name} — Analytics
              </h3>
              {counter.description ? (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                  {counter.description}
                </p>
              ) : (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums mt-0.5">
                  Reference date: {selectedDate}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadAnalytics}
              disabled={loading}
              title="Refresh analytics"
              aria-label="Refresh analytics"
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {loading && !data ? (
            <div className="py-12 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Loading analytics...
            </div>
          ) : error ? (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-400">
              {error}
            </div>
          ) : summary ? (
            <>
              {/* Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    Selected Day
                  </div>
                  <div
                    className="text-xl font-bold tabular-nums mt-0.5"
                    style={{ color }}
                  >
                    {summary.selected_date}
                  </div>
                  <div className="text-[10px] text-zinc-400 tabular-nums">{data.reference_date}</div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    This Week
                  </div>
                  <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
                    {summary.this_week}
                  </div>
                  <div className="text-[10px] text-zinc-400">Mon–Sun</div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    This Month
                  </div>
                  <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
                    {summary.this_month}
                  </div>
                  <div className="text-[10px] text-zinc-400 tabular-nums">
                    {data.reference_date.slice(0, 7)}
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    This Year
                  </div>
                  <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
                    {summary.this_year}
                  </div>
                  <div className="text-[10px] text-zinc-400 tabular-nums">
                    {data.reference_date.slice(0, 4)}
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    All Time
                  </div>
                  <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
                    {summary.all_time}
                  </div>
                  <div className="text-[10px] text-zinc-400 tabular-nums">
                    {summary.active_days} active {summary.active_days === 1 ? 'day' : 'days'}
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    Daily Average
                  </div>
                  <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
                    {summary.daily_average}
                  </div>
                  <div className="text-[10px] text-zinc-400">per active day</div>
                </div>

                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50 flex items-center justify-between col-span-2 sm:col-span-3">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                      <div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Current Streak
                        </div>
                        <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {summary.current_streak} {summary.current_streak === 1 ? 'day' : 'days'}
                        </div>
                      </div>
                    </div>

                    <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block" />

                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-emerald-500 shrink-0" />
                      <div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Best Day
                        </div>
                        <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {summary.best_day
                            ? `${summary.best_day.count} on ${summary.best_day.date}`
                            : '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div>
                <div
                  role="tablist"
                  aria-label="Counter analytics breakdown"
                  className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-lg overflow-x-auto"
                >
                  {TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === tab.id
                          ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Tab Panels */}
                <div className="mt-3 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3.5 py-1 bg-white dark:bg-zinc-950/40 max-h-64 overflow-y-auto">
                  {activeTab === 'events' && (
                    data.events && data.events.length > 0 ? (
                      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                        {data.events.map((ev) => (
                          <div
                            key={ev.event_id}
                            className="py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 tabular-nums">
                                  <span>{ev.date}</span>
                                  <span className="text-zinc-400">·</span>
                                  <span className="text-zinc-500 dark:text-zinc-400 font-mono text-[11px]">
                                    {formatEventTime(ev.timestamp)}
                                  </span>
                                </div>
                                {ev.note && (
                                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                                    {ev.note}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span
                              className="px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums shrink-0 border"
                              style={{
                                color,
                                backgroundColor: hexToRgba(color, 0.1),
                                borderColor: hexToRgba(color, 0.25),
                              }}
                            >
                              +{ev.delta}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                        No increment events recorded yet.
                      </div>
                    )
                  )}

                  {activeTab === 'daily' &&
                    renderProportionList(data.by_day, (item) => item.date)}

                  {activeTab === 'weekly' &&
                    renderProportionList(
                      data.by_week,
                      (item) => item.week,
                      (item) => `${item.start_date} – ${item.end_date}`
                    )}

                  {activeTab === 'monthly' &&
                    renderProportionList(data.by_month, (item) => item.month)}

                  {activeTab === 'yearly' &&
                    renderProportionList(data.by_year, (item) => item.year)}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
