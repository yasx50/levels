import { Injectable } from '@nestjs/common';

@Injectable()
export class RealtimePresenceService {
  private readonly socketsByUser = new Map<string, Set<string>>();

  addSocket(userId: string, socketId: string): boolean {
    let sockets = this.socketsByUser.get(userId);
    const becameOnline = !sockets;

    if (!sockets) {
      sockets = new Set<string>();
      this.socketsByUser.set(userId, sockets);
    }

    sockets.add(socketId);
    return becameOnline;
  }

  removeSocket(userId: string, socketId: string): boolean {
    const sockets = this.socketsByUser.get(userId);
    if (!sockets) {
      return false;
    }

    sockets.delete(socketId);
    if (sockets.size > 0) {
      return false;
    }

    this.socketsByUser.delete(userId);
    return true;
  }

  isOnline(userId: string): boolean {
    return (this.socketsByUser.get(userId)?.size ?? 0) > 0;
  }
}
