export type LevelRequirementKey =
  | 'skills'
  | 'field'
  | 'profilePhoto'
  | 'projects'
  | 'projectLinks'
  | 'validatedProjects'
  | 'ackGivers'
  | 'higherLevelGivers'
  | 'connections'
  | 'accountAge'
  | 'manualTrustReview';

export type LevelDefinition = {
  levelNumber: number;
  name: string;
  description: string;
  threshold: number;
  requirements: Partial<Record<LevelRequirementKey, number | boolean>>;
};

export const SEN_LEVELS: readonly LevelDefinition[] = [
  { levelNumber: 12, name: 'Survival', description: 'Complete onboarding and begin building evidence.', threshold: 0, requirements: { skills: 2, field: 1, profilePhoto: 1 } },
  { levelNumber: 11, name: 'Civilization', description: 'Build a complete profile and publish linked work.', threshold: 18, requirements: { projectLinks: 1, accountAge: 2 } },
  { levelNumber: 10, name: 'Industrial', description: 'Grow your projects, recognition, and network.', threshold: 28, requirements: { projects: 2, ackGivers: 3, connections: 5, accountAge: 7 } },
  { levelNumber: 8, name: 'Electrical', description: 'Demonstrate recognized and validated project work.', threshold: 40, requirements: { projects: 3, validatedProjects: 1, ackGivers: 8, accountAge: 14 } },
  { levelNumber: 7, name: 'Modern', description: 'Expand a trusted and validated body of work.', threshold: 50, requirements: { projects: 4, validatedProjects: 2, connections: 25, accountAge: 30 } },
  { levelNumber: 5, name: 'Digital', description: 'Show consistent recognition from a trusted network.', threshold: 60, requirements: { projects: 5, validatedProjects: 3, ackGivers: 15, higherLevelGivers: 3, connections: 40, accountAge: 60 } },
  { levelNumber: 4, name: 'AI', description: 'Earn sustained recognition across a broad network.', threshold: 67, requirements: { projects: 6, validatedProjects: 4, ackGivers: 25, connections: 60, accountAge: 90 } },
  { levelNumber: 2, name: 'Space', description: 'Build exceptional validated depth and reach.', threshold: 74, requirements: { projects: 8, validatedProjects: 5, ackGivers: 35, connections: 100, accountAge: 150 } },
  { levelNumber: 1, name: 'Mars', description: 'Top SEN level, subject to manual trust review.', threshold: 80, requirements: { projects: 10, validatedProjects: 7, ackGivers: 50, higherLevelGivers: 10, connections: 150, accountAge: 240, manualTrustReview: true } },
];
