import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import api from '../services/api';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activityFeed, setActivityFeed] = useState([]);

  const fetchNotificationsAndFeed = useCallback(async () => {
    if (!user) return;
    try {
      const [notifRes, feedRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/notifications/activity'),
      ]);
      setNotifications(notifRes.data.notifications || []);
      setUnreadCount(notifRes.data.unreadCount || 0);
      setActivityFeed(feedRes.data.activities || []);
    } catch {
      // Ignore if not authenticated
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setOnlineUsers([]);
      setNotifications([]);
      setUnreadCount(0);
      setActivityFeed([]);
      return;
    }

    fetchNotificationsAndFeed();

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      withCredentials: true,
    });

    newSocket.on('users:online', (userIds) => {
      setOnlineUsers(userIds);
    });

    newSocket.on('notification:new', (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    newSocket.on('activity:new', (activity) => {
      setActivityFeed((prev) => [activity, ...prev].slice(0, 20));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      setSocket(null);
    };
  }, [user, fetchNotificationsAndFeed]);

  const markNotificationRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const markAllNotificationsRead = async () => {
    await api.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        onlineUsers,
        notifications,
        unreadCount,
        activityFeed,
        markNotificationRead,
        markAllNotificationsRead,
        refreshNotifications: fetchNotificationsAndFeed,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
