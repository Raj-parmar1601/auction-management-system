import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getAdminDisputes } from '../../services/backendConnection';

const STATUS_OPTIONS = [
  { value: '', label: 'All Dispute Statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'WAITING_FOR_RESPONSE', label: 'Waiting for Response' },
  { value: 'RESOLVED_BUYER', label: 'Resolved (Buyer Favor)' },
  { value: 'RESOLVED_SELLER', label: 'Resolved (Seller Favor)' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const PRIORITY_OPTIONS = [
  { value: '', label: 'All Priorities' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
];

const ManageDisputes = () => {
  const { token } = useAuth();
  const [disputes, setDisputes] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDisputes = async (currentPage = page) => {
    setLoading(true);
    setError('');

    const res = await getAdminDisputes(token, {
      status: statusFilter,
      priority: priorityFilter,
      search: searchTerm,
      page: currentPage,
      limit: 10,
    });

    if (res.success) {
      setDisputes(res.disputes || []);
      setPagination(res.pagination || { page: 1, limit: 10, total: 0, pages: 1 });
    } else {
      setError(res.message || 'Failed to fetch platform disputes');
    }

    setLoading(false);
  };

  useEffect(() => {
    if (token) {
      fetchDisputes(1);
    }
  }, [token, statusFilter, priorityFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchDisputes(1);
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Dispute Resolution Console</h1>
          <p className="page-subtitle">
            Investigate reported transaction conflicts, review party statements, and adjudicate binding resolutions.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => fetchDisputes(page)}>
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="alert-box alert-error">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="card" style={{ marginBottom: '20px', padding: '16px 20px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <label className="form-label" style={{ marginBottom: '4px', fontSize: '0.8125rem' }}>
              Search Dispute ID or Reason
            </label>
            <input
              type="text"
              className="form-input"
              style={{ padding: '8px 12px' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="e.g. DSP-2026 or Condition..."
            />
          </div>

          <div style={{ minWidth: '180px' }}>
            <label className="form-label" style={{ marginBottom: '4px', fontSize: '0.8125rem' }}>
              Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="form-input"
              style={{ padding: '8px 12px' }}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: '160px' }}>
            <label className="form-label" style={{ marginBottom: '4px', fontSize: '0.8125rem' }}>
              Priority
            </label>
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="form-input"
              style={{ padding: '8px 12px' }}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px' }}>
            Search
          </button>
        </form>
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Auditing platform disputes...</p>
        </div>
      ) : disputes.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🛡️</span>
          <h3 className="empty-title">No disputes found</h3>
          <p className="empty-text">No dispute records match your active query criteria.</p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dispute ID</th>
                  <th>Transaction ID</th>
                  <th>Product</th>
                  <th>Raised By</th>
                  <th>Against User</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {disputes.map((dsp) => {
                  const product = dsp.product || {};
                  const tx = dsp.transaction || {};
                  const raised = dsp.raisedBy || {};
                  const against = dsp.againstUser || {};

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
                        <div>
                          <span style={{ fontWeight: 600 }}>{raised.name || 'User'}</span>
                          <span className="text-secondary" style={{ fontSize: '0.75rem', display: 'block' }}>
                            {raised.role} (Trust: {raised.trustScore})
                          </span>
                        </div>
                      </td>
                      <td>
                        <div>
                          <span style={{ fontWeight: 600 }}>{against.name || 'User'}</span>
                          <span className="text-secondary" style={{ fontSize: '0.75rem', display: 'block' }}>
                            {against.role} (Trust: {against.trustScore})
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            dsp.priority === 'URGENT' || dsp.priority === 'HIGH'
                              ? 'badge-rejected'
                              : 'badge-draft'
                          }`}
                          style={{ fontSize: '0.6875rem' }}
                        >
                          {dsp.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${dsp.status.toLowerCase()}`}>
                          {dsp.status}
                        </span>
                      </td>
                      <td className="text-secondary" style={{ fontSize: '0.8125rem' }}>
                        {new Date(dsp.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to={`/admin/disputes/${dsp._id}`} className="btn btn-secondary btn-sm">
                          Adjudicate →
                        </Link>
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
                  fetchDisputes(pagination.page - 1);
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
                  fetchDisputes(pagination.page + 1);
                }}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ManageDisputes;
