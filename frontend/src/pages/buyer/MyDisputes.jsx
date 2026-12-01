import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMyDisputes, getDisputeById } from '../../services/backendConnection';
import DisputeResponseForm from '../../components/DisputeResponseForm';
import DisputeTimeline from '../../components/DisputeTimeline';

const STATUS_TABS = [
  { id: '', label: 'All Disputes' },
  { id: 'OPEN', label: 'Open' },
  { id: 'UNDER_REVIEW', label: 'Under Review' },
  { id: 'RESOLVED_BUYER', label: 'Resolved (In Favor)' },
  { id: 'RESOLVED_SELLER', label: 'Resolved (Seller Favor)' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

const BuyerMyDisputes = () => {
  const { user, token } = useAuth();
  const [disputes, setDisputes] = useState([]);
  const [activeTab, setActiveTab] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Selected dispute modal
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [selectedResponses, setSelectedResponses] = useState([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const fetchDisputes = async (statusFilter = activeTab, currentPage = page) => {
    setLoading(true);
    setError('');

    const res = await getMyDisputes(token, {
      status: statusFilter,
      page: currentPage,
      limit: 10,
    });

    if (res.success) {
      setDisputes(res.disputes || []);
      setPagination(res.pagination || { page: 1, limit: 10, total: 0, pages: 1 });
    } else {
      setError(res.message || 'Failed to fetch disputes');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) {
      fetchDisputes(activeTab, 1);
    }
  }, [token, activeTab]);

  const handleOpenDetails = async (disputeId) => {
    setLoadingDetails(true);
    const res = await getDisputeById(token, disputeId);
    if (res.success && res.dispute) {
      setSelectedDispute(res.dispute);
      setSelectedResponses(res.responses || []);
    }
    setLoadingDetails(false);
  };

  const handleResponseSuccess = async () => {
    if (selectedDispute) {
      handleOpenDetails(selectedDispute._id);
      fetchDisputes(activeTab, page);
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">My Disputes & Resolutions</h1>
          <p className="page-subtitle">
            Track official transaction dispute cases, submit statements, and view platform administrator resolutions.
          </p>
        </div>
        <Link to="/buyer/bids" className="btn btn-secondary btn-sm">
          ← View My Bids
        </Link>
      </div>

      {error && (
        <div className="alert-box alert-error">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="tab-bar">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab.id);
              setPage(1);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading your disputes...</p>
        </div>
      ) : disputes.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🛡️</span>
          <h3 className="empty-title">No disputes recorded</h3>
          <p className="empty-text">
            {activeTab
              ? `No disputes matching status "${activeTab}".`
              : 'You have no open or past dispute cases. If you encounter an issue with a won deal, you can raise an official dispute from the Transaction Details page.'}
          </p>
          <Link to="/buyer/dashboard" className="btn btn-primary" style={{ marginTop: '16px' }}>
            Go to Buyer Dashboard
          </Link>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dispute ID</th>
                  <th>Transaction</th>
                  <th>Product</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {disputes.map((dsp) => {
                  const product = dsp.product || {};
                  const tx = dsp.transaction || {};

                  return (
                    <tr key={dsp._id}>
                      <td>
                        <span style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text)' }}>
                          {dsp.disputeId}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, fontFamily: 'monospace' }}>
                          {tx.transactionId || 'N/A'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600 }}>{product.title || 'Product'}</span>
                      </td>
                      <td>
                        <span className="badge badge-draft" style={{ fontSize: '0.6875rem' }}>
                          {dsp.reason?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${dsp.status.toLowerCase()}`}>
                          {dsp.status}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-draft" style={{ fontSize: '0.6875rem' }}>
                          {dsp.priority}
                        </span>
                      </td>
                      <td className="text-secondary" style={{ fontSize: '0.8125rem' }}>
                        {new Date(dsp.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleOpenDetails(dsp._id)}
                        >
                          View Case →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => {
                  setPage(pagination.page - 1);
                  fetchDisputes(activeTab, pagination.page - 1);
                }}
              >
                ← Previous
              </button>
              <span className="pagination-indicator">
                Page {pagination.page} of {pagination.pages} ({pagination.total} total)
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pagination.page >= pagination.pages}
                onClick={() => {
                  setPage(pagination.page + 1);
                  fetchDisputes(activeTab, pagination.page + 1);
                }}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Dispute Details Modal */}
      {selectedDispute && (
        <div className="modal-backdrop" onClick={() => setSelectedDispute(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: '720px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.0625rem' }}>
                  Dispute Case: {selectedDispute.disputeId}
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Deal Ref: {selectedDispute.transaction?.transactionId || selectedDispute.transaction}
                </span>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setSelectedDispute(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              {/* Status Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--surface-alt)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', marginBottom: '16px' }}>
                <div>
                  <span className="text-secondary" style={{ fontSize: '0.75rem' }}>Status: </span>
                  <span className={`badge badge-${selectedDispute.status.toLowerCase()}`}>{selectedDispute.status}</span>
                </div>
                <div>
                  <span className="text-secondary" style={{ fontSize: '0.75rem' }}>Priority: </span>
                  <span className="badge badge-draft">{selectedDispute.priority}</span>
                </div>
              </div>

              {/* Timeline */}
              <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                Case Activity & Statements
              </h4>
              <DisputeTimeline dispute={selectedDispute} responses={selectedResponses} />

              {/* Response Form if active */}
              {['OPEN', 'UNDER_REVIEW', 'WAITING_FOR_RESPONSE'].includes(selectedDispute.status) && (
                <div style={{ marginTop: '20px' }}>
                  <DisputeResponseForm
                    disputeId={selectedDispute._id}
                    onSuccess={handleResponseSuccess}
                  />
                </div>
              )}
            </div>

            <div className="modal-footer">
              <Link to={`/transactions/${selectedDispute.transaction?._id || selectedDispute.transaction}`} className="btn btn-secondary btn-sm">
                View Transaction Details →
              </Link>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setSelectedDispute(null)}
              >
                Close Case Window
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BuyerMyDisputes;
