import React from 'react';
import TrustScoreMeter from './TrustScoreMeter';

const SellerTrustCard = ({ seller = {} }) => {
  const name = seller.name || 'Verified Marketplace Seller';
  const initial = name.charAt(0).toUpperCase();
  const trustScore = seller.trustScore !== undefined ? seller.trustScore : 50;
  const rating = seller.averageRating || 0;
  const successfulDeals = seller.successfulDeals || 0;
  const cancelledDeals = seller.cancelledDeals || 0;
  const disputes = seller.disputeCount || 0;

  return (
    <div className="seller-profile-card">
      <div>
        <span className="filter-section-title" style={{ display: 'block', marginBottom: '12px' }}>
          Seller Verification & Trust
        </span>
        <div className="seller-profile-header">
          <div className="seller-avatar">
            {initial}
          </div>
          <div className="seller-details">
            <h3>{name}</h3>
            <div style={{ marginTop: '2px' }}>
              {seller.isVerified ? (
                <span className="verified-pill">✓ Verified Seller</span>
              ) : (
                <span className="badge badge-draft">Community Seller</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <TrustScoreMeter score={trustScore} showDetails={false} />

      <div className="seller-stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
        <div className="seller-stat-box" style={{ padding: '8px 4px' }}>
          <div className="seller-stat-label" style={{ fontSize: '0.6875rem' }}>Rating</div>
          <div className="seller-stat-val" style={{ fontSize: '0.875rem' }}>
            ★ {rating ? rating.toFixed(1) : '0.0'}
          </div>
        </div>
        <div className="seller-stat-box" style={{ padding: '8px 4px' }}>
          <div className="seller-stat-label" style={{ fontSize: '0.6875rem' }}>Completed</div>
          <div className="seller-stat-val text-success" style={{ fontSize: '0.875rem' }}>
            {successfulDeals}
          </div>
        </div>
        <div className="seller-stat-box" style={{ padding: '8px 4px' }}>
          <div className="seller-stat-label" style={{ fontSize: '0.6875rem' }}>Cancelled</div>
          <div className="seller-stat-val" style={{ fontSize: '0.875rem', color: cancelledDeals > 0 ? 'var(--warning-text)' : 'var(--text-muted)' }}>
            {cancelledDeals}
          </div>
        </div>
        <div className="seller-stat-box" style={{ padding: '8px 4px' }}>
          <div className="seller-stat-label" style={{ fontSize: '0.6875rem' }}>Disputes</div>
          <div className="seller-stat-val" style={{ fontSize: '0.875rem', color: disputes > 0 ? 'var(--danger-text)' : 'var(--text-muted)' }}>
            {disputes}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SellerTrustCard;
