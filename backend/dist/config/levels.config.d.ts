export type LevelRequirementKey = 'skills' | 'field' | 'profilePhoto' | 'projects' | 'projectLinks' | 'validatedProjects' | 'ackGivers' | 'higherLevelGivers' | 'connections' | 'accountAge' | 'manualTrustReview';
export type LevelDefinition = {
    levelNumber: number;
    name: string;
    description: string;
    threshold: number;
    requirements: Partial<Record<LevelRequirementKey, number | boolean>>;
};
export declare const SEN_LEVELS: readonly LevelDefinition[];
