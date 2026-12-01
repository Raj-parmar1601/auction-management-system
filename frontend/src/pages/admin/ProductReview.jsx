import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  getProductById,
  adminApproveProduct,
  adminRejectProduct,
  adminDeleteProduct,
} from '../../services/backendConnection';
import ProductImageGallery from '../../components/ProductImageGallery';
import ProductStatusBadge from '../../components/ProductStatusBadge';
import TrustScoreMeter from '../../components/TrustScoreMeter';

const ProductReview = () => {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });

  // Rejection modal
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const fetchProduct = async () => {
    setLoading(true);
    const res = await getProductById(id, token);
    if (res.success && res.product) {
      setProduct(res.product);
    } else {
      setError(res.message || 'Product not found');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (id && token) {
      fetchProduct();
    }
  }, [id, token]);

  const handleApprove = async () => {
    if (!window.confirm(`Approve "${product.title}" for public marketplace?`)) return;

    const res = await adminApproveProduct(token, id);
    if (res.success && res.product) {
      setProduct(res.product);
      setActionMessage({ type: 'success', text: 'Product approved successfully!' });
    } else {
      setActionMessage({ type: 'error', text: res.message || 'Approval failed' });
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim() || rejectionReason.trim().length < 5) {
      alert('Please enter a rejection reason of at least 5 characters.');
      return;
    }

    setRejecting(true);
    const res = await adminRejectProduct(token, id, rejectionReason.trim());
    setRejecting(false);

    if (res.success && res.product) {
      setProduct(res.product);
      setShowRejectModal(false);
      setRejectionReason('');
      setActionMessage({ type: 'success', text: 'Product rejected with provided reason.' });
    } else {
      setActionMessage({ type: 'error', text: res.message || 'Rejection failed' });
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Admin action: Permanently delete "${product.title}"?`)) return;

    const res = await adminDeleteProduct(token, id);
    if (res.success) {
      navigate('/admin/products');
    } else {
      setActionMessage({ type: 'error', text: res.message || 'Failed to delete product' });
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading audit specifications...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page-container">
        <div className="alert-box alert-error">
          <span>⚠️</span>
          <p>{error || 'Product not found'}</p>
        </div>
        <Link to="/admin/products" className="btn btn-secondary">
          ← Back to Product Management
        </Link>
      </div>
    );
  }

  const seller = product.seller || {};

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <ProductStatusBadge status={product.status} />
            <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>
              Submitted on {new Date(product.createdAt).toLocaleDateString()}
            </span>
          </div>
          <h1 className="page-title">{product.title}</h1>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <Link to="/admin/products" className="btn btn-secondary btn-sm">
            ← Back to Queue
          </Link>
          <button type="button" className="btn btn-danger-outline btn-sm" onClick={handleDelete}>
            Delete Listing
          </button>
        </div>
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

      {/* Admin Action Decision Banner for Pending Approval */}
      {product.status === 'PENDING_APPROVAL' && (
        <div className="card" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--primary-border)' }}>
          <div className="card-header-row" style={{ marginBottom: 0 }}>
            <div>
              <h3 style={{ fontSize: '1.0625rem', fontWeight: 600, color: 'var(--text)' }}>
                Review Decision Required
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Verify listing accuracy and seller credentials before publishing to the marketplace.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleApprove}
              >
                ✓ Approve Listing
              </button>
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={() => setShowRejectModal(true)}
              >
                Reject with Feedback
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Notice */}
      {product.status === 'REJECTED' && (
        <div className="alert-box alert-error">
          <span>❌</span>
          <div>
            <strong>Rejection Reason on Record:</strong>
            <p style={{ marginTop: '2px' }}>{product.rejectionReason || 'No detailed reason specified.'}</p>
          </div>
        </div>
      )}

      <div className="product-view-layout">
        {/* Gallery */}
        <div>
          <ProductImageGallery images={product.images} title={product.title} />
        </div>

        {/* Specifications & Seller Audit */}
        <div className="product-view-info">
          {/* Seller Reputation Audit */}
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: '16px' }}>Seller Credentials Audit</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div className="seller-avatar" style={{ width: '44px', height: '44px', fontSize: '1rem' }}>
                {(seller.name || 'S').charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>{seller.name || 'Unknown'}</h3>
                <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                  {seller.isVerified ? (
                    <span className="verified-pill">✓ Identity Verified</span>
                  ) : (
                    <span className="badge badge-draft">Unverified</span>
                  )}
                  {seller.isBlocked ? (
                    <span className="badge badge-rejected">Account Blocked</span>
                  ) : (
                    <span className="badge badge-approved">Account Active</span>
                  )}
                </div>
              </div>
            </div>

            <TrustScoreMeter score={seller.trustScore ?? 100} />

            <div className="seller-stats-grid" style={{ marginTop: '16px' }}>
              <div className="seller-stat-box">
                <div className="seller-stat-label">Rating</div>
                <div className="seller-stat-val">★ {seller.averageRating?.toFixed(1) || '0.0'}</div>
              </div>
              <div className="seller-stat-box">
                <div className="seller-stat-label">Successful</div>
                <div className="seller-stat-val text-success">{seller.successfulDeals || 0}</div>
              </div>
              <div className="seller-stat-box">
                <div className="seller-stat-label">Total Deals</div>
                <div className="seller-stat-val">{seller.totalDeals || 0}</div>
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: '16px' }}>Item Specifications</h2>
            <table className="specs-table">
              <tbody>
                <tr>
                  <td className="specs-label">Category</td>
                  <td className="specs-value">{product.category}</td>
                </tr>
                {product.subCategory && (
                  <tr>
                    <td className="specs-label">Sub-Category</td>
                    <td className="specs-value">{product.subCategory}</td>
                  </tr>
                )}
                <tr>
                  <td className="specs-label">Condition</td>
                  <td className="specs-value">{product.condition}</td>
                </tr>
                {product.brand && (
                  <tr>
                    <td className="specs-label">Brand</td>
                    <td className="specs-value">{product.brand}</td>
                  </tr>
                )}
                {product.model && (
                  <tr>
                    <td className="specs-label">Model</td>
                    <td className="specs-value">{product.model}</td>
                  </tr>
                )}
                {product.year && (
                  <tr>
                    <td className="specs-label">Year</td>
                    <td className="specs-value">{product.year}</td>
                  </tr>
                )}
                <tr>
                  <td className="specs-label">Location</td>
                  <td className="specs-value">{product.location}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="card">
        <h2 className="section-title" style={{ marginBottom: '16px' }}>Listing Description</h2>
        <div style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
          {product.description}
        </div>
      </div>

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Reject Product Submission</h3>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setShowRejectModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRejectSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label" htmlFor="reason">
                    Rejection Feedback (Required, min. 5 characters):
                  </label>
                  <textarea
                    id="reason"
                    rows={4}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Please provide clearer photographs and accurate condition details."
                    className="form-textarea"
                    required
                  />
                  <span className="form-hint">
                    This note will be shown to the seller so they can revise the listing.
                  </span>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowRejectModal(false)}
                  disabled={rejecting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-danger"
                  disabled={rejecting || rejectionReason.trim().length < 5}
                >
                  {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductReview;
