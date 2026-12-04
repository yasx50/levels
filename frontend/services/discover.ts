import { requestApi } from '@/services/api';
import { getAllConnections } from '@/services/connections';
import {
  getUserLevel,
  getUserSkills,
  getUsers as getAllUsers,
} from '@/services/users';
import type {
  AvailableLevel,
  ConnectionRequest,
  DiscoverPerson,
  DiscoveryFeed,
} from '@/types/discover';

export { getAllUsers, getUserLevel, getUserSkills };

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

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function getDisplayType(userType: string | null | undefined) {
  if (!userType) return 'Skill Evolution Network member';
  return userType
    .toLowerCase()
    .split('_')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
}

function getYearsExperience(value: number | string | null | undefined) {
  if (value === null || value === undefined) return undefined;
  const years = Number(value);
  return Number.isFinite(years) && years >= 0 ? years : undefined;
}

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export async function getDiscoveryFeed(
  currentUserId: string,
): Promise<DiscoveryFeed> {
  const [users, sentRequests, receivedRequests, acceptedConnections] = await Promise.all([
    getAllUsers(),
    getSentConnectionRequests(),
    getReceivedConnectionRequests(),
    getAllConnections(),
  ]);
  const otherUsers = shuffle(users.filter((user) => user.id !== currentUserId));
  const people = await Promise.all(
    otherUsers.map(async (user): Promise<DiscoverPerson> => {
      const userSkills = await getUserSkills(user.id);
      const userLevel = await getUserLevel(user.id);
      const skillDetails = userSkills.flatMap((userSkill) =>
        userSkill.skill
          ? [
              {
                id: userSkill.skill.id,
                name: userSkill.skill.name,
                yearsExperience: getYearsExperience(
                  userSkill.yearsExperience,
                ),
              },
            ]
          : [],
      );
      const name = user.name.trim() || 'Member';

      return {
        id: user.id,
        name,
        initials: getInitials(name) || 'M',
        designation: getDisplayType(user.userType),
        description: user.bio?.trim() || 'Bio not provided.',
        skills: skillDetails.map((skill) => skill.name),
        skillDetails,
        avatarUrl: user.avatarUrl || undefined,
        level: userLevel.levelNumber,
      };
    }),
  );

  return {
    people,
    sentUserIds: sentRequests.map((request) => request.recipientId),
    receivedUserIds: receivedRequests.map((request) => request.requesterId),
    acceptedUserIds: acceptedConnections.map((connection) =>
      connection.requesterId === currentUserId
        ? connection.recipientId
        : connection.requesterId,
    ),
  };
}

export async function searchDiscoverPeople(_query: string): Promise<unknown> {
  // TODO: Implement with the shared API client once the endpoint, method, and response contract are known.
  throw new Error('Discover people search API integration is not implemented.');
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
