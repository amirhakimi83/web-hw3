/**
 * "Register new URL" form: validates input and sends POST /urls.
 */
import { createUrl } from './api.js';
import { errorMessage } from './errors.js';
import { STATUS_LABELS, ltr } from './format.js';
import {
  LIMITS,
  parseInteger,
  validateUrl,
  validateInterval,
  validateThreshold,
} from './validation.js';
import {
  showMessage,
  hideMessage,
  applyValidation,
  clearErrorsOnInput,
  clearFieldErrors,
  setBusy,
} from './ui.js';

/**
 * @param {{
 *   getUrlCount: () => number,
 *   onCreated: (url: object) => void,
 * }} options
 *   getUrlCount returns how many URLs the user currently has (for the quota);
 *   onCreated receives the URL object returned by the server.
 */
export function initCreateUrlForm({ getUrlCount, onCreated }) {
  const form = document.getElementById('create-url-form');
  const message = document.getElementById('create-url-message');
  const submitButton = form.querySelector('[type="submit"]');
  const { url, interval_seconds: interval, failure_threshold: threshold } = form.elements;

  clearErrorsOnInput(form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideMessage(message);

    const urlValue = url.value.trim();
    const isValid = applyValidation([
      [url, validateUrl(urlValue)],
      [interval, validateInterval(interval.value)],
      [threshold, validateThreshold(threshold.value)],
    ]);
    if (!isValid) {
      return;
    }

    if (getUrlCount() >= LIMITS.MAX_URLS_PER_USER) {
      showMessage(
        message,
        `هر کاربر حداکثر ${LIMITS.MAX_URLS_PER_USER} آدرس می‌تواند ثبت کند و این سقف پر شده است.`,
        'error',
      );
      return;
    }

    setBusy(submitButton, true, 'در حال ثبت…');
    try {
      const created = await createUrl({
        url: urlValue,
        interval_seconds: parseInteger(interval.value),
        failure_threshold: parseInteger(threshold.value),
      });

      form.reset();
      showMessage(
        message,
        `آدرس «${ltr(created.url)}» با شناسهٔ ${created.id} ثبت شد. `
          + `وضعیت اولیه: ${STATUS_LABELS[created.status] ?? created.status}.`,
        'success',
      );
      onCreated(created);
    } catch (error) {
      showMessage(message, `ثبت آدرس ناموفق بود: ${errorMessage(error)}`, 'error');
    } finally {
      setBusy(submitButton, false);
    }
  });

  return {
    /** Restores the default values and clears messages, e.g. after logout. */
    reset() {
      form.reset();
      clearFieldErrors(form);
      hideMessage(message);
    },
  };
}
