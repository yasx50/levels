import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  cancelOutgoingConnectionRequest,
  getDiscoveryFeed,
  sendConnectionRequest,
} from '@/services/discover';
import type { DiscoveryFeed } from '@/types/discover';
import { connectionKeys } from '@/hooks/useConnections';

export const discoverKeys = {
  all: ['discover'] as const,
  people: () => [...discoverKeys.all, 'people'] as const,
  feed: (userId: string) => [...discoverKeys.people(), userId] as const,
  suggestedPeople: () => [...discoverKeys.people(), 'suggested'] as const,
  peopleSearch: (query: string) => [...discoverKeys.all, 'people', 'search', query] as const,
  skillsSearch: (query: string) => [...discoverKeys.all, 'skills', 'search', query] as const,
  projectsSearch: (query: string) => [...discoverKeys.all, 'projects', 'search', query] as const,
};

export function useDiscoveryFeed(userId: string) {
  return useQuery({
    queryKey: discoverKeys.feed(userId),
    queryFn: () => getDiscoveryFeed(userId),
    enabled: Boolean(userId),
  });
}

export function useSendConnectionRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendConnectionRequest,
    onSuccess: (_result, userId) => {
      queryClient.setQueriesData<DiscoveryFeed>(
        { queryKey: discoverKeys.people() },
        (feed) =>
          feed
            ? {
                ...feed,
                sentUserIds: Array.from(
                  new Set([...feed.sentUserIds, userId]),
                ),
              }
            : feed,
      );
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
