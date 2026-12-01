import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import TrustScoreMeter from '../../components/TrustScoreMeter';
import { getMyBuyerTransactions, getTransactionById, getFullImageUrl } from '../../services/backendConnection';
import { formatINR } from '../../components/CurrentHighestBid';
import DisputeForm from '../../components/DisputeForm';

const STATUS_TABS = [
  { id: '', label: 'All Deals' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'DISPUTED', label: 'Disputed' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

const BuyerDashboard = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  // Transactions State
  const [transactions, setTransactions] = useState([]);
  const [activeTab, setActiveTab] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Transaction details modal & dispute state
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showDisputeForm, setShowDisputeForm] = useState(false);

  const fetchTransactions = async (statusFilter = activeTab, currentPage = page) => {
    setLoading(true);
    setError('');

    const res = await getMyBuyerTransactions(token, {
      status: statusFilter,
      page: currentPage,
      limit: 10,
    });

    if (res.success) {
      setTransactions(res.transactions || []);
      setPagination(res.pagination || { page: 1, limit: 10, total: 0, pages: 1 });
    } else {
      setError(res.message || 'Failed to fetch your deal transactions.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) {
      fetchTransactions(activeTab, page);
    }
  }, [token, activeTab, page]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleOpenDetails = async (txnId) => {
    setLoadingDetails(true);
    setShowDisputeForm(false);
    const res = await getTransactionById(token, txnId);
    if (res.success && res.transaction) {
      setSelectedTxn(res.transaction);
    } else {
      alert(res.message || 'Unable to load transaction details');
    }
    setLoadingDetails(false);
  };

  const handleDisputeSuccess = () => {
    setShowDisputeForm(false);
    setSelectedTxn(null);
    navigate('/buyer/disputes');
  };

  return (
    <div className="page-container">
      {/* 1. Buyer Header */}
      <div className="portal-header-card">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span className="badge badge-approved">Buyer Hub</span>
            <span className="badge badge-secondary">Verified Member</span>
          </div>
          <h1 className="page-title" style={{ fontSize: '1.75rem', margin: '4px 0' }}>Welcome back, {user?.name || 'Buyer'}</h1>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Track your bids, auctions, purchases, and seller trust activity in real time.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link to="/products" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
            Browse Marketplace
          </Link>
          <Link to="/buyer/auctions" className="btn btn-secondary btn-sm">
            My Created Auctions
          </Link>
          <Link to="/buyer/disputes" className="btn btn-secondary btn-sm">
            My Disputes
          </Link>
          <button onClick={handleLogout} className="btn btn-secondary btn-sm">
            Sign Out
          </button>
        </div>
      </div>

      {/* 2. Buyer KPI Cards */}
      <div className="portal-kpi-grid">
        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>🤝</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Recorded Deals</span>
            <span className="portal-kpi-val">{pagination.total}</span>
            <span className="portal-kpi-sub">Total deal transactions</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#F0FDF4', color: '#166534' }}>🛡️</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Account Trust</span>
            <span className="portal-kpi-val">{user?.trustScore || 50} <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#64748B' }}>/ 100</span></span>
            <span className="portal-kpi-sub">Verified reputation</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#EEF2FF', color: '#4338CA' }}>🔨</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Live Auctions</span>
            <span className="portal-kpi-val" style={{ fontSize: '1.25rem' }}>Active</span>
            <span className="portal-kpi-sub">Real-time bidding ready</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>🔒</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Protection</span>
            <span className="portal-kpi-val" style={{ fontSize: '1.25rem', color: '#D97706' }}>Escrow</span>
            <span className="portal-kpi-sub">Secured settlements</span>
          </div>
        </div>
      </div>

      {/* Top 2-Column Section */}
      <div className="product-view-layout" style={{ marginBottom: '24px' }}>
        {/* Marketplace Actions Card */}
        <div className="card" style={{ padding: '24px' }}>
          <h2 className="section-title" style={{ marginBottom: '8px', fontSize: '1.25rem' }}>Verified P2P Marketplace</h2>
          <p className="text-secondary" style={{ fontSize: '0.875rem', lineHeight: '1.6', marginBottom: '20px' }}>
            Browse verified products from high-trust community sellers. Every item in the catalog has been audited and approved by platform administrators for complete transparency.
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/products" className="btn btn-primary" style={{ padding: '10px 20px', fontWeight: 600 }}>
              Explore Catalog Now →
            </Link>
            <Link to="/auctions" className="btn btn-secondary" style={{ padding: '10px 20px', fontWeight: 600 }}>
              Browse Live Auctions →
            </Link>
          </div>
        </div>

        {/* Buyer Trust Meter */}
        <div className="card" style={{ padding: '24px' }}>
          <h2 className="section-title" style={{ marginBottom: '16px', fontSize: '1.25rem' }}>Your Account Trust Score</h2>
          <TrustScoreMeter score={user?.trustScore || 50} />
        </div>
      </div>

      {/* 🤝 My Deals & Transactions Section */}
      <div className="card" style={{ padding: '24px', marginBottom: '32px' }}>
        <div className="card-header-row" style={{ marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 className="section-title" style={{ fontSize: '1.25rem', margin: 0 }}>🤝 My Deals & Transactions</h2>
            <p className="text-secondary" style={{ fontSize: '0.875rem', margin: '4px 0 0 0' }}>
              View your won auctions and transaction details
            </p>
          </div>
          {/* Status Filter Tabs */}
          <div className="tab-bar" style={{ margin: 0 }}>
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
        </div>

        {error && (
          <div className="alert-box alert-error" style={{ marginBottom: '20px' }}>
            <span>⚠️</span>
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div className="loading-container" style={{ padding: '30px 0' }}>
            <div className="spinner"></div>
            <p>Loading your deal transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state" style={{ padding: '36px 16px', textAlign: 'center' }}>
            <span className="empty-icon" style={{ fontSize: '2.5rem', display: 'block', marginBottom: '12px' }}>🤝</span>
            <h3 className="empty-title">No deals recorded</h3>
            <p className="empty-text text-secondary" style={{ marginTop: '8px', marginBottom: '20px' }}>
              {activeTab
                ? `No transactions matching status "${activeTab}".`
                : 'You have no completed or pending deal transactions yet. Win an auction to generate an official transaction record.'}
            </p>
            <Link to="/auctions" className="btn btn-primary">
              Explore Auctions →
            </Link>
          </div>
        ) : (
          <div>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>#</th>
                    <th>Transaction ID</th>
                    <th>Product</th>
                    <th>Seller</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx, idx) => {
                    const product = tx.product || {};
                    const seller = tx.seller || {};
                    const auction = tx.auction || {};
                    const imageSrc = getFullImageUrl(product.images || []);
                    const rowNumber = (pagination.page - 1) * pagination.limit + idx + 1;

                    let badgeClass = 'badge-draft';
                    if (tx.transactionStatus === 'COMPLETED') badgeClass = 'badge-success';
                    else if (tx.transactionStatus === 'CONFIRMED') badgeClass = 'badge-primary';
                    else if (tx.transactionStatus === 'PENDING') badgeClass = 'badge-pending';
                    else if (tx.transactionStatus === 'DISPUTED') badgeClass = 'badge-danger';
                    else if (tx.transactionStatus === 'CANCELLED') badgeClass = 'badge-secondary';

                    return (
                      <tr key={tx._id}>
                        <td>
                          <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>{rowNumber}</span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--primary)' }}>
                            {tx.transactionId}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img
                              src={imageSrc}
                              alt={product.title || auction.title}
                              style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover' }}
                            />
                            <div>
                              <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                                {product.title || auction.title || 'Auction Product'}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                {product.category || 'Verified Listing'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{seller.name || 'Seller'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            Trust: {seller.trustScore !== undefined ? seller.trustScore : 50}/100
                          </div>
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--text)' }}>
                            {formatINR(tx.amount)}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${badgeClass}`}>
                            {tx.transactionStatus}
                          </span>
                        </td>
                        <td className="text-secondary" style={{ fontSize: '0.8125rem' }}>
                          {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleOpenDetails(tx._id)}
                          >
                            View Details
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
              <div className="pagination-bar" style={{ padding: '16px 0 0 0', borderTop: '1px solid var(--border)', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage(pagination.page - 1)}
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
                  onClick={() => setPage(pagination.page + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Transaction Details & Raise Dispute Modal */}
      {selectedTxn && (
        <div className="modal-backdrop" onClick={() => setSelectedTxn(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: '680px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700 }}>
                  Transaction Settlement Record
                </h3>
                <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--primary)' }}>
                  Ref: {selectedTxn.transactionId}
                </span>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setSelectedTxn(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
              {showDisputeForm ? (
                <div>
                  <DisputeForm
                    transactionId={selectedTxn._id}
                    productId={selectedTxn.product?._id}
                    againstUserId={selectedTxn.seller?._id}
                    transactionRef={selectedTxn.transactionId}
                    onSuccess={handleDisputeSuccess}
                    onCancel={() => setShowDisputeForm(false)}
                  />
                </div>
              ) : (
                <>
                  {/* Status Banner */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      backgroundColor: 'var(--surface-alt)',
                      padding: '12px 16px',
                      borderRadius: 'var(--radius-sm)',
                      marginBottom: '18px',
                    }}
                  >
                    <div>
                      <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>Status: </span>
                      <span className="badge badge-success" style={{ fontWeight: 700 }}>
                        {selectedTxn.transactionStatus}
                      </span>
                    </div>
                    <div>
                      <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>Total Amount: </span>
                      <strong style={{ fontSize: '1.125rem', color: 'var(--text)' }}>
                        {formatINR(selectedTxn.amount)}
                      </strong>
                    </div>
                  </div>

                  {/* Product Details */}
                  <div className="card" style={{ padding: '16px', marginBottom: '16px', backgroundColor: '#FFFFFF', border: '1px solid var(--border)' }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                      📦 Product Information
                    </h4>
                    <div style={{ display: 'flex', gap: '14px' }}>
                      <img
                        src={getFullImageUrl(selectedTxn.product?.images || [])}
                        alt={selectedTxn.product?.title || 'Product'}
                        style={{ width: '64px', height: '64px', borderRadius: '8px', objectFit: 'cover' }}
                      />
                      <div>
                        <h5 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text)' }}>
                          {selectedTxn.product?.title || 'Auction Product'}
                        </h5>
                        <p style={{ margin: '4px 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                          Category: {selectedTxn.product?.category || 'N/A'} • Condition: {selectedTxn.product?.condition || 'Standard'}
                        </p>
                        {selectedTxn.auction && (
                          <p style={{ margin: '2px 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                            Auction: {selectedTxn.auction.title || 'Concluded Auction'}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Counterparty & Participant Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                    {/* Seller Box */}
                    <div className="card" style={{ padding: '14px', backgroundColor: '#FFFFFF', border: '1px solid var(--border)' }}>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700 }}>
                        Seller (Counterparty)
                      </span>
                      <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginTop: '4px' }}>
                        {selectedTxn.seller?.name || 'Seller'}
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Email: {selectedTxn.seller?.email || 'N/A'}
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--primary)', fontWeight: 600, marginTop: '4px' }}>
                        Trust Score: {selectedTxn.seller?.trustScore !== undefined ? selectedTxn.seller?.trustScore : 50}/100
                      </div>
                    </div>

                    {/* Buyer Box */}
                    <div className="card" style={{ padding: '14px', backgroundColor: '#FFFFFF', border: '1px solid var(--border)' }}>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700 }}>
                        Buyer (You)
                      </span>
                      <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginTop: '4px' }}>
                        {selectedTxn.buyer?.name || 'Buyer'}
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Email: {selectedTxn.buyer?.email || 'N/A'}
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--success)', fontWeight: 600, marginTop: '4px' }}>
                        Winning Bidder
                      </div>
                    </div>
                  </div>

                  {/* Settlement Metadata */}
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                    <div>Record Created: {new Date(selectedTxn.createdAt).toLocaleString('en-IN')}</div>
                    {selectedTxn.winningBid && (
                      <div>Winning Bid ID: <span style={{ fontFamily: 'monospace' }}>{selectedTxn.winningBid._id || selectedTxn.winningBid}</span></div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {!showDisputeForm && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setShowDisputeForm(true)}
                >
                  ⚠️ Raise Dispute
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedTxn(null)}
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

export default BuyerDashboard;
