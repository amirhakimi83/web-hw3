/**
 * Application entry point: wires views and event listeners together.
 */
import {
  getApiBaseUrl,
  setApiBaseUrl,
  resetApiBaseUrl,
  isValidBaseUrl,
} from './config.js';
import { showMessage } from './ui.js';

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
      showMessage(message, 'آدرس باید با http:// یا https:// شروع شود.', 'error');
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

initSettings();
