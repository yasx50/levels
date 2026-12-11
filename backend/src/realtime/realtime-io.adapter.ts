import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { INestApplication } from '@nestjs/common';
import type { ServerOptions } from 'socket.io';

import type { RealtimeConfig } from './realtime.types.js';

export class RealtimeIoAdapter extends IoAdapter {
  constructor(
    app: INestApplication,
    private readonly config: ConfigService,
  ) {
    super(app, { maxConcurrentMessages: 32, maxWaitingMessages: 64 });
  }

  createIOServer(port: number | undefined, options?: ServerOptions) {
    const realtime = this.config.get<RealtimeConfig>('app.realtime');
    if (!realtime) {
      throw new Error('Realtime configuration is missing');
    }

    // Socket.IO fills runtime defaults for required options omitted by Nest.
    const serverOptions = {
      ...options,
      cors: {
        origin: realtime.corsOrigins,
        credentials: true,
        methods: ['GET', 'POST'],
      },
      transports: ['websocket', 'polling'],
      pingInterval: realtime.pingIntervalMs,
      pingTimeout: realtime.pingTimeoutMs,
      connectTimeout: realtime.connectTimeoutMs,
      maxHttpBufferSize: realtime.maxPayloadBytes,
      allowEIO3: false,
    } as ServerOptions;

    return super.createIOServer(port, serverOptions);
  }
}
