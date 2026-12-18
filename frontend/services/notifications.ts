import { requestApi } from '@/services/api';

export type NotificationRecord = {
  id: string;
  type:
    | 'ACKNOWLEDGEMENT'
    | 'CONNECTION_REQUEST'
    | 'CONNECTION_ACCEPTED'
    | 'MESSAGE'
    | 'LEVEL_UP';
  objectType: string | null;
  objectId: string | null;
  isRead: boolean;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    avatarUrl: string | null;
    role: string | null;
    field: string | null;
    bio: string | null;
    location: string | null;
  } | null;
};

export function getNotifications() {
  return requestApi<NotificationRecord[]>('/api/notifications');
}
