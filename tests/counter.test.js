import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB, disconnectDB } from '../server/src/db.js';
import { Counter } from '../server/src/models/Counter.js';
import { CounterEvent } from '../server/src/models/CounterEvent.js';
import { ActivityLog } from '../server/src/models/ActivityLog.js';
import {
  getCounters,
  createCounter,
  updateCounter,
  deleteCounter,
  incrementCounter,
  getCounterAnalytics,
  getCountersSummary,
} from '../server/src/controllers/counterController.js';

let mongod;

function mockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
}

describe('Counter Backend API Integration Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await connectDB(uri);
  });

  after(async () => {
    await disconnectDB();
    if (mongod) {
      await mongod.stop();
    }
  });

  let primaryCounterId = null;
  let secondaryCounterId = null;
  let tempCounterId = null;

  it('Returns empty array on initial GET /api/counters', async () => {
    const req = { query: { date: '2026-12-01' } };
    const res = mockRes();

    await getCounters(req, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, []);
  });

  it('Rejects GET /api/counters with invalid date format (400)', async () => {
    const req = { query: { date: '2026-13-45' } };
    const res = mockRes();

    await getCounters(req, res);

    assert.equal(res.statusCode, 400);
    assert.ok(res.body.error);
  });

  it('Rejects creating counter with empty or missing name (400)', async () => {
    const res1 = mockRes();
    await createCounter({ body: { name: '   ' } }, res1);
    assert.equal(res1.statusCode, 400);

    const res2 = mockRes();
    await createCounter({ body: {} }, res2);
    assert.equal(res2.statusCode, 400);

    const res3 = mockRes();
    await createCounter({ body: { name: 'Water', date: 'bad-date' } }, res3);
    assert.equal(res3.statusCode, 400);
  });

  it('Creates counters with defaults and custom metadata, and logs ADD_COUNTER', async () => {
    const req1 = {
      body: {
        name: 'Deep Work Sessions',
        description: '90-minute focused coding blocks',
        color: '#3b82f6',
        icon: 'zap',
        date: '2026-12-01',
      },
    };
    const res1 = mockRes();
    await createCounter(req1, res1);

    assert.equal(res1.statusCode, 201);
    assert.ok(res1.body.counter_id.startsWith('cnt_'));
    assert.equal(res1.body.name, 'Deep Work Sessions');
    assert.equal(res1.body.description, '90-minute focused coding blocks');
    assert.equal(res1.body.color, '#3b82f6');
    assert.equal(res1.body.icon, 'zap');
    assert.equal(res1.body.created_date, '2026-12-01');
    assert.equal(res1.body.deleted, false);
    assert.equal(res1.body.day_count, 0);
    assert.deepEqual(res1.body.day_events, []);
    assert.equal(res1.body.total_count, 0);
    assert.equal(res1.body.last_incremented_at, null);
    primaryCounterId = res1.body.counter_id;

    // Create a second counter with defaults
    const req2 = {
      body: {
        name: 'Hydration',
        date: '2026-12-01',
      },
    };
    const res2 = mockRes();
    await createCounter(req2, res2);

    assert.equal(res2.statusCode, 201);
    assert.equal(res2.body.description, '');
    assert.equal(res2.body.color, '#10b981');
    assert.equal(res2.body.icon, 'flame');
    secondaryCounterId = res2.body.counter_id;

    const addLogs = await ActivityLog.find({ action: 'ADD_COUNTER' });
    assert.equal(addLogs.length, 2);
    assert.equal(addLogs[0].metadata.content, undefined);
    assert.equal(addLogs[0].metadata.plaintext, undefined);
  });

  it('Filters counters case-insensitively with ?q= on name and description', async () => {
    const resName = mockRes();
    await getCounters({ query: { date: '2026-12-01', q: 'hydra' } }, resName);
    assert.equal(resName.statusCode, 200);
    assert.equal(resName.body.length, 1);
    assert.equal(resName.body[0].counter_id, secondaryCounterId);

    const resDesc = mockRes();
    await getCounters({ query: { date: '2026-12-01', q: 'CODING BLOCKS' } }, resDesc);
    assert.equal(resDesc.statusCode, 200);
    assert.equal(resDesc.body.length, 1);
    assert.equal(resDesc.body[0].counter_id, primaryCounterId);
  });

  it('Validates incrementCounter inputs and handles 404', async () => {
    const resBadDate = mockRes();
    await incrementCounter(
      { params: { id: primaryCounterId }, body: { date: 'invalid' } },
      resBadDate
    );
    assert.equal(resBadDate.statusCode, 400);

    const resBadDelta = mockRes();
    await incrementCounter(
      { params: { id: primaryCounterId }, body: { date: '2026-12-01', delta: 0 } },
      resBadDelta
    );
    assert.equal(resBadDelta.statusCode, 400);

    const resFloatDelta = mockRes();
    await incrementCounter(
      { params: { id: primaryCounterId }, body: { date: '2026-12-01', delta: 1.5 } },
      resFloatDelta
    );
    assert.equal(resFloatDelta.statusCode, 400);

    const resNotFound = mockRes();
    await incrementCounter(
      { params: { id: 'cnt_nonexistent' }, body: { date: '2026-12-01' } },
      resNotFound
    );
    assert.equal(resNotFound.statusCode, 404);
  });

  it('Increments counters on multiple dates and verifies day_count, day_events, total_count', async () => {
    // 2026-12-01 is Tuesday (Week 2026-W49: 2026-11-30 to 2026-12-06)
    // Increment primary on 2026-11-29 (previous week & month: 2026-W48, 2026-11)
    const r1 = mockRes();
    await incrementCounter(
      { params: { id: primaryCounterId }, body: { date: '2026-11-29', delta: 2, note: 'Sunday prep' } },
      r1
    );
    assert.equal(r1.statusCode, 201);
    assert.ok(r1.body.event.event_id.startsWith('cevt_'));
    assert.equal(r1.body.day_count, 2);
    assert.equal(r1.body.total_count, 2);

    // Increment primary on 2026-12-02 (Wednesday, same week 2026-W49)
    const r2 = mockRes();
    await incrementCounter(
      { params: { id: primaryCounterId }, body: { date: '2026-12-02', delta: 1, note: 'Morning' } },
      r2
    );
    assert.equal(r2.statusCode, 201);
    assert.equal(r2.body.day_count, 1);
    assert.equal(r2.body.total_count, 3);

    // Increment primary on 2026-12-03 (Thursday, same week 2026-W49) twice
    const r3 = mockRes();
    await incrementCounter(
      { params: { id: primaryCounterId }, body: { date: '2026-12-03', delta: 2, note: 'First block' } },
      r3
    );
    assert.equal(r3.statusCode, 201);

    const r4 = mockRes();
    await incrementCounter(
      { params: { id: primaryCounterId }, body: { date: '2026-12-03', delta: 3, note: 'Second block' } },
      r4
    );
    assert.equal(r4.statusCode, 201);
    assert.equal(r4.body.day_count, 5);
    assert.equal(r4.body.total_count, 8);

    // Increment secondary on 2026-12-03
    const r5 = mockRes();
    await incrementCounter(
      { params: { id: secondaryCounterId }, body: { date: '2026-12-03', delta: 4 } },
      r5
    );
    assert.equal(r5.statusCode, 201);
    assert.equal(r5.body.day_count, 4);
    assert.equal(r5.body.total_count, 4);

    // Verify GET /api/counters for 2026-12-03
    const listRes = mockRes();
    await getCounters({ query: { date: '2026-12-03' } }, listRes);
    assert.equal(listRes.statusCode, 200);
    assert.equal(listRes.body.length, 2);

    const primary = listRes.body[0];
    assert.equal(primary.counter_id, primaryCounterId);
    assert.equal(primary.day_count, 5);
    assert.equal(primary.total_count, 8);
    assert.equal(primary.day_events.length, 2);
    // Sorted by timestamp descending: Second block first
    assert.equal(primary.day_events[0].note, 'Second block');
    assert.equal(primary.day_events[1].note, 'First block');
    assert.ok(primary.last_incremented_at instanceof Date);

    const incLogs = await ActivityLog.find({ action: 'INCREMENT_COUNTER' });
    assert.equal(incLogs.length, 5);
  });

  it('Updates counter metadata via PUT /api/counters/:id and logs EDIT_COUNTER', async () => {
    const badRes = mockRes();
    await updateCounter(
      { params: { id: primaryCounterId }, body: { name: '  ' } },
      badRes
    );
    assert.equal(badRes.statusCode, 400);

    const res = mockRes();
    await updateCounter(
      {
        params: { id: primaryCounterId },
        body: { name: 'Deep Focus', color: '#8b5cf6' },
      },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.name, 'Deep Focus');
    assert.equal(res.body.color, '#8b5cf6');
    // Unchanged fields remain intact
    assert.equal(res.body.icon, 'zap');
    assert.equal(res.body.description, '90-minute focused coding blocks');

    const editLogs = await ActivityLog.find({ action: 'EDIT_COUNTER' });
    assert.equal(editLogs.length, 1);
  });

  it('Soft deletes a counter via DELETE /api/counters/:id and excludes it from queries', async () => {
    // Create temp counter to delete
    const createRes = mockRes();
    await createCounter({ body: { name: 'Temporary', date: '2026-12-03' } }, createRes);
    assert.equal(createRes.statusCode, 201);
    tempCounterId = createRes.body.counter_id;

    const delRes = mockRes();
    await deleteCounter({ params: { id: tempCounterId } }, delRes);
    assert.equal(delRes.statusCode, 200);
    assert.equal(delRes.body.counter_id, tempCounterId);

    // Deleting again returns 404
    const delAgain = mockRes();
    await deleteCounter({ params: { id: tempCounterId } }, delAgain);
    assert.equal(delAgain.statusCode, 404);

    // Updating deleted returns 404
    const updDeleted = mockRes();
    await updateCounter({ params: { id: tempCounterId }, body: { name: 'X' } }, updDeleted);
    assert.equal(updDeleted.statusCode, 404);

    // Excluded from GET /api/counters
    const listRes = mockRes();
    await getCounters({ query: { date: '2026-12-03' } }, listRes);
    assert.equal(listRes.body.length, 2);
    assert.ok(!listRes.body.some((c) => c.counter_id === tempCounterId));

    const delLogs = await ActivityLog.find({ action: 'DELETE_COUNTER' });
    assert.equal(delLogs.length, 1);
  });

  it('Computes accurate per-counter analytics (summary, by_day, by_week, by_month, by_year, streak)', async () => {
    // Reference date 2026-12-04 (Friday) has 0 events, but 2026-12-03 and 2026-12-02 have events -> streak = 2
    const res = mockRes();
    await getCounterAnalytics(
      { params: { id: primaryCounterId }, query: { date: '2026-12-04' } },
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.reference_date, '2026-12-04');
    assert.equal(res.body.counter.counter_id, primaryCounterId);

    const { summary, by_day, by_week, by_month, by_year, events } = res.body;
    assert.equal(summary.all_time, 8);
    assert.equal(summary.selected_date, 0);
    assert.equal(summary.this_week, 6); // 2026-12-02 (1) + 2026-12-03 (5)
    assert.equal(summary.this_month, 6); // 2026-12
    assert.equal(summary.this_year, 8); // 2026
    assert.equal(summary.active_days, 3); // 11-29, 12-02, 12-03
    assert.equal(summary.daily_average, Number((8 / 3).toFixed(2)));
    assert.deepEqual(summary.best_day, { date: '2026-12-03', count: 5 });
    assert.equal(summary.current_streak, 2);

    assert.equal(by_day.length, 3);
    assert.deepEqual(by_day[0], { date: '2026-12-03', count: 5 });
    assert.deepEqual(by_day[1], { date: '2026-12-02', count: 1 });
    assert.deepEqual(by_day[2], { date: '2026-11-29', count: 2 });

    assert.equal(by_week.length, 2);
    assert.deepEqual(by_week[0], {
      week: '2026-W49',
      start_date: '2026-11-30',
      end_date: '2026-12-06',
      count: 6,
    });
    assert.deepEqual(by_week[1], {
      week: '2026-W48',
      start_date: '2026-11-23',
      end_date: '2026-11-29',
      count: 2,
    });

    assert.deepEqual(by_month, [
      { month: '2026-12', count: 6 },
      { month: '2026-11', count: 2 },
    ]);
    assert.deepEqual(by_year, [{ year: '2026', count: 8 }]);
    assert.equal(events.length, 4);
  });

  it('Computes global summary across all active counters', async () => {
    const res = mockRes();
    await getCountersSummary({ query: { date: '2026-12-03' } }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.total_counters, 2);
    assert.equal(res.body.all_time_total, 12); // 8 + 4
    assert.equal(res.body.selected_date_total, 9); // 5 + 4
    assert.equal(res.body.this_week_total, 10); // 6 + 4
    assert.equal(res.body.this_month_total, 10); // 6 + 4
    assert.equal(res.body.this_year_total, 12); // 8 + 4

    assert.equal(res.body.per_counter.length, 2);
    assert.deepEqual(res.body.per_counter[0], {
      counter_id: primaryCounterId,
      name: 'Deep Focus',
      description: '90-minute focused coding blocks',
      color: '#8b5cf6',
      icon: 'zap',
      selected_date_count: 5,
      week_count: 6,
      month_count: 6,
      year_count: 8,
      all_time_count: 8,
    });
    assert.deepEqual(res.body.per_counter[1], {
      counter_id: secondaryCounterId,
      name: 'Hydration',
      description: '',
      color: '#10b981',
      icon: 'flame',
      selected_date_count: 4,
      week_count: 4,
      month_count: 4,
      year_count: 4,
      all_time_count: 4,
    });

    assert.deepEqual(res.body.daily_totals, [
      { date: '2026-12-03', count: 9 },
      { date: '2026-12-02', count: 1 },
      { date: '2026-11-29', count: 2 },
    ]);
  });
});
