import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { API_BASE_URL } from '@/constants/api';

// Web keeps the bearer token here. On phones the Expo plugin keeps the session
// cookie in SecureStore instead.
const AUTH_TOKEN_KEY = 'sen.better-auth-token';
const STORAGE_PREFIX = 'sen';
const SESSION_COOKIE = /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=([^;]+)/;

let unauthorizedHandler: (() => void) | undefined;

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = undefined;
    }
  };
}

export function notifyUnauthorized() {
  unauthorizedHandler?.();
}

export async function getAuthToken(): Promise<string | undefined> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') {
      return undefined;
    }
    return window.localStorage.getItem(AUTH_TOKEN_KEY) ?? undefined;
  }
  // The cookie value is the same signed token the API and chat accept as Bearer.
  return (await authClient.getCookie()).match(SESSION_COOKIE)?.[1];
}

export async function clearAuthToken() {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
    return;
  }
  await Promise.all([
    SecureStore.deleteItemAsync(`${STORAGE_PREFIX}_cookie`),
    SecureStore.deleteItemAsync(`${STORAGE_PREFIX}_session_data`),
    // Left over from versions that stored the token directly.
    SecureStore.deleteItemAsync(AUTH_TOKEN_KEY),
  ]);
}

const configuredScheme = Constants.expoConfig?.scheme;
const appScheme =
  (Array.isArray(configuredScheme) ? configuredScheme[0] : configuredScheme) ??
  'frontend';

export const authClient = createAuthClient({
  baseURL: `${API_BASE_URL}/api/auth`,
  plugins: [
    // Sends the app's origin and session cookie, which native requests lack.
    expoClient({
      scheme: appScheme,
      storagePrefix: STORAGE_PREFIX,
      storage: SecureStore,
    }),
  ],
  fetchOptions: {
    credentials: 'include',
    ...(Platform.OS === 'web'
      ? { auth: { type: 'Bearer' as const, token: getAuthToken } }
      : {}),
    onSuccess: async ({ response }) => {
      const token = response.headers.get('set-auth-token');
      if (token && Platform.OS === 'web' && typeof window !== 'undefined') {
        window.localStorage.setItem(AUTH_TOKEN_KEY, token);
      }
    },
    onError: async ({ response }) => {
      if (response.status === 401) {
        await clearAuthToken();
        notifyUnauthorized();
      }
    },
  },
});
