import { requestApi } from '@/services/api';

export const EVIDENCE_TYPES = [
  'PROJECT',
  'CERTIFICATE',
  'RESEARCH',
  'INTERNSHIP',
  'JOB',
  'PORTFOLIO',
  'ACHIEVEMENT',
] as const;

export type EvidenceType = (typeof EVIDENCE_TYPES)[number];
export type EvidenceVisibility = 'PUBLIC' | 'PRIVATE' | 'CONNECTIONS_ONLY';
export type EvidenceVerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED';

export type EvidenceOwner = {
  id: string;
  name: string;
  avatarUrl: string | null;
  role: string | null;
  field: string | null;
  levelNumber: number;
  profileVisibility: EvidenceVisibility;
};

export type EvidenceSkill = {
  id: string;
  name: string;
  category: string | null;
};

export type EvidenceRecord = {
  id: string;
  userId: string;
  userSkillId: string | null;
  type: EvidenceType;
  title: string;
  description: string | null;
  url: string | null;
  fileUrl: string | null;
  organization: string | null;
  startDate: string | null;
  endDate: string | null;
  visibility: EvidenceVisibility;
  allowAcknowledgements: boolean;
  verificationStatus: EvidenceVerificationStatus;
  createdAt: string;
  user: EvidenceOwner;
  userSkill: {
    id: string;
    userId: string;
    skillId: string;
    skill: EvidenceSkill;
  } | null;
};

export type EvidenceFileInput = {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
  file?: Blob;
};

export type CreateEvidenceInput = {
  userSkillId: string;
  type: EvidenceType;
  title: string;
  description: string;
  organization?: string;
  url?: string;
  startDate?: string;
  endDate?: string;
  visibility: EvidenceVisibility;
  allowAcknowledgements: boolean;
  file?: EvidenceFileInput;
};

export type EvidenceAcknowledgement = {
  id: string;
  reason: string | null;
  createdAt: string;
  fromUser: {
    id: string;
    name: string;
    avatarUrl: string | null;
    role: string | null;
    field: string | null;
    levelNumber: number;
  };
};

export type EvidenceAcknowledgements = {
  count: number;
  acknowledgedByCurrentUser: boolean;
  eligible: boolean;
  acknowledgements: EvidenceAcknowledgement[];
};

async function getFileBlob(file: EvidenceFileInput) {
  if (file.file) {
    return file.file;
  }
  const response = await fetch(file.uri);
  if (!response.ok) {
    throw new Error('The selected supporting file could not be read.');
  }
  return response.blob();
}

export async function createEvidence(
  input: CreateEvidenceInput,
): Promise<{ message: string; evidence: EvidenceRecord }> {
  const { file, ...evidence } = input;
  if (!file) {
    return requestApi('/api/evidence', {
      method: 'POST',
      body: evidence,
    });
  }

  const formData = new FormData();
  Object.entries(evidence).forEach(([key, value]) => {
    if (value !== undefined) {
      formData.append(key, String(value));
    }
  });
  formData.append('file', await getFileBlob(file), file.name);
  return requestApi('/api/evidence', {
    method: 'POST',
    body: formData,
  });
}

export function getEvidenceDetail(evidenceId: string) {
  return requestApi<EvidenceRecord>(
    `/api/evidence/${encodeURIComponent(evidenceId)}`,
  );
}

export function getEvidenceByUser(userId: string) {
  return requestApi<EvidenceRecord[]>(
    `/api/evidence/user/${encodeURIComponent(userId)}`,
  );
}

export function getDiscoverEvidence() {
  return requestApi<EvidenceRecord[]>('/api/evidence/discover');
}

export function getEvidenceAcknowledgements(evidenceId: string) {
  return requestApi<EvidenceAcknowledgements>(
    `/api/acknowledgements/evidence/${encodeURIComponent(evidenceId)}`,
  );
}

export function acknowledgeEvidence(input: {
  evidenceId: string;
  reason?: string;
}) {
  return requestApi<{
    message: string;
    acknowledgement: EvidenceAcknowledgement;
  }>('/api/acknowledgements', {
    method: 'POST',
    body: {
      evidenceId: input.evidenceId,
      ...(input.reason ? { reason: input.reason } : {}),
    },
  });
}
