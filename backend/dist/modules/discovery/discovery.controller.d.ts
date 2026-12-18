import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { SearchPeopleDto } from './dto/search-people.dto.js';
import { DiscoveryService } from './discovery.service.js';
export declare class DiscoveryController {
    private readonly discovery;
    constructor(discovery: DiscoveryService);
    searchPeople(request: AuthenticatedRequest, query: SearchPeopleDto): Promise<{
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
}
