import { IoAdapter } from '@nestjs/platform-socket.io';
export class RealtimeIoAdapter extends IoAdapter {
    config;
    constructor(app, config) {
        super(app, { maxConcurrentMessages: 32, maxWaitingMessages: 64 });
        this.config = config;
    }
    createIOServer(port, options) {
        const realtime = this.config.get('app.realtime');
        if (!realtime) {
            throw new Error('Realtime configuration is missing');
        }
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
        };
        return super.createIOServer(port, serverOptions);
    }
}
//# sourceMappingURL=realtime-io.adapter.js.map