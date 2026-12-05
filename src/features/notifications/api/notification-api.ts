import { apiClient } from '../../../shared/api/api-client';

export type NotificationType = 'ADMIN' | 'PAYMENT' | 'TASK' | string;

export interface UserNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  createdAt: string;
  read?: boolean;
}

export interface FetchNotificationsParams {
  before?: string;
  limit?: number;
}

export async function fetchUserNotifications(params?: FetchNotificationsParams): Promise<UserNotification[]> {
  const response = await apiClient.get<UserNotification[]>(
    '/user/notifications',
    params ? { params } : undefined
  );
  return response.data;
}

