export type DiscoverPerson = {
  id: string;
  name: string;
  initials: string;
  designation: string;
  level?: number;
  levelName?: string;
  description: string;
  skills: string[];
  skillDetails?: DiscoverPersonSkill[];
  username?: string;
  avatarUrl?: string;
  location?: string | null;
  connectionStatus?: 'none' | 'sent' | 'received' | 'accepted';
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

export type DiscoveryPage = {
  people: DiscoverPerson[];
  nextCursor: string | null;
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
  contributorCount: number;
};
