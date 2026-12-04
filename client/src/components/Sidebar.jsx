import React from 'react';
import {
  FileText,
  BookOpen,
  BarChart2,
  History,
  ShieldCheck,
  ShieldAlert,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  X,
  Layers,
  Hash,
} from 'lucide-react';
import { useUncommittedDrafts } from '../utils/diaryDraftStorage';

export function Sidebar({
  activePage = 'statement', // 'statement' | 'diary' | 'counter'
  onSelectPage,
  activeStatementSubTab = 'list', // 'list' | 'summary' | 'activity'
  onSelectStatementSubTab,
  isUnlocked,
  isDarkMode,
  onToggleTheme,
  isOpenMobile,
  onCloseMobile,
  isCollapsed,
  onToggleCollapse,
}) {
  const { count: uncommittedCount } = useUncommittedDrafts();
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-2xs md:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 flex flex-col justify-between transition-all duration-200 ease-in-out ${
          isOpenMobile
            ? 'translate-x-0 w-56'
            : '-translate-x-full md:translate-x-0'
        } ${isCollapsed ? 'md:w-14' : 'md:w-56'}`}
      >
        {/* Top Header Section */}
        <div>
          <div className="h-12 px-3 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800">
            <div className={`flex items-center gap-2 overflow-hidden ${isCollapsed ? 'md:mx-auto' : ''}`}>
              <div className="w-7 h-7 rounded-md bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-950 font-bold text-xs tracking-tighter shrink-0">
                f
              </div>
              {!isCollapsed && (
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight lowercase tracking-tight truncate">
                  false
                </span>
              )}
            </div>

            {/* Mobile close button */}
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 md:hidden cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-2 space-y-1">
            {/* Statements Section */}
            <div>
              <button
                type="button"
                onClick={() => {
                  onSelectPage('statement');
                  if (isOpenMobile) onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isCollapsed ? 'md:justify-center md:px-0' : ''
                } ${
                  activePage === 'statement'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
                title="Statements"
              >
                <FileText className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="truncate">Statements</span>}
              </button>

              {/* Sub-navigation for Statements when active and not collapsed */}
              {activePage === 'statement' && !isCollapsed && (
                <div className="ml-4 mt-1 pl-2.5 border-l border-zinc-200 dark:border-zinc-800 space-y-0.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectStatementSubTab('list');
                      if (isOpenMobile) onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer text-left ${
                      activeStatementSubTab === 'list'
                        ? 'text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-900'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <Layers className="w-3 h-3 shrink-0" />
                    <span>Statements List</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectStatementSubTab('summary');
                      if (isOpenMobile) onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer text-left ${
                      activeStatementSubTab === 'summary'
                        ? 'text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-900'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <BarChart2 className="w-3 h-3 shrink-0" />
                    <span>Summary & Analytics</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectStatementSubTab('activity');
                      if (isOpenMobile) onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer text-left ${
                      activeStatementSubTab === 'activity'
                        ? 'text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-900'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <History className="w-3 h-3 shrink-0" />
                    <span>Activity Log</span>
                  </button>
                </div>
              )}
            </div>

            {/* Diary Page */}
            <div>
              <button
                type="button"
                onClick={() => {
                  onSelectPage('diary');
                  if (isOpenMobile) onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isCollapsed ? 'md:justify-center md:px-0' : ''
                } ${
                  activePage === 'diary'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
                title="Diary"
              >
                <div className="relative shrink-0">
                  <BookOpen className="w-4 h-4" />
                  {uncommittedCount > 0 && isCollapsed && (
                    <span
                      className="absolute -top-0.5 -right-0.5 flex h-2 w-2"
                      title={`${uncommittedCount} uncommitted draft${uncommittedCount === 1 ? '' : 's'}`}
                    >
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                    </span>
                  )}
                </div>
                {!isCollapsed && (
                  <div className="flex-1 text-left flex items-center justify-between gap-2">
                    <span className="font-caveat text-sm font-bold leading-none">
                      Diary
                    </span>
                    {uncommittedCount > 0 && (
                      <span
                        className="relative flex h-2 w-2"
                        title={`${uncommittedCount} uncommitted draft${uncommittedCount === 1 ? '' : 's'}`}
                      >
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                      </span>
                    )}
                  </div>
                )}
              </button>
            </div>

            {/* Counter Page */}
            <div>
              <button
                type="button"
                onClick={() => {
                  onSelectPage('counter');
                  if (isOpenMobile) onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isCollapsed ? 'md:justify-center md:px-0' : ''
                } ${
                  activePage === 'counter'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                }`}
                title="Counter"
              >
                <Hash className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="truncate">Counter</span>}
              </button>
            </div>
          </nav>
        </div>

        {/* Bottom Section: Encryption Status, Theme, Collapse Toggle */}
        <div className="p-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
          {!isCollapsed ? (
            <div className="px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
              {isUnlocked ? (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 truncate">
                {isUnlocked ? 'Unlocked' : 'Locked'}
              </span>
            </div>
          ) : (
            <div className="flex justify-center py-1" title={isUnlocked ? 'Unlocked' : 'Locked'}>
              {isUnlocked ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              )}
            </div>
          )}

          <div className={`flex items-center ${isCollapsed ? 'flex-col gap-1.5' : 'justify-between'}`}>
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

            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden md:flex p-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
