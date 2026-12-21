export type FeedActivityType =
  | 'PROJECT_CREATED'
  | 'SKILL_ADDED'
  | 'ACHIEVEMENT_ADDED'
  | 'EVIDENCE_VERIFIED'
  | 'RESEARCH_PUBLISHED'
  | 'EXPERIENCE_ADDED'
  | 'PROJECT_ACKNOWLEDGED'
  | 'CONNECTION_CREATED'
  | 'EVIDENCE_ADDED';

export type FeedActor = {
  id: string;
  name: string;
  avatarUrl: string | null;
  levelNumber: number;
  levelName: string | null;
};

export type FeedItem = {
  id: string;
  activityType: FeedActivityType;
  actor: FeedActor;
  actionText: string;
  sourceType: 'EVIDENCE' | 'USER_SKILL' | 'ACKNOWLEDGEMENT' | 'CONNECTION';
  sourceId: string;
  createdAt: string;
  mutualConnections: number;
  mutualSkills: number;
  connectedWithViewer: boolean;
  content: Record<string, unknown>;
  secondaryActor?: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
};

export type FeedPage = {
  items: FeedItem[];
  nextCursor: string | null;
};
