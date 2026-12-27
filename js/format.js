/**
 * Formatting helpers for values received from the API.
 * Dates use the Persian (Jalali) calendar with Latin digits,
 * shown in the user's local time zone.
 */

const LOCALE = 'fa-IR-u-nu-latn';

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const timeFormatter = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

// Statistics dates are UTC days, so they are formatted in UTC
// (otherwise the day could shift in time zones behind UTC).
const utcDateFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'long',
  timeZone: 'UTC',
});

const percentFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

/**
 * Wraps left-to-right text (URLs, "http://", ...) in Unicode isolate marks
 * so it renders correctly inside right-to-left Persian sentences.
 */
export function ltr(text) {
  return `⁦${text}⁩`;
}

/** Persian labels for the monitoring `status` enum. */
export const STATUS_LABELS = Object.freeze({
  pending: 'در انتظار بررسی',
  up: 'در دسترس',
  down: 'خارج از دسترس',
});

/** Formats an ISO 8601 date-time (e.g. "2026-12-05T12:02:30Z"). */
export function formatDateTime(isoString) {
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? isoString : dateTimeFormatter.format(date);
}

/** Formats the time part of a Date object. */
export function formatTime(date) {
  return timeFormatter.format(date);
}

/** Formats a calendar date (e.g. "2026-12-05") as a Persian date. */
export function formatDate(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? isoDate : utcDateFormatter.format(date);
}

/** Formats `part / total` as a percentage, e.g. "96%". */
export function formatPercent(part, total) {
  return `${percentFormatter.format(total > 0 ? (part / total) * 100 : 0)}%`;
}

/** Today's date in UTC as YYYY-MM-DD. */
export function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}
