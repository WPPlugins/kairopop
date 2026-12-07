import { ApiError } from '@core/api/client';
import i18n from '@core/i18n';

/**
 * Resolve a merchant-facing error string from an API error code.
 * Unknown / internal codes fall back to `fallbackKey` (default `errors.generic`).
 */
export function errorMessage(
  error: unknown,
  fallbackKey = 'errors.generic',
): string {
  if (error instanceof ApiError) {
    const key = `errors.${error.code}`;
    if (i18n.exists(key)) {
      return i18n.t(key, error.details ?? {});
    }
    return i18n.t(fallbackKey);
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return i18n.t(fallbackKey);
}
