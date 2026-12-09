import { requestApi } from '@/services/api';
import type {
  CreateSkillInput,
  Skill,
  SkillCategory,
  SkillEvidence,
  SkillRecognition,
  SkillStatistics,
  UpdateSkillInput,
} from '@/types/skills';

export type SkillSuggestion = {
  name: string;
  category: SkillCategory;
};

export type SkillsService = {
  listSkills: () => Promise<Skill[]>;
  getSkill: (skillId: string) => Promise<Skill | null>;
  getUserSkill: (userId: string, skillId: string) => Promise<Skill | null>;
  createSkill: (input: CreateSkillInput) => Promise<Skill>;
  updateSkill: (skillId: string, input: UpdateSkillInput) => Promise<Skill>;
  deleteSkill: (skillId: string) => Promise<void>;
  getEvidence: (skillId: string) => Promise<SkillEvidence[]>;
  getPeople: (skillId: string) => Promise<SkillRecognition[]>;
  getStatistics: (skillId: string) => Promise<SkillStatistics | null>;
  searchSkills: (query: string) => Promise<SkillSuggestion[]>;
};

type ApiSkill = {
  id: string;
  name: string;
  category: string | null;
};

type ApiUserSkill = {
  id: string;
  userId: string;
  skillId: string;
  status: string;
  acknowledgementCount: number;
  evidenceCount: number;
  yearsExperience: number | string | null;
  skill: ApiSkill;
};

type ApiUserSkillDetail = {
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
    role: string | null;
    field: string | null;
    levelNumber: number;
  };
  userSkill: ApiUserSkill;
  evidence: Array<{
    id: string;
    title: string;
    description: string | null;
    type: string;
    organization: string | null;
    url: string | null;
    fileUrl: string | null;
    visibility: string;
    verificationStatus: string;
    dateAdded: string;
  }>;
  acknowledgements: Array<{
    id: string;
    reason: string | null;
    dateAdded: string;
    fromUser: {
      id: string;
      name: string;
      avatarUrl: string | null;
      role: string | null;
      field: string | null;
      levelNumber: number;
    };
  }>;
  stats: {
    acknowledgements: number;
    evidenceItems: number;
    experienceYears: number | null;
  };
  isOwnSkill: boolean;
};

function normalizeCategory(category: string | null): SkillCategory {
  const match = [
    'Frontend',
    'Backend',
    'Programming',
    'Design',
    'Data',
    'Product',
    'Other',
  ].find((item) => item.toLowerCase() === (category ?? '').toLowerCase());
  return (match as SkillCategory | undefined) ?? 'Other';
}

function mapUserSkill(userSkill: ApiUserSkill): Skill {
  const experience = userSkill.yearsExperience === null
    ? null
    : Number(userSkill.yearsExperience);
  const experienceYears = experience === null
    ? 0
    : Math.floor(experience);
  const experienceMonths = experience === null
    ? 0
    : Math.round((experience - experienceYears) * 12);

  return {
    id: userSkill.skill.id,
    userSkillId: userSkill.id,
    name: userSkill.skill.name,
    category: normalizeCategory(userSkill.skill.category),
    experienceYears,
    experienceMonths,
    proficiency: 'Intermediate',
    acknowledgements: userSkill.acknowledgementCount,
    progress: 0,
    description: '',
    evidence: [],
    people: [],
    statistics: {
      acknowledgements: userSkill.acknowledgementCount,
      evidenceItems: userSkill.evidenceCount,
      experienceYears: experience,
    },
  };
}

export const skillsService: SkillsService = {
  async listSkills() {
    const skills = await requestApi<ApiSkill[]>('/api/skills');
    return skills.map((skill) => ({
      id: skill.id,
      name: skill.name,
      category: normalizeCategory(skill.category),
      experienceYears: 0,
      experienceMonths: 0,
      proficiency: 'Intermediate',
      acknowledgements: 0,
      progress: 0,
      description: '',
      evidence: [],
      people: [],
      statistics: {
        acknowledgements: 0,
        evidenceItems: 0,
        experienceYears: null,
      },
    }));
  },
  async getSkill(skillId) {
    const skills = await requestApi<ApiSkill[]>('/api/skills');
    const skill = skills.find((item) => item.id === skillId);
    if (!skill) return null;
    return {
      id: skill.id,
      name: skill.name,
      category: normalizeCategory(skill.category),
      experienceYears: 0,
      experienceMonths: 0,
      proficiency: 'Intermediate',
      acknowledgements: 0,
      progress: 0,
      description: '',
      evidence: [],
      people: [],
      statistics: {
        acknowledgements: 0,
        evidenceItems: 0,
        experienceYears: null,
      },
    };
  },
  async getUserSkill(userId, skillId) {
    const detail = await requestApi<ApiUserSkillDetail>(
      `/api/user-skills/${encodeURIComponent(userId)}/${encodeURIComponent(skillId)}`,
    );
    const base = mapUserSkill(detail.userSkill);
    const evidence: SkillEvidence[] = detail.evidence.map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description ?? '',
      dateAdded: item.dateAdded,
      type: item.type,
      source: item.organization ?? undefined,
      verificationStatus: item.verificationStatus,
      visibility: item.visibility,
    }));
    const people: SkillRecognition[] = detail.acknowledgements.map((item) => ({
      id: item.fromUser.id,
      name: item.fromUser.name,
      avatarUrl: item.fromUser.avatarUrl,
      designation: item.fromUser.role ?? item.fromUser.field,
      detail: item.reason ?? 'Acknowledged this skill.',
      dateAdded: item.dateAdded,
    }));
    return {
      ...base,
      isOwnSkill: detail.isOwnSkill,
      status: detail.userSkill.status,
      owner: {
        id: detail.user.id,
        name: detail.user.name,
        avatarUrl: detail.user.avatarUrl,
        designation: detail.user.role ?? detail.user.field,
      },
      evidence,
      people,
      statistics: {
        acknowledgements: detail.stats.acknowledgements,
        evidenceItems: detail.stats.evidenceItems,
        experienceYears: detail.stats.experienceYears,
      },
    };
  },
  async createSkill(input) {
    const skill = await requestApi<ApiSkill>('/api/skills', {
      method: 'POST',
      body: { name: input.name, category: input.category },
    });
    return {
      id: skill.id,
      name: skill.name,
      category: normalizeCategory(skill.category),
      experienceYears: input.experienceYears,
      experienceMonths: input.experienceMonths,
      proficiency: input.proficiency,
      acknowledgements: 0,
      progress: 0,
      description: input.description ?? '',
      evidence: [],
      people: [],
      statistics: {
        acknowledgements: 0,
        evidenceItems: 0,
        experienceYears:
          input.experienceYears +
          input.experienceMonths / 12,
      },
    };
  },
  async updateSkill(skillId, input) {
    throw new Error('The backend does not support updating individual skills.');
  },
  async deleteSkill(skillId) {
    throw new Error('The backend does not support deleting global skills.');
  },
  async getEvidence(skillId) {
    return [];
  },
  async getPeople(skillId) {
    return [];
  },
  async getStatistics(skillId) {
    return null;
  },
  async searchSkills(query) {
    const skills = await this.listSkills();
    const normalized = query.trim().toLowerCase();
    return skills
      .filter((skill) => `${skill.name} ${skill.category}`.toLowerCase().includes(normalized))
      .map((skill) => ({ name: skill.name, category: skill.category }));
  },
};
