import React from 'react';
import RatingStars from './RatingStars';

const BuyerTrustCard = ({ buyer = {} }) => {
  const trustScore = buyer.trustScore !== undefined ? buyer.trustScore : 50;
  const rating = buyer.averageRating || 0;
  const successfulDeals = buyer.successfulDeals || 0;
  const cancelledDeals = buyer.cancelledDeals || 0;
  const disputes = buyer.disputeCount || 0;

  return (
    <div className="card" style={{ border: '1px solid var(--border)', backgroundColor: '#FFFFFF' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2 className="section-title" style={{ fontSize: '1rem', margin: 0 }}>
          Buyer Trust & Reputation
        </h2>
        {buyer.isVerified && (
          <span className="badge badge-approved" style={{ fontSize: '0.6875rem' }}>
            ✓ Verified Buyer
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '1.125rem',
          }}
        >
          {buyer.name ? buyer.name.charAt(0).toUpperCase() : 'B'}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>
            {buyer.name || 'Anonymous Buyer'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
            <RatingStars rating={rating} size="sm" />
            <span className="text-secondary" style={{ fontSize: '0.75rem' }}>
              ({rating > 0 ? `${rating}/5` : 'No ratings'})
            </span>
          </div>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '8px' }}>
        <div className="stat-tile" style={{ padding: '10px 12px' }}>
          <div className="stat-tile-label" style={{ fontSize: '0.6875rem' }}>Trust Score</div>
          <div className="stat-tile-val text-primary" style={{ fontSize: '1.125rem' }}>
            {trustScore}/100
          </div>
        </div>

        <div className="stat-tile" style={{ padding: '10px 12px' }}>
          <div className="stat-tile-label" style={{ fontSize: '0.6875rem' }}>Successful Deals</div>
          <div className="stat-tile-val text-success" style={{ fontSize: '1.125rem' }}>
            {successfulDeals}
          </div>
        </div>

        <div className="stat-tile" style={{ padding: '10px 12px' }}>
          <div className="stat-tile-label" style={{ fontSize: '0.6875rem' }}>Cancelled Deals</div>
          <div className="stat-tile-val" style={{ fontSize: '1.125rem', color: cancelledDeals > 0 ? 'var(--warning-text)' : 'var(--text-muted)' }}>
            {cancelledDeals}
          </div>
        </div>

        <div className="stat-tile" style={{ padding: '10px 12px' }}>
          <div className="stat-tile-label" style={{ fontSize: '0.6875rem' }}>Disputes</div>
          <div className="stat-tile-val" style={{ fontSize: '1.125rem', color: disputes > 0 ? 'var(--danger-text)' : 'var(--text-muted)' }}>
            {disputes}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuyerTrustCard;
