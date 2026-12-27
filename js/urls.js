/**
 * Monitored URLs panel: fetches GET /urls and renders one card per URL.
 * Card actions (e.g. "edit") are reported to the caller through callbacks.
 */
import { listUrls } from './api.js';
import { errorMessage } from './errors.js';
import { LIMITS } from './validation.js';
import { STATUS_LABELS, formatDateTime, formatTime } from './format.js';
import { showMessage, hideMessage, setBusy } from './ui.js';

const SAFE_LINK_PATTERN = /^https?:\/\//i;

/**
 * @param {{
 *   onEdit: (url: object) => void,
 *   onShowDetails: (url: object) => void,
 *   onChange: (urls: object[]) => void,
 * }} callbacks
 *   onEdit / onShowDetails run when the matching card button is clicked;
 *   onChange runs whenever the list of URLs changes.
 */
export function initUrlsView({ onEdit, onShowDetails, onChange }) {
  const list = document.getElementById('url-list');
  const template = document.getElementById('url-card-template');
  const refreshButton = document.getElementById('urls-refresh');
  const message = document.getElementById('urls-message');
  const meta = document.getElementById('urls-meta');
  const summary = document.getElementById('urls-summary');

  /** Last list received from the server. */
  let urls = [];
  /** When the list was last fetched with GET /urls. */
  let lastLoadedAt = null;

  /* ------------------------------ Rendering ------------------------------ */

  function render() {
    list.replaceChildren(...urls.map(renderCard));
    renderSummary();

    if (urls.length === 0) {
      showMessage(message, 'هنوز آدرسی ثبت نکرده‌اید.', 'info');
    }
    onChange(urls);
  }

  function renderCard(item) {
    const card = template.content.firstElementChild.cloneNode(true);
    const field = (name) => card.querySelector(`[data-field="${name}"]`);

    card.dataset.id = item.id;
    card.dataset.status = item.status;

    const badge = field('status');
    badge.textContent = STATUS_LABELS[item.status] ?? item.status;
    badge.dataset.status = item.status;

    const link = field('url');
    link.textContent = item.url;
    if (SAFE_LINK_PATTERN.test(item.url)) {
      link.href = item.url;
    }

    field('interval').textContent = `${item.interval_seconds} ثانیه`;
    field('threshold').textContent = String(item.failure_threshold);

    const failures = field('failures');
    failures.textContent = String(item.consecutive_failures);
    failures.classList.toggle('text-down', item.consecutive_failures > 0);

    renderLastCheck(item, field('last-checked'), field('last-status-code'));

    card.querySelector('[data-action="edit"]')
      .setAttribute('aria-label', `ویرایش تنظیمات ${item.url}`);
    card.querySelector('[data-action="details"]')
      .setAttribute('aria-label', `جزئیات پایش ${item.url}`);
    return card;
  }

  function renderLastCheck(item, timeElement, codeElement) {
    if (item.last_checked_at === null) {
      timeElement.textContent = 'هنوز بررسی‌ای انجام نشده است';
      timeElement.classList.add('text-muted');
      codeElement.textContent = '—';
      codeElement.classList.add('text-muted');
      return;
    }

    timeElement.textContent = formatDateTime(item.last_checked_at);
    timeElement.title = item.last_checked_at;

    if (item.last_status_code === null) {
      // Checked, but no HTTP response was received (e.g. timeout, DNS error).
      codeElement.textContent = 'بدون پاسخ';
      codeElement.classList.add('text-down');
    } else {
      const isSuccess = item.last_status_code >= 200 && item.last_status_code < 400;
      codeElement.textContent = String(item.last_status_code);
      codeElement.classList.add(isSuccess ? 'text-up' : 'text-down');
    }
  }

  /** Shows how many URLs are in each status, plus the quota usage. */
  function renderSummary() {
    meta.textContent = `${urls.length} از ${LIMITS.MAX_URLS_PER_USER} آدرس مجاز`;
    if (lastLoadedAt) {
      meta.textContent += ` · به‌روزرسانی: ${formatTime(lastLoadedAt)}`;
    }

    const items = Object.entries(STATUS_LABELS)
      .map(([status, label]) => ({
        status,
        label,
        count: urls.filter((url) => url.status === status).length,
      }))
      .filter(({ count }) => count > 0)
      .map(({ status, label, count }) => {
        const chip = document.createElement('li');
        chip.className = 'status-badge';
        chip.dataset.status = status;
        chip.textContent = `${label}: ${count}`;
        return chip;
      });

    summary.replaceChildren(...items);
    summary.hidden = items.length === 0;
  }

  /* ------------------------------- Loading ------------------------------- */

  async function load() {
    setBusy(refreshButton, true, 'در حال دریافت…');
    showMessage(message, 'در حال دریافت فهرست آدرس‌ها…', 'loading');
    try {
      urls = await listUrls();
      lastLoadedAt = new Date();
      hideMessage(message);
      render();
    } catch (error) {
      // Keep the previous list visible and explain what went wrong.
      showMessage(message, `دریافت فهرست ناموفق بود: ${errorMessage(error)}`, 'error');
    } finally {
      setBusy(refreshButton, false);
    }
  }

  /**
   * Inserts or replaces a URL returned by the server (POST/PATCH response)
   * and highlights its card. The list stays sorted by id, like GET /urls.
   */
  function upsert(item) {
    const exists = urls.some((url) => url.id === item.id);
    urls = exists
      ? urls.map((url) => (url.id === item.id ? item : url))
      : [...urls, item].sort((a, b) => a.id - b.id);

    hideMessage(message);
    render();
    highlightCard(item.id);
  }

  function highlightCard(id) {
    const card = list.querySelector(`[data-id="${id}"]`);
    if (!card) {
      return;
    }
    card.classList.add('is-highlighted');
    card.addEventListener('animationend', () => card.classList.remove('is-highlighted'), { once: true });
    card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /** Removes all data, e.g. after logout. */
  function clear() {
    urls = [];
    lastLoadedAt = null;
    list.replaceChildren();
    summary.replaceChildren();
    summary.hidden = true;
    meta.textContent = '';
    hideMessage(message);
  }

  /** Shows a message above the list, e.g. the result of an edit. */
  function notify(text, type = 'info') {
    showMessage(message, text, type);
  }

  refreshButton.addEventListener('click', load);

  // One listener for all card buttons (event delegation).
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) {
      return;
    }
    const id = Number(button.closest('.url-card').dataset.id);
    const item = urls.find((url) => url.id === id);
    if (!item) {
      return;
    }
    if (button.dataset.action === 'edit') {
      onEdit(item);
    } else if (button.dataset.action === 'details') {
      onShowDetails(item);
    }
  });

  return {
    load,
    clear,
    upsert,
    notify,
    count: () => urls.length,
  };
}
