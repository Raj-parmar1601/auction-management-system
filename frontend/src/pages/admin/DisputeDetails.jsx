import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  getAdminDisputeById,
  updateAdminDisputeStatus,
  resolveDispute,
  getFullImageUrl,
  DEFAULT_PRODUCT_FALLBACK_IMAGE,
} from '../../services/backendConnection';
import DisputeTimeline from '../../components/DisputeTimeline';

const formatINR = (val) => {
  if (val === null || val === undefined || isNaN(val)) return '₹0';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
};

const RESOLUTION_OPTIONS = [
  { value: 'NO_ACTION', label: 'No Action (Reject Claim without Penalty)' },
  { value: 'WARNING_BUYER', label: 'Issue Warning to Buyer (-5 Trust Penalty)' },
  { value: 'WARNING_SELLER', label: 'Issue Warning to Seller (-5 Trust Penalty)' },
  { value: 'FAVOR_BUYER', label: 'Rule in Favor of Buyer (-10 Trust Penalty on Seller)' },
  { value: 'FAVOR_SELLER', label: 'Rule in Favor of Seller (-10 Trust Penalty on Buyer)' },
  { value: 'CANCEL_TRANSACTION', label: 'Cancel Deal Transaction (-5 Penalty on Seller & Set Cancelled)' },
];

const DisputeDetails = () => {
  const { id } = useParams();
  const { token } = useAuth();

  const [dispute, setDispute] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState({ type: '', text: '' });

  // Resolution Form State
  const [selectedDecision, setSelectedDecision] = useState('FAVOR_BUYER');
  const [resolutionNote, setResolutionNote] = useState('');
  const [submittingResolution, setSubmittingResolution] = useState(false);

  const fetchDetails = async () => {
    setLoading(true);
    setError('');

    const res = await getAdminDisputeById(token, id);
    if (res.success && res.dispute) {
      setDispute(res.dispute);
      setResponses(res.responses || []);
    } else {
      setError(res.message || 'Dispute audit record not found');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (id && token) {
      fetchDetails();
    }
  }, [id, token]);

  const handleUpdateStatus = async (newStatus) => {
    const res = await updateAdminDisputeStatus(token, id, { status: newStatus });
    if (res.success) {
      setActionMsg({ type: 'success', text: `Dispute status updated to ${newStatus}` });
      fetchDetails();
    } else {
      setActionMsg({ type: 'error', text: res.message || 'Failed to update dispute status' });
    }
  };

  const handleUpdatePriority = async (newPriority) => {
    const res = await updateAdminDisputeStatus(token, id, { priority: newPriority });
    if (res.success) {
      setActionMsg({ type: 'success', text: `Dispute priority updated to ${newPriority}` });
      fetchDetails();
    } else {
      setActionMsg({ type: 'error', text: res.message || 'Failed to update priority' });
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!resolutionNote || resolutionNote.trim().length < 20) {
      setActionMsg({ type: 'error', text: 'Resolution note must be at least 20 characters.' });
      return;
    }

    setSubmittingResolution(true);
    setActionMsg({ type: '', text: '' });

    const res = await resolveDispute(token, id, {
      decision: selectedDecision,
      note: resolutionNote.trim(),
    });

    if (res.success) {
      setActionMsg({ type: 'success', text: `Dispute successfully resolved: ${selectedDecision}` });
      setResolutionNote('');
      fetchDetails();
    } else {
      setActionMsg({ type: 'error', text: res.message || 'Failed to resolve dispute' });
    }
    setSubmittingResolution(false);
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading dispute audit details...</p>
      </div>
    );
  }

  if (error || !dispute) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <span className="empty-icon">🛡️</span>
          <h2 className="empty-title">Dispute Record Unavailable</h2>
          <p className="empty-text">{error || 'Dispute audit could not be retrieved.'}</p>
          <Link to="/admin/disputes" className="btn btn-primary" style={{ marginTop: '16px' }}>
            ← Back to Manage Disputes
          </Link>
        </div>
      </div>
    );
  }

  const tx = dispute.transaction || {};
  const product = dispute.product || {};
  const auction = dispute.auction || {};
  const raised = dispute.raisedBy || {};
  const against = dispute.againstUser || {};
  const isResolved = ['RESOLVED_BUYER', 'RESOLVED_SELLER', 'REJECTED', 'CANCELLED'].includes(dispute.status);

  const coverImage =
    product.images && product.images.length > 0
      ? getFullImageUrl(product.images[0])
      : DEFAULT_PRODUCT_FALLBACK_IMAGE;

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
            <Link to="/admin/disputes" className="text-secondary">
              ← Dispute Console
            </Link>
            <span>/</span>
            <span style={{ fontWeight: 600, color: 'var(--text)' }}>{dispute.disputeId}</span>
          </div>
          <h1 className="page-title">Dispute Adjudication: {dispute.disputeId}</h1>
          <p className="page-subtitle">
            Formal investigation, party claims timeline, and binding administrative trust adjudication.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className={`badge badge-${dispute.status.toLowerCase()}`} style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
            {dispute.status}
          </span>
          <span className="badge badge-draft" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
            PRIORITY: {dispute.priority}
          </span>
        </div>
      </div>

      {actionMsg.text && (
        <div className={`alert-box ${actionMsg.type === 'success' ? 'alert-success' : 'alert-error'}`} style={{ marginBottom: '16px' }}>
          <span>{actionMsg.type === 'success' ? '✓' : '⚠️'}</span>
          <p>{actionMsg.text}</p>
        </div>
      )}

      {/* Top 2-Column: Transaction & Product info + Triage bar */}
      <div className="product-view-layout" style={{ marginBottom: '20px' }}>
        {/* Deal & Product Overview */}
        <div className="card">
          <h3 style={{ fontSize: '0.875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
            Transaction & Product Reference
          </h3>
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px' }}>
            <img
              src={coverImage}
              alt={product.title}
              style={{ width: '64px', height: '64px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', border: '1px solid var(--border)' }}
              onError={(e) => {
                if (e.currentTarget.src !== DEFAULT_PRODUCT_FALLBACK_IMAGE) {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = DEFAULT_PRODUCT_FALLBACK_IMAGE;
                }
              }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>{product.title || 'Product'}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {product.category || 'General'} • {product.condition || 'Verified'} • {product.location || 'India'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Transaction ID:</span>
              <span style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                <Link to={`/transactions/${tx._id || tx}`} target="_blank" className="text-primary">
                  {tx.transactionId || 'View Transaction ↗'}
                </Link>
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Winning Amount:</span>
              <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatINR(tx.amount || 0)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Deal Status:</span>
              <span className={`badge badge-${(tx.transactionStatus || 'pending').toLowerCase()}`}>
                {tx.transactionStatus || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Triage & Priority Controls */}
        <div className="card">
          <h3 style={{ fontSize: '0.875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
            Investigation Triage Controls
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label className="form-label" style={{ fontSize: '0.8125rem', marginBottom: '4px' }}>
                Change Case Priority
              </label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`btn btn-sm ${dispute.priority === p ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => handleUpdatePriority(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label" style={{ fontSize: '0.8125rem', marginBottom: '4px' }}>
                Triage Status
              </label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {dispute.status !== 'UNDER_REVIEW' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleUpdateStatus('UNDER_REVIEW')}
                  >
                    🔍 Mark Under Review
                  </button>
                )}
                {dispute.status !== 'WAITING_FOR_RESPONSE' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleUpdateStatus('WAITING_FOR_RESPONSE')}
                  >
                    ⏳ Request Response
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Party Profiles with Trust Metrics & Disputes History */}
      <div className="product-view-layout" style={{ marginBottom: '20px' }}>
        {/* Initiator Card */}
        <div className="card" style={{ borderLeft: '4px solid var(--danger)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--danger)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Dispute Initiator (Raised By)
          </span>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, marginTop: '4px', color: 'var(--text)' }}>
            {raised.name || 'Initiator'}
          </div>
          <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>{raised.email} • {raised.phone || 'No phone'}</span>

          <div style={{ marginTop: '12px', padding: '10px', backgroundColor: 'var(--surface-subtle)', borderRadius: 'var(--radius-sm)', fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div>Role: <strong>{raised.role}</strong></div>
            <div>Trust Score: <strong className="text-primary">{raised.trustScore !== undefined ? raised.trustScore : 50} / 100</strong></div>
            <div>Rating: <strong>★ {raised.averageRating ? raised.averageRating.toFixed(1) : '0.0'} / 5</strong></div>
            <div>Successful Deals: <strong className="text-success">{raised.successfulDeals || 0}</strong></div>
            <div>Past Disputes: <strong className="text-danger">{raised.disputeCount || 0}</strong></div>
          </div>
        </div>

        {/* Accused Card */}
        <div className="card" style={{ borderLeft: '4px solid var(--secondary)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Accused Party (Against User)
          </span>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, marginTop: '4px', color: 'var(--text)' }}>
            {against.name || 'Respondent'}
          </div>
          <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>{against.email} • {against.phone || 'No phone'}</span>

          <div style={{ marginTop: '12px', padding: '10px', backgroundColor: 'var(--surface-subtle)', borderRadius: 'var(--radius-sm)', fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div>Role: <strong>{against.role}</strong></div>
            <div>Trust Score: <strong className="text-primary">{against.trustScore !== undefined ? against.trustScore : 50} / 100</strong></div>
            <div>Rating: <strong>★ {against.averageRating ? against.averageRating.toFixed(1) : '0.0'} / 5</strong></div>
            <div>Successful Deals: <strong className="text-success">{against.successfulDeals || 0}</strong></div>
            <div>Past Disputes: <strong className="text-danger">{against.disputeCount || 0}</strong></div>
          </div>
        </div>
      </div>

      {/* Case Timeline & Responses */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '14px' }}>
          Case Timeline & Participant Statements
        </h3>
        <DisputeTimeline dispute={dispute} responses={responses} />
      </div>

      {/* Final Adjudication & Resolution Panel */}
      <div className="card" style={{ border: '2px solid var(--primary)', backgroundColor: '#FFFFFF' }}>
        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--primary)', margin: 0 }}>
            ⚖️ Administrative Decision & Resolution
          </h3>
          <p className="text-secondary" style={{ fontSize: '0.8125rem', marginTop: '2px' }}>
            Executing a decision applies binding trust penalties and updates transaction statuses idempotently.
          </p>
        </div>

        {isResolved ? (
          <div style={{ backgroundColor: 'var(--surface-alt)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontWeight: 700, color: 'var(--success)' }}>✓ This dispute has been resolved</span>
              <span className="badge badge-success">{dispute.resolution?.decision}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text)', whiteSpace: 'pre-wrap' }}>
              {dispute.resolution?.note}
            </p>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '8px' }}>
              Resolved on {new Date(dispute.resolution?.resolvedAt || dispute.updatedAt).toLocaleString('en-IN')}
            </span>
          </div>
        ) : (
          <form onSubmit={handleResolve}>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-decision">
                Adjudication Decision <span className="text-danger">*</span>
              </label>
              <select
                id="admin-decision"
                className="form-select"
                value={selectedDecision}
                onChange={(e) => setSelectedDecision(e.target.value)}
                disabled={submittingResolution}
              >
                {RESOLUTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label className="form-label" htmlFor="resolution-note" style={{ margin: 0 }}>
                  Formal Resolution Finding & Instructions <span className="text-danger">*</span>
                </label>
                <span style={{ fontSize: '0.75rem', color: resolutionNote.length < 20 ? 'var(--danger)' : 'var(--text-secondary)' }}>
                  {resolutionNote.length} / 3000 (min 20)
                </span>
              </div>
              <textarea
                id="resolution-note"
                className="form-textarea"
                rows="4"
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Detail the findings of the investigation, justification for trust penalties, and final disposition..."
                maxLength={3000}
                disabled={submittingResolution}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submittingResolution || resolutionNote.trim().length < 20}
              >
                {submittingResolution ? 'Executing Resolution...' : '✓ Issue Binding Resolution'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default DisputeDetails;
