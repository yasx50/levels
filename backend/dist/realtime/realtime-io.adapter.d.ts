import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { INestApplication } from '@nestjs/common';
import type { ServerOptions } from 'socket.io';
export declare class RealtimeIoAdapter extends IoAdapter {
    private readonly config;
    constructor(app: INestApplication, config: ConfigService);
    createIOServer(port: number | undefined, options?: ServerOptions): import("socket.io").Server<import("socket.io").DefaultEventsMap, import("socket.io").DefaultEventsMap, import("socket.io").DefaultEventsMap, any>;
}
