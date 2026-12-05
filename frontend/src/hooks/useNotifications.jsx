import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../services/api';
import { useAuth } from './useAuth';
import { useToast } from './useToast';

const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  refreshNotifications: async () => {},
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  archiveNotification: async () => {},
});

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const { addToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      return;
    }
    setIsLoading(true);
    try {
      const res = await apiClient.get('/notifications');
      if (res?.success && Array.isArray(res.data)) {
        setNotifications(res.data);
      }
    } catch (err) {
      console.warn('Unable to load notifications:', err?.message);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      return;
    }
    refreshNotifications();
  }, [isAuthenticated, user?.id, refreshNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = async (id) => {
    const target = notifications.find((n) => n.id === id);
    if (!target || target.read) return;

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );

    try {
      const res = await apiClient.patch(`/notifications/${encodeURIComponent(id)}/read`, {});
      if (res?.success && res.data) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? res.data : n))
        );
      }
    } catch (err) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: false } : n))
      );
      addToast({
        title: 'Update Failed',
        message: err?.message || 'Unable to mark notification as read.',
        type: 'danger',
      });
    }
  };

  const markAllAsRead = async () => {
    const previous = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      const res = await apiClient.patch('/notifications/mark-all-read', {});
      if (res?.success && Array.isArray(res.data)) {
        setNotifications(res.data);
      }
      addToast({
        title: 'Notifications Updated',
        message: 'All notifications marked as read.',
        type: 'success',
      });
    } catch (err) {
      setNotifications(previous);
      addToast({
        title: 'Update Failed',
        message: err?.message || 'Unable to mark all notifications as read.',
        type: 'danger',
      });
    }
  };

  const archiveNotification = async (id) => {
    const previous = notifications;
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try {
      await apiClient.delete(`/notifications/${encodeURIComponent(id)}`);
    } catch (err) {
      setNotifications(previous);
      addToast({
        title: 'Delete Failed',
        message: err?.message || 'Unable to remove notification.',
        type: 'danger',
      });
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
        archiveNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
