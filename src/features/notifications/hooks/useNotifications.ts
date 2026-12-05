import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchUserNotifications, type UserNotification } from '../api/notification-api';
import { useCurrentUser } from '../../auth/hooks/useAuth';

export const NOTIFICATION_PAGE_SIZE = 20;

function getStorageKey(userId?: number | string): string {
  return userId ? `greytest_notifications_read_${userId}` : 'greytest_notifications_read';
}

function getReadNotificationIds(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveReadNotificationIds(key: string, ids: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(ids)));
  } catch {}
}

export function useNotifications() {
  const { data: user } = useCurrentUser();
  const storageKey = getStorageKey(user?.id);
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadNotificationIds(storageKey));
  const [filter, setFilter] = useState<'ALL' | 'ADMIN' | 'PAYMENT' | 'TASK'>('ALL');
  const [olderNotifications, setOlderNotifications] = useState<UserNotification[]>([]);
  const [olderHasMore, setOlderHasMore] = useState<boolean | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);
  const epochRef = useRef(0);

  useEffect(() => {
    epochRef.current += 1;
    setReadIds(getReadNotificationIds(storageKey));
    setOlderNotifications([]);
    setOlderHasMore(null);
    setIsLoadingMore(false);
    loadingMoreRef.current = false;
  }, [storageKey]);

  // Luôn tải N+1 mục để nhận biết còn trang cũ mà không đổi format mảng trả về
  const { data: rawFirstPage = [], isLoading, error, refetch } = useQuery<UserNotification[]>({
    queryKey: ['user', 'notifications'],
    queryFn: () => fetchUserNotifications({ limit: NOTIFICATION_PAGE_SIZE + 1 }),
    enabled: Boolean(localStorage.getItem('greytest.token')),
    refetchInterval: 60_000, // Tự động kiểm tra định kỳ 60 giây khi idle
    refetchOnWindowFocus: false, // Tắt tự động refetch mỗi khi chuyển tab để tránh spam API
    staleTime: 30_000,
  });

  const firstPage = useMemo(
    () => rawFirstPage.slice(0, NOTIFICATION_PAGE_SIZE),
    [rawFirstPage]
  );
  const firstPageHasMore = rawFirstPage.length > NOTIFICATION_PAGE_SIZE;
  const hasMore = olderHasMore !== null ? olderHasMore : firstPageHasMore;

  const mergedRaw = useMemo(() => {
    const seen = new Set<string>();
    const combined: UserNotification[] = [];
    for (const item of firstPage) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    for (const item of olderNotifications) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return combined;
  }, [firstPage, olderNotifications]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore || mergedRaw.length === 0) return;
    const cursor = mergedRaw[mergedRaw.length - 1]?.createdAt;
    if (!cursor) {
      setOlderHasMore(false);
      return;
    }
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    const requestEpoch = epochRef.current;
    try {
      const batch = await fetchUserNotifications({
        before: cursor,
        limit: NOTIFICATION_PAGE_SIZE + 1,
      });
      if (epochRef.current !== requestEpoch) return;
      const nextItems = batch.slice(0, NOTIFICATION_PAGE_SIZE);
      setOlderHasMore(batch.length > NOTIFICATION_PAGE_SIZE);
      if (nextItems.length > 0) {
        setOlderNotifications((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const appended = nextItems.filter((item) => !seen.has(item.id));
          return appended.length > 0 ? [...prev, ...appended] : prev;
        });
      }
    } catch {
      // Giữ nguyên hasMore để người dùng có thể cuộn thử lại khi mạng ổn định
    } finally {
      if (epochRef.current === requestEpoch) {
        loadingMoreRef.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [hasMore, mergedRaw]);

  // Lắng nghe tín hiệu đồng bộ giữa các tab hoặc từ các mutation phản hồi
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === storageKey) {
        setReadIds(getReadNotificationIds(storageKey));
      }
      if (e.key === 'greytest_notification_sync') {
        void refetch();
      }
    };
    const handleCustomSync = () => {
      void refetch();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('greytest-notification-sync', handleCustomSync);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('greytest-notification-sync', handleCustomSync);
    };
  }, [refetch, storageKey]);

  // Đồng bộ read status từ localStorage cho cả trang mới và trang cũ
  const notifications = useMemo(() => {
    return mergedRaw.map((item) => ({
      ...item,
      read: item.read || readIds.has(item.id),
    }));
  }, [mergedRaw, readIds]);

  const filteredNotifications = useMemo(() => {
    if (filter === 'ALL') return notifications;
    return notifications.filter((item) => item.type === filter);
  }, [notifications, filter]);

  // Badge chỉ đếm số chưa đọc trong 20 thông báo mới nhất để không tốn query đếm toàn bộ DB
  const unreadCount = useMemo(() => {
    return firstPage.filter((item) => !(item.read || readIds.has(item.id))).length;
  }, [firstPage, readIds]);

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveReadNotificationIds(storageKey, next);
      return next;
    });
  }, [storageKey]);

  const markAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const item of mergedRaw) {
        next.add(item.id);
      }
      saveReadNotificationIds(storageKey, next);
      return next;
    });
  }, [mergedRaw, storageKey]);

  return {
    notifications: filteredNotifications,
    allNotifications: notifications,
    unreadCount,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    filter,
    setFilter,
    markAsRead,
    markAllAsRead,
    loadMore,
    refetch,
  };
}
