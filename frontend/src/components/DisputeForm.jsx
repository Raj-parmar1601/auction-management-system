import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createDispute } from '../services/backendConnection';

const REASONS = [
  { value: 'PRODUCT_NOT_AS_DESCRIBED', label: 'Product Not As Described' },
  { value: 'PRODUCT_CONDITION_ISSUE', label: 'Product Condition / Damage Issue' },
  { value: 'WRONG_PRODUCT', label: 'Wrong Product Received' },
  { value: 'TRANSACTION_PROBLEM', label: 'Transaction / Communication Issue' },
  { value: 'USER_BEHAVIOR', label: 'Unprofessional or Fraudulent Behavior' },
  { value: 'OTHER', label: 'Other Serious Issue' },
];

const DisputeForm = ({ transactionId, productId, againstUserId, transactionRef, onSuccess, onCancel }) => {
  const { token } = useAuth();
  const [reason, setReason] = useState('PRODUCT_NOT_AS_DESCRIBED');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason) {
      setError('Please select a dispute reason.');
      return;
    }
    if (description.trim().length < 20) {
      setError('Dispute description must be at least 20 characters.');
      return;
    }

    setLoading(true);
    setError('');

    const res = await createDispute(token, {
      transactionId,
      productId,
      againstUserId,
      reason,
      description: description.trim(),
    });

    if (res.success) {
      if (onSuccess) onSuccess(res.dispute);
    } else {
      setError(res.message || 'Failed to submit dispute');
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ padding: '20px', border: '1px solid var(--border)', backgroundColor: '#FFFFFF' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--danger)', margin: 0 }}>
            ⚠️ Raise Official Dispute
          </h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Transaction Reference: {transactionRef || transactionId}
          </span>
        </div>
        {onCancel && (
          <button type="button" className="btn-close-modal" onClick={onCancel}>
            ✕
          </button>
        )}
      </div>

      {error && (
        <div className="alert-box alert-error" style={{ marginBottom: '14px' }}>
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="dispute-reason">
            Reason for Dispute <span className="text-danger">*</span>
          </label>
          <select
            id="dispute-reason"
            className="form-select"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={loading}
          >
            {REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <label className="form-label" htmlFor="dispute-description" style={{ margin: 0 }}>
              Detailed Description <span className="text-danger">*</span>
            </label>
            <span style={{ fontSize: '0.75rem', color: description.length < 20 ? 'var(--danger)' : 'var(--text-secondary)' }}>
              {description.length} / 3000 (min 20)
            </span>
          </div>
          <textarea
            id="dispute-description"
            className="form-textarea"
            rows="4"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Clearly explain the problem with the deal, condition discrepancies, or breach of terms..."
            maxLength={3000}
            disabled={loading}
          />
        </div>

        <div className="alert-box alert-warning" style={{ fontSize: '0.75rem', padding: '8px 12px', marginBottom: '14px' }}>
          <span>ℹ️</span>
          <p>
            Disputes are reviewed by platform Admins. Both parties can provide statements. Fraudulent claims negatively impact trust scores.
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          {onCancel && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={loading}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-danger btn-sm" disabled={loading || description.length < 20}>
            {loading ? 'Submitting Dispute...' : 'Submit Official Dispute'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default DisputeForm;
