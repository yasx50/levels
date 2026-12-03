import { requestApi } from '@/services/api';
import type {
  ConnectionListResponse,
  ConnectionMutationResponse,
  ConnectionRequestRecord,
} from '@/types/connections';

export async function getAllConnections(): Promise<ConnectionRequestRecord[]> {
  const response = await requestApi<ConnectionListResponse>(
    '/api/connections/requests/accepted',
  );
  return response.data;
}

export async function getRecentConnections(): Promise<ConnectionRequestRecord[]> {
  const connections = await getAllConnections();
  return [...connections]
    .sort((a, b) =>
      (b.respondedAt ?? b.createdAt).localeCompare(a.respondedAt ?? a.createdAt),
    )
    .slice(0, 3);
}

export async function getConnectionStatistics(): Promise<{
  connections: number;
  pending: number;
}> {
  const [connections, incoming, outgoing] = await Promise.all([
    getAllConnections(),
    getIncomingConnectionRequests(),
    getOutgoingConnectionRequests(),
  ]);
  return {
    connections: connections.length,
    pending: incoming.length + outgoing.length,
  };
}

export async function getIncomingConnectionRequests(): Promise<
  ConnectionRequestRecord[]
> {
  const response = await requestApi<ConnectionListResponse>(
    '/api/connections/requests/received',
  );
  return response.data;
}

export async function getOutgoingConnectionRequests(): Promise<
  ConnectionRequestRecord[]
> {
  const response = await requestApi<ConnectionListResponse>(
    '/api/connections/requests/sent',
  );
  return response.data;
}

export function acceptConnectionRequest(
  requestId: string,
): Promise<ConnectionMutationResponse> {
  return requestApi<ConnectionMutationResponse>(
    `/api/connections/${encodeURIComponent(requestId)}/accept`,
    { method: 'PATCH' },
  );
}

export function rejectConnectionRequest(
  requestId: string,
): Promise<ConnectionMutationResponse> {
  return requestApi<ConnectionMutationResponse>(
    `/api/connections/${encodeURIComponent(requestId)}/reject`,
    { method: 'PATCH' },
  );
}

export function sendConnectionRequest(
  userId: string,
): Promise<ConnectionMutationResponse> {
  return requestApi<ConnectionMutationResponse>(
    `/api/connections/${encodeURIComponent(userId)}/request`,
    { method: 'POST' },
  );
}

export function blockUser(_userId: string): Promise<never> {
  return Promise.reject(
    new Error(
      'Blocking is not supported by the backend. No block API endpoint is available.',
    ),
  );
}

export async function getFollowingUsers(): Promise<never[]> {
  return [];
}

export function followUser(_userId: string): Promise<never> {
  return Promise.reject(
    new Error('Following users is not supported by the backend yet.'),
  );
}

export function unfollowUser(_userId: string): Promise<never> {
  return Promise.reject(
    new Error('Following users is not supported by the backend yet.'),
  );
}

export function searchUsersAndConnections(
  _query: string,
): Promise<never[]> {
  return Promise.resolve([]);
}

export function getConnectionDetails(
  _userId: string,
): Promise<never[]> {
  return Promise.resolve([]);
}
