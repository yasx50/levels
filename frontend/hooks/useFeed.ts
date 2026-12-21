import { useInfiniteQuery } from '@tanstack/react-query';

import { getNetworkFeed, type FeedScope, type FeedType } from '@/services/feed';

export const feedKeys = {
  all: ['feed'] as const,
  network: (scope: FeedScope, type: FeedType) =>
    [...feedKeys.all, scope, type] as const,
};

export function useNetworkFeed(
  userId: string,
  scope: FeedScope,
  type: FeedType,
) {
  return useInfiniteQuery({
    queryKey: feedKeys.network(scope, type),
    queryFn: ({ pageParam }) =>
      getNetworkFeed(scope, type, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(userId),
  });
}
