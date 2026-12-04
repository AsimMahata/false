import express from 'express';
import {
  getStatementsByDate,
  createStatement,
  updateStatementContent,
  toggleStatementStatus,
  deleteStatement,
  getStatementHistory,
  getStatementSummary,
} from '../controllers/statementController.js';
import {
  getDiaryEntriesByDate,
  getDiaryDates,
  createDiaryEntry,
  updateDiaryEntry,
  deleteDiaryEntry,
  getDiaryHistory,
  getDiarySummary,
} from '../controllers/diaryController.js';
import {
  getCounters,
  createCounter,
  updateCounter,
  deleteCounter,
  incrementCounter,
  getCounterAnalytics,
  getCountersSummary,
} from '../controllers/counterController.js';
import { getActivityLogs } from '../controllers/activityLogController.js';

export const router = express.Router();

// Summary statistics endpoint (placed before :id param routes)
router.get('/statements/summary', getStatementSummary);

// Statement endpoints
router.get('/statements', getStatementsByDate);
router.post('/statements', createStatement);
router.put('/statements/:id', updateStatementContent);
router.patch('/statements/:id/status', toggleStatementStatus);
router.delete('/statements/:id', deleteStatement);
router.get('/statements/:id/history', getStatementHistory);

// Diary endpoints (fixed routes before parameterized routes)
router.get('/diary/dates', getDiaryDates);
router.get('/diary/summary', getDiarySummary);
router.get('/diary', getDiaryEntriesByDate);
router.post('/diary', createDiaryEntry);
router.put('/diary/:id', updateDiaryEntry);
router.delete('/diary/:id', deleteDiaryEntry);
router.get('/diary/:id/history', getDiaryHistory);

// Counter endpoints (fixed routes before parameterized routes)
router.get('/counters/summary', getCountersSummary);
router.get('/counters', getCounters);
router.post('/counters', createCounter);
router.put('/counters/:id', updateCounter);
router.delete('/counters/:id', deleteCounter);
router.post('/counters/:id/increment', incrementCounter);
router.get('/counters/:id/analytics', getCounterAnalytics);

// Activity logs endpoints
router.get('/activity-logs', getActivityLogs);
