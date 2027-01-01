import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Platform } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import {
  authClient,
  clearAuthToken,
  getAuthToken,
  setUnauthorizedHandler,
} from '@/services/auth';
import { uploadMyAvatar, type UserImageInput } from '@/services/users';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

type AuthUser = {
  id: string;
  name: string;
  email: string | null;
  image?: string | null;
};

export type SignUpInput = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  image?: UserImageInput;
};

type AuthContextValue = {
  status: AuthStatus;
  sessionError: string | null;
  user: AuthUser | null;
  updateAuthenticatedUser: (
    updates: Partial<Pick<AuthUser, 'name' | 'email' | 'image'>>,
  ) => void;
  signIn: (email: string, password: string) => Promise<void>;
  /** Creates the account and signs in. The photo is optional, so a failed upload is only reported. */
  signUp: (input: SignUpInput) => Promise<{ avatarFailed: boolean }>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  retrySession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Unable to verify your session.';
}

function getSignUpError(error: { code?: string; message?: string }) {
  if (error.code?.startsWith('USER_ALREADY_EXISTS')) {
    return 'That email is already registered. Try signing in instead.';
  }
  // The server reports a phone number that is already in use this way.
  if (error.code === 'FAILED_TO_CREATE_USER') {
    return 'We could not create your profile. That phone number may already be registered.';
  }
  return error.message ?? 'We could not create your profile. Please try again.';
}

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const handleUnauthorized = useCallback(() => {
    queryClient.clear();
    setUser(null);
    setSessionError(null);
    setStatus('unauthenticated');
  }, [queryClient]);

  const restoreSession = useCallback(async () => {
    setStatus('loading');
    setSessionError(null);

    try {
      const token = await getAuthToken();
      if (!token && Platform.OS !== 'web') {
        setUser(null);
        setStatus('unauthenticated');
        return;
      }

      const result = await authClient.getSession();
      if (result.error) {
        if (result.error.status === 401) {
          await clearAuthToken();
          setUser(null);
          setStatus('unauthenticated');
          return;
        }

        setSessionError(result.error.message ?? 'Unable to verify your session.');
        setStatus('error');
        return;
      }

      if (!result.data) {
        await clearAuthToken();
        setUser(null);
        setStatus('unauthenticated');
        return;
      }

      setUser(result.data.user);
      setStatus('authenticated');
    } catch (error) {
      setSessionError(getErrorMessage(error));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const unregister = setUnauthorizedHandler(handleUnauthorized);
    void restoreSession();
    return unregister;
  }, [handleUnauthorized, restoreSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    setSessionError(null);
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        throw new Error(result.error.message ?? 'Sign-in failed.');
      }

      const session = await authClient.getSession();
      if (session.error) {
        throw new Error(
          session.error.message ?? 'Unable to start your session.',
        );
      }

      if (!session.data) {
        throw new Error(
          'Sign-in succeeded, but no active session was returned.',
        );
      }

      setUser(session.data.user);
      setStatus('authenticated');
    } catch (error) {
      setUser(null);
      setSessionError(null);
      setStatus('unauthenticated');
      throw error;
    }
  }, []);

  const signUp = useCallback(async ({ image, ...account }: SignUpInput) => {
    setSessionError(null);
    const result = await authClient.signUp.email(account);
    if (result.error) {
      throw new Error(getSignUpError(result.error));
    }

    // Upload before changing status, which navigates away from the form.
    let avatarFailed = false;
    if (image) {
      try {
        await uploadMyAvatar(image);
      } catch {
        avatarFailed = true;
      }
    }

    setUser(result.data.user);
    setStatus('authenticated');
    return { avatarFailed };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSessionError(null);
    const result = await authClient.signIn.social({
      provider: 'google',
      // The Expo plugin turns "/" into a link back to the app.
      callbackURL: Platform.OS === 'web' ? window.location.origin : '/',
    });
    if (result.error) {
      throw new Error(result.error.message ?? 'Google sign-in failed.');
    }
    // On web the browser is already leaving for Google.
    if (Platform.OS !== 'web') {
      await restoreSession();
    }
  }, [restoreSession]);

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut();
    } finally {
      await clearAuthToken();
      handleUnauthorized();
    }
  }, [handleUnauthorized]);

  const updateAuthenticatedUser = useCallback(
    (updates: Partial<Pick<AuthUser, 'name' | 'email' | 'image'>>) => {
      setUser((current) => (current ? { ...current, ...updates } : current));
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      sessionError,
      user,
      updateAuthenticatedUser,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      retrySession: restoreSession,
    }),
    [
      status,
      sessionError,
      user,
      updateAuthenticatedUser,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      restoreSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return value;
}

export { getErrorMessage };
