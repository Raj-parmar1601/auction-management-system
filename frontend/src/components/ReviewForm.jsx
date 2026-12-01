import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createReview } from '../services/backendConnection';
import RatingStars from './RatingStars';

const ReviewForm = ({ transactionId, revieweeId, productId, revieweeName = 'User', onSuccess, onCancel }) => {
  const { token } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!rating || rating < 1 || rating > 5) {
      setError('Please choose a rating between 1 and 5 stars.');
      return;
    }

    setLoading(true);
    const res = await createReview(token, {
      transactionId,
      revieweeId,
      productId,
      rating,
      comment: comment.trim(),
    });
    setLoading(false);

    if (res.success) {
      if (onSuccess) onSuccess(res.review);
    } else {
      setError(res.message || 'Failed to submit review');
    }
  };

  return (
    <div className="card" style={{ border: '1px solid var(--primary-border)', backgroundColor: '#FFFFFF' }}>
      <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '6px' }}>
        Rate & Review {revieweeName}
      </h3>
      <p className="text-secondary" style={{ fontSize: '0.875rem', marginBottom: '16px' }}>
        Your review helps build platform trust and directly shapes this user's reputation score.
      </p>

      {error && (
        <div className="alert-box alert-error" style={{ marginBottom: '14px' }}>
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label className="form-label" style={{ marginBottom: '6px' }}>
            Rating Score (Click to select):
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <RatingStars rating={rating} interactive={true} onChange={setRating} size="lg" />
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--primary)' }}>
              {rating} Star{rating > 1 ? 's' : ''}
            </span>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="reviewComment">
            Feedback & Experience Details (Optional)
          </label>
          <textarea
            id="reviewComment"
            rows="3"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Describe your deal experience (e.g. item condition, prompt offline settlement, communication)..."
            className="form-textarea"
            maxLength={1000}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          {onCancel && (
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Official Review ★'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ReviewForm;
