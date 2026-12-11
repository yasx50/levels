import { describe, expect, it } from 'vitest';

import { RealtimePresenceService } from './realtime-presence.service.js';

describe('RealtimePresenceService', () => {
  it('keeps a user online until the last socket disconnects', () => {
    const presence = new RealtimePresenceService();

    expect(presence.addSocket('user-id', 'socket-a')).toBe(true);
    expect(presence.addSocket('user-id', 'socket-b')).toBe(false);
    expect(presence.isOnline('user-id')).toBe(true);
    expect(presence.removeSocket('user-id', 'socket-a')).toBe(false);
    expect(presence.isOnline('user-id')).toBe(true);
    expect(presence.removeSocket('user-id', 'socket-b')).toBe(true);
    expect(presence.isOnline('user-id')).toBe(false);
  });
});
