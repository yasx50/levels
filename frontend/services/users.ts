import { requestApi } from '@/services/api';

export type UserImageInput = {
  uri: string;
  name: string;
  type: string;
  file?: Blob;
};

export type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  image?: UserImageInput;
};

export type UserRecord = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  userType: string;
  avatarUrl: string | null;
  bio?: string | null;
  field?: string | null;
  role?: string | null;
  location?: string | null;
  locationVisible?: boolean;
  profileVisibility?: 'PUBLIC' | 'PRIVATE' | 'CONNECTIONS_ONLY';
  levelNumber?: number;
  createdAt: string;
};

export type PublicUserProfile = {
  id: string;
  name: string;
  avatarUrl: string | null;
  designation: string;
  field: string | null;
  bio: string | null;
  location: string | null;
  availability: string | null;
  profileVisibility: 'PUBLIC' | 'PRIVATE' | 'CONNECTIONS_ONLY';
  level: {
    number: number;
    name: string;
    description: string | null;
    score: number;
    scoreThreshold: number;
    themeConfig: unknown;
  };
  levelHistory: Array<{
    levelNumber: number;
    levelName: string;
    scoreAtTime: number;
    achievedAt: string;
  }>;
  skills: Array<{
    id: string;
    status: string;
    acknowledgementCount: number;
    evidenceCount: number;
    yearsExperience: number | null;
    skill: { id: string; name: string; category: string | null };
  }>;
  evidence: Array<{
    id: string;
    type: string;
    title: string;
    description: string | null;
    url: string | null;
    fileUrl: string | null;
    organization: string | null;
    startDate: string | null;
    endDate: string | null;
    visibility: 'PUBLIC' | 'PRIVATE' | 'CONNECTIONS_ONLY';
    allowAcknowledgements: boolean;
    verificationStatus: string;
    createdAt: string;
    skill: { id: string; name: string; category: string | null } | null;
  }>;
  acknowledgements: Array<{
    id: string;
    reason: string | null;
    weight: number;
    createdAt: string;
    fromUser: { id: string; name: string; avatarUrl: string | null };
    skill: { id: string; name: string; category: string | null };
  }>;
  stats: {
    skills: number;
    acknowledgements: number;
    evidence: number;
    projects: number;
    level: number;
  };
  connection: {
    status: 'none' | 'sent' | 'received' | 'accepted' | 'blocked';
    id: string | null;
  };
};

export type CreatedUser = UserRecord;

export type UpdateUserInput = {
  name?: string;
  email?: string;
  phone?: string;
  image?: UserImageInput;
};

export type UserSkillRecord = {
  id: string;
  userId: string;
  skillId: string;
  status: string;
  acknowledgementCount: number;
  evidenceCount: number;
  yearsExperience: number | string | null;
  createdAt: string;
  skill: {
    id: string;
    name: string;
    category: string | null;
    createdAt: string;
  };
};

export type UserLevelRecord = {
  userId: string;
  score: number | string;
  levelNumber: number;
  currentLevel?: number;
  currentLevelName?: string;
  nextLevel?: number | null;
  nextLevelName?: string | null;
  targetScore?: number | null;
  progress?: number;
  scoreProgress?: number;
  requirementsProgress?: number;
  primaryMissingRequirement?: string | null;
  requirements?: {
    completed: string[];
    missing: Array<{ key: string; label: string; estimatedRemaining: number | null }>;
  };
  breakdown?: {
    projectDepthPts: number;
    weightedAcks: number;
    effectiveConnections: number;
    evidencePts: number;
    activityPts: number;
    pillars: Record<string, number>;
  };
  levelHistory?: Array<{
    id: string;
    levelNumber: number;
    previousLevelNumber: number | null;
    scoreAtTime: number | string;
    achievedAt: string;
    reason: string | null;
  }>;
  level: {
    levelNumber: number;
    name: string;
    scoreThreshold: number | string;
    description: string | null;
  } | null;
};

export type UserEvidenceRecord = {
  id: string;
  userId: string;
  userSkillId: string | null;
  type: string;
  title: string;
  description: string | null;
  url: string | null;
  fileUrl: string | null;
  organization: string | null;
  startDate: string | null;
  endDate: string | null;
  visibility: string;
  allowAcknowledgements: boolean;
  verificationStatus: string;
  createdAt: string;
  userSkill?: UserSkillRecord | null;
};

export type UserAcknowledgementRecord = {
  id: string;
  fromUserId: string;
  toUserId: string;
  skillId: string;
  evidenceId: string | null;
  reason: string | null;
  weight: number | string;
  createdAt: string;
  skill: {
    id: string;
    name: string;
    category: string | null;
  };
  evidence: UserEvidenceRecord | null;
};

async function toImageBlob(image: UserImageInput) {
  if (image.file) {
    return image.file;
  }

  const imageResponse = await fetch(image.uri);
  if (!imageResponse.ok) {
    throw new Error('The selected profile picture could not be uploaded.');
  }
  return imageResponse.blob();
}

function createUserFormData(
  userData: Record<string, string | undefined>,
  image: UserImageInput,
) {
  return toImageBlob(image).then((imageBlob) => {
    const formData = new FormData();
    Object.entries(userData).forEach(([key, value]) => {
      if (value !== undefined) {
        formData.append(key, value);
      }
    });
    formData.append('image', imageBlob, image.name);
    return formData;
  });
}

export async function createUser(input: CreateUserInput): Promise<CreatedUser> {
  const { image, ...userData } = input;

  if (!image) {
    return requestApi<CreatedUser>('/api/users', {
      method: 'POST',
      body: userData,
    });
  }

  return requestApi<CreatedUser>('/api/users', {
    method: 'POST',
    body: await createUserFormData(userData, image),
  });
}

export function getUsers(): Promise<UserRecord[]> {
  return requestApi<UserRecord[]>('/api/users');
}

export function getPublicUserProfile(
  userId: string,
): Promise<PublicUserProfile> {
  return requestApi<PublicUserProfile>(
    `/api/users/${encodeURIComponent(userId)}`,
  );
}

export function getUserSkills(userId: string): Promise<UserSkillRecord[]> {
  return requestApi<UserSkillRecord[]>(
    `/api/user-skills/${encodeURIComponent(userId)}`,
  );
}

export function assignUserSkill(input: {
  userId: string;
  skillId: string;
  yearsExperience?: number;
}): Promise<UserSkillRecord> {
  return requestApi<UserSkillRecord>('/api/user-skills', {
    method: 'POST',
    body: input,
  });
}

export function getUserLevel(userId: string): Promise<UserLevelRecord> {
  return requestApi<UserLevelRecord>(
    `/api/levels/user/${encodeURIComponent(userId)}`,
  );
}

export function getMyLevelProgress(): Promise<UserLevelRecord> {
  return requestApi<UserLevelRecord>('/api/levels/me/level/progress');
}

export function getUserEvidence(userId: string): Promise<UserEvidenceRecord[]> {
  return requestApi<UserEvidenceRecord[]>(
    `/api/evidence/user/${encodeURIComponent(userId)}`,
  );
}

export function getReceivedAcknowledgements(
  userId: string,
): Promise<UserAcknowledgementRecord[]> {
  return requestApi<UserAcknowledgementRecord[]>(
    `/api/acknowledgements/received/${encodeURIComponent(userId)}`,
  );
}

export function getGivenAcknowledgements(
  userId: string,
): Promise<UserAcknowledgementRecord[]> {
  return requestApi<UserAcknowledgementRecord[]>(
    `/api/acknowledgements/given/${encodeURIComponent(userId)}`,
  );
}

export async function updateUser(
  userId: string,
  input: UpdateUserInput,
): Promise<UserRecord> {
  const { image, ...userData } = input;
  const body = image
    ? await createUserFormData(
        {
        name: userData.name,
        email: userData.email,
          phone: userData.phone,
        },
        image,
      )
    : userData;

  return requestApi<UserRecord>(`/api/users/${encodeURIComponent(userId)}`, {
    method: 'PUT',
    body,
  });
}
