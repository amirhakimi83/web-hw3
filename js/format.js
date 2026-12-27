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
