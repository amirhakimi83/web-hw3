/**
 * Daily statistics: GET /urls/{id}/statistics?date=YYYY-MM-DD,
 * shown as three numbers and a CSS bar chart (successful vs failed).
 */
import { getDailyStatistics } from './api.js';
import { errorMessage } from './errors.js';
import { formatDate, formatPercent, ltr } from './format.js';
import { showMessage, hideMessage } from './ui.js';

export function initStatsView() {
  const section = document.getElementById('stats');
  const subtitle = document.getElementById('stats-subtitle');
  const message = document.getElementById('stats-message');
  const content = document.getElementById('stats-content');
  const chart = document.getElementById('stats-chart');
  const values = {
    total: document.getElementById('stats-total'),
    successful: document.getElementById('stats-successful'),
    failed: document.getElementById('stats-failed'),
  };

  /** Incremented on every request so that stale responses can be ignored. */
  let latestRequest = 0;

  function setBar(name, count, total) {
    const bar = document.getElementById(`stats-bar-${name}`);
    const value = document.getElementById(`stats-value-${name}`);
    const percent = total > 0 ? (count / total) * 100 : 0;
    bar.style.width = `${percent}%`;
    value.textContent = `${count} (${formatPercent(count, total)})`;
  }

  function setSubtitle(url, date) {
    subtitle.textContent = `${ltr(url.url)} · ${formatDate(date)} (${ltr(`${date} UTC`)})`;
  }

  function render(url, stats) {
    setSubtitle(url, stats.date);
    values.total.textContent = String(stats.total_checks);
    values.successful.textContent = String(stats.successful_checks);
    values.failed.textContent = String(stats.failed_checks);

    if (stats.total_checks === 0) {
      chart.hidden = true;
      showMessage(message, 'در این روز هیچ بررسی‌ای برای این آدرس ثبت نشده است.', 'info');
    } else {
      chart.hidden = false;
      hideMessage(message);
      setBar('successful', stats.successful_checks, stats.total_checks);
      setBar('failed', stats.failed_checks, stats.total_checks);
    }
    content.hidden = false;
  }

  /**
   * Fetches and shows the statistics of `url` for `date` (YYYY-MM-DD, UTC day).
   * @param {{ id: number, url: string }} url
   * @param {string} date
   */
  async function load(url, date) {
    const requestId = ++latestRequest;

    section.hidden = false;
    content.hidden = true;
    setSubtitle(url, date);
    showMessage(message, 'در حال دریافت آمار…', 'loading');

    try {
      const stats = await getDailyStatistics(url.id, date);
      if (requestId === latestRequest) {
        render(url, stats);
      }
    } catch (error) {
      if (requestId === latestRequest) {
        showMessage(message, `دریافت آمار ناموفق بود: ${errorMessage(error)}`, 'error');
      }
    }
  }

  function clear() {
    latestRequest++;
    section.hidden = true;
    content.hidden = true;
    hideMessage(message);
  }

  return { load, clear };
}
