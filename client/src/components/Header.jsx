import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ListFilter,
  Sun,
  Moon,
  BookOpen,
  Menu,
  Lock,
  Hash,
} from 'lucide-react';
import { useUncommittedDrafts } from '../utils/diaryDraftStorage';

export function Header({
  activePage = 'statement', // 'statement' | 'diary' | 'counter'
  onSelectPage,
  isUnlocked,
  onLock,
  isDarkMode,
  onToggleTheme,
  onToggleMobileSidebar,
}) {
  const { count: uncommittedCount } = useUncommittedDrafts();
  return (
    <header className="h-12 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm sticky top-0 z-30 transition-colors">
      <div className="max-w-7xl w-full h-full mx-auto px-4 flex items-center justify-between gap-3">
        {/* Left: Mobile Toggle & Brand */}
        <div className="flex items-center gap-2.5">
          {onToggleMobileSidebar && (
            <button
              type="button"
              onClick={onToggleMobileSidebar}
              className="p-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 md:hidden hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              title="Open navigation menu"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectPage && onSelectPage('statement')}
            className="flex items-center gap-2 cursor-pointer select-none group"
          >
            <div className="w-6 h-6 rounded-md bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-950 font-bold text-xs tracking-tighter">
              f
            </div>
            <span className="hidden sm:inline text-sm font-bold text-zinc-900 dark:text-zinc-100 tracking-tight lowercase">
              false
            </span>
          </button>
        </div>

        {/* Center: Page Navigation */}
        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-0.5 rounded-lg border border-zinc-200/70 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => onSelectPage && onSelectPage('statement')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activePage === 'statement'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-2xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>Statements</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectPage && onSelectPage('diary')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activePage === 'diary'
                ? 'bg-amber-600 text-white dark:bg-amber-500 dark:text-zinc-950 shadow-2xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="font-caveat text-sm font-bold leading-none">Diary</span>
            {uncommittedCount > 0 && (
              <span
                className="relative flex h-2 w-2"
                title={`${uncommittedCount} uncommitted draft${uncommittedCount === 1 ? '' : 's'}`}
              >
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectPage && onSelectPage('counter')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activePage === 'counter'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-2xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            <span>Counter</span>
          </button>
        </div>

        {/* Right Controls: Theme Toggle & Lock / Status */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-zinc-600" />
            )}
          </button>

          {isUnlocked ? (
            <button
              type="button"
              onClick={onLock}
              title="Unlocked — click to lock"
              aria-label="Lock app"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Unlocked</span>
              <Lock className="w-3 h-3 opacity-75 shrink-0" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/80">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>Locked</span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
