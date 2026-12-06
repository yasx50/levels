import { UserType } from '@prisma/client';
export declare class UpdateProfileDto {
    name?: string;
    bio?: string | null;
    field?: string | null;
    role?: string | null;
    location?: string | null;
    locationVisible?: boolean;
    availability?: string | null;
    userType?: UserType;
    avatarUrl?: string | null;
}
