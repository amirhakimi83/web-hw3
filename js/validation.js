/**
 * Client-side validation mirroring the constraints in http-monitor.yaml.
 * Each validator returns an error message, or null when the value is valid.
 */
import { ltr } from './format.js';

export const LIMITS = Object.freeze({
  USERNAME_MIN: 3,
  USERNAME_MAX: 32,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 64,
  URL_MAX: 2048,
  INTERVAL_MIN: 30,
  INTERVAL_MAX: 300,
  THRESHOLD_MIN: 0,
  THRESHOLD_MAX: 100,
  MAX_URLS_PER_USER: 20,
});

const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/;
const URL_PATTERN = /^https?:\/\//;
const INTEGER_PATTERN = /^-?\d+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** String length in Unicode code points, as JSON Schema counts it. */
function lengthOf(value) {
  return [...value].length;
}

/** Converts Persian (۰-۹) and Arabic (٠-٩) digits to ASCII digits. */
function toAsciiDigits(value) {
  return value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

/**
 * Parses a form value into an integer.
 * @returns {number} the integer, or NaN if the value is not a whole number
 */
export function parseInteger(value) {
  const text = toAsciiDigits(String(value).trim());
  return INTEGER_PATTERN.test(text) ? Number(text) : NaN;
}

/* ==========================================================================
   Authentication fields
   ========================================================================== */

export function validateUsername(username) {
  const { USERNAME_MIN: min, USERNAME_MAX: max } = LIMITS;
  if (!username) {
    return 'نام کاربری را وارد کنید.';
  }
  if (lengthOf(username) < min || lengthOf(username) > max) {
    return `نام کاربری باید بین ${min} تا ${max} کاراکتر باشد.`;
  }
  if (!USERNAME_PATTERN.test(username)) {
    return 'نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد و _ باشد.';
  }
  return null;
}

export function validatePassword(password) {
  const { PASSWORD_MIN: min, PASSWORD_MAX: max } = LIMITS;
  if (!password) {
    return 'گذرواژه را وارد کنید.';
  }
  if (lengthOf(password) < min || lengthOf(password) > max) {
    return `گذرواژه باید بین ${min} تا ${max} کاراکتر باشد.`;
  }
  return null;
}

/* ==========================================================================
   URL settings fields
   ========================================================================== */

export function validateUrl(url) {
  if (!url) {
    return 'آدرس اینترنتی را وارد کنید.';
  }
  if (!URL_PATTERN.test(url)) {
    return `آدرس باید با ${ltr('http://')} یا ${ltr('https://')} شروع شود.`;
  }
  if (lengthOf(url) > LIMITS.URL_MAX) {
    return `طول آدرس نباید بیشتر از ${LIMITS.URL_MAX} کاراکتر باشد.`;
  }
  if (!isParsableUrl(url)) {
    return 'آدرس وارد شده معتبر نیست.';
  }
  return null;
}

export function validateInterval(value) {
  return validateIntegerRange(value, LIMITS.INTERVAL_MIN, LIMITS.INTERVAL_MAX, 'بازهٔ پایش');
}

export function validateThreshold(value) {
  return validateIntegerRange(value, LIMITS.THRESHOLD_MIN, LIMITS.THRESHOLD_MAX, 'آستانهٔ خطا');
}

function validateIntegerRange(value, min, max, label) {
  if (String(value).trim() === '') {
    return `${label} را وارد کنید.`;
  }
  const number = parseInteger(value);
  if (Number.isNaN(number)) {
    return `${label} باید عدد صحیح باشد.`;
  }
  if (number < min || number > max) {
    return `${label} باید بین ${min} تا ${max} باشد.`;
  }
  return null;
}

/* ==========================================================================
   Statistics date (format: date → YYYY-MM-DD)
   ========================================================================== */

export function validateDate(value) {
  if (!value) {
    return 'تاریخ را انتخاب کنید.';
  }
  if (!DATE_PATTERN.test(value) || !isCalendarDate(value)) {
    return `تاریخ معتبر نیست (قالب صحیح: ${ltr('YYYY-MM-DD')}).`;
  }
  return null;
}

/** Rejects impossible dates such as 2026-02-30. */
function isCalendarDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isParsableUrl(value) {
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}
