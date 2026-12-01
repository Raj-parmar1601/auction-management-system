import React from 'react';

const formatINR = (val) => {
  if (val === null || val === undefined || isNaN(val)) return '₹0';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
};

const CurrentHighestBid = ({ startingPrice, highestBidAmount, bidCount, highestBidder }) => {
  const currentVal = highestBidAmount || startingPrice || 0;

  return (
    <div className="card" style={{ background: '#F8FAFC', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
      <div style={{ fontSize: '0.875rem', color: '#64748B', fontWeight: 500, marginBottom: '4px' }}>
        {bidCount > 0 ? 'Current Highest Bid' : 'Starting Price'}
      </div>
      <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--primary, #1D4ED8)' }}>
        {formatINR(currentVal)}
      </div>
      <div style={{ display: 'flex', gap: '16px', marginTop: '8px', fontSize: '0.8125rem', color: '#475569' }}>
        <span>Total Bids: <strong>{bidCount || 0}</strong></span>
        {highestBidder && (
          <span>Highest Bidder: <strong>{highestBidder.name || 'Anonymous'}</strong></span>
        )}
      </div>
    </div>
  );
};

export default CurrentHighestBid;
export { formatINR };
