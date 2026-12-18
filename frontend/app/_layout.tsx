import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Redirect, router, Stack, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AuthColors } from '@/constants/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function RouteGate() {
  const { status } = useAuth();
  const segments = useSegments();
  const isHandlingRootBack = useRef(false);
  const fallbackRoute =
    status === 'authenticated' ? '/(tabs)/home' : '/(auth)/login';

  useEffect(() => {
    if (Platform.OS !== 'android' || status === 'loading') return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (router.canGoBack()) return false;
        if (isHandlingRootBack.current) return true;

        isHandlingRootBack.current = true;
        router.replace(fallbackRoute);
        setTimeout(() => {
          isHandlingRootBack.current = false;
        }, 350);
        return true;
      },
    );

    return () => subscription.remove();
  }, [fallbackRoute, status]);

  if (status === 'loading') {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={AuthColors.primary} />
      </View>
    );
  }

  const inAuthGroup = segments[0] === '(auth)';

  if (status === 'authenticated' && inAuthGroup) {
    return <Redirect href="/(tabs)/home" />;
  }

  if (status !== 'authenticated' && !inAuthGroup) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="skills/add" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouteGate />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: AuthColors.background,
    flex: 1,
    justifyContent: 'center',
  },
});
