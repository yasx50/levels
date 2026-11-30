import { API_BASE_URL } from '@/constants/api';
import {
  clearAuthToken,
  getAuthToken,
  notifyUnauthorized,
} from '@/services/auth';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
};

function getResponseMessage(body: string, status: number) {
  if (status >= 500) {
    return 'The server could not complete your request. Please try again.';
  }

  if (body) {
    try {
      const payload: unknown = JSON.parse(body);
      if (
        payload &&
        typeof payload === 'object' &&
        'message' in payload &&
        typeof payload.message === 'string'
      ) {
        return payload.message;
      }
      if (
        payload &&
        typeof payload === 'object' &&
        'message' in payload &&
        Array.isArray(payload.message) &&
        payload.message.every((message) => typeof message === 'string')
      ) {
        return payload.message.join(' ');
      }
    } catch {
      return `Request failed (${status}).`;
    }
  }

  return `Request failed (${status}).`;
}

export async function requestApi<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const token = await getAuthToken();
  const { body, method = 'GET' } = options;
  const isFormData = body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body !== undefined && !isFormData
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    method,
    ...(body !== undefined
      ? { body: isFormData ? body : JSON.stringify(body) }
      : {}),
  });

  if (response.status === 401) {
    await clearAuthToken();
    notifyUnauthorized();
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }

  if (!response.ok) {
    const body = await response.text();
    throw new ApiError(getResponseMessage(body, response.status), response.status);
  }

  return (await response.json()) as T;
}
