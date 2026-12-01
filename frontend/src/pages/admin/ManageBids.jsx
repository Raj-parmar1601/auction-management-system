import React, { useState, useEffect } from 'react';
import { adminGetAllBids } from '../../services/backendConnection';
import { useAuth } from '../../context/AuthContext';
import { formatINR } from '../../components/CurrentHighestBid';

const ManageBids = () => {
  const { token } = useAuth();
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchBids = async () => {
    setLoading(true);
    const res = await adminGetAllBids(token, { status: statusFilter, page, limit: 15 });
    if (res.success) {
      setBids(res.bids || []);
      if (res.pagination) {
        setTotalPages(res.pagination.pages || 1);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) fetchBids();
  }, [token, statusFilter, page]);

  return (
    <div className="page-container">
      <div className="dashboard-header-card" style={{ marginBottom: '24px' }}>
        <div>
          <h1 className="page-title">🛡️ Audit Bids Console</h1>
          <p className="page-subtitle">
            Platform governance and audit log for all bidder activity and place bid operations.
          </p>
        </div>
      </div>

      {/* Filter status */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        {['ALL', 'WINNING', 'OUTBID', 'WON', 'LOST'].map((st) => (
          <button
            key={st}
            className={`btn btn-sm ${statusFilter === (st === 'ALL' ? '' : st) ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setStatusFilter(st === 'ALL' ? '' : st); setPage(1); }}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading audit bids log...</p>
        </div>
      ) : bids.length === 0 ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
          <h3>No bid records found</h3>
          <p style={{ marginTop: '8px' }}>No bids match the selected audit criteria.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#64748B' }}>
                <th style={{ padding: '12px 16px' }}>Bidder</th>
                <th style={{ padding: '12px 16px' }}>Target Auction</th>
                <th style={{ padding: '12px 16px' }}>Bid Amount</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px' }}>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {bids.map((bid) => {
                const bidder = bid.bidder || {};
                const auction = bid.auction || {};

                return (
                  <tr key={bid._id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                      {bidder.name || 'User'} ({bidder.email || 'N/A'})
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{auction.title || 'Auction'}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Seller: {auction.seller?.name || 'N/A'}</div>
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--primary)' }}>
                      {formatINR(bid.amount)}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className={`badge ${bid.status === 'WINNING' || bid.status === 'WON' ? 'badge-live' : 'badge-secondary'}`}>
                        {bid.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#64748B' }}>
                      {new Date(bid.createdAt).toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '16px' }}>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Previous
              </button>
              <span style={{ padding: '6px 12px', fontSize: '0.875rem', fontWeight: 600, color: '#475569' }}>
                Page {page} of {totalPages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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

export default ManageBids;
