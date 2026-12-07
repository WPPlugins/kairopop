import i18n from '@core/i18n';
import type { ApiErrorBody } from '@core/types/store';

type ErrorPayload = ApiErrorBody | { detail?: unknown };

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor(status: number, body: ErrorPayload) {
    const parsed = parseErrorPayload(status, body);
    super(parsed.message);
    this.name = 'ApiError';
    this.code = parsed.code;
    this.status = status;
    this.details = parsed.details;
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  getSessionToken: () => Promise<string>;
}

export interface DownloadedFile {
  blob: Blob;
  filename: string | null;
}

export function createApiClient({ baseUrl, getSessionToken }: ApiClientOptions) {
  async function send(path: string, init: RequestInit, retryOn401: boolean): Promise<Response> {
    const token = await getSessionToken();
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    headers.set('Content-Type', 'application/json');
    if (typeof window !== 'undefined' && window.location?.origin) {
      headers.set('X-App-Origin', window.location.origin);
    }

    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
    });

    if (response.status === 401 && retryOn401) {
      await new Promise((resolve) => window.setTimeout(resolve, 400));
      return send(path, init, false);
    }

    if (!response.ok) {
      let body: ErrorPayload;
      try {
        body = (await response.json()) as ErrorPayload;
      } catch {
        throw new Error(httpFailureMessage(response.status));
      }
      throw new ApiError(response.status, body);
    }

    return response;
  }

  async function request<T>(
    path: string,
    init: RequestInit = {},
    retryOn401 = true,
  ): Promise<T> {
    const response = await send(path, init, retryOn401);

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  async function download(path: string, init: RequestInit = {}): Promise<DownloadedFile> {
    const response = await send(path, init, true);
    return {
      blob: await response.blob(),
      filename: filenameFromDisposition(response.headers.get('Content-Disposition')),
    };
  }

  return { request, download };
}

function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const match = /filename="?([^";]+)"?/i.exec(header);
  return match ? match[1] : null;
}

export type ApiClient = ReturnType<typeof createApiClient>;

function httpFailureMessage(
  status: number,
  prefix = i18n.t('errors.requestFailed'),
): string {
  if (status === 502) {
    return i18n.t('errors.shopify502');
  }
  if (status === 530) {
    return i18n.t('errors.tunnel530');
  }
  return i18n.t('errors.httpStatus', { prefix, status });
}

function parseErrorPayload(
  status: number,
  body: ErrorPayload,
): { message: string; code: string; details?: Record<string, unknown> } {
  if ('error' in body && body.error?.message) {
    return {
      message: body.error.message,
      code: body.error.code,
      details: body.error.details,
    };
  }

  const detail = 'detail' in body ? body.detail : undefined;
  if (typeof detail === 'string') {
    return { message: detail, code: status === 422 ? 'validation_error' : 'request_failed' };
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string; loc?: unknown[] };
    const field = Array.isArray(first.loc)
      ? first.loc.filter((part) => part !== 'body' && part !== 'query').join('.')
      : '';
    const msg = first.msg ?? i18n.t('errors.invalidRequest');
    return {
      message: field ? `${field}: ${msg}` : msg,
      code: 'validation_error',
    };
  }

  return {
    message: httpFailureMessage(status),
    code: 'request_failed',
  };
}
