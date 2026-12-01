import React from 'react';
import RatingStars from './RatingStars';

const ReviewList = ({ reviews = [], loading = false, emptyMessage = 'No reviews received yet.' }) => {
  if (loading) {
    return (
      <div className="loading-container" style={{ padding: '24px' }}>
        <div className="spinner"></div>
        <p>Loading verified reviews...</p>
      </div>
    );
  }

  if (!reviews || reviews.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '24px 16px' }}>
        <span className="empty-icon">⭐</span>
        <p className="empty-title">No Reviews Yet</p>
        <p className="empty-text">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {reviews.map((rev) => {
        const reviewer = rev.reviewer || {};
        return (
          <div
            key={rev._id}
            className="card"
            style={{
              padding: '16px 20px',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '8px',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 700, color: 'var(--text)' }}>
                    {reviewer.name || 'Verified User'}
                  </span>
                  {reviewer.trustScore !== undefined && (
                    <span className="seller-trust-indicator" style={{ fontSize: '0.6875rem' }}>
                      Trust {reviewer.trustScore}/100
                    </span>
                  )}
                </div>
                <span className="text-secondary" style={{ fontSize: '0.75rem', display: 'block', marginTop: '2px' }}>
                  {new Date(rev.createdAt).toLocaleDateString()}
                </span>
              </div>

              <RatingStars rating={rev.rating} size="sm" />
            </div>

            {rev.comment ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--text)', lineHeight: '1.6', margin: 0 }}>
                "{rev.comment}"
              </p>
            ) : (
              <p className="text-secondary" style={{ fontSize: '0.8125rem', fontStyle: 'italic', margin: 0 }}>
                No written comment provided.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ReviewList;
