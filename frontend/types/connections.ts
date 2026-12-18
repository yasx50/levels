export type ConnectionCardData = {
  id: string;
  name: string;
  initials: string;
  role: string;
  bio: string;
  location: string | null;
  connectedAt: string;
  avatarUrl: string | null;
};

export type ConnectionRequestCardData = ConnectionCardData & {
  requestedAt: string;
};

export type ConnectionStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'BLOCKED';

export type ConnectionProfile = {
  id: string;
  name: string;
  avatarUrl?: string | null;
  image?: string | null;
  field?: string | null;
  role?: string | null;
  bio?: string | null;
  location?: string | null;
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
