import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMyProducts, getMySellerTransactions, getTransactionById, getFullImageUrl } from '../../services/backendConnection';
import ProductStatusBadge from '../../components/ProductStatusBadge';
import TrustScoreMeter from '../../components/TrustScoreMeter';
import { formatINR } from '../../components/CurrentHighestBid';

const STATUS_TABS = [
  { id: '', label: 'All Deals' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'DISPUTED', label: 'Disputed' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

const SellerDashboard = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [productStats, setProductStats] = useState({
    total: 0,
    approved: 0,
    pending: 0,
  });

  // Seller Transactions State
  const [transactions, setTransactions] = useState([]);
  const [activeTab, setActiveTab] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loadingTxns, setLoadingTxns] = useState(true);
  const [txnError, setTxnError] = useState('');

  // Transaction Modal State
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    const fetchSellerData = async () => {
      if (!token) return;

      const pRes = await getMyProducts(token);
      if (pRes.success && pRes.products) {
        const p = pRes.products;
        setProducts(p.slice(0, 5));
        setProductStats({
          total: p.length,
          approved: p.filter((i) => i.status === 'APPROVED').length,
          pending: p.filter((i) => i.status === 'PENDING_APPROVAL').length,
        });
      }
    };

    fetchSellerData();
  }, [token]);

  const fetchTransactions = async (statusFilter = activeTab, currentPage = page) => {
    setLoadingTxns(true);
    setTxnError('');

    const res = await getMySellerTransactions(token, {
      status: statusFilter,
      page: currentPage,
      limit: 10,
    });

    if (res.success) {
      setTransactions(res.transactions || []);
      setPagination(res.pagination || { page: 1, limit: 10, total: 0, pages: 1 });
    } else {
      setTxnError(res.message || 'Failed to fetch seller transactions.');
    }
    setLoadingTxns(false);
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
    const res = await getTransactionById(token, txnId);
    if (res.success && res.transaction) {
      setSelectedTxn(res.transaction);
    } else {
      alert(res.message || 'Unable to load transaction details');
    }
    setLoadingDetails(false);
  };

  return (
    <div className="page-container">
      {/* 1. Seller Header */}
      <div className="portal-header-card">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span className="badge badge-approved">Seller Hub</span>
            <span className="badge badge-primary">Verified Merchant</span>
          </div>
          <h1 className="page-title" style={{ fontSize: '1.75rem', margin: '4px 0' }}>Welcome back, {user?.name || 'Seller'}</h1>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Manage your verified product inventory, submit new listings for review, and track seller trust metrics.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link to="/seller/products/add" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
            + Add Product
          </Link>
          <Link to="/seller/products" className="btn btn-secondary btn-sm">
            My Inventory ({productStats.total})
          </Link>
          <button onClick={handleLogout} className="btn btn-secondary btn-sm">
            Sign Out
          </button>
        </div>
      </div>

      {/* 2. Seller KPI Cards Grid */}
      <div className="portal-kpi-grid">
        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>📦</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Total Inventory</span>
            <span className="portal-kpi-val">{productStats.total}</span>
            <span className="portal-kpi-sub">Registered items</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#F0FDF4', color: '#166534' }}>✓</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Approved & Active</span>
            <span className="portal-kpi-val text-success">{productStats.approved}</span>
            <span className="portal-kpi-sub">Live in marketplace</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>⏳</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Pending Review</span>
            <span className="portal-kpi-val" style={{ color: '#D97706' }}>{productStats.pending}</span>
            <span className="portal-kpi-sub">Awaiting verification</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#EEF2FF', color: '#4338CA' }}>🤝</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Completed Sales</span>
            <span className="portal-kpi-val">{user?.successfulDeals || 0}</span>
            <span className="portal-kpi-sub">Successful deals</span>
          </div>
        </div>

        <div className="portal-kpi-card">
          <div className="portal-kpi-icon" style={{ background: '#FDF2F8', color: '#DB2777' }}>🛡️</div>
          <div className="portal-kpi-info">
            <span className="portal-kpi-label">Trust Score</span>
            <span className="portal-kpi-val">{user?.trustScore || 50} <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#64748B' }}>/ 100</span></span>
            <span className="portal-kpi-sub">Seller reputation</span>
          </div>
        </div>
      </div>

      {/* 2-Column: Recent Products + Trust Score Card */}
      <div className="product-view-layout" style={{ marginBottom: '24px' }}>
        {/* Recent Products */}
        <div className="card">
          <div className="card-header-row">
            <h2 className="section-title">My Recent Product Listings</h2>
            <Link to="/seller/products" className="btn btn-outline btn-sm">
              View Inventory ({productStats.total}) →
            </Link>
          </div>

          {products.length === 0 ? (
            <p className="text-secondary" style={{ fontSize: '0.875rem', padding: '16px 0' }}>
              No product items in your inventory yet.{' '}
              <Link to="/seller/products/add" className="text-primary font-semibold">
                Add your first product now
              </Link>
            </p>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product Title</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <Link to={`/seller/products/${p._id}`} className="table-item-title">
                          {p.title}
                        </Link>
                      </td>
                      <td>
                        <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>
                          {p.category}
                        </span>
                      </td>
                      <td>
                        <ProductStatusBadge status={p.status} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          to={`/seller/products/${p._id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Reputation & Trust Card */}
        <div className="card">
          <h2 className="section-title" style={{ marginBottom: '16px' }}>Your Seller Trust Score</h2>
          <TrustScoreMeter score={user?.trustScore || 50} />

          <div className="seller-stats-grid" style={{ marginTop: '16px' }}>
            <div className="seller-stat-box">
              <div className="seller-stat-label">Rating</div>
              <div className="seller-stat-val">★ {user?.averageRating?.toFixed(1) || '0.0'}</div>
            </div>
            <div className="seller-stat-box">
              <div className="seller-stat-label">Completed Sales</div>
              <div className="seller-stat-val text-success">{user?.successfulDeals || 0}</div>
            </div>
            <div className="seller-stat-box">
              <div className="seller-stat-label">Verification</div>
              <div className="seller-stat-val" style={{ fontSize: '0.875rem' }}>
                {user?.isVerified ? '✓ Verified' : 'Standard'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 🤝 My Deals & Transactions Section */}
      <div className="card" style={{ padding: '24px', marginBottom: '32px' }}>
        <div className="card-header-row" style={{ marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 className="section-title" style={{ fontSize: '1.25rem', margin: 0 }}>🤝 My Deals & Transactions</h2>
            <p className="text-secondary" style={{ fontSize: '0.875rem', margin: '4px 0 0 0' }}>
              Track your completed and ongoing sales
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

        {txnError && (
          <div className="alert-box alert-error" style={{ marginBottom: '20px' }}>
            <span>⚠️</span>
            <p>{txnError}</p>
          </div>
        )}

        {loadingTxns ? (
          <div className="loading-container" style={{ padding: '30px 0' }}>
            <div className="spinner"></div>
            <p>Loading your sales transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state" style={{ padding: '36px 16px', textAlign: 'center' }}>
            <span className="empty-icon" style={{ fontSize: '2.5rem', display: 'block', marginBottom: '12px' }}>🤝</span>
            <h3 className="empty-title">No deals recorded</h3>
            <p className="empty-text text-secondary" style={{ marginTop: '8px', marginBottom: '20px' }}>
              {activeTab
                ? `No sales transactions matching status "${activeTab}".`
                : 'You have no completed or ongoing sales transactions yet.'}
            </p>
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
                    <th>Buyer</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx, idx) => {
                    const product = tx.product || {};
                    const buyer = tx.buyer || {};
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
                          <div style={{ fontWeight: 600 }}>{buyer.name || 'Buyer'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            Trust: {buyer.trustScore !== undefined ? buyer.trustScore : 50}/100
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

      {/* Transaction Details Modal */}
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
                  Sales Transaction Settlement Record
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
                {/* Buyer Box */}
                <div className="card" style={{ padding: '14px', backgroundColor: '#FFFFFF', border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700 }}>
                    Buyer (Counterparty)
                  </span>
                  <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginTop: '4px' }}>
                    {selectedTxn.buyer?.name || 'Buyer'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Email: {selectedTxn.buyer?.email || 'N/A'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--primary)', fontWeight: 600, marginTop: '4px' }}>
                    Trust Score: {selectedTxn.buyer?.trustScore !== undefined ? selectedTxn.buyer?.trustScore : 50}/100
                  </div>
                </div>

                {/* Seller Box */}
                <div className="card" style={{ padding: '14px', backgroundColor: '#FFFFFF', border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700 }}>
                    Seller (You)
                  </span>
                  <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginTop: '4px' }}>
                    {selectedTxn.seller?.name || 'Seller'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Email: {selectedTxn.seller?.email || 'N/A'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--success)', fontWeight: 600, marginTop: '4px' }}>
                    Listing Creator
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
            </div>

            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end' }}>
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

export default SellerDashboard;
