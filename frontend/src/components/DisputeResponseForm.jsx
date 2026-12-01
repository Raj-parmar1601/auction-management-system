import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { respondToDispute } from '../services/backendConnection';

const DisputeResponseForm = ({ disputeId, onSuccess, onCancel }) => {
  const { token } = useAuth();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || message.trim().length < 10) {
      setError('Response message must be at least 10 characters.');
      return;
    }

    setLoading(true);
    setError('');

    const res = await respondToDispute(token, disputeId, message.trim());
    if (res.success) {
      setMessage('');
      if (onSuccess) onSuccess(res.response);
    } else {
      setError(res.message || 'Failed to submit response');
    }
    setLoading(false);
  };

  return (
    <div className="card" style={{ padding: '16px', border: '1px solid var(--border)', backgroundColor: '#FFFFFF' }}>
      <h4 style={{ fontSize: '0.9375rem', fontWeight: 700, marginBottom: '10px', color: 'var(--text)' }}>
        💬 Submit Official Response
      </h4>

      {error && (
        <div className="alert-box alert-error" style={{ marginBottom: '12px' }}>
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <label className="form-label" htmlFor="response-message" style={{ margin: 0, fontSize: '0.8125rem' }}>
              Your Statement / Clarification <span className="text-danger">*</span>
            </label>
            <span style={{ fontSize: '0.75rem', color: message.length < 10 ? 'var(--danger)' : 'var(--text-secondary)' }}>
              {message.length} / 3000 (min 10)
            </span>
          </div>
          <textarea
            id="response-message"
            className="form-textarea"
            rows="3"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="State your account of the transaction, provide clarifying facts, or propose mutual resolution..."
            maxLength={3000}
            disabled={loading}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          {onCancel && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={loading}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary btn-sm" disabled={loading || message.length < 10}>
            {loading ? 'Submitting...' : 'Submit Response'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default DisputeResponseForm;
