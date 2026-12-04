import React, { useState, useEffect, useCallback } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MasterPasswordBar } from './components/MasterPasswordBar';
import { DateNavigation } from './components/DateNavigation';
import { StatementForm } from './components/StatementForm';
import { StatementList } from './components/StatementList';
import { VersionHistoryModal } from './components/VersionHistoryModal';
import { ActivityLogView } from './components/ActivityLogView';
import { SummaryView } from './components/SummaryView';
import { ConfirmModal } from './components/ConfirmModal';
import { DiaryView } from './components/diary/DiaryView';
import { CounterView } from './components/counter/CounterView';
import {
  ListFilter,
  BarChart2,
  History,
  BookOpen,
} from 'lucide-react';
import {
  fetchStatements,
  createStatement,
  updateStatementContent,
  toggleStatementStatus,
  deleteStatement,
} from './api';
import { encryptStatement, decryptStatement } from './crypto/statementCrypto';

const SESSION_STORAGE_KEY = 'stmt_tracker_session_v1';
const THEME_STORAGE_KEY = 'stmt_tracker_theme';
const LAST_PAGE_KEY = 'false_last_page';

export function App() {
  // Top-level page: 'statement' | 'diary' | 'counter'
  const [activePage, setActivePage] = useState(() => {
    try {
      const path = window.location.pathname.toLowerCase();
      if (path.includes('counter')) {
        return 'counter';
      }
      if (path.includes('dairy') || path.includes('diary')) {
        return 'diary';
      }
      if (path.includes('statement')) {
        return 'statement';
      }
      const saved = localStorage.getItem(LAST_PAGE_KEY);
      if (saved === 'diary' || saved === 'statement' || saved === 'counter') {
        return saved;
      }
    } catch {}
    return 'statement';
  });

  // Statement section sub-tab: 'list' | 'summary' | 'activity'
  const [statementSubTab, setStatementSubTab] = useState('list');

  // Sidebar responsive drawer state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Sync active page with URL pathname and localStorage
  const handleSelectPage = (page) => {
    setActivePage(page);
    try {
      localStorage.setItem(LAST_PAGE_KEY, page);
      const targetUrl =
        page === 'diary' ? '/dairy' : page === 'counter' ? '/counter' : '/statement';
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ page }, '', targetUrl);
      }
    } catch {}
  };

  // Listen to browser forward/back buttons
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.toLowerCase();
      if (path.includes('counter')) {
        setActivePage('counter');
      } else if (path.includes('dairy') || path.includes('diary')) {
        setActivePage('diary');
      } else {
        setActivePage('statement');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Dark Mode State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved) return saved === 'dark';
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
        document.body.classList.add('dark');
        localStorage.setItem(THEME_STORAGE_KEY, 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark');
        localStorage.setItem(THEME_STORAGE_KEY, 'light');
      }
    } catch {}
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode((prev) => !prev);

  // Selected date in local timezone YYYY-MM-DD
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState(getTodayString);

  // In-memory master password & decrypted state (with 7-day client-side sessioning)
  const [masterPassword, setMasterPassword] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [cryptoError, setCryptoError] = useState(null);

  // Statements for the currently selected date
  const [statements, setStatements] = useState([]);
  const [decryptedMap, setDecryptedMap] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  // Modal for statement version history
  const [historyStatementId, setHistoryStatementId] = useState(null);

  // Custom confirmation modal state
  const [confirmModalConfig, setConfirmModalConfig] = useState(null);

  // Decrypt an array of statements with a password
  const decryptAllStatements = useCallback(async (stmtList, password) => {
    const map = {};
    for (const stmt of stmtList) {
      if (stmt.content) {
        try {
          const text = await decryptStatement(stmt.content, password);
          map[stmt.statement_id] = text;
        } catch (err) {
          map[stmt.statement_id] = `[Decryption Error: ${err.message}]`;
        }
      }
    }
    return map;
  }, []);

  // Restore 7-day session on page load
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const session = JSON.parse(raw);
        if (session.expiresAt && Date.now() < session.expiresAt && session.key) {
          setMasterPassword(session.key);
          setIsUnlocked(true);
        } else {
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      }
    } catch {}
  }, []);

  // Fetch statements whenever selected date changes
  const loadStatements = useCallback(
    async (date, passwordToUse) => {
      try {
        setIsLoading(true);
        setApiError(null);
        const data = await fetchStatements(date);
        setStatements(data);

        const pwd = passwordToUse !== undefined ? passwordToUse : masterPassword;
        if (pwd) {
          const decMap = await decryptAllStatements(data, pwd);
          setDecryptedMap(decMap);
        } else {
          setDecryptedMap({});
        }
      } catch (err) {
        setApiError(err.message);
      } finally {
        setIsLoading(false);
      }
    },
    [masterPassword, decryptAllStatements]
  );

  useEffect(() => {
    loadStatements(selectedDate);
  }, [selectedDate, loadStatements]);

  // Handle master password unlock
  const handleUnlock = async (password, remember7Days = true) => {
    try {
      setCryptoError(null);

      // If we have existing statements, test decryption against the first one to verify password
      if (statements.length > 0) {
        const firstStmt = statements.find((s) => s.content);
        if (firstStmt) {
          await decryptStatement(firstStmt.content, password);
        }
      }

      setMasterPassword(password);
      setIsUnlocked(true);

      // Save 7-day session in client localStorage if requested
      if (remember7Days) {
        const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
        localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ key: password, expiresAt })
        );
      }

      // Decrypt all currently loaded statements
      const decMap = await decryptAllStatements(statements, password);
      setDecryptedMap(decMap);
    } catch (err) {
      setCryptoError(err.message);
    }
  };

  // Handle master password lock: wipe keys and session immediately
  const handleLock = () => {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {}
    setMasterPassword('');
    setIsUnlocked(false);
    setDecryptedMap({});
    setCryptoError(null);
  };

  // Add new statement
  const handleAddStatement = async (plaintext) => {
    if (!masterPassword || !isUnlocked) {
      setCryptoError('Please unlock with your master password first.');
      return;
    }

    try {
      setIsSubmitting(true);
      setApiError(null);

      const envelope = await encryptStatement(plaintext, masterPassword);
      const newStmt = await createStatement(selectedDate, envelope);

      setStatements((prev) => [...prev, newStmt]);
      setDecryptedMap((prev) => ({
        ...prev,
        [newStmt.statement_id]: plaintext,
      }));
    } catch (err) {
      setApiError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle boolean status (True / False) with custom modal confirmation
  const handleToggleStatus = (statementId, newStatus) => {
    const currentStatusStr = !newStatus ? 'TRUE' : 'FALSE';
    const nextStatusStr = newStatus ? 'TRUE' : 'FALSE';

    setConfirmModalConfig({
      title: 'Change Statement Status',
      message: `Are you sure you want to change this statement from ${currentStatusStr} to ${nextStatusStr}?`,
      confirmText: `Change to ${nextStatusStr}`,
      confirmVariant: newStatus ? 'primary' : 'danger',
      onConfirm: async () => {
        setConfirmModalConfig(null);
        try {
          const updatedStmt = await toggleStatementStatus(statementId, newStatus);
          setStatements((prev) =>
            prev.map((s) => (s.statement_id === statementId ? updatedStmt : s))
          );
        } catch (err) {
          setApiError(err.message);
        }
      },
    });
  };

  // Edit statement content (creates a new version)
  const handleEditContent = async (statementId, newPlaintext) => {
    if (!masterPassword || !isUnlocked) {
      setCryptoError('Please unlock with your master password to edit statements.');
      return;
    }

    try {
      const newEnvelope = await encryptStatement(newPlaintext, masterPassword);
      const updatedStmt = await updateStatementContent(statementId, newEnvelope);

      setStatements((prev) =>
        prev.map((s) => (s.statement_id === statementId ? updatedStmt : s))
      );
      setDecryptedMap((prev) => ({
        ...prev,
        [statementId]: newPlaintext,
      }));
    } catch (err) {
      setApiError(err.message);
    }
  };

  // Soft delete statement with custom modal confirmation
  const handleDelete = (statementId) => {
    setConfirmModalConfig({
      title: 'Delete Statement',
      message:
        'Are you sure you want to delete this statement? This will soft-delete the statement and hide it from the active list while preserving audit history.',
      confirmText: 'Delete Statement',
      confirmVariant: 'danger',
      onConfirm: async () => {
        setConfirmModalConfig(null);
        try {
          await deleteStatement(statementId);
          setStatements((prev) => prev.filter((s) => s.statement_id !== statementId));
          setDecryptedMap((prev) => {
            const copy = { ...prev };
            delete copy[statementId];
            return copy;
          });
        } catch (err) {
          setApiError(err.message);
        }
      },
    });
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark bg-zinc-950 text-zinc-100' : 'bg-zinc-50 text-zinc-900'} flex font-sans transition-colors`}>
      {/* Sleek Collapsible / Mobile Responsive Sidebar */}
      <Sidebar
        activePage={activePage}
        onSelectPage={handleSelectPage}
        activeStatementSubTab={statementSubTab}
        onSelectStatementSubTab={setStatementSubTab}
        isUnlocked={isUnlocked}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activePage={activePage}
          onSelectPage={handleSelectPage}
          isUnlocked={isUnlocked}
          onLock={handleLock}
          isDarkMode={isDarkMode}
          onToggleTheme={toggleTheme}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        />

        <main className="max-w-7xl w-full mx-auto px-4 py-3 flex-1 space-y-3">
          {/* Master Password Bar (Always available for both Statements & Diary) */}
          <MasterPasswordBar
            isUnlocked={isUnlocked}
            onUnlock={handleUnlock}
            onLock={handleLock}
            error={cryptoError}
          />

          {apiError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-400 font-medium">
              API Error: {apiError}
            </div>
          )}

          {/* PAGE 1: STATEMENTS (with its sub-views grouped together) */}
          {activePage === 'statement' && (
            <div className="space-y-6">
              {/* Inner Sub-Navigation for Statements: List, Summary, Activity Log */}
              <div className="flex items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800 pb-3">
                <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800/80 p-1 rounded-xl">
                  <button
                    onClick={() => setStatementSubTab('list')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      statementSubTab === 'list'
                        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <ListFilter className="w-3.5 h-3.5" />
                    <span>Daily Statements</span>
                  </button>

                  <button
                    onClick={() => setStatementSubTab('summary')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      statementSubTab === 'summary'
                        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <BarChart2 className="w-3.5 h-3.5" />
                    <span>Summary & Analytics</span>
                  </button>

                  <button
                    onClick={() => setStatementSubTab('activity')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      statementSubTab === 'activity'
                        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Activity Log</span>
                  </button>
                </div>
              </div>

              {/* Sub-view: Statements List & Form */}
              {statementSubTab === 'list' && (
                <div className="space-y-6">
                  {/* Date Navigation */}
                  <DateNavigation
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                  />

                  {/* Add Statement Form */}
                  <StatementForm
                    onAddStatement={handleAddStatement}
                    isUnlocked={isUnlocked}
                    isSubmitting={isSubmitting}
                  />

                  {/* List of Statements */}
                  {isLoading ? (
                    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-8 text-center text-xs text-gray-500 dark:text-gray-400">
                      Loading statements for {selectedDate}...
                    </div>
                  ) : (
                    <StatementList
                      statements={statements}
                      decryptedMap={decryptedMap}
                      isUnlocked={isUnlocked}
                      onToggleStatus={handleToggleStatus}
                      onEditContent={handleEditContent}
                      onDelete={handleDelete}
                      onViewHistory={(id) => setHistoryStatementId(id)}
                    />
                  )}
                </div>
              )}

              {/* Sub-view: Summary */}
              {statementSubTab === 'summary' && (
                <SummaryView
                  onSelectDate={(dateStr) => {
                    setSelectedDate(dateStr);
                    setStatementSubTab('list');
                  }}
                />
              )}

              {/* Sub-view: Activity Log */}
              {statementSubTab === 'activity' && <ActivityLogView />}
            </div>
          )}

          {/* PAGE 2: DIARY ("DAIRY") */}
          {activePage === 'diary' && (
            <DiaryView
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              masterPassword={masterPassword}
              isUnlocked={isUnlocked}
              onPromptUnlock={() => {
                // Focus the password input
                const input = document.getElementById('master-password-input');
                if (input) input.focus();
              }}
              onDeleteConfirm={(config) => setConfirmModalConfig(config)}
            />
          )}

          {/* PAGE 3: COUNTER */}
          {activePage === 'counter' && (
            <CounterView
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
            />
          )}
        </main>

        {/* Version History Modal */}
        {historyStatementId && (
          <VersionHistoryModal
            statementId={historyStatementId}
            masterPassword={masterPassword}
            onClose={() => setHistoryStatementId(null)}
          />
        )}

        {/* Custom Confirmation Modal */}
        {confirmModalConfig && (
          <ConfirmModal
            isOpen={Boolean(confirmModalConfig)}
            title={confirmModalConfig.title}
            message={confirmModalConfig.message}
            confirmText={confirmModalConfig.confirmText}
            confirmVariant={confirmModalConfig.confirmVariant}
            onConfirm={confirmModalConfig.onConfirm}
            onCancel={() => setConfirmModalConfig(null)}
          />
        )}

        {/* Footer */}
        <footer className="border-t border-zinc-200 dark:border-zinc-800 py-2.5 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
          false — client-side encrypted with AES-256-GCM
        </footer>

        {/* Vercel Web Analytics (only load outside local dev) */}
        {typeof window !== 'undefined' &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1' && <Analytics />}
      </div>
    </div>
  );
}

export default App;
