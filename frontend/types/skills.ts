export const SKILL_CATEGORIES = [
  'Frontend',
  'Backend',
  'Programming',
  'Design',
  'Data',
  'Product',
  'Other',
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];
export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type SkillEvidence = {
  id: string;
  title: string;
  description: string;
  dateAdded: string;
  type: string;
  source?: string;
  verificationStatus?: string;
  visibility?: string;
};

export type SkillRecognition = {
  id: string;
  name: string;
  avatarUrl?: string | null;
  designation?: string | null;
  detail: string;
  dateAdded: string;
};

export type SkillStatistics = {
  acknowledgements: number;
  evidenceItems: number;
  experienceYears: number | null;
  momentum30Days?: number;
};

export type Skill = {
  id: string;
  userSkillId?: string;
  name: string;
  category: SkillCategory;
  experienceYears: number;
  experienceMonths: number;
  proficiency: ProficiencyLevel;
  acknowledgements: number;
  progress: number;
  description: string;
  evidence: SkillEvidence[];
  people: SkillRecognition[];
  statistics: SkillStatistics;
  isOwnSkill?: boolean;
  status?: string;
  owner?: {
    id: string;
    name: string;
    avatarUrl: string | null;
    designation: string | null;
  };
};

export type CreateSkillInput = {
  name: string;
  category: SkillCategory;
  experienceYears: number;
  experienceMonths: number;
  proficiency: ProficiencyLevel;
  description?: string;
};

export type UpdateSkillInput = Partial<CreateSkillInput>;

export type SkillLibraryItem = {
  id: string;
  name: string;
  category: SkillCategory;
  associatedUsers?: number;
};

export type SelectedSkill = {
  id: string;
  name: string;
  category: SkillCategory;
  experienceYears: number;
  experienceMonths: number;
  isExistingProfileSkill: boolean;
};

export type SkillFormData = {
  name: string;
  category: SkillCategory | null;
};

export type UserSkill = {
  id: string;
  skillId: string;
  name: string;
  category: SkillCategory;
  status?: string;
  acknowledgementCount: number;
  evidenceCount: number;
  experienceYears: number;
  experienceMonths: number;
};
