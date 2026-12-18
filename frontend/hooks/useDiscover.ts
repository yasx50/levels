import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import {
  cancelOutgoingConnectionRequest,
  getDiscoveryPeople,
  sendConnectionRequest,
} from '@/services/discover';
import { connectionKeys } from '@/hooks/useConnections';

export const discoverKeys = {
  all: ['discover'] as const,
  people: () => [...discoverKeys.all, 'people'] as const,
  feed: (userId: string, query: string) =>
    [...discoverKeys.people(), userId, query] as const,
  suggestedPeople: () => [...discoverKeys.people(), 'suggested'] as const,
  peopleSearch: (query: string) => [...discoverKeys.all, 'people', 'search', query] as const,
  skillsSearch: (query: string) => [...discoverKeys.all, 'skills', 'search', query] as const,
  projectsSearch: (query: string) => [...discoverKeys.all, 'projects', 'search', query] as const,
};

export function useDiscoveryFeed(
  userId: string,
  search = '',
  location = '',
) {
  const normalizedSearch = search.trim().replace(/\s+/g, ' ');
  const normalizedLocation = location.trim().replace(/\s+/g, ' ');
  const [debouncedFilters, setDebouncedFilters] = useState({
    search: normalizedSearch,
    location: normalizedLocation,
  });

  useEffect(() => {
    const timer = setTimeout(
      () =>
        setDebouncedFilters({
          search: normalizedSearch,
          location: normalizedLocation,
        }),
      300,
    );
    return () => clearTimeout(timer);
  }, [normalizedLocation, normalizedSearch]);

  return useInfiniteQuery({
    queryKey: [
      ...discoverKeys.feed(userId, debouncedFilters.search),
      debouncedFilters.location,
    ],
    queryFn: ({ pageParam }) =>
      getDiscoveryPeople(
        debouncedFilters.search,
        pageParam,
        debouncedFilters.location,
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(userId),
  });
}

export function useSendConnectionRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendConnectionRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: discoverKeys.people() });
      void queryClient.invalidateQueries({ queryKey: connectionKeys.outgoingRequests() });
    },
    onError: async () => {
      await queryClient.invalidateQueries({ queryKey: discoverKeys.people() });
      await queryClient.invalidateQueries({ queryKey: connectionKeys.outgoingRequests() });
    },
  });
}

export function useCancelOutgoingConnectionRequest() {
  return useMutation({ mutationFn: cancelOutgoingConnectionRequest });
}
