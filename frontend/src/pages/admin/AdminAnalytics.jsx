import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAdminAnalytics } from '../../services/backendConnection';
import AnalyticsCard from '../../components/AnalyticsCard';
import {
  DonutChart,
  HorizontalBarChart,
  TrustHistogram,
} from '../../components/AnalyticsCharts';

const DATE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'all', label: 'All Time' },
];

const AdminAnalytics = () => {
  const { token } = useAuth();
  const [dateRange, setDateRange] = useState('30d');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async (selectedRange = dateRange) => {
    setLoading(true);
    setError('');

    try {
      const res = await getAdminAnalytics(token, selectedRange);
      if (res.success) {
        setAnalytics(res.analytics);
      } else {
        setError(res.message || 'Unable to load platform analytics.');
      }
    } catch (err) {
      console.error('Error fetching admin analytics:', err);
      setError('Unable to load platform analytics. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAnalytics(dateRange);
    }
  }, [token, dateRange]);

  const handleDateRangeChange = (newRange) => {
    setDateRange(newRange);
  };

  if (error) {
    return (
      <div className="page-container">
        <div className="alert alert-error" style={{ margin: '32px 0' }}>
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fetchAnalytics(dateRange)}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const users = analytics?.users || {};
  const products = analytics?.products || {};
  const auctions = analytics?.auctions || {};
  const bids = analytics?.bids || {};
  const deals = analytics?.deals || {};
  const disputes = analytics?.disputes || {};
  const trust = analytics?.trust || {};
  const topSellers = analytics?.topSellers || [];
  const topAuctions = analytics?.topAuctions || [];
  const recentActivity = analytics?.recentActivity || [];

  // Chart data preparations
  const userDonutData = [
    { label: 'Buyers', value: users.buyers || 0, color: '#1D4ED8' },
    { label: 'Sellers', value: users.sellers || 0, color: '#10B981' },
    { label: 'Admins', value: users.admins || 0, color: '#6366F1' },
  ];

  const auctionBarData = [
    { label: 'Live Auctions 🔴', value: auctions.live || 0, color: '#DC2626' },
    { label: 'Scheduled Upcoming ⏳', value: auctions.scheduled || 0, color: '#3B82F6' },
    { label: 'Concluded / Ended 🏁', value: auctions.ended || 0, color: '#10B981' },
    { label: 'Drafts', value: auctions.draft || 0, color: '#94A3B8' },
    { label: 'Cancelled Moderation', value: auctions.cancelled || 0, color: '#F87171' },
  ];

  const dealsBarData = [
    { label: 'Completed Deals 🤝', value: deals.completed || 0, color: '#10B981' },
    { label: 'Confirmed (In Progress)', value: deals.confirmed || 0, color: '#3B82F6' },
    { label: 'Pending Signature', value: deals.pending || 0, color: '#F59E0B' },
    { label: 'Disputed Deals 🛡️', value: deals.disputed || 0, color: '#EF4444' },
    { label: 'Cancelled Deals', value: deals.cancelled || 0, color: '#64748B' },
  ];

  const disputeDonutData = [
    { label: 'Open', value: disputes.open || 0, color: '#EF4444' },
    { label: 'Under Review', value: disputes.underReview || 0, color: '#F59E0B' },
    { label: 'Waiting Response', value: disputes.waitingResponse || 0, color: '#3B82F6' },
    { label: 'Resolved Closed', value: disputes.resolved || 0, color: '#10B981' },
  ];

  return (
    <div className="page-container analytics-page-container">
      {/* Analytics Header with Date Range Filter */}
      <div className="analytics-header-card">
        <div className="analytics-header-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span className="badge badge-primary">Admin Governance</span>
            <span className="badge badge-secondary">Real-Time Platform Data</span>
          </div>
          <h1 className="analytics-page-title">Platform Analytics & Insights</h1>
          <p className="analytics-page-subtitle">
            Comprehensive audit metrics, seller reputation analytics, deal value records, and dispute governance trends.
          </p>
        </div>

        {/* Date Filter Toolbar */}
        <div className="analytics-date-toolbar">
          {DATE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`btn-date-filter ${dateRange === opt.value ? 'active' : ''}`}
              onClick={() => handleDateRangeChange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="analytics-loading-state">
          <div className="spinner" />
          <p>Aggregating platform intelligence metrics...</p>
        </div>
      ) : (
        <>
          {/* Top KPI Metric Cards Grid */}
          <div className="analytics-kpi-grid">
            <AnalyticsCard
              title="Total Platform Users"
              value={users.total || 0}
              subtitle={`+${users.newInPeriod || 0} registered in ${dateRange}`}
              icon="👥"
              color="primary"
            />
            <AnalyticsCard
              title="Active Live Auctions"
              value={auctions.live || 0}
              subtitle={`${auctions.scheduled || 0} upcoming scheduled`}
              icon="⚖️"
              color="danger"
            />
            <AnalyticsCard
              title="Total Bids Submitted"
              value={bids.total || 0}
              subtitle={`${bids.won || 0} winning bids recorded`}
              icon="🔨"
              color="info"
            />
            <AnalyticsCard
              title="Settled Deal Value"
              value={`₹${(deals.completedDealValue || 0).toLocaleString('en-IN')}`}
              subtitle={`${deals.completed || 0} completed deal records`}
              icon="🤝"
              color="success"
            />
            <AnalyticsCard
              title="Open Disputes"
              value={disputes.open || 0}
              subtitle={`${disputes.resolved || 0} resolved by admin`}
              icon="🛡️"
              color={disputes.open > 0 ? 'warning' : 'neutral'}
            />
            <AnalyticsCard
              title="Average Platform Trust"
              value={`${trust.averageScore || 50}/100`}
              subtitle={`Seller Avg Rating: ⭐ ${trust.averageSellerRating !== null && trust.averageSellerRating !== undefined ? trust.averageSellerRating : 'N/A'}`}
              icon="⭐"
              color="success"
            />
          </div>

          {/* Section 1: Charts Row 1 - User Composition & Auction Activity */}
          <div className="analytics-charts-row">
            <DonutChart
              title="User Role Composition"
              data={userDonutData}
              totalLabel="Members"
            />
            <HorizontalBarChart
              title="Auction Lifecycle Breakdown"
              data={auctionBarData}
            />
          </div>

          {/* Section 2: Charts Row 2 - Deal Statuses & Dispute Distribution */}
          <div className="analytics-charts-row">
            <HorizontalBarChart
              title="Deal Settlement Record Statuses"
              data={dealsBarData}
            />
            <DonutChart
              title="Dispute Triage Statuses"
              data={disputeDonutData}
              totalLabel="Disputes"
            />
          </div>

          {/* Section 3: Trust Score Distribution Histogram */}
          <div className="analytics-section-card">
            <TrustHistogram
              title="Platform Trust Score Distribution"
              distribution={trust.distribution}
              averageScore={trust.averageScore}
            />
          </div>

          {/* Section 4: Data Tables Row - Top Sellers & Top Auctions */}
          <div className="analytics-tables-grid">
            {/* Top Sellers Table */}
            <div className="card">
              <div className="card-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                  🏆 High-Reputation Sellers
                </h3>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Seller Name</th>
                      <th>Trust Score</th>
                      <th>Rating</th>
                      <th>Completed Deals</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topSellers.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="text-center text-muted" style={{ padding: '24px' }}>
                          No sellers recorded yet.
                        </td>
                      </tr>
                    ) : (
                      topSellers.map((seller) => (
                        <tr key={seller._id}>
                          <td>
                            <strong>{seller.name}</strong>
                            {seller.isVerified && <span className="badge badge-success" style={{ marginLeft: '6px', fontSize: '0.6875rem' }}>✓</span>}
                          </td>
                          <td>
                            <span className="badge badge-primary">{seller.trustScore}/100</span>
                          </td>
                          <td>⭐ {Number(seller.averageRating || 5).toFixed(1)}</td>
                          <td>
                            <strong>{seller.successfulDeals || 0}</strong> deals
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Auctions Table */}
            <div className="card">
              <div className="card-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                  🔥 High-Activity Auctions
                </h3>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Auction Title</th>
                      <th>Status</th>
                      <th>Bids</th>
                      <th>Highest Offer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topAuctions.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="text-center text-muted" style={{ padding: '24px' }}>
                          No auction events recorded yet.
                        </td>
                      </tr>
                    ) : (
                      topAuctions.map((auc) => (
                        <tr key={auc._id}>
                          <td>
                            <strong>{auc.title}</strong>
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                auc.status === 'LIVE'
                                  ? 'badge-success'
                                  : auc.status === 'SCHEDULED'
                                  ? 'badge-pending'
                                  : 'badge-secondary'
                              }`}
                            >
                              {auc.status}
                            </span>
                          </td>
                          <td>
                            <strong>{auc.bidCount || 0}</strong> bids
                          </td>
                          <td>
                            ₹{(auc.highestBidAmount || auc.startingPrice || 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Section 5: Recent Platform Activity Stream */}
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                ⚡ Recent Platform Activity Stream
              </h3>
            </div>
            <div className="activity-stream-list" style={{ padding: '12px 20px' }}>
              {recentActivity.length === 0 ? (
                <p className="text-muted" style={{ padding: '16px 0', margin: 0 }}>
                  No recent activity records found.
                </p>
              ) : (
                recentActivity.map((act) => (
                  <div key={act._id} className="activity-stream-item">
                    <div className="activity-stream-icon">
                      {act.type.includes('DISPUTE') ? '🛡️' : act.type.includes('AUCTION') ? '⚖️' : act.type.includes('TRANSACTION') ? '🤝' : '🔔'}
                    </div>
                    <div className="activity-stream-content">
                      <div className="activity-stream-title-row">
                        <strong className="activity-title">{act.title}</strong>
                        <span className="activity-time">
                          {new Date(act.createdAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="activity-message">{act.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminAnalytics;
