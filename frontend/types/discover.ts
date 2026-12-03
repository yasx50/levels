export type DiscoverPerson = {
  id: string;
  name: string;
  initials: string;
  designation: string;
  level?: number;
  description: string;
  skills: string[];
  skillDetails?: DiscoverPersonSkill[];
  username?: string;
  avatarUrl?: string;
};

export type DiscoverPersonSkill = {
  id: string;
  name: string;
  yearsExperience?: number;
};

export type DiscoveryUser = {
  id: string;
  name: string;
  userType?: string | null;
  avatarUrl?: string | null;
};

export type DiscoveryUserSkill = {
  skill?: {
    id: string;
    name: string;
  } | null;
  yearsExperience?: number | string | null;
};

export type ConnectionRequest = {
  requesterId: string;
  recipientId: string;
  status?: string;
};

export type DiscoveryFeed = {
  people: DiscoverPerson[];
  sentUserIds: string[];
  receivedUserIds: string[];
  acceptedUserIds: string[];
};

export type AvailableLevel = {
  levelNumber: number;
  name: string;
  scoreThreshold: number | string;
};

export type UserLevel = {
  userId: string;
  score: number | string;
  levelNumber: number;
  level: AvailableLevel | null;
};

export type DiscoverSkill = {
  id: string;
  name: string;
  category: string;
  peopleCount: number;
  description: string;
  highlight: string;
};

export type DiscoverProject = {
  id: string;
  title: string;
  description: string;
  category: string;
  technologies: string[];
  ownerId: string;
  ownerName: string;
  ownerInitials: string;
  contributorCount: number;
};
