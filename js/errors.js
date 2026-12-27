/**
 * Converts API and network errors into user-friendly Persian messages.
 */
import { ApiError, NetworkError } from './api.js';
import { LIMITS } from './validation.js';

/** Messages for the `code` values defined in http-monitor.yaml. */
const MESSAGES_BY_CODE = {
  invalid_request: 'اطلاعات ارسال‌شده از نظر سرور معتبر نیست.',
  unauthorized: 'نشست شما معتبر نیست. لطفاً دوباره وارد شوید.',
  conflict: 'این نام کاربری قبلاً ثبت شده است.',
  url_limit_reached: `به سقف مجاز ${LIMITS.MAX_URLS_PER_USER} آدرس رسیده‌اید و امکان ثبت آدرس جدید نیست.`,
  not_found: 'آدرس مورد نظر پیدا نشد.',
  unsupported_media_type: 'قالب درخواست توسط سرور پذیرفته نشد.',
  internal_error: 'خطای داخلی سرور رخ داد. کمی بعد دوباره تلاش کنید.',
};

/** Fallback messages when the response has no known `code`. */
const MESSAGES_BY_STATUS = {
  400: MESSAGES_BY_CODE.invalid_request,
  401: MESSAGES_BY_CODE.unauthorized,
  404: 'منبع درخواستی پیدا نشد.',
  409: 'درخواست با وضعیت فعلی سرور تداخل دارد.',
  415: MESSAGES_BY_CODE.unsupported_media_type,
  500: MESSAGES_BY_CODE.internal_error,
};

/**
 * Returns a message describing `error`.
 * @param {unknown} error
 * @param {Record<string | number, string>} overrides context-specific messages,
 *   keyed by error code or HTTP status (e.g. `{ 401: 'wrong password' }`)
 */
export function errorMessage(error, overrides = {}) {
  if (error instanceof NetworkError) {
    return error.timeout
      ? 'سرور در زمان مناسب پاسخ نداد. دوباره تلاش کنید.'
      : 'ارتباط با سرور برقرار نشد. اتصال شبکه و آدرس سرور را بررسی کنید.';
  }

  if (error instanceof ApiError) {
    return overrides[error.code]
      ?? overrides[error.status]
      ?? MESSAGES_BY_CODE[error.code]
      ?? MESSAGES_BY_STATUS[error.status]
      ?? (error.status >= 500
        ? MESSAGES_BY_CODE.internal_error
        : `درخواست ناموفق بود (کد وضعیت ${error.status}).`);
  }

  console.error(error);
  return 'خطای غیرمنتظره‌ای رخ داد.';
}
