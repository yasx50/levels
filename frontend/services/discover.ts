import { requestApi } from '@/services/api';
import type {
  AvailableLevel,
  ConnectionRequest,
  DiscoveryPage,
} from '@/types/discover';

type ConnectionRequestList = {
  success: boolean;
  message: string;
  data: ConnectionRequest[];
};

type ConnectionRequestResult = {
  success: boolean;
  message: string;
  data: {
    id: string;
    requesterId: string;
    recipientId: string;
    status: string;
    createdAt: string;
  };
};

export function getAllSkills(): Promise<
  { id: string; name: string; category: string | null }[]
> {
  return requestApi('/api/skills');
}

export function getAvailableLevels(): Promise<AvailableLevel[]> {
  return requestApi('/api/levels');
}

export async function getSentConnectionRequests(): Promise<ConnectionRequest[]> {
  const response = await requestApi<ConnectionRequestList>(
    '/api/connections/requests/sent',
  );
  return response.data;
}

export async function getReceivedConnectionRequests(): Promise<ConnectionRequest[]> {
  const response = await requestApi<ConnectionRequestList>(
    '/api/connections/requests/received',
  );
  return response.data;
}

export function sendConnectionRequest(
  userId: string,
): Promise<ConnectionRequestResult> {
  return requestApi<ConnectionRequestResult>(
    `/api/connections/${encodeURIComponent(userId)}/request`,
    { method: 'POST' },
  );
}

export async function getDiscoveryPeople(
  query: string,
  cursor?: string,
  location?: string,
): Promise<DiscoveryPage> {
  const params = new URLSearchParams({ limit: '20' });
  if (query) params.set('q', query);
  if (cursor) params.set('cursor', cursor);
  if (location?.trim()) params.set('location', location.trim());
  return requestApi<DiscoveryPage>(
    `/api/discovery/people?${params.toString()}`,
  );
}

export function searchDiscoverPeople(
  query: string,
  cursor?: string,
  location?: string,
) {
  return getDiscoveryPeople(query, cursor, location);
}

export async function cancelOutgoingConnectionRequest(_userId: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint, payload, and response contract are known.
  throw new Error('Cancel outgoing connection request API integration is not implemented.');
}

export async function getDiscoverUserDetails(_userId: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover user details API integration is not implemented.');
}

export async function getDiscoverableSkills(): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover skills API integration is not implemented.');
}

export async function searchDiscoverSkills(_query: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover skills search API integration is not implemented.');
}

export async function getPeopleAssociatedWithSkill(_skillId: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Skill people API integration is not implemented.');
}

export async function getDiscoverSkillDetails(_skillId: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover skill details API integration is not implemented.');
}

export async function getSuggestedProjects(): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover projects API integration is not implemented.');
}

export async function getAllDiscoverableProjects(): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover projects API integration is not implemented.');
}

export async function searchDiscoverProjects(_query: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover projects search API integration is not implemented.');
}

export async function getDiscoverProjectDetails(_projectId: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover project details API integration is not implemented.');
}

export async function getProjectContributors(_projectId: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint and response contract are known.
  throw new Error('Discover project contributors API integration is not implemented.');
}
