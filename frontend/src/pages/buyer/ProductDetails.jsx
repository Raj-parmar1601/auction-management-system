import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getProductById } from '../../services/backendConnection';
import ProductImageGallery from '../../components/ProductImageGallery';
import SellerTrustCard from '../../components/SellerTrustCard';

const BuyerProductDetails = () => {
  const { id } = useParams();
  const { token } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      const res = await getProductById(id, token);
      if (res.success && res.product) {
        setProduct(res.product);
      } else {
        setError(res.message || 'Product not found or not yet approved for the marketplace.');
      }
      setLoading(false);
    };

    if (id) {
      fetchProduct();
    }
  }, [id, token]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading item details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <span className="empty-icon">🔍</span>
          <h2 className="empty-title">Listing Unavailable</h2>
          <p className="empty-text">
            {error || 'This product listing either does not exist or has not yet been approved.'}
          </p>
          <Link to="/products" className="btn btn-primary" style={{ marginTop: '16px' }}>
            ← Return to Marketplace Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Breadcrumb Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        <Link to="/products" className="text-secondary" style={{ textDecoration: 'none' }}>Marketplace</Link>
        <span>/</span>
        <span className="text-secondary">{product.category}</span>
        <span>/</span>
        <span style={{ color: 'var(--text)', fontWeight: 600 }}>{product.title}</span>
      </div>

      <div className="product-view-layout">
        {/* Left Column: Gallery */}
        <div>
          <ProductImageGallery images={product.images} title={product.title} />
        </div>

        {/* Right Column: Key Details & Seller Trust Card */}
        <div className="product-view-info">
          {/* Main Title & Attributes */}
          <div className="card">
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
              <span className="category-tag">{product.category}</span>
              <span className="condition-badge">{product.condition}</span>
            </div>

            <h1 style={{ fontSize: '1.625rem', fontWeight: 700, lineHeight: '1.3', color: 'var(--text)', marginBottom: '8px' }}>
              {product.title}
            </h1>

            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              📍 Located in <strong>{product.location}</strong>
            </p>
          </div>

          {/* Seller Trust & Verification Card */}
          <SellerTrustCard seller={product.seller} />

          {/* Specifications Table */}
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: '16px' }}>Item Specifications</h2>
            <table className="specs-table">
              <tbody>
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
                    <td className="specs-label">Manufacture Year</td>
                    <td className="specs-value">{product.year}</td>
                  </tr>
                )}
                {product.subCategory && (
                  <tr>
                    <td className="specs-label">Sub-Category</td>
                    <td className="specs-value">{product.subCategory}</td>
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

      {/* Description Section */}
      <div className="card">
        <h2 className="section-title" style={{ marginBottom: '16px' }}>Detailed Description</h2>
        <div style={{ fontSize: '0.9375rem', color: 'var(--text-secondary)', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
          {product.description}
        </div>
      </div>
    </div>
  );
};

export default BuyerProductDetails;
