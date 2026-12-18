import { router, type Href } from 'expo-router';
import { useCallback, useRef } from 'react';

export function useAppBack(fallback: Href = '/(tabs)/home') {
  const isNavigating = useRef(false);

  return useCallback(() => {
    if (isNavigating.current) return;
    isNavigating.current = true;

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(fallback);
    }

    setTimeout(() => {
      isNavigating.current = false;
    }, 350);
  }, [fallback]);
}
