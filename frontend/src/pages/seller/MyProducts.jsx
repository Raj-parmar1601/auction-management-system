import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  getMyProducts,
  deleteProduct,
  submitProductForApproval,
  getFullImageUrl,
  DEFAULT_PRODUCT_FALLBACK_IMAGE,
} from '../../services/backendConnection';
import ProductStatusBadge from '../../components/ProductStatusBadge';
import { RealTimeAuctionBadge } from '../../components/AuctionStatusBadge';

const STATUS_TABS = [
  { id: '', label: 'All Listings' },
  { id: 'DRAFT', label: 'Drafts' },
  { id: 'PENDING_APPROVAL', label: 'Pending Review' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Needs Revision' },
];

const MyProducts = () => {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });

  const fetchProducts = async (status = '') => {
    setLoading(true);
    const res = await getMyProducts(token, status);
    if (res.success && res.products) {
      setProducts(res.products);
    } else {
      setActionMessage({ type: 'error', text: res.message || 'Failed to load products' });
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) {
      fetchProducts(activeTab);
    }
  }, [token, activeTab]);

  const handleDelete = async (productId, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

    const res = await deleteProduct(token, productId);
    if (res.success) {
      setActionMessage({ type: 'success', text: 'Product deleted successfully.' });
      setProducts((prev) => prev.filter((p) => p._id !== productId));
    } else {
      setActionMessage({ type: 'error', text: res.message || 'Failed to delete product.' });
    }
  };

  const handleSubmitForReview = async (productId) => {
    const res = await submitProductForApproval(token, productId);
    if (res.success && res.product) {
      setActionMessage({
        type: 'success',
        text: 'Product submitted for admin review successfully!',
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === productId ? res.product : p))
      );
    } else {
      setActionMessage({
        type: 'error',
        text: res.message || 'Failed to submit product for approval.',
      });
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">My Product Listings</h1>
          <p className="page-subtitle">
            Manage your items, check admin verification status, and submit drafts for catalog review.
          </p>
        </div>
        <Link to="/seller/products/add" className="btn btn-primary btn-sm">
          + List New Item
        </Link>
      </div>

      {actionMessage.text && (
        <div
          className={`alert-box ${
            actionMessage.type === 'success' ? 'alert-success' : 'alert-error'
          }`}
        >
          <span>{actionMessage.type === 'success' ? '✓' : '⚠️'}</span>
          <p>{actionMessage.text}</p>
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
              setActionMessage({ type: '', text: '' });
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Products Table */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading your listings...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📦</span>
          <h3 className="empty-title">No listings found</h3>
          <p className="empty-text">
            {activeTab
              ? `You have no products with status "${activeTab}".`
              : "You haven't created any product listings yet."}
          </p>
          <Link to="/seller/products/add" className="btn btn-primary" style={{ marginTop: '16px' }}>
            Create Your First Listing
          </Link>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Auction Status</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((item) => {
                  const coverImage =
                    item.images && item.images.length > 0
                      ? getFullImageUrl(item.images[0])
                      : DEFAULT_PRODUCT_FALLBACK_IMAGE;

                  const canSubmit = item.status === 'DRAFT' || item.status === 'REJECTED';

                  return (
                    <tr key={item._id}>
                      <td>
                        <div className="table-item-cell">
                          <img
                            src={coverImage}
                            alt={item.title}
                            className="table-thumb"
                            onError={(e) => {
                              if (e.currentTarget.src !== DEFAULT_PRODUCT_FALLBACK_IMAGE) {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = DEFAULT_PRODUCT_FALLBACK_IMAGE;
                              }
                            }}
                          />
                          <div>
                            <Link
                              to={`/seller/products/${item._id}`}
                              className="table-item-title"
                            >
                              {item.title}
                            </Link>
                            {item.brand && (
                              <span className="text-secondary" style={{ fontSize: '0.75rem', display: 'block' }}>
                                {item.brand}
                              </span>
                            )}
                            {item.status === 'REJECTED' && item.rejectionReason && (
                              <span className="text-danger" style={{ fontSize: '0.75rem', display: 'block', marginTop: '2px' }}>
                                ⚠️ Reason: {item.rejectionReason}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="category-tag">{item.category}</span>
                      </td>
                      <td>
                        <RealTimeAuctionBadge auction={item.auction} />
                      </td>
                      <td>
                        <ProductStatusBadge status={item.status} />
                      </td>
                      <td className="text-secondary" style={{ fontSize: '0.8125rem' }}>
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link
                            to={`/seller/products/${item._id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            View
                          </Link>
                          <Link
                            to={`/seller/products/${item._id}/edit`}
                            className="btn btn-secondary btn-sm"
                          >
                            Edit
                          </Link>
                          {canSubmit && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleSubmitForReview(item._id)}
                            >
                              Submit
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleDelete(item._id, item.title)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyProducts;
