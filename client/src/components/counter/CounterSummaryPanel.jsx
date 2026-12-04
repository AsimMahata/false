import React, { useState, useEffect } from 'react';
import { RefreshCw, BarChart2, Calendar } from 'lucide-react';
import { fetchCountersSummary } from '../../api';
import { getCounterIcon } from './counterIcons';
import { DEFAULT_COUNTER_COLOR, hexToRgba } from './counterColors';

export function CounterSummaryPanel({
  selectedDate,
  refreshKey = 0,
  onSelectCounterAnalytics,
}) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadSummary = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchCountersSummary(selectedDate);
      setSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [selectedDate, refreshKey]);

  if (loading && !summary) {
    return (
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
        Loading counters summary...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-400 flex items-center justify-between gap-3">
        <span>Failed to load summary: {error}</span>
        <button
          type="button"
          onClick={loadSummary}
          className="px-3 py-1 rounded-md bg-rose-600 text-white font-medium hover:bg-rose-700 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!summary) return null;

  const statCards = [
    { label: 'Active Counters', value: summary.total_counters },
    { label: 'Selected Day', value: summary.selected_date_total, sub: selectedDate },
    { label: 'This Week', value: summary.this_week_total, sub: 'Mon–Sun' },
    { label: 'This Month', value: summary.this_month_total, sub: selectedDate.slice(0, 7) },
    { label: 'This Year', value: summary.this_year_total, sub: selectedDate.slice(0, 4) },
    { label: 'All Time', value: summary.all_time_total },
  ];

  const recentDaily = (summary.daily_totals || []).slice(0, 30);
  const maxDailyCount = Math.max(...recentDaily.map((d) => d.count), 1);

  return (
    <div className="space-y-4">
      {/* Global Totals Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            All-Time Summary
          </h2>
        </div>
        <button
          type="button"
          onClick={loadSummary}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5"
          >
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {card.label}
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-1">
              {card.value}
            </div>
            {card.sub && (
              <div className="text-[10px] text-zinc-400 dark:text-zinc-500 tabular-nums mt-0.5">
                {card.sub}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Per-Counter Breakdown Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Per-Counter Breakdown
          </h3>
        </div>

        {summary.per_counter.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No active counters yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-50/70 dark:bg-zinc-950/40">
                  <th className="py-2.5 px-4">Counter</th>
                  <th className="py-2.5 px-3 text-right">Day</th>
                  <th className="py-2.5 px-3 text-right">Week</th>
                  <th className="py-2.5 px-3 text-right">Month</th>
                  <th className="py-2.5 px-3 text-right">Year</th>
                  <th className="py-2.5 px-4 text-right">All Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
                {summary.per_counter.map((item) => {
                  const IconComp = getCounterIcon(item.icon);
                  const color = item.color || DEFAULT_COUNTER_COLOR;
                  return (
                    <tr
                      key={item.counter_id}
                      onClick={() => onSelectCounterAnalytics && onSelectCounterAnalytics(item)}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 border"
                            style={{
                              backgroundColor: hexToRgba(color, 0.14),
                              borderColor: hexToRgba(color, 0.35),
                              color,
                            }}
                          >
                            <IconComp className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                              {item.name}
                            </div>
                            {item.description && (
                              <div className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate max-w-xs">
                                {item.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {item.selected_date_count}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-zinc-600 dark:text-zinc-300">
                        {item.week_count}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-zinc-600 dark:text-zinc-300">
                        {item.month_count}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-zinc-600 dark:text-zinc-300">
                        {item.year_count}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {item.all_time_count}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Daily Activity Totals */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Recent Daily Activity Totals
          </h3>
        </div>

        {recentDaily.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No daily activity recorded yet.
          </div>
        ) : (
          <div className="px-4 py-2 divide-y divide-zinc-100 dark:divide-zinc-800 max-h-72 overflow-y-auto">
            {recentDaily.map((entry) => {
              const pct = Math.round((entry.count / maxDailyCount) * 100);
              return (
                <div key={entry.date} className="py-2 flex items-center gap-3">
                  <span className="w-24 text-xs font-mono text-zinc-700 dark:text-zinc-300 tabular-nums shrink-0">
                    {entry.date}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-zinc-900 dark:bg-zinc-100 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums shrink-0">
                    {entry.count}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
