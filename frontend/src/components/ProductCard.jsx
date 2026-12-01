import React from 'react';
import { Link } from 'react-router-dom';
import { getFullImageUrl, DEFAULT_PRODUCT_FALLBACK_IMAGE } from '../services/backendConnection';
import ProductStatusBadge from './ProductStatusBadge';
import { RealTimeAuctionBadge } from './AuctionStatusBadge';

const ProductCard = ({ product, showStatus = false, customLink = null }) => {
  if (!product) return null;

  const imageSource =
    (product.images && product.images.length > 0 && product.images[0]) ||
    product.image ||
    null;

  const mainImage = getFullImageUrl(imageSource);

  const detailPath = customLink || `/products/${product._id}`;

  return (
    <div className="product-card">
      <div className="product-card-image-wrap">
        <img
          src={mainImage}
          alt={product.title}
          className="product-card-image"
          onError={(event) => {
            if (!event.currentTarget.dataset.fallback) {
              event.currentTarget.dataset.fallback = 'true';
              event.currentTarget.src = DEFAULT_PRODUCT_FALLBACK_IMAGE;
            }
          }}
        />
        <div className="product-card-badge-layer">
          <RealTimeAuctionBadge auction={product.auction} />
          {showStatus && <ProductStatusBadge status={product.status} />}
        </div>
      </div>

      <div className="product-card-body">
        <div className="product-category-row">
          <span>{product.category}</span>
          {product.brand && <span>{product.brand}</span>}
        </div>

        <h3 className="product-title" title={product.title}>
          <Link to={detailPath}>{product.title}</Link>
        </h3>

        <div className="product-location">
          <span>📍 {product.location}</span>
        </div>

        {product.seller && typeof product.seller === 'object' && (
          <div className="product-card-seller-row">
            <span className="seller-name-label">
              {product.seller.name || 'Verified Seller'}
            </span>
            <span className="seller-trust-indicator">
              Trust {product.seller.trustScore || 50}/100
            </span>
          </div>
        )}

        <div className="product-card-cta">
          <Link to={detailPath} className="btn btn-secondary btn-sm btn-block">
            View Details →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
