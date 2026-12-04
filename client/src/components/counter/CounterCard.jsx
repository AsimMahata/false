import React, { useState } from 'react';
import {
  Plus,
  BarChart2,
  Pencil,
  Trash2,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { getCounterIcon } from './counterIcons';
import { DEFAULT_COUNTER_COLOR, hexToRgba } from './counterColors';

function formatShortTime(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatLastIncremented(isoString) {
  if (!isoString) return null;
  try {
    const dt = new Date(isoString);
    return dt.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return null;
  }
}

export function CounterCard({
  counter,
  onRequestIncrement,
  onOpenAnalytics,
  onEdit,
  onDelete,
}) {
  const [showAllEvents, setShowAllEvents] = useState(false);

  const IconComp = getCounterIcon(counter.icon);
  const color = counter.color || DEFAULT_COUNTER_COLOR;
  const dayCount = counter.day_count ?? 0;
  const totalCount = counter.total_count ?? 0;
  const dayEvents = counter.day_events || [];
  const lastIncremented = formatLastIncremented(counter.last_incremented_at);

  const visibleEvents = showAllEvents ? dayEvents : dayEvents.slice(0, 4);
  const hiddenCount = dayEvents.length - visibleEvents.length;

  return (
    <article
      className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col justify-between transition-colors relative"
      style={{ borderLeftWidth: '3px', borderLeftColor: color }}
    >
      <div className="p-4 space-y-3">
        {/* Top Row: Icon + Name + Action Buttons */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: hexToRgba(color, 0.14),
                borderColor: hexToRgba(color, 0.32),
                color,
              }}
            >
              <IconComp className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-snug truncate">
                {counter.name}
              </h3>
              {counter.description && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-0.5">
                  {counter.description}
                </p>
              )}
            </div>
          </div>

          {/* Secondary Actions */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAnalytics(counter)}
              title="View analytics"
              aria-label={`View analytics for ${counter.name}`}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <BarChart2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(counter)}
              title="Edit counter"
              aria-label={`Edit ${counter.name}`}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(counter)}
              title="Delete counter"
              aria-label={`Delete ${counter.name}`}
              className="p-1.5 rounded-md text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Middle Row: Prominent Day Count + All-Time Total + Big +1 Button */}
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex items-baseline gap-4">
            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Day Count
              </div>
              <div
                className="text-3xl font-bold tracking-tight tabular-nums leading-none mt-1"
                style={{ color: dayCount > 0 ? color : undefined }}
              >
                <span className={dayCount === 0 ? 'text-zinc-400 dark:text-zinc-500' : ''}>
                  {dayCount}
                </span>
              </div>
            </div>

            <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800" />

            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                All Time
              </div>
              <div className="text-base font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums mt-0.5">
                {totalCount}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRequestIncrement(counter)}
            aria-label={`Increment ${counter.name} by 1`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white shadow-xs transition-opacity cursor-pointer hover:opacity-90 active:scale-[0.98]"
            style={{ backgroundColor: color }}
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="tabular-nums">1</span>
          </button>
        </div>

        {/* Today's Log Chips */}
        {dayEvents.length > 0 && (
          <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Day log ({dayEvents.length})
              </span>
              {dayEvents.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllEvents((prev) => !prev)}
                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  {showAllEvents ? (
                    <>
                      <span>Show less</span>
                      <ChevronUp className="w-3 h-3" />
                    </>
                  ) : (
                    <>
                      <span>+{hiddenCount} more</span>
                      <ChevronDown className="w-3 h-3" />
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {visibleEvents.map((ev) => (
                <span
                  key={ev.event_id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-700/70"
                >
                  <Clock className="w-2.5 h-2.5 text-zinc-400 shrink-0" />
                  <span className="font-mono tabular-nums">
                    {formatShortTime(ev.timestamp)}
                  </span>
                  {ev.note && (
                    <span className="text-zinc-500 dark:text-zinc-400 truncate max-w-[140px]">
                      · {ev.note}
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Subtle Footer Metadata */}
      {lastIncremented && (
        <div className="px-4 py-1.5 bg-zinc-50/70 dark:bg-zinc-950/40 border-t border-zinc-100 dark:border-zinc-800/80 text-[10px] text-zinc-400 dark:text-zinc-500 flex items-center justify-between">
          <span>Last incremented</span>
          <span className="tabular-nums font-mono">{lastIncremented}</span>
        </div>
      )}
    </article>
  );
}
