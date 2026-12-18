import { UserType } from '@prisma/client';
export declare class SearchPeopleDto {
    q?: string;
    cursor?: string;
    limit: number;
    location?: string;
    userType?: UserType;
}
