import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AuctionStatusBadge from './AuctionStatusBadge';
import AuctionCountdown from './AuctionCountdown';
import { formatINR } from './CurrentHighestBid';
import { getFullImageUrl } from '../services/backendConnection';

const AuctionCard = ({ auction }) => {
  if (!auction) return null;

  const product = auction.product || {};
  const seller = auction.seller || {};
  const imageSrc = getFullImageUrl(product.images || auction.images);
  const highestAmount = auction.highestBidAmount || auction.startingPrice || 0;

  // Real-time status calculator based on current timestamp
  const getEffectiveStatus = (startDate, endDate, initialStatus) => {
    if (initialStatus === 'CANCELLED' || initialStatus === 'ENDED' || auction?.manualEnded) return initialStatus || 'ENDED';
    const now = Date.now();
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();

    if (!isNaN(start) && now < start) return 'SCHEDULED';
    if (!isNaN(end) && now >= end) return 'ENDED';
    if (!isNaN(start) && !isNaN(end) && now >= start && now < end) return 'LIVE';
    return initialStatus || 'LIVE';
  };

  const [currentStatus, setCurrentStatus] = useState(() =>
    getEffectiveStatus(auction.startDate, auction.endDate, auction.status)
  );

  useEffect(() => {
    const updateStatus = () => {
      const nextStatus = getEffectiveStatus(auction.startDate, auction.endDate, auction.status);
      setCurrentStatus(nextStatus);
    };

    updateStatus();
    const timer = setInterval(updateStatus, 1000);
    return () => clearInterval(timer);
  }, [auction.startDate, auction.endDate, auction.status]);

  return (
    <div
      className="auction-card card product-card auction-card-enhanced"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        position: 'relative',
      }}
    >
      {/* 1. Image Container with Top Status Badge Overlay */}
      <div className="auction-card-image-wrap auction-card-image-wrapper" style={{ position: 'relative', height: '200px', width: '100%', overflow: 'hidden', background: '#F1F5F9' }}>
      <img
        src={imageSrc}
        alt={auction.title || product.title}
        className="auction-card-image"
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        onError={(e) => {
          e.target.onerror = null;
          e.target.src = getFullImageUrl(null);
        }}
      />
      <div style={{ position: 'absolute', top: '12px', left: '12px', zIndex: 2 }}>
        <AuctionStatusBadge status={currentStatus} />
      </div>
    </div>

    {/* Card Content Area */}
    <div className="auction-card-body" style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1, gap: '12px' }}>
      {/* Category & Title */}
      <div>
        <div style={{ fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px', marginBottom: '4px' }}>
          {product.category || 'VEHICLES'}
        </div>
        <h3 className="auction-card-title" style={{ fontSize: '1.0625rem', fontWeight: 700, lineHeight: '1.35', margin: 0 }}>
          {auction.title || product.title}
        </h3>
      </div>

      {/* Location & Trust Score */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8125rem', color: '#475569', borderBottom: '1px solid #F1F5F9', paddingBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <span>📍</span>
          <span style={{ fontWeight: 500 }}>{product.location || 'Verified Location'}</span>
        </div>
        <span style={{ background: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: '4px', fontWeight: 600, fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
          Trust {seller.trustScore ?? 100}/100
        </span>
      </div>

      {/* Countdown Section */}
      <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '10px 12px' }}>
        <AuctionCountdown
          startDate={auction.startDate}
          endDate={auction.endDate}
          status={currentStatus}
          onExpire={() => setCurrentStatus('ENDED')}
        />
      </div>

      {/* Current Bid & Bids Count */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F1F5F9', padding: '10px 12px', borderRadius: '8px' }}>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
            {auction.bidCount > 0 ? 'Current Bid' : 'Starting Price'}
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
            {formatINR(highestAmount)}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ background: '#E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8125rem', fontWeight: 700 }}>
            {auction.bidCount || 0} {auction.bidCount === 1 ? 'Bid' : 'Bids'}
          </span>
        </div>
      </div>

      {/* View Details Button */}
      <div style={{ marginTop: 'auto', paddingTop: '4px' }}>
        <Link
          to={`/auctions/${auction._id}`}
          className="btn btn-primary auction-card-btn"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', gap: '6px', fontWeight: 600 }}
        >
          View Details →
        </Link>
      </div>
    </div>
  </div>
);
};

export default AuctionCard;
