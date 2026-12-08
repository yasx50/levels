import { EvidenceType, Visibility } from '@prisma/client';
export declare class CreateEvidenceDto {
    userSkillId: string;
    type: EvidenceType;
    title: string;
    description?: string;
    url?: string;
    organization?: string;
    startDate?: string;
    endDate?: string;
    visibility?: Visibility;
    allowAcknowledgements?: boolean;
}
