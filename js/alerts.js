/**
 * Alerts of one URL: GET /urls/{id}/alerts (newest first, as sent by the server).
 * Detecting failures and creating alerts is the backend's job; the UI only
 * displays what it receives.
 */
import { listAlerts } from './api.js';
import { errorMessage } from './errors.js';
import { formatDateTime, ltr } from './format.js';
import { showMessage, hideMessage } from './ui.js';

export function initAlertsView() {
  const section = document.getElementById('alerts');
  const subtitle = document.getElementById('alerts-subtitle');
  const message = document.getElementById('alerts-message');
  const list = document.getElementById('alert-list');
  const template = document.getElementById('alert-item-template');

  /** Incremented on every request so that stale responses can be ignored. */
  let latestRequest = 0;

  function renderAlert(alert) {
    const item = template.content.firstElementChild.cloneNode(true);
    const field = (name) => item.querySelector(`[data-field="${name}"]`);

    const time = field('created-at');
    time.dateTime = alert.created_at;
    time.textContent = formatDateTime(alert.created_at);
    time.title = alert.created_at;

    field('failure-count').textContent = String(alert.failure_count);
    field('failure-threshold').textContent = String(alert.failure_threshold);
    return item;
  }

  function render(url, alerts) {
    list.replaceChildren(...alerts.map(renderAlert));

    if (alerts.length === 0) {
      subtitle.textContent = ltr(url.url);
      showMessage(message, 'برای این آدرس هیچ هشداری ثبت نشده است.', 'success');
    } else {
      subtitle.textContent = `${ltr(url.url)} · ${alerts.length} هشدار، جدیدترین در ابتدا`;
      hideMessage(message);
    }
  }

  /**
   * Fetches and shows all alerts of `url`.
   * @param {{ id: number, url: string }} url
   */
  async function load(url) {
    const requestId = ++latestRequest;

    section.hidden = false;
    list.replaceChildren();
    subtitle.textContent = ltr(url.url);
    showMessage(message, 'در حال دریافت هشدارها…', 'loading');

    try {
      const alerts = await listAlerts(url.id);
      if (requestId === latestRequest) {
        render(url, alerts);
      }
    } catch (error) {
      if (requestId === latestRequest) {
        showMessage(message, `دریافت هشدارها ناموفق بود: ${errorMessage(error)}`, 'error');
      }
    }
  }

  function clear() {
    latestRequest++;
    section.hidden = true;
    list.replaceChildren();
    hideMessage(message);
  }

  return { load, clear };
}
