export declare class RealtimePresenceService {
    private readonly socketsByUser;
    addSocket(userId: string, socketId: string): boolean;
    removeSocket(userId: string, socketId: string): boolean;
    isOnline(userId: string): boolean;
}
