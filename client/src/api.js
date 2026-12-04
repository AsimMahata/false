const API_BASE = '/api';

async function apiRequest(path, options = {}, errorLabel = 'Request failed') {
  const url = `${API_BASE}${path}`;
  const method = options.method || 'GET';
  const startedAt = performance.now();

  try {
    const res = await fetch(url, options);
    const elapsedMs = Math.round(performance.now() - startedAt);
    console.debug(`[api] ${method} ${url} -> ${res.status} (${elapsedMs}ms)`);

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      const msg = errorData.error || `${errorLabel} (${res.status})`;
      console.error(`[api:error] ${method} ${url} failed:`, msg);
      throw new Error(msg);
    }

    return res.json();
  } catch (err) {
    console.error(`[api:network] ${method} ${url} exception:`, err);
    throw err;
  }
}

export async function fetchStatements(date) {
  return apiRequest(`/statements?date=${encodeURIComponent(date)}`, {}, 'Failed to fetch statements');
}

export async function createStatement(date, encryptedContent) {
  return apiRequest(
    '/statements',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, content: encryptedContent }),
    },
    'Failed to create statement'
  );
}

export async function updateStatementContent(id, encryptedContent) {
  return apiRequest(
    `/statements/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: encryptedContent }),
    },
    'Failed to update statement'
  );
}

export async function toggleStatementStatus(id, newStatus) {
  return apiRequest(
    `/statements/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    },
    'Failed to change statement status'
  );
}

export async function deleteStatement(id) {
  return apiRequest(
    `/statements/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Failed to delete statement'
  );
}

export async function fetchStatementHistory(id) {
  return apiRequest(`/statements/${encodeURIComponent(id)}/history`, {}, 'Failed to fetch history');
}

export async function fetchStatementSummary() {
  return apiRequest('/statements/summary', {}, 'Failed to fetch summary');
}

export async function fetchActivityLogs() {
  return apiRequest('/activity-logs', {}, 'Failed to fetch activity logs');
}

// ==========================================
// Diary API Endpoints
// ==========================================

export async function fetchDiaryEntry(date) {
  const url = `${API_BASE}/diary?date=${encodeURIComponent(date)}`;
  const startedAt = performance.now();
  const res = await fetch(url);
  const elapsedMs = Math.round(performance.now() - startedAt);
  console.debug(`[api] GET ${url} -> ${res.status} (${elapsedMs}ms)`);

  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const msg = errorData.error || `Failed to fetch diary entry (${res.status})`;
    console.error(`[api:error] GET ${url} failed:`, msg);
    throw new Error(msg);
  }
  const data = await res.json();
  if (Array.isArray(data)) {
    return data[0] || null;
  }
  return data;
}

export async function fetchDiaryEntries(date) {
  return apiRequest(`/diary?date=${encodeURIComponent(date)}`, {}, 'Failed to fetch diary entries');
}

export async function fetchDiaryDates() {
  return apiRequest('/diary/dates', {}, 'Failed to fetch diary dates');
}

export async function createDiaryEntry(date, encryptedContent) {
  return apiRequest(
    '/diary',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, content: encryptedContent }),
    },
    'Failed to create diary entry'
  );
}

export async function updateDiaryEntry(id, encryptedContent) {
  return apiRequest(
    `/diary/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: encryptedContent }),
    },
    'Failed to update diary entry'
  );
}

export async function deleteDiaryEntry(id) {
  return apiRequest(
    `/diary/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Failed to delete diary entry'
  );
}

export async function fetchDiaryHistory(id) {
  return apiRequest(`/diary/${encodeURIComponent(id)}/history`, {}, 'Failed to fetch diary history');
}

export async function fetchDiarySummary() {
  return apiRequest('/diary/summary', {}, 'Failed to fetch diary summary');
}

// ==========================================
// Counter API Endpoints
// ==========================================

export async function fetchCounters(date, query = '') {
  const params = new URLSearchParams();
  if (date) params.set('date', date);
  if (query && query.trim()) params.set('q', query.trim());
  const qs = params.toString();
  return apiRequest(`/counters${qs ? `?${qs}` : ''}`, {}, 'Failed to fetch counters');
}

export async function createCounter(payload) {
  return apiRequest(
    '/counters',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Failed to create counter'
  );
}

export async function updateCounter(id, payload) {
  return apiRequest(
    `/counters/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Failed to update counter'
  );
}

export async function deleteCounter(id) {
  return apiRequest(
    `/counters/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Failed to delete counter'
  );
}

export async function incrementCounter(id, payload) {
  return apiRequest(
    `/counters/${encodeURIComponent(id)}/increment`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Failed to increment counter'
  );
}

export async function fetchCounterAnalytics(id, date) {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiRequest(
    `/counters/${encodeURIComponent(id)}/analytics${qs}`,
    {},
    'Failed to fetch counter analytics'
  );
}

export async function fetchCountersSummary(date) {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiRequest(
    `/counters/summary${qs}`,
    {},
    'Failed to fetch counters summary'
  );
}
