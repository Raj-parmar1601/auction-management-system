import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../services/backendConnection';
import NotificationItem from './NotificationItem';

const NotificationBell = () => {
  const { token, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const fetchUnreadCount = useCallback(async () => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await getUnreadNotificationCount(token);
      if (res.success) {
        setUnreadCount(res.unreadCount);
      }
    } catch (err) {
      console.error('Error fetching unread notification count:', err);
    }
  }, [token]);

  const fetchRecent = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await getNotifications({ page: 1, limit: 5, token });
      if (res.success) {
        setRecentNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
      }
    } catch (err) {
      console.error('Error fetching recent notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnreadCount();

    // Periodic check every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount, token, user]);

  // Handle outside clicks to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (!isOpen) {
      fetchRecent();
    }
    setIsOpen(!isOpen);
  };

  const handleMarkRead = async (id) => {
    try {
      const res = await markNotificationRead(id, token);
      if (res.success) {
        setRecentNotifications((prev) =>
          prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await markAllNotificationsRead(token);
      if (res.success) {
        setRecentNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Error marking all notifications read:', err);
    }
  };

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      <button
        type="button"
        className={`notification-bell-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
        onClick={handleToggle}
        title={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <span className="bell-icon">🔔</span>
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-dropdown-header">
            <div className="dropdown-header-title">
              <h3>Notifications</h3>
              {unreadCount > 0 && (
                <span className="header-unread-tag">{unreadCount} new</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn-mark-all-read-link"
                onClick={handleMarkAllRead}
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="notification-dropdown-list">
            {loading ? (
              <div className="notification-loading-state">
                <span className="spinner-small" /> Loading...
              </div>
            ) : recentNotifications.length === 0 ? (
              <div className="notification-empty-dropdown">
                <span className="empty-bell-icon">🔔</span>
                <p className="empty-title">You're all caught up</p>
                <p className="empty-subtitle">No notifications yet.</p>
              </div>
            ) : (
              recentNotifications.map((notif) => (
                <NotificationItem
                  key={notif._id || notif.notificationId}
                  notification={notif}
                  onMarkRead={handleMarkRead}
                  compact={true}
                  onItemClick={() => setIsOpen(false)}
                />
              ))
            )}
          </div>

          <div className="notification-dropdown-footer">
            <Link
              to="/notifications"
              className="view-all-notifications-link"
              onClick={() => setIsOpen(false)}
            >
              View All Notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
