var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Injectable } from '@nestjs/common';
let RealtimePresenceService = class RealtimePresenceService {
    socketsByUser = new Map();
    addSocket(userId, socketId) {
        let sockets = this.socketsByUser.get(userId);
        const becameOnline = !sockets;
        if (!sockets) {
            sockets = new Set();
            this.socketsByUser.set(userId, sockets);
        }
        sockets.add(socketId);
        return becameOnline;
    }
    removeSocket(userId, socketId) {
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
    isOnline(userId) {
        return (this.socketsByUser.get(userId)?.size ?? 0) > 0;
    }
};
RealtimePresenceService = __decorate([
    Injectable()
], RealtimePresenceService);
export { RealtimePresenceService };
//# sourceMappingURL=realtime-presence.service.js.map