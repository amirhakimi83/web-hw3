/**
 * Thin wrapper around the Fetch API for the HTTP Monitor REST API.
 * Each exported endpoint function maps to one operation in http-monitor.yaml.
 */
import { getApiBaseUrl } from './config.js';
import { getToken } from './session.js';

const REQUEST_TIMEOUT_MS = 10_000;

/** The server answered with a non-2xx status. */
export class ApiError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string | null} code machine-readable `code` from the error body
   * @param {string | null} message human-readable `message` from the error body
   */
  constructor(status, code, message) {
    super(message || `HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code || null;
  }
}

/** The request did not get a response (offline, wrong address, CORS, timeout). */
export class NetworkError extends Error {
  constructor(message, { timeout = false } = {}) {
    super(message);
    this.name = 'NetworkError';
    this.timeout = timeout;
  }
}

let unauthorizedHandler = null;

/**
 * Registers a callback that runs whenever a protected endpoint returns 401,
 * e.g. to clear the session and show the login form.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

/**
 * Sends a request and returns the parsed JSON body.
 * @param {string} method HTTP method
 * @param {string} path path relative to the API base URL, e.g. "/urls"
 * @param {{ body?: object, query?: Record<string, string>, auth?: boolean }} options
 * @throws {ApiError | NetworkError}
 */
async function request(method, path, { body, query, auth = true } = {}) {
  const url = new URL(getApiBaseUrl() + path);
  for (const [key, value] of Object.entries(query ?? {})) {
    url.searchParams.set(key, value);
  }

  const headers = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const timeout = error.name === 'TimeoutError';
    throw new NetworkError(timeout ? 'Request timed out' : 'Network request failed', { timeout });
  }

  const data = await readJsonBody(response);

  if (!response.ok) {
    const error = new ApiError(response.status, data?.code, data?.message);
    if (response.status === 401 && auth && unauthorizedHandler) {
      unauthorizedHandler(error);
    }
    throw error;
  }

  return data;
}

/** Parses a JSON body; returns null for empty or non-JSON responses. */
async function readJsonBody(response) {
  const contentType = response.headers.get('Content-Type') ?? '';
  if (response.status === 204 || !contentType.includes('application/json')) {
    return null;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/* ==========================================================================
   Authentication
   ========================================================================== */

/** POST /users → 201 User `{ id, username }` */
export function registerUser(username, password) {
  return request('POST', '/users', { body: { username, password }, auth: false });
}

/** POST /login → 200 `{ access_token, token_type, expires_in }` */
export function login(username, password) {
  return request('POST', '/login', { body: { username, password }, auth: false });
}

/* ==========================================================================
   URLs
   ========================================================================== */

/** GET /urls → 200 URL[] (ascending id) */
export function listUrls() {
  return request('GET', '/urls');
}

/**
 * POST /urls → 201 URL
 * @param {{ url: string, interval_seconds: number, failure_threshold: number }} data
 */
export function createUrl(data) {
  return request('POST', '/urls', { body: data });
}

/**
 * PATCH /urls/{id} → 200 URL
 * @param {number} id
 * @param {{ interval_seconds?: number, failure_threshold?: number }} changes
 */
export function updateUrl(id, changes) {
  return request('PATCH', `/urls/${encodeURIComponent(id)}`, { body: changes });
}

/* ==========================================================================
   Monitoring
   ========================================================================== */

/**
 * GET /urls/{id}/statistics?date=YYYY-MM-DD → 200 daily counts (UTC day)
 * @param {number} id
 * @param {string} date in YYYY-MM-DD format
 */
export function getDailyStatistics(id, date) {
  return request('GET', `/urls/${encodeURIComponent(id)}/statistics`, { query: { date } });
}

/** GET /urls/{id}/alerts → 200 Alert[] (newest first) */
export function listAlerts(id) {
  return request('GET', `/urls/${encodeURIComponent(id)}/alerts`);
}
