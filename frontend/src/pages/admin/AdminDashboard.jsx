import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminGetAllProducts, getAdminAnalytics, getAdminArchivedAuctions } from '../../services/backendConnection';

const AdminDashboard = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [pendingProducts, setPendingProducts] = useState(0);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [archivedAuctions, setArchivedAuctions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!token) return;
      setLoading(true);
      try {
        const pRes = await adminGetAllProducts(token, { status: 'PENDING_APPROVAL', limit: 1 });
        if (pRes.success && pRes.pagination) {
          setPendingProducts(pRes.pagination.total);
        }

        const aRes = await getAdminAnalytics(token, 'all');
        if (aRes.success && aRes.analytics) {
          setAnalyticsData(aRes.analytics);
        }

        const archRes = await getAdminArchivedAuctions(token, { limit: 10 });
        if (archRes.success) {
          setArchivedAuctions(archRes.auctions || []);
        }
      } catch (err) {
        console.error('Error loading admin stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const usersCount = analyticsData?.users?.total ?? '—';
  const liveAuctionsCount = analyticsData?.auctions?.live ?? analyticsData?.auctions?.total ?? '—';
  const openDisputesCount = analyticsData?.disputes?.open ?? analyticsData?.disputes?.total ?? 0;
  const avgTrustScore = analyticsData?.trust?.avgSellerTrustScore
    ? Math.round(analyticsData.trust.avgSellerTrustScore)
    : 100;
  const recentActivity = analyticsData?.recentActivity || [];

  return (
    <div className="page-container">
      {/* 1. ADMIN DASHBOARD HEADER */}
      <div className="admin-header-card">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span className="badge badge-primary">Platform Administration</span>
            <span className="badge badge-secondary">Governance Active</span>
          </div>
          <h1 className="page-title" style={{ fontSize: '1.75rem', margin: '4px 0' }}>Admin Governance Console</h1>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Monitor marketplace activity, verify products, manage disputes, and maintain platform trust.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link to="/admin/products" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
            Product Review ({pendingProducts})
          </Link>
          <Link to="/admin/disputes" className="btn btn-secondary btn-sm">
            Disputes ({openDisputesCount})
          </Link>
          <Link to="/admin/analytics" className="btn btn-secondary btn-sm">
            Analytics
          </Link>
          <button onClick={handleLogout} className="btn btn-secondary btn-sm">
            Sign Out
          </button>
        </div>
      </div>

      {/* 2. KPI / STATISTICS CARDS */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <div className="admin-kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>📦</div>
          <div className="admin-kpi-info">
            <span className="admin-kpi-title">Pending Product Reviews</span>
            <span className="admin-kpi-value" style={{ color: '#D97706' }}>{pendingProducts}</span>
            <span className="admin-kpi-sub">Items awaiting verification</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>🛡️</div>
          <div className="admin-kpi-info">
            <span className="admin-kpi-title">Governance Status</span>
            <span className="admin-kpi-value text-primary" style={{ fontSize: '1.25rem' }}>Active & Compliant</span>
            <span className="admin-kpi-sub">Platform policy active</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon" style={{ background: '#F0FDF4', color: '#166534' }}>👥</div>
          <div className="admin-kpi-info">
            <span className="admin-kpi-title">Total Users</span>
            <span className="admin-kpi-value">{usersCount}</span>
            <span className="admin-kpi-sub">Buyers & Sellers registered</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon" style={{ background: '#EEF2FF', color: '#4338CA' }}>🔨</div>
          <div className="admin-kpi-info">
            <span className="admin-kpi-title">Active Auctions</span>
            <span className="admin-kpi-value">{liveAuctionsCount}</span>
            <span className="admin-kpi-sub">Bidding events</span>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon" style={{ background: '#FEF2F2', color: '#DC2626' }}>⚠️</div>
          <div className="admin-kpi-info">
            <span className="admin-kpi-title">Open Disputes</span>
            <span className="admin-kpi-value" style={{ color: openDisputesCount > 0 ? '#DC2626' : '#0F172A' }}>
              {openDisputesCount}
            </span>
            <span className="admin-kpi-sub">Cases needing resolution</span>
          </div>
        </div>
      </div>

      {/* 3. TRUST SCORE VISUAL */}
      <div className="admin-trust-widget">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: '#0F172A' }}>
              🛡️ Platform Seller Trust Score Average
            </h3>
            <span style={{ fontSize: '0.8125rem', color: '#64748B' }}>
              Aggregated seller reputation metric across all active inventory listings
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '1.5rem', fontWeight: 850, color: '#0F172A' }}>{avgTrustScore} / 100</span>
            <span className="badge badge-success" style={{ marginLeft: '10px' }}>Excellent Trust</span>
          </div>
        </div>
        <div className="admin-trust-progress-bar">
          <div className="admin-trust-progress-fill" style={{ width: `${Math.min(100, Math.max(0, avgTrustScore))}%` }}></div>
        </div>
      </div>

      {/* 4. QUICK ACTIONS */}
      <h2 className="section-title" style={{ fontSize: '1.25rem', marginBottom: '14px' }}>Quick Admin Actions</h2>
      <div className="admin-actions-grid">
        <Link to="/admin/products" className="admin-action-card">
          <div className="admin-action-header">
            <div className="admin-action-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>📦</div>
            <h3 className="admin-action-title">Product Review</h3>
          </div>
          <p className="admin-action-desc">Review and approve pending product inventory submissions from sellers.</p>
          <div className="admin-action-link">
            Open Queue ({pendingProducts} Pending) →
          </div>
        </Link>

        <Link to="/admin/disputes" className="admin-action-card">
          <div className="admin-action-header">
            <div className="admin-action-icon" style={{ background: '#FEF2F2', color: '#DC2626' }}>⚠️</div>
            <h3 className="admin-action-title">Dispute Management</h3>
          </div>
          <p className="admin-action-desc">Review and resolve marketplace buyer/seller disputes transparently.</p>
          <div className="admin-action-link">
            Manage Disputes →
          </div>
        </Link>

        <Link to="/admin/analytics" className="admin-action-card">
          <div className="admin-action-header">
            <div className="admin-action-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>📊</div>
            <h3 className="admin-action-title">Platform Analytics</h3>
          </div>
          <p className="admin-action-desc">Monitor marketplace performance, deal values, and seller trust metrics.</p>
          <div className="admin-action-link">
            View Analytics →
          </div>
        </Link>

        <Link to="/admin/audit-logs" className="admin-action-card">
          <div className="admin-action-header">
            <div className="admin-action-icon" style={{ background: '#F8FAFC', color: '#334155' }}>📜</div>
            <h3 className="admin-action-title">Audit Logs</h3>
          </div>
          <p className="admin-action-desc">Inspect platform audit logs, administrative actions, and system activities.</p>
          <div className="admin-action-link">
            View Audit Logs →
          </div>
        </Link>

        <Link to="/admin/bids" className="admin-action-card">
          <div className="admin-action-header">
            <div className="admin-action-icon" style={{ background: '#EEF2FF', color: '#4338CA' }}>🔨</div>
            <h3 className="admin-action-title">Bid Governance</h3>
          </div>
          <p className="admin-action-desc">Audit live auction bidding histories and verify transaction integrity.</p>
          <div className="admin-action-link">
            Audit Bids →
          </div>
        </Link>
      </div>

      {/* 5. AUCTION CLOSURE & AUDIT HISTORY */}
      <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 className="section-title" style={{ fontSize: '1.25rem', margin: 0 }}>
              📜 Auction Closure & Governance History
            </h2>
            <p style={{ color: '#64748B', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
              Historical audit records of manually ended LIVE auctions, offline sales disclosures, and archived listings.
            </p>
          </div>
          <span className="badge badge-secondary">{archivedAuctions.length} Logged Records</span>
        </div>

        {archivedAuctions.length === 0 ? (
          <p style={{ color: '#64748B', fontSize: '0.875rem', margin: 0, padding: '16px 0' }}>
            No auctions have been manually ended, marked offline sold, or archived yet.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#64748B' }}>
                  <th style={{ padding: '10px 12px' }}>Auction Item</th>
                  <th style={{ padding: '10px 12px' }}>Owner / Seller</th>
                  <th style={{ padding: '10px 12px' }}>Previous Status</th>
                  <th style={{ padding: '10px 12px' }}>Closure Reason</th>
                  <th style={{ padding: '10px 12px' }}>Ended By & Time</th>
                  <th style={{ padding: '10px 12px' }}>Bids & Highest</th>
                  <th style={{ padding: '10px 12px' }}>Status / Result</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {archivedAuctions.map((auc) => {
                  const seller = auc.seller || {};
                  const endedBy = auc.endedBy || seller;
                  const product = auc.product || {};
                  const isOffline = Boolean(auc.offlineSold || auc.closureReason === 'Sold Offline');
                  const isManual = Boolean(auc.manualEnded || auc.closureReason);
                  const isDeleted = Boolean(auc.isDeleted);
                  const actionDate = auc.endedAt || auc.offlineSoldAt || auc.deletedAt || auc.updatedAt;
                  const highestBid = auc.highestBidAmount || auc.startingPrice || 0;

                  let statusBadgeText = 'ENDED';
                  let statusBadgeClass = 'badge-secondary';

                  if (isOffline) {
                    statusBadgeText = 'ENDED — SOLD OFFLINE';
                    statusBadgeClass = 'badge-success';
                  } else if (isManual) {
                    statusBadgeText = 'ENDED — MANUALLY CLOSED';
                    statusBadgeClass = 'badge-pending';
                  } else if (isDeleted) {
                    statusBadgeText = 'ARCHIVED';
                    statusBadgeClass = 'badge-secondary';
                  }

                  return (
                    <tr key={auc._id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{auc.title}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Product: {product.title || product.category || 'Item'}</div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>{seller.name || 'Owner'}</span>
                          <span className="badge badge-secondary" style={{ fontSize: '0.6875rem', padding: '2px 6px' }}>
                            {seller.role || 'SELLER'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{seller.email}</div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span className="badge badge-primary">{auc.previousStatus || 'LIVE'}</span>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>
                          {auc.closureReason || (isOffline ? 'Sold Offline' : isDeleted ? 'Owner Deleted' : 'N/A')}
                        </div>
                        {auc.closureReasonDetails && (
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            Details: {auc.closureReasonDetails}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#64748B' }}>
                        <div>{endedBy.name || seller.name || 'System'}</div>
                        <div style={{ fontSize: '0.75rem' }}>
                          {actionDate ? new Date(actionDate).toLocaleString('en-IN') : 'N/A'}
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                          ₹{highestBid.toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                          {auc.bidCount || 0} {auc.bidCount === 1 ? 'Bid' : 'Bids'}
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span className={`badge ${statusBadgeClass}`} style={{ fontSize: '0.75rem' }}>
                          {statusBadgeText}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                        <Link to={`/auctions/${auc._id}`} className="btn btn-secondary btn-sm" style={{ padding: '4px 8px', fontSize: '0.75rem' }}>
                          View Auction →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. RECENT ACTIVITY (IF AVAILABLE) */}
      {recentActivity.length > 0 && (
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '16px', color: '#0F172A' }}>
            📜 Recent Platform Governance Activity
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recentActivity.slice(0, 5).map((act, index) => (
              <div
                key={act._id || index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justify: 'space-between',
                  padding: '12px 16px',
                  background: '#F8FAFC',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '1.25rem' }}>⚡</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#0F172A' }}>
                      {act.action || act.description || 'System Activity'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      Actor: {act.actorName || act.actor || 'System'}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B' }}>
                  {act.timestamp ? new Date(act.timestamp).toLocaleString() : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

