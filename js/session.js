/**
 * Stores the access token received from POST /login.
 *
 * The session is kept in localStorage so it survives a page reload,
 * together with its expiry time (from `expires_in`). An expired session
 * is treated as logged out. If storage is unavailable, the session is
 * kept in memory for the current page only.
 */

const STORAGE_KEY = 'httpMonitor.session';

let memorySession = null;

/**
 * @param {{ token: string, expiresIn: number, username: string }} data
 */
export function saveSession({ token, expiresIn, username }) {
  const session = {
    token,
    username,
    expiresAt: Date.now() + expiresIn * 1000,
  };
  memorySession = session;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage unavailable: keep the in-memory copy only.
  }
}

/** Returns the current session, or null if missing or expired. */
export function getSession() {
  const session = memorySession ?? readStoredSession();
  if (!session) {
    return null;
  }
  if (Date.now() >= session.expiresAt) {
    clearSession();
    return null;
  }
  memorySession = session;
  return session;
}

export function getToken() {
  return getSession()?.token ?? null;
}

export function clearSession() {
  memorySession = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

function readStoredSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const isValid = session
      && typeof session.token === 'string'
      && typeof session.expiresAt === 'number';
    return isValid ? session : null;
  } catch {
    return null;
  }
}
