/**
 * Dialog for editing monitoring settings: PATCH /urls/{id}.
 * Only interval_seconds and failure_threshold can change; the URL is read-only.
 */
import { updateUrl } from './api.js';
import { errorMessage } from './errors.js';
import { parseInteger, validateInterval, validateThreshold } from './validation.js';
import {
  showMessage,
  hideMessage,
  applyValidation,
  clearErrorsOnInput,
  clearFieldErrors,
  setBusy,
} from './ui.js';

/**
 * @param {{ onUpdated: (url: object) => void }} options
 *   onUpdated receives the updated URL object returned by the server.
 */
export function initEditUrlDialog({ onUpdated }) {
  const dialog = document.getElementById('edit-url-dialog');
  const form = document.getElementById('edit-url-form');
  const address = document.getElementById('edit-url-address');
  const message = document.getElementById('edit-url-message');
  const cancelButton = document.getElementById('edit-url-cancel');
  const submitButton = form.querySelector('[type="submit"]');
  const { interval_seconds: interval, failure_threshold: threshold } = form.elements;

  /** The URL being edited, as last received from the server. */
  let current = null;

  clearErrorsOnInput(form);
  cancelButton.addEventListener('click', () => dialog.close());

  /** Opens the dialog pre-filled with the current settings of `item`. */
  function open(item) {
    current = item;
    address.textContent = item.url;
    interval.value = item.interval_seconds;
    threshold.value = item.failure_threshold;
    clearFieldErrors(form);
    hideMessage(message);
    dialog.showModal();
    interval.focus();
  }

  function close() {
    if (dialog.open) {
      dialog.close();
    }
  }

  /** Returns only the fields whose value differs from the current settings. */
  function collectChanges() {
    const changes = {};
    const newInterval = parseInteger(interval.value);
    const newThreshold = parseInteger(threshold.value);

    if (newInterval !== current.interval_seconds) {
      changes.interval_seconds = newInterval;
    }
    if (newThreshold !== current.failure_threshold) {
      changes.failure_threshold = newThreshold;
    }
    return changes;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideMessage(message);

    const isValid = applyValidation([
      [interval, validateInterval(interval.value)],
      [threshold, validateThreshold(threshold.value)],
    ]);
    if (!isValid) {
      return;
    }

    // The contract requires at least one property (minProperties: 1).
    const changes = collectChanges();
    if (Object.keys(changes).length === 0) {
      showMessage(message, 'مقداری تغییر نکرده است.', 'info');
      return;
    }

    setBusy(submitButton, true, 'در حال ذخیره…');
    try {
      const updated = await updateUrl(current.id, changes);
      close();
      onUpdated(updated);
    } catch (error) {
      showMessage(message, `ذخیرهٔ تغییرات ناموفق بود: ${errorMessage(error)}`, 'error');
    } finally {
      setBusy(submitButton, false);
    }
  });

  return { open, close };
}
