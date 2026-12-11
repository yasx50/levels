import { Module } from '@nestjs/common';

import { AuthModule } from '../modules/auth/auth.module.js';
import { ConnectionsModule } from '../modules/connections/connections.module.js';
import { ConversationsModule } from '../modules/conversations/conversations.module.js';
import { MessagesModule } from '../modules/messages/messages.module.js';
import { RealtimeGateway } from './realtime.gateway.js';
import { RealtimePresenceService } from './realtime-presence.service.js';
import { RealtimeRateLimiterService } from './realtime-rate-limiter.service.js';

@Module({
  imports: [AuthModule, ConnectionsModule, ConversationsModule, MessagesModule],
  providers: [
    RealtimeGateway,
    RealtimePresenceService,
    RealtimeRateLimiterService,
  ],
})
export class RealtimeModule {}
