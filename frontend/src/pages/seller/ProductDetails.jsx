import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  getProductById,
  deleteProduct,
  submitProductForApproval,
} from '../../services/backendConnection';
import ProductImageGallery from '../../components/ProductImageGallery';
import ProductStatusBadge from '../../components/ProductStatusBadge';

const SellerProductDetails = () => {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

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

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete "${product.title}"?`)) return;

    const res = await deleteProduct(token, id);
    if (res.success) {
      navigate('/seller/products');
    } else {
      setMessage({ type: 'error', text: res.message || 'Failed to delete product' });
    }
  };

  const handleSubmit = async () => {
    const res = await submitProductForApproval(token, id);
    if (res.success && res.product) {
      setProduct(res.product);
      setMessage({ type: 'success', text: 'Product submitted for admin review successfully!' });
    } else {
      setMessage({ type: 'error', text: res.message || 'Failed to submit product' });
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading product details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page-container">
        <div className="alert-box alert-error">
          <span>⚠️</span>
          <p>{error || 'Product could not be loaded'}</p>
        </div>
        <Link to="/seller/products" className="btn btn-secondary">
          ← Back to My Products
        </Link>
      </div>
    );
  }

  const canSubmit = product.status === 'DRAFT' || product.status === 'REJECTED';

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <ProductStatusBadge status={product.status} />
            <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>
              Created on {new Date(product.createdAt).toLocaleDateString()}
            </span>
          </div>
          <h1 className="page-title">{product.title}</h1>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link to={`/seller/products/${id}/edit`} className="btn btn-secondary btn-sm">
            ✏️ Edit Listing
          </Link>
          {canSubmit && (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSubmit}>
              Submit for Review
            </button>
          )}
          <button type="button" className="btn btn-danger-outline btn-sm" onClick={handleDelete}>
            Delete
          </button>
        </div>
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

      {/* Rejection Alert Banner */}
      {product.status === 'REJECTED' && product.rejectionReason && (
        <div className="alert-box alert-error">
          <span>❌</span>
          <div>
            <strong>Rejection Notice from Admin:</strong>
            <p style={{ marginTop: '2px' }}>{product.rejectionReason}</p>
          </div>
        </div>
      )}

      <div className="product-view-layout">
        {/* Left Column: Gallery */}
        <div>
          <ProductImageGallery images={product.images} title={product.title} />
        </div>

        {/* Right Column: Specs */}
        <div className="product-view-info">
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: '16px' }}>Listing Specifications</h2>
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
                <tr>
                  <td className="specs-label">Current Status</td>
                  <td className="specs-value">
                    <ProductStatusBadge status={product.status} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Full Description */}
      <div className="card">
        <h2 className="section-title" style={{ marginBottom: '16px' }}>Detailed Description</h2>
        <div style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
          {product.description}
        </div>
      </div>
    </div>
  );
};

export default SellerProductDetails;
