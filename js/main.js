/**
 * Application entry point: wires views and event listeners together.
 */
import {
  getApiBaseUrl,
  setApiBaseUrl,
  resetApiBaseUrl,
  isValidBaseUrl,
} from './config.js';
import { setUnauthorizedHandler } from './api.js';
import { getSession, clearSession } from './session.js';
import { initAuthView } from './auth.js';
import { initUrlsView } from './urls.js';
import { initCreateUrlForm } from './url-form.js';
import { initEditUrlDialog } from './url-edit.js';
import { initDetailsPanel } from './details.js';
import { ltr } from './format.js';
import { showMessage } from './ui.js';

const views = {
  auth: document.getElementById('auth-view'),
  dashboard: document.getElementById('dashboard-view'),
};
const userBar = document.getElementById('user-bar');
const currentUsername = document.getElementById('current-username');
const logoutButton = document.getElementById('logout-button');

const authView = initAuthView({ onLogin: showDashboard });
const detailsPanel = initDetailsPanel();
const urlsView = initUrlsView({
  onEdit: (url) => editUrlDialog.open(url),
  onShowDetails: (url) => detailsPanel.show(url),
  onChange: (urls) => detailsPanel.setUrls(urls),
});
const createUrlForm = initCreateUrlForm({
  getUrlCount: urlsView.count,
  onCreated: urlsView.upsert,
});
const editUrlDialog = initEditUrlDialog({
  onUpdated(updated) {
    urlsView.upsert(updated);
    urlsView.notify(
      `تنظیمات «${ltr(updated.url)}» ذخیره شد: بازهٔ پایش ${updated.interval_seconds} ثانیه، `
        + `آستانهٔ خطا ${updated.failure_threshold}.`,
      'success',
    );
  },
});

/* ==========================================================================
   View switching
   ========================================================================== */

function showAuth(message, type) {
  editUrlDialog.close();
  views.dashboard.hidden = true;
  userBar.hidden = true;
  urlsView.clear();
  createUrlForm.reset();
  detailsPanel.clear();
  views.auth.hidden = false;
  authView.showLogin(message, type);
}

function showDashboard() {
  const session = getSession();
  if (!session) {
    showAuth();
    return;
  }
  currentUsername.textContent = session.username;
  views.auth.hidden = true;
  userBar.hidden = false;
  views.dashboard.hidden = false;
  urlsView.load();
}

function logout(message, type) {
  clearSession();
  showAuth(message, type);
}

/* ==========================================================================
   Server settings
   ========================================================================== */

function initSettings() {
  const form = document.getElementById('settings-form');
  const input = document.getElementById('api-base-url');
  const resetButton = document.getElementById('settings-reset');
  const message = document.getElementById('settings-message');

  input.value = getApiBaseUrl();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value.trim();

    if (!isValidBaseUrl(value)) {
      showMessage(message, `آدرس باید با ${ltr('http://')} یا ${ltr('https://')} شروع شود.`, 'error');
      return;
    }

    setApiBaseUrl(value);
    input.value = getApiBaseUrl();
    showMessage(message, 'آدرس سرور ذخیره شد.', 'success');
  });

  resetButton.addEventListener('click', () => {
    resetApiBaseUrl();
    input.value = getApiBaseUrl();
    showMessage(message, 'آدرس پیش‌فرض (سرور شبیه‌سازی‌شده) تنظیم شد.', 'info');
  });
}

/* ==========================================================================
   Startup
   ========================================================================== */

logoutButton.addEventListener('click', () => {
  logout('از حساب کاربری خارج شدید.', 'info');
});

// Any 401 from a protected endpoint ends the session.
setUnauthorizedHandler(() => {
  logout('نشست شما منقضی شده یا معتبر نیست. لطفاً دوباره وارد شوید.', 'error');
});

initSettings();

if (getSession()) {
  showDashboard();
} else {
  showAuth();
}
