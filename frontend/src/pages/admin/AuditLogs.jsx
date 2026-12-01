import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAdminAuditLogs } from '../../services/backendConnection';

const ENTITY_OPTIONS = [
  { value: '', label: 'All Entities' },
  { value: 'User', label: 'User' },
  { value: 'Product', label: 'Product' },
  { value: 'Auction', label: 'Auction' },
  { value: 'Bid', label: 'Bid' },
  { value: 'Transaction', label: 'Deal Record' },
  { value: 'Dispute', label: 'Dispute' },
  { value: 'Review', label: 'Review' },
];

const ACTION_OPTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'USER_REGISTERED', label: 'User Registered' },
  { value: 'USER_LOGIN', label: 'User Login' },
  { value: 'USER_LOGIN_FAILED', label: 'Login Failed' },
  { value: 'PROFILE_UPDATED', label: 'Profile Updated' },
  { value: 'PASSWORD_CHANGED', label: 'Password Changed' },
  { value: 'PRODUCT_CREATED', label: 'Product Created' },
  { value: 'PRODUCT_SUBMITTED', label: 'Product Submitted' },
  { value: 'ADMIN_APPROVED_PRODUCT', label: 'Product Approved' },
  { value: 'ADMIN_REJECTED_PRODUCT', label: 'Product Rejected' },
  { value: 'AUCTION_CREATED', label: 'Auction Created' },
  { value: 'AUCTION_PUBLISHED', label: 'Auction Published' },
  { value: 'AUCTION_CANCELLED', label: 'Auction Cancelled' },
  { value: 'BID_PLACED', label: 'Bid Placed' },
  { value: 'REVIEW_CREATED', label: 'Review Created' },
  { value: 'DISPUTE_RAISED', label: 'Dispute Raised' },
  { value: 'DISPUTE_RESPONSE_SUBMITTED', label: 'Dispute Response' },
  { value: 'ADMIN_RESOLVED_DISPUTE', label: 'Dispute Resolved' },
];

const AuditLogs = () => {
  const { token } = useAuth();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Selected Log for Modal Inspection
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await getAdminAuditLogs(token, {
        page,
        limit: 20,
        action,
        entityType,
        search,
        dateFrom,
        dateTo,
      });

      if (res.success) {
        setLogs(res.logs || []);
        setPagination(res.pagination || { page: 1, limit: 20, total: 0, totalPages: 1, pages: 1 });
      } else {
        setError(res.message || 'Unable to load platform audit logs.');
      }
    } catch (err) {
      console.error('Error fetching audit logs:', err);
      setError('Unable to load audit logs. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchLogs();
    }
  }, [token, page, action, entityType, dateFrom, dateTo]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleResetFilters = () => {
    setSearch('');
    setAction('');
    setEntityType('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const getActionBadgeClass = (actionName) => {
    if (actionName.includes('ADMIN') || actionName.includes('RESOLVED')) return 'badge-primary';
    if (actionName.includes('APPROVED') || actionName.includes('COMPLETED')) return 'badge-success';
    if (actionName.includes('REJECTED') || actionName.includes('CANCELLED') || actionName.includes('FAILED')) return 'badge-danger';
    if (actionName.includes('DISPUTE') || actionName.includes('BLOCKED')) return 'badge-warning';
    return 'badge-secondary';
  };

  const startIndex = (pagination.page - 1) * pagination.limit + 1;
  const endIndex = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="page-container audit-page-container">
      {/* Header Card */}
      <div className="audit-header-card">
        <div className="audit-header-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span className="badge badge-primary">Security & Compliance</span>
            <span className="badge badge-secondary">Immutable Audit Trail</span>
          </div>
          <h1 className="audit-page-title">Platform Audit Logs</h1>
          <p className="audit-page-subtitle">
            Tamper-evident chronological logs of all critical administrative decisions, user registrations, bids, deal creations, and dispute actions.
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="audit-filter-card">
        <form className="audit-search-form" onSubmit={handleSearchSubmit}>
          <div className="audit-search-input-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="audit-search-input"
              placeholder="Search by Audit ID, actor name, email, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>

        <div className="audit-filters-row">
          <div className="audit-filter-item">
            <label className="audit-filter-label">Action Event</label>
            <select
              className="filter-select"
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="audit-filter-item">
            <label className="audit-filter-label">Entity Type</label>
            <select
              className="filter-select"
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setPage(1);
              }}
            >
              {ENTITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="audit-filter-item">
            <label className="audit-filter-label">From Date</label>
            <input
              type="date"
              className="filter-input"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="audit-filter-item">
            <label className="audit-filter-label">To Date</label>
            <input
              type="date"
              className="filter-input"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {(action || entityType || dateFrom || dateTo || search) && (
            <div className="audit-filter-item-reset">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetFilters}
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Results Header Count */}
      <div className="audit-results-bar">
        <span>
          Showing <strong>{pagination.total === 0 ? 0 : `${startIndex}–${endIndex}`}</strong> of{' '}
          <strong>{pagination.total}</strong> audit records
        </span>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchLogs}>
            Retry
          </button>
        </div>
      )}

      {/* Main Audit Table */}
      <div className="card">
        <div className="table-responsive">
          <table className="data-table audit-data-table">
            <thead>
              <tr>
                <th>Audit ID</th>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Description</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center" style={{ padding: '32px' }}>
                    <div className="spinner" style={{ margin: '0 auto 8px auto' }} />
                    <span className="text-muted">Loading secure audit trail...</span>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-muted" style={{ padding: '40px' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📋</div>
                    <strong>No audit log records match your filter criteria.</strong>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <code className="audit-id-badge">{log.auditId}</code>
                    </td>
                    <td className="text-nowrap" style={{ fontSize: '0.8125rem' }}>
                      {new Date(log.createdAt).toLocaleDateString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td>
                      <div className="audit-actor-info">
                        <strong>{log.actorName || 'Anonymous'}</strong>
                        <span className="audit-actor-role">{log.actorRole}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${getActionBadgeClass(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <span className="audit-entity-tag">{log.entityType}</span>
                    </td>
                    <td className="audit-desc-cell">
                      <span title={log.description}>{log.description}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={() => setSelectedLog(log)}
                      >
                        Inspect 🔍
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Bar */}
      {!loading && pagination.totalPages > 1 && (
        <div className="marketplace-pagination-bar">
          <button
            type="button"
            className="btn btn-secondary btn-pagination"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ← Previous
          </button>
          <span className="pagination-page-info">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-pagination"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
          >
            Next →
          </button>
        </div>
      )}

      {/* Audit Detail Modal */}
      {selectedLog && (
        <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
          <div
            className="modal-content audit-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-modal-title"
          >
            <div className="modal-header">
              <div>
                <span className="badge badge-primary">Audit Record Inspection</span>
                <h3 id="audit-modal-title" style={{ marginTop: '6px', fontSize: '1.125rem' }}>
                  {selectedLog.auditId}
                </h3>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setSelectedLog(null)}
                aria-label="Close dialog"
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="audit-detail-grid">
                <div className="audit-detail-row">
                  <span className="audit-detail-label">Action:</span>
                  <span className={`badge ${getActionBadgeClass(selectedLog.action)}`}>
                    {selectedLog.action}
                  </span>
                </div>
                <div className="audit-detail-row">
                  <span className="audit-detail-label">Timestamp:</span>
                  <span>{new Date(selectedLog.createdAt).toLocaleString('en-IN')}</span>
                </div>
                <div className="audit-detail-row">
                  <span className="audit-detail-label">Actor Name:</span>
                  <strong>{selectedLog.actorName || 'Anonymous'}</strong>
                </div>
                <div className="audit-detail-row">
                  <span className="audit-detail-label">Actor Role:</span>
                  <span>{selectedLog.actorRole}</span>
                </div>
                {selectedLog.actorEmail && (
                  <div className="audit-detail-row">
                    <span className="audit-detail-label">Actor Email:</span>
                    <span>{selectedLog.actorEmail}</span>
                  </div>
                )}
                <div className="audit-detail-row">
                  <span className="audit-detail-label">Entity Type:</span>
                  <span>{selectedLog.entityType}</span>
                </div>
                {selectedLog.entityId && (
                  <div className="audit-detail-row">
                    <span className="audit-detail-label">Entity ID:</span>
                    <code>{selectedLog.entityId}</code>
                  </div>
                )}
                <div className="audit-detail-row">
                  <span className="audit-detail-label">Client IP:</span>
                  <code>{selectedLog.ipAddress || '127.0.0.1'}</code>
                </div>
                {selectedLog.userAgent && (
                  <div className="audit-detail-row">
                    <span className="audit-detail-label">User Agent:</span>
                    <span className="audit-ua-text">{selectedLog.userAgent}</span>
                  </div>
                )}
              </div>

              <div style={{ marginTop: '16px' }}>
                <span className="audit-detail-label" style={{ display: 'block', marginBottom: '6px' }}>
                  Description:
                </span>
                <p className="audit-desc-box">{selectedLog.description}</p>
              </div>

              {selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0 && (
                <div style={{ marginTop: '16px' }}>
                  <span className="audit-detail-label" style={{ display: 'block', marginBottom: '6px' }}>
                    Sanitized Metadata:
                  </span>
                  <pre className="audit-json-box">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedLog(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogs;
