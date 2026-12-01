import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Helper to compute user-friendly relative time
 */
export const formatRelativeTime = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) {
    return 'Just now';
  }
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  }
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  }
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) {
    return 'Yesterday';
  }
  if (diffInDays < 7) {
    return `${diffInDays}d ago`;
  }
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Returns a contextual icon for each notification type
 */
export const getNotificationIcon = (type, referenceType) => {
  if (type?.includes('BID') || type?.includes('OUTBID')) return '🔨';
  if (type?.includes('AUCTION')) return '⚖️';
  if (type?.includes('TRANSACTION')) return '🤝';
  if (type?.includes('REVIEW')) return '⭐';
  if (type?.includes('DISPUTE')) return '🛡️';
  if (type?.includes('PRODUCT')) return '📦';
  if (referenceType === 'AUCTION') return '⚖️';
  if (referenceType === 'TRANSACTION') return '🤝';
  if (referenceType === 'DISPUTE') return '🛡️';
  return '🔔';
};

const NotificationItem = ({
  notification,
  onMarkRead,
  onDelete,
  compact = false,
  onItemClick,
}) => {
  const navigate = useNavigate();

  if (!notification) return null;

  const {
    _id,
    notificationId,
    type,
    title,
    message,
    referenceType,
    referenceId,
    isRead,
    createdAt,
  } = notification;

  const icon = getNotificationIcon(type, referenceType);
  const timeText = formatRelativeTime(createdAt);

  const handleClick = () => {
    if (!isRead && onMarkRead) {
      onMarkRead(_id);
    }
    if (onItemClick) {
      onItemClick();
    }

    // Contextual navigation
    if (referenceType === 'AUCTION' && referenceId) {
      navigate(`/auctions/${referenceId}`);
    } else if (referenceType === 'TRANSACTION' && referenceId) {
      navigate(`/transactions/${referenceId}`);
    } else if (referenceType === 'DISPUTE') {
      navigate('/disputes');
    } else if (referenceType === 'PRODUCT') {
      navigate('/my-products');
    }
  };

  const handleMarkReadClick = (e) => {
    e.stopPropagation();
    if (onMarkRead) {
      onMarkRead(_id);
    }
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(_id);
    }
  };

  return (
    <div
      className={`notification-item ${!isRead ? 'notification-unread' : ''} ${
        compact ? 'notification-compact' : ''
      }`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    >
      <div className="notification-icon-wrapper">
        <span className="notification-type-icon">{icon}</span>
        {!isRead && <span className="notification-unread-dot" title="Unread notification" />}
      </div>

      <div className="notification-content">
        <div className="notification-header-row">
          <h4 className="notification-title">{title}</h4>
          <span className="notification-time">{timeText}</span>
        </div>
        <p className="notification-message">{message}</p>
      </div>

      <div className="notification-actions">
        {!isRead && onMarkRead && (
          <button
            type="button"
            className="btn-notification-action"
            title="Mark as read"
            onClick={handleMarkReadClick}
          >
            ✓
          </button>
        )}
        {onDelete && !compact && (
          <button
            type="button"
            className="btn-notification-delete"
            title="Delete notification"
            onClick={handleDeleteClick}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
};

export default NotificationItem;
