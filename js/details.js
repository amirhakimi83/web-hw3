/**
 * "Monitoring details" panel: the user picks one of their URLs and a date,
 * then the daily statistics and the alerts of that URL are shown.
 */
import { initStatsView } from './stats.js';
import { initAlertsView } from './alerts.js';
import { validateDate } from './validation.js';
import { ltr, todayUtc } from './format.js';
import {
  showMessage,
  hideMessage,
  applyValidation,
  clearErrorsOnInput,
  clearFieldErrors,
  setBusy,
} from './ui.js';

export function initDetailsPanel() {
  const panel = document.getElementById('details-panel');
  const form = document.getElementById('details-form');
  const fieldset = document.getElementById('details-fieldset');
  const message = document.getElementById('details-message');
  const submitButton = form.querySelector('[type="submit"]');
  const { url_id: select, date: dateInput } = form.elements;

  const statsView = initStatsView();
  const alertsView = initAlertsView();

  /** The user's URLs, kept in sync with the URL list. */
  let urls = [];
  let latestSubmit = 0;

  clearErrorsOnInput(form);
  resetDate();

  function resetDate() {
    dateInput.value = todayUtc();
    dateInput.max = todayUtc();
  }

  /** Rebuilds the URL dropdown, keeping the current selection if possible. */
  function setUrls(newUrls) {
    const previous = select.value;
    urls = newUrls;

    select.replaceChildren(...urls.map((url) =>
      new Option(`${ltr(url.url)} (شناسهٔ ${url.id})`, String(url.id))));

    if (urls.some((url) => String(url.id) === previous)) {
      select.value = previous;
    } else {
      // The shown details belong to a URL that is no longer selected.
      statsView.clear();
      alertsView.clear();
    }

    const isEmpty = urls.length === 0;
    fieldset.disabled = isEmpty;
    if (isEmpty) {
      showMessage(message, 'برای مشاهدهٔ جزئیات پایش، ابتدا یک آدرس ثبت کنید.', 'info');
    } else {
      hideMessage(message);
    }
  }

  async function loadDetails(url, date) {
    const submitId = ++latestSubmit;
    setBusy(submitButton, true, 'در حال دریافت…');
    // Both views handle their own errors, so these promises never reject.
    await Promise.all([
      statsView.load(url, date),
      alertsView.load(url),
    ]);
    // Only the most recent request controls the button state.
    if (submitId === latestSubmit) {
      setBusy(submitButton, false);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const isValid = applyValidation([
      [select, select.value ? null : 'یک آدرس را انتخاب کنید.'],
      [dateInput, validateDate(dateInput.value)],
    ]);
    if (!isValid) {
      return;
    }

    const url = urls.find((item) => String(item.id) === select.value);
    loadDetails(url, dateInput.value);
  });

  /** Selects `url` (e.g. from a card button), scrolls to the panel and loads it. */
  function show(url) {
    select.value = String(url.id);
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.requestSubmit();
  }

  /** Removes all data, e.g. after logout. */
  function clear() {
    setUrls([]);
    statsView.clear();
    alertsView.clear();
    clearFieldErrors(form);
    resetDate();
  }

  return { setUrls, show, clear };
}
