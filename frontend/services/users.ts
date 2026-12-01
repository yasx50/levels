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
  email: string | null;
  phone: string | null;
  userType: string;
  avatarUrl: string | null;
  createdAt: string;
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

export function getUserSkills(userId: string): Promise<UserSkillRecord[]> {
  return requestApi<UserSkillRecord[]>(
    `/api/user-skills/${encodeURIComponent(userId)}`,
  );
}

export function getUserLevel(userId: string): Promise<UserLevelRecord> {
  return requestApi<UserLevelRecord>(
    `/api/levels/user/${encodeURIComponent(userId)}`,
  );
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
