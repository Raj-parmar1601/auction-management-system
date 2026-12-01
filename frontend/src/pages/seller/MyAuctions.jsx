import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  getSellerAuctions,
  deleteAuction,
  markAuctionOfflineSold,
  getFullImageUrl,
} from '../../services/backendConnection';
import { useAuth } from '../../context/AuthContext';
import AuctionStatusBadge from '../../components/AuctionStatusBadge';
import { formatINR } from '../../components/CurrentHighestBid';
import EndAuctionModal from '../../components/EndAuctionModal';

const MyAuctions = () => {
  const { user, token } = useAuth();
  const [auctions, setAuctions] = useState([]);
  const [allAuctions, setAllAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Modal target states
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [offlineTarget, setOfflineTarget] = useState(null);
  const [endTarget, setEndTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchAuctions = async () => {
    setLoading(true);
    // Fetch all auctions for statistics calculations
    const allRes = await getSellerAuctions(token, { status: 'ALL' });
    if (allRes.success) {
      setAllAuctions(allRes.auctions || []);
    }

    const res = await getSellerAuctions(token, {
      status: statusFilter === 'ALL' ? '' : statusFilter,
    });
    if (res.success) {
      setAuctions(res.auctions || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) fetchAuctions();
  }, [token, statusFilter]);

  const handleAuctionEndedSuccess = (res) => {
    setActionSuccess(typeof res === 'string' ? res : 'Auction ended successfully.');
    setEndTarget(null);
    fetchAuctions();
  };

  // Statistics calculated from real MongoDB data
  const stats = {
    total: allAuctions.length,
    active: allAuctions.filter((a) => !a.isDeleted && !a.offlineSold && (a.status === 'LIVE' || a.status === 'SCHEDULED')).length,
    ended: allAuctions.filter((a) => !a.isDeleted && !a.offlineSold && a.status === 'ENDED').length,
    offlineSold: allAuctions.filter((a) => a.offlineSold).length,
    archived: allAuctions.filter((a) => a.isDeleted).length,
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    setActionError('');
    setActionSuccess('');

    const res = await deleteAuction(token, deleteTarget._id);
    if (res.success) {
      setActionSuccess(res.message || 'Auction archived successfully.');
      setDeleteTarget(null);
      await fetchAuctions();
    } else {
      setActionError(res.message || 'Failed to archive auction.');
    }
    setSubmitting(false);
  };

  const handleConfirmOfflineSold = async () => {
    if (!offlineTarget) return;
    setSubmitting(true);
    setActionError('');
    setActionSuccess('');

    const res = await markAuctionOfflineSold(token, offlineTarget._id);
    if (res.success) {
      setActionSuccess(res.message || 'Auction marked as offline sold successfully.');
      setOfflineTarget(null);
      await fetchAuctions();
    } else {
      setActionError(res.message || 'Failed to mark auction as offline sold.');
    }
    setSubmitting(false);
  };

  return (
    <div className="page-container">
      {/* 1. Header Card */}
      <div className="dashboard-header-card" style={{ marginBottom: '24px' }}>
        <div>
          <h1 className="page-title">
            🏷️ {user?.role === 'BUYER' ? 'My Buyer Auction History & Management' : 'My Seller Auction History & Management'}
          </h1>
          <p className="page-subtitle">
            Track created auctions, manage ended listings, mark offline sales, and archive unsold auctions.
          </p>
        </div>
        <Link
          to={user?.role === 'BUYER' ? '/buyer/auctions/create' : '/seller/auctions/create'}
          className="btn btn-primary btn-sm"
        >
          + Create New Auction
        </Link>
      </div>

      {/* Alert Notifications */}
      {actionSuccess && (
        <div className="alert-box alert-success" style={{ marginBottom: '20px' }}>
          <span>✓</span>
          <p>{actionSuccess}</p>
        </div>
      )}
      {actionError && (
        <div className="alert-box alert-error" style={{ marginBottom: '20px' }}>
          <span>⚠️</span>
          <p>{actionError}</p>
        </div>
      )}

      {/* 2. Real Statistics KPI Bar */}
      <div className="portal-kpi-grid" style={{ marginBottom: '24px' }}>
        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>🔨</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Total Auctions</span>
            <span className="portal-kpi-val">{stats.total}</span>
            <span className="portal-kpi-sub">Created listings</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#F0FDF4', color: '#166534' }}>⚡</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Active / Scheduled</span>
            <span className="portal-kpi-val text-success">{stats.active}</span>
            <span className="portal-kpi-sub">Live in marketplace</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>🏁</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Ended Auctions</span>
            <span className="portal-kpi-val" style={{ color: '#D97706' }}>{stats.ended}</span>
            <span className="portal-kpi-sub">Concluded listings</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#ECFDF5', color: '#047857' }}>🤝</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Offline Sold</span>
            <span className="portal-kpi-val" style={{ color: '#047857' }}>{stats.offlineSold}</span>
            <span className="portal-kpi-sub">Sold external</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#F1F5F9', color: '#475569' }}>🗑️</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Archived</span>
            <span className="portal-kpi-val" style={{ color: '#475569' }}>{stats.archived}</span>
            <span className="portal-kpi-sub">Soft deleted</span>
          </div>
        </div>
      </div>

      {/* 3. Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {[
          { key: 'ALL', label: 'All Auctions' },
          { key: 'LIVE', label: 'Live' },
          { key: 'SCHEDULED', label: 'Scheduled' },
          { key: 'ENDED', label: 'Ended' },
          { key: 'OFFLINE_SOLD', label: 'Offline Sold' },
          { key: 'ARCHIVED', label: 'Archived' },
        ].map((tab) => (
          <button
            key={tab.key}
            className={`btn btn-sm ${statusFilter === tab.key ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4. Auctions Table */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading your auction history...</p>
        </div>
      ) : auctions.length === 0 ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
          <h3>No auction records match</h3>
          <p style={{ marginTop: '8px', marginBottom: '16px' }}>No auctions found under the selected filter.</p>
          <Link to="/seller/auctions/create" className="btn btn-primary">
            + Create New Auction
          </Link>
        </div>
      ) : (
        <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#64748B' }}>
                <th style={{ padding: '12px 16px' }}>Auction Item</th>
                <th style={{ padding: '12px 16px' }}>Starting Price</th>
                <th style={{ padding: '12px 16px' }}>Highest Bid</th>
                <th style={{ padding: '12px 16px' }}>Bids Count</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px' }}>End Date</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Management Actions</th>
              </tr>
            </thead>
            <tbody>
              {auctions.map((auction) => {
                const product = auction.product || {};
                const imageSrc = getFullImageUrl(product.images || auction.images);

                const isDeleted = Boolean(auction.isDeleted);
                const isOffline = Boolean(auction.offlineSold);
                const isEnded = auction.status === 'ENDED';
                const hasWinner = Boolean(auction.winner || (auction.highestBidAmount > 0 && auction.highestBidAmount >= (auction.reservePrice || 0) && auction.bidCount > 0));

                return (
                  <tr key={auction._id} style={{ borderBottom: '1px solid #F1F5F9', background: isDeleted ? '#F8FAFC' : 'inherit' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={imageSrc}
                          alt={auction.title}
                          style={{ width: '44px', height: '44px', borderRadius: '6px', objectFit: 'cover', opacity: isDeleted ? 0.6 : 1 }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, color: isDeleted ? '#64748B' : '#0F172A' }}>{auction.title}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{product.category || 'General'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 500 }}>
                      {formatINR(auction.startingPrice)}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--primary)' }}>
                      {formatINR(auction.highestBidAmount || auction.startingPrice)}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                      {auction.bidCount || 0}
                    </td>

                    {/* Status Badge */}
                    <td style={{ padding: '12px 16px' }}>
                      {isDeleted ? (
                        <span className="badge badge-secondary">🗑 Archived</span>
                      ) : isOffline ? (
                        <span className="badge badge-success">✓ Offline Sold</span>
                      ) : isEnded ? (
                        hasWinner ? (
                          <span className="badge badge-primary">ENDED - SOLD</span>
                        ) : (
                          <span className="badge badge-pending">ENDED - NOT SOLD</span>
                        )
                      ) : (
                        <AuctionStatusBadge status={auction.status} />
                      )}
                    </td>

                    <td style={{ padding: '12px 16px', color: '#64748B' }}>
                      {new Date(auction.endDate).toLocaleDateString('en-IN')}
                    </td>

                    {/* Action Column */}
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                        {isDeleted ? (
                          <span style={{ fontSize: '0.8125rem', color: '#64748B', fontWeight: 500 }}>🗑 Archived</span>
                        ) : isOffline ? (
                          <span style={{ fontSize: '0.8125rem', color: '#047857', fontWeight: 600 }}>✓ Offline Sold</span>
                        ) : isEnded && !hasWinner ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#047857', borderColor: '#A7F3D0', background: '#ECFDF5' }}
                              onClick={() => setOfflineTarget(auction)}
                            >
                              🏷 Mark Offline Sold
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#DC2626', borderColor: '#FCA5A5', background: '#FEF2F2' }}
                              onClick={() => setDeleteTarget(auction)}
                            >
                              🗑 Delete
                            </button>
                          </>
                        ) : (
                          <>
                            {auction.status === 'LIVE' && user?.role !== 'BUYER' && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                style={{ backgroundColor: '#DC2626', borderColor: '#DC2626', color: '#FFFFFF', fontWeight: 600 }}
                                onClick={() => setEndTarget(auction)}
                              >
                                🔴 End Auction
                              </button>
                            )}
                            <Link to={`/auctions/${auction._id}`} className="btn btn-secondary btn-sm">
                              {isEnded && hasWinner ? 'View Result →' : 'View Auction →'}
                            </Link>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card" style={{ maxWidth: '440px', width: '90%', padding: '24px', background: '#FFFFFF', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
              🗑 Delete / Archive Auction?
            </div>
            <p style={{ color: '#475569', fontSize: '0.9375rem', lineHeight: '1.5', marginBottom: '16px' }}>
              This auction for <strong>"{deleteTarget.title}"</strong> was not sold. It will be removed from the active marketplace but preserved in your auction history.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={submitting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={submitting}
                onClick={handleConfirmDelete}
                style={{ backgroundColor: '#DC2626', color: '#FFFFFF' }}
              >
                {submitting ? 'Archiving...' : 'Archive Auction'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Offline Sold Confirmation Modal */}
      {offlineTarget && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card" style={{ maxWidth: '440px', width: '90%', padding: '24px', background: '#FFFFFF', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
              🏷 Mark Auction as Offline Sold?
            </div>
            <p style={{ color: '#475569', fontSize: '0.9375rem', lineHeight: '1.5', marginBottom: '16px' }}>
              Use this when <strong>"{offlineTarget.title}"</strong> was sold outside AuctionTrust. No online payment will be recorded.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={submitting}
                onClick={() => setOfflineTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={submitting}
                onClick={handleConfirmOfflineSold}
                style={{ backgroundColor: '#059669', borderColor: '#059669', color: '#FFFFFF' }}
              >
                {submitting ? 'Updating...' : 'Mark Offline Sold'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. End Live Auction Confirmation Modal */}
      <EndAuctionModal
        auction={endTarget}
        isOpen={Boolean(endTarget)}
        onClose={() => setEndTarget(null)}
        onSuccess={handleAuctionEndedSuccess}
      />
    </div>
  );
};

export default MyAuctions;
