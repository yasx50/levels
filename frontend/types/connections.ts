// Temporary presentation model for the Connections screen; not a backend contract.
export type MockConnection = {
  id: string;
  name: string;
  initials: string;
  role: string;
  company: string;
  bio: string;
  connectedAt: string;
  lastActive: string;
  mutualConnections: number;
  color: string;
  avatarUrl?: string;
};

export type MockConnectionRequest = MockConnection & {
  requestedAt: string;
};

export type MockConnectionData = {
  connections: MockConnection[];
  incomingRequests: MockConnectionRequest[];
  outgoingRequests: MockConnectionRequest[];
  followingIds: string[];
  suggestions: MockConnection[];
};

export type ConnectionStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'BLOCKED';

export type ConnectionProfile = {
  id: string;
  name: string;
  avatarUrl?: string | null;
  image?: string | null;
  field?: string | null;
  role?: string | null;
};

export type ConnectionRequestRecord = {
  id: string;
  requesterId: string;
  recipientId: string;
  status: ConnectionStatus;
  createdAt: string;
  respondedAt: string | null;
  requester?: ConnectionProfile;
  recipient?: ConnectionProfile;
};

export type ConnectionListResponse = {
  success: boolean;
  message: string;
  data: ConnectionRequestRecord[];
};

export type ConnectionMutationResponse = {
  success: boolean;
  message: string;
  data: ConnectionRequestRecord;
};
