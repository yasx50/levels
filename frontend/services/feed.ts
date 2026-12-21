import { requestApi } from '@/services/api';
import type { FeedPage } from '@/types/feed';

export type FeedScope = 'for-you' | 'connections';
export type FeedType = 'all' | 'projects' | 'achievements';

export function getNetworkFeed(
  scope: FeedScope,
  type: FeedType,
  cursor?: string,
): Promise<FeedPage> {
  const params = new URLSearchParams({
    scope,
    type,
    limit: '20',
  });
  if (cursor) params.set('cursor', cursor);
  return requestApi<FeedPage>(`/api/feed?${params.toString()}`);
}
