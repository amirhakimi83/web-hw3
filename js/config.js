/**
 * API base URL configuration.
 *
 * The base URL is resolved once at startup, in this order:
 *   1. `?api=<url>` query parameter (also saved for later visits)
 *   2. value saved in localStorage from the settings form
 *   3. DEFAULT_API_BASE_URL (the Prism mock server from the contract)
 *
 * This lets the same UI talk to the mock server (HW3) or the real
 * Go backend (HW4) without changing any application logic.
 */

export const DEFAULT_API_BASE_URL = 'http://localhost:4010';

const STORAGE_KEY = 'httpMonitor.apiBaseUrl';

let currentBaseUrl = resolveInitialBaseUrl();

/** Returns true for absolute http(s) URLs. */
export function isValidBaseUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getApiBaseUrl() {
  return currentBaseUrl;
}

export function setApiBaseUrl(value) {
  currentBaseUrl = normalize(value);
  writeStorage(currentBaseUrl);
}

export function resetApiBaseUrl() {
  currentBaseUrl = DEFAULT_API_BASE_URL;
  writeStorage(null);
}

/* ---------------------------------------------------------------------- */

function resolveInitialBaseUrl() {
  const fromQuery = new URLSearchParams(window.location.search).get('api');
  if (fromQuery && isValidBaseUrl(fromQuery)) {
    writeStorage(normalize(fromQuery));
    return normalize(fromQuery);
  }

  const saved = readStorage();
  if (saved && isValidBaseUrl(saved)) {
    return saved;
  }

  return DEFAULT_API_BASE_URL;
}

/** Removes surrounding spaces and trailing slashes. */
function normalize(value) {
  return value.trim().replace(/\/+$/, '');
}

// localStorage may be unavailable (private mode, blocked storage),
// so every access is wrapped in try/catch.
function readStorage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(value) {
  try {
    if (value === null) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, value);
    }
  } catch {
    // Ignore: the value still works for the current session.
  }
}
