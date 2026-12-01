import React, { useState } from 'react';
import { endLiveAuction } from '../services/backendConnection';
import { useAuth } from '../context/AuthContext';

const REASON_OPTIONS = [
  'Sold Offline',
  'Product No Longer Available',
  'Seller Requested Closure',
  'Other',
];

const EndAuctionModal = ({ auction, isOpen, onClose, onSuccess }) => {
  const { token } = useAuth();
  const [closureReason, setClosureReason] = useState('');
  const [closureReasonDetails, setClosureReasonDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !auction) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!closureReason) {
      setError('Please select a closure reason.');
      return;
    }

    if (closureReason === 'Other' && !closureReasonDetails.trim()) {
      setError('Please enter closure reason details.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await endLiveAuction(token, auction._id, {
        closureReason,
        closureReasonDetails: closureReasonDetails.trim(),
      });

      if (res.success) {
        if (onSuccess) onSuccess(res.auction || res.message);
        onClose();
      } else {
        setError(res.message || 'Failed to end auction.');
      }
    } catch (err) {
      setError(err.message || 'Error ending auction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: '480px',
          width: '100%',
          padding: '28px',
          background: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <span style={{ fontSize: '1.5rem' }}>🔴</span>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', margin: 0 }}>
            End this live auction?
          </h2>
        </div>

        <p style={{ color: '#475569', fontSize: '0.9375rem', lineHeight: '1.5', marginBottom: '20px' }}>
          This will immediately stop bidding on this auction. Existing bids will be preserved in the auction history.
        </p>

        {error && (
          <div className="alert-box alert-error" style={{ marginBottom: '16px' }}>
            <span>⚠️</span>
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
              Closure Reason <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <select
              className="form-input"
              value={closureReason}
              onChange={(e) => setClosureReason(e.target.value)}
              required
              disabled={submitting}
              style={{ width: '100%', padding: '10px 12px' }}
            >
              <option value="">-- Select Closure Reason --</option>
              {REASON_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {closureReason === 'Other' && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                Enter closure reason <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <textarea
                className="form-input"
                placeholder="Enter closure reason"
                value={closureReasonDetails}
                onChange={(e) => setClosureReasonDetails(e.target.value)}
                required
                disabled={submitting}
                rows={3}
                style={{ width: '100%', resize: 'vertical', padding: '10px 12px' }}
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-danger"
              disabled={submitting || !closureReason}
              style={{ backgroundColor: '#DC2626', borderColor: '#DC2626', color: '#FFFFFF', fontWeight: 700 }}
            >
              {submitting ? 'Ending Auction...' : 'Confirm & End Auction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EndAuctionModal;
