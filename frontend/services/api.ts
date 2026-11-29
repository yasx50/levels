import { Platform } from 'react-native';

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
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    method,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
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
