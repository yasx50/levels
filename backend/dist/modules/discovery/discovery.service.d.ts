import { PrismaService } from '../../prisma/prisma.service.js';
import type { SearchPeopleDto } from './dto/search-people.dto.js';
export declare class DiscoveryService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    searchPeople(viewerId: string, query: SearchPeopleDto): Promise<{
        people: {
            id: string;
            name: string;
            designation: string;
            userType: string;
            description: string;
            avatarUrl: string | null;
            location: string | null;
            level: number;
            levelName: string;
            initials: string;
            skillDetails: {
                id: string;
                name: string;
                yearsExperience: number | undefined;
            }[];
            skills: string[];
            connectionStatus: string;
        }[];
        nextCursor: string | null;
    }>;
    private encodeCursor;
    private decodeCursor;
}
