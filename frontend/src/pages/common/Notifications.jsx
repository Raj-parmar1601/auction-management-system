import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from '../../services/backendConnection';
import NotificationItem from '../../components/NotificationItem';

const Notifications = () => {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'UNREAD'
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotificationsData = async (currentPage = 1, currentFilter = filter) => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: currentPage,
        limit: 15,
        token,
      };
      if (currentFilter === 'UNREAD') {
        params.isRead = false;
      }

      const res = await getNotifications(params);
      if (res.success) {
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
        setPagination(res.pagination || { page: currentPage, limit: 15, total: res.notifications.length, pages: 1 });
      } else {
        setError(res.message || 'Failed to load notifications');
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError('An error occurred while loading notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotificationsData(page, filter);
  }, [page, filter, token]);

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setPage(1);
  };

  const handleMarkRead = async (id) => {
    try {
      const res = await markNotificationRead(id, token);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await markAllNotificationsRead(token);
      if (res.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
        if (filter === 'UNREAD') {
          fetchNotificationsData(1, 'UNREAD');
        }
      }
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await deleteNotification(id, token);
      if (res.success) {
        setNotifications((prev) => prev.filter((n) => n._id !== id));
        fetchNotificationsData(page, filter);
      }
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  const startIndex = (pagination.page - 1) * pagination.limit + 1;
  const endIndex = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="notifications-page-container">
      <div className="notifications-header-card">
        <div className="notifications-title-group">
          <h1 className="notifications-page-title">Activity Notifications</h1>
          <p className="notifications-page-subtitle">
            Stay updated with real-time alerts regarding your auctions, bids, deals, reviews, and disputes.
          </p>
        </div>

        <div className="notifications-header-actions">
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-mark-all-read"
              onClick={handleMarkAllRead}
            >
              ✓ Mark All as Read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {/* Tabs & Controls */}
      <div className="notifications-filter-bar">
        <div className="notification-tabs">
          <button
            type="button"
            className={`notification-tab-btn ${filter === 'ALL' ? 'active' : ''}`}
            onClick={() => handleFilterChange('ALL')}
          >
            All Activity
          </button>
          <button
            type="button"
            className={`notification-tab-btn ${filter === 'UNREAD' ? 'active' : ''}`}
            onClick={() => handleFilterChange('UNREAD')}
          >
            Unread
            {unreadCount > 0 && <span className="tab-badge">{unreadCount}</span>}
          </button>
        </div>

        {!loading && !error && pagination.total > 0 && (
          <div className="notifications-count-indicator">
            Showing {startIndex}–{endIndex} of {pagination.total}
          </div>
        )}
      </div>

      {/* Notifications List Card */}
      <div className="notifications-list-card">
        {loading ? (
          <div className="notifications-loading">
            <div className="spinner" />
            <p>Loading notifications...</p>
          </div>
        ) : error ? (
          <div className="notifications-error-state" style={{ padding: '2rem', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⚠️</div>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#1e293b' }}>Something went wrong loading notifications</h3>
            <p style={{ margin: '0 0 1rem 0', color: '#64748b' }}>{error}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => fetchNotificationsData(page, filter)}
            >
              Retry
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="notifications-empty-state">
            <div className="empty-state-icon">🔔</div>
            <h3 className="empty-state-title">
              {filter === 'UNREAD' ? 'No Unread Notifications' : "You're All Caught Up!"}
            </h3>
            <p className="empty-state-text">
              {filter === 'UNREAD'
                ? "You have no unread notifications right now. Check 'All Activity' to review your history."
                : "You don't have any notifications yet. Notifications will appear here when activity occurs on your account."}
            </p>
            {filter === 'UNREAD' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleFilterChange('ALL')}
              >
                View All Activity
              </button>
            )}
          </div>
        ) : (
          <div className="notifications-feed">
            {notifications.map((notif) => (
              <NotificationItem
                key={notif._id || notif.notificationId}
                notification={notif}
                onMarkRead={handleMarkRead}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pagination Bar */}
      {!loading && !error && pagination.pages > 1 && (
        <div className="notifications-pagination-bar">
          <button
            type="button"
            className="btn btn-secondary btn-pagination"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ← Previous
          </button>
          <span className="pagination-page-info">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-pagination"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};

export default Notifications;
