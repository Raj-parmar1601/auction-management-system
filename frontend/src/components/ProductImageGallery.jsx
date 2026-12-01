import React, { useState } from 'react';
import { getFullImageUrl, DEFAULT_PRODUCT_FALLBACK_IMAGE } from '../services/backendConnection';

const ProductImageGallery = ({ images = [], title = 'Product' }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="gallery-container">
        <div className="gallery-main-frame">
          <img
            src={DEFAULT_PRODUCT_FALLBACK_IMAGE}
            alt={title}
            className="gallery-main-img"
          />
        </div>
      </div>
    );
  }

  const activeImage = getFullImageUrl(images[selectedIndex] || images[0]);

  return (
    <div className="gallery-container">
      {/* Main Image Frame */}
      <div className="gallery-main-frame">
        <img
          src={activeImage}
          alt={`${title} - view ${selectedIndex + 1}`}
          className="gallery-main-img"
          onError={(e) => {
            if (e.currentTarget.src !== DEFAULT_PRODUCT_FALLBACK_IMAGE) {
              e.currentTarget.onerror = null;
              e.currentTarget.src = DEFAULT_PRODUCT_FALLBACK_IMAGE;
            }
          }}
        />
      </div>

      {/* Thumbnails Row */}
      {images.length > 1 && (
        <div className="gallery-thumbs-row">
          {images.map((img, idx) => {
            const thumbUrl = getFullImageUrl(img);
            return (
              <button
                key={idx}
                type="button"
                className={`gallery-thumb-btn ${idx === selectedIndex ? 'active' : ''}`}
                onClick={() => setSelectedIndex(idx)}
                aria-label={`View photo ${idx + 1}`}
              >
                <img
                  src={thumbUrl}
                  alt={`Thumbnail ${idx + 1}`}
                  className="gallery-thumb-img"
                  onError={(e) => {
                    if (e.currentTarget.src !== DEFAULT_PRODUCT_FALLBACK_IMAGE) {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_PRODUCT_FALLBACK_IMAGE;
                    }
                  }}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProductImageGallery;
