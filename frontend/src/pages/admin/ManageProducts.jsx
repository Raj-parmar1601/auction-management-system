import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  adminGetAllProducts,
  adminDeleteProduct,
  getFullImageUrl,
  DEFAULT_PRODUCT_FALLBACK_IMAGE,
} from '../../services/backendConnection';
import ProductStatusBadge from '../../components/ProductStatusBadge';

const TABS = [
  { id: '', label: 'All Products' },
  { id: 'PENDING_APPROVAL', label: 'Pending Review' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'DRAFT', label: 'Drafts' },
];

const ManageProducts = () => {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('PENDING_APPROVAL');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchAdminProducts = async (page = 1, status = activeTab, searchTerm = search) => {
    setLoading(true);
    const res = await adminGetAllProducts(token, {
      status,
      search: searchTerm,
      page,
      limit: 10,
    });

    if (res.success) {
      setProducts(res.products || []);
      setPagination(res.pagination || { page: 1, limit: 10, total: 0, pages: 1 });
    } else {
      setMessage({ type: 'error', text: res.message || 'Failed to fetch products' });
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) {
      fetchAdminProducts(1, activeTab, search);
    }
  }, [token, activeTab]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchAdminProducts(1, activeTab, search);
  };

  const handleDelete = async (productId, title) => {
    if (!window.confirm(`Admin action: Permanently delete "${title}"?`)) return;

    const res = await adminDeleteProduct(token, productId);
    if (res.success) {
      setMessage({ type: 'success', text: 'Product permanently deleted by Admin.' });
      setProducts((prev) => prev.filter((p) => p._id !== productId));
    } else {
      setMessage({ type: 'error', text: res.message || 'Failed to delete product.' });
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div>
        <h1 className="page-title">Product Governance Console</h1>
        <p className="page-subtitle">
          Audit item listings, review seller trust scores, and approve or reject submissions.
        </p>
      </div>

      {message.text && (
        <div
          className={`alert-box ${
            message.type === 'success' ? 'alert-success' : 'alert-error'
          }`}
        >
          <span>{message.type === 'success' ? '✓' : '⚠️'}</span>
          <p>{message.text}</p>
        </div>
      )}

      {/* Filter Card */}
      <div className="card" style={{ padding: '16px' }}>
        <form onSubmit={handleSearchSubmit} className="search-bar-inline" style={{ maxWidth: '100%', marginBottom: '16px' }}>
          <input
            type="text"
            placeholder="Search by product title, brand, model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input"
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </form>

        <div className="tab-bar">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(tab.id);
                setMessage({ type: '', text: '' });
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading products for review...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🛡️</span>
          <h3 className="empty-title">Queue is empty</h3>
          <p className="empty-text">
            {activeTab
              ? `There are currently no products with status "${activeTab}".`
              : 'No products matched your search.'}
          </p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Seller & Trust</th>
                  <th>Category</th>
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

                  const seller = item.seller || {};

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
                              to={`/admin/products/${item._id}`}
                              className="table-item-title"
                            >
                              {item.title}
                            </Link>
                            {item.brand && (
                              <span className="text-secondary" style={{ fontSize: '0.75rem', display: 'block' }}>
                                {item.brand}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text)' }}>
                            {seller.name || 'Unknown Seller'}
                          </span>
                          <span className="seller-trust-indicator" style={{ alignSelf: 'flex-start' }}>
                            Trust {seller.trustScore ?? 100}/100
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="category-tag">{item.category}</span>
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
                            to={`/admin/products/${item._id}`}
                            className="btn btn-primary btn-sm"
                          >
                            {item.status === 'PENDING_APPROVAL' ? 'Review Submission' : 'Audit'}
                          </Link>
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

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchAdminProducts(pagination.page - 1)}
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
                onClick={() => fetchAdminProducts(pagination.page + 1)}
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

export default ManageProducts;
