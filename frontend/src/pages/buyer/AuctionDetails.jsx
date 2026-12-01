import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getAuctionById, getFullImageUrl } from '../../services/backendConnection';
import { useAuth } from '../../context/AuthContext';
import AuctionStatusBadge from '../../components/AuctionStatusBadge';
import AuctionCountdown from '../../components/AuctionCountdown';
import CurrentHighestBid, { formatINR } from '../../components/CurrentHighestBid';
import BidForm from '../../components/BidForm';
import BidHistory from '../../components/BidHistory';
import AuctionEndedResult from '../../components/AuctionEndedResult';
import EndAuctionModal from '../../components/EndAuctionModal';

const AuctionDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEndModal, setShowEndModal] = useState(false);

  const fetchDetails = async () => {
    setLoading(true);
    const res = await getAuctionById(id);
    if (res.success && res.auction) {
      setAuction(res.auction);
      setBids(res.bids || []);
    } else {
      setError(res.message || 'Auction not found.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (id) fetchDetails();
  }, [id]);

  const handleBidPlaced = (newBid, updatedAuctionData) => {
    if (updatedAuctionData) {
      setAuction((prev) => ({
        ...prev,
        highestBidAmount: updatedAuctionData.highestBidAmount,
        highestBidder: updatedAuctionData.highestBidder,
        bidCount: updatedAuctionData.bidCount,
      }));
    }
    if (newBid) {
      setBids((prev) => [newBid, ...prev]);
    }
    fetchDetails();
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading auction details...</p>
      </div>
    );
  }

  if (error || !auction) {
    return (
      <div className="page-container">
        <div className="alert-box alert-error">
          <span>⚠️</span>
          <p>{error || 'Auction listing not found.'}</p>
        </div>
        <Link to="/auctions" className="btn btn-secondary" style={{ marginTop: '16px' }}>
          ← Back to Auctions
        </Link>
      </div>
    );
  }

  const product = auction.product || {};
  const seller = auction.seller || {};
  const imageSrc = getFullImageUrl(product.images || auction.images);
  const isEnded = auction.status === 'ENDED' || (auction.endDate && new Date(auction.endDate) <= new Date());

  const currentUserId = user?._id?.toString() || user?.id?.toString();
  const sellerId = seller._id?.toString() || seller.toString();
  const isOwner = Boolean(currentUserId && sellerId && currentUserId === sellerId && user?.role !== 'BUYER');

  return (
    <div className="page-container">
      {/* Navigation breadcrumb */}
      <div style={{ marginBottom: '16px' }}>
        <Link to="/auctions" className="btn btn-secondary btn-sm">
          ← Back to Auctions
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '32px' }}>
        {/* Left Column: Image & Product Info */}
        <div>
          <div className="card" style={{ padding: '0', overflow: 'hidden', marginBottom: '24px' }}>
            <div style={{ position: 'relative', height: '360px', background: '#F8FAFC' }}>
              <img
                src={imageSrc}
                alt={auction.title}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
              <div style={{ position: 'absolute', top: '16px', left: '16px' }}>
                <AuctionStatusBadge status={auction.status} />
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: '24px' }} id="auction-specs-section">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '12px' }}>Item Description</h2>
            <p style={{ color: '#475569', lineHeight: '1.6', fontSize: '0.9375rem', whitespace: 'pre-line' }}>
              {auction.description || product.description || 'No detailed description provided.'}
            </p>

            <hr style={{ margin: '20px 0', borderColor: '#E2E8F0' }} />

            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px' }}>Item Specifications</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.875rem' }}>
              <div>Category: <strong>{product.category || 'General'}</strong></div>
              <div>Condition: <strong>{product.condition || 'Used'}</strong></div>
              <div>Location: <strong>{product.location || 'India'}</strong></div>
              <div>Reserve Price: <strong>{auction.reservePrice ? formatINR(auction.reservePrice) : 'None'}</strong></div>
            </div>
          </div>
        </div>

        {/* Right Column: Bidding Console & Seller Info */}
        <div>
          <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700 }}>
              {product.category || 'AUCTION'}
            </span>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0F172A', marginTop: '4px', marginBottom: '16px' }}>
              {auction.title}
            </h1>

            <AuctionCountdown startDate={auction.startDate} endDate={auction.endDate} status={auction.status} />

            <div style={{ marginTop: '20px' }}>
              <CurrentHighestBid
                startingPrice={auction.startingPrice}
                highestBidAmount={auction.highestBidAmount}
                bidCount={auction.bidCount}
                highestBidder={auction.highestBidder}
              />
            </div>

            {/* Seller Controls for Live Auction */}
            {isOwner && auction.status === 'LIVE' && (
              <div style={{ marginTop: '16px', padding: '14px 16px', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#991B1B', fontSize: '0.875rem' }}>👑 Seller Controls</div>
                    <div style={{ fontSize: '0.8125rem', color: '#7F1D1D' }}>You are the owner of this live auction.</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    style={{ backgroundColor: '#DC2626', borderColor: '#DC2626', color: '#FFFFFF', fontWeight: 700 }}
                    onClick={() => setShowEndModal(true)}
                  >
                    🔴 End Auction
                  </button>
                </div>
              </div>
            )}

            {/* Bid Submission Form */}
            <BidForm auction={auction} onBidPlaced={handleBidPlaced} />

            {/* Post-Auction Ended Result Section */}
            {isEnded && (
              <AuctionEndedResult auction={auction} bids={bids} />
            )}
          </div>

          {/* Seller Trust Profile Card */}
          <div className="card" style={{ padding: '20px', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px' }}>🛡️ Seller Trust Profile</h3>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '1rem' }}>{seller.name || 'Verified Seller'}</div>
                <div style={{ fontSize: '0.8125rem', color: '#64748B' }}>{seller.email}</div>
              </div>
              <span className="badge badge-verified" style={{ fontSize: '0.875rem' }}>
                Trust Score: {seller.trustScore || 100}/100
              </span>
            </div>
          </div>

          {/* Bid History */}
          <div id="bid-history-section">
            <BidHistory bids={bids} />
          </div>
        </div>
      </div>

      {/* End Auction Confirmation Modal */}
      <EndAuctionModal
        auction={auction}
        isOpen={showEndModal}
        onClose={() => setShowEndModal(false)}
        onSuccess={(updated) => {
          if (updated && typeof updated === 'object') {
            setAuction(updated);
          }
          fetchDetails();
        }}
      />
    </div>
  );
};

export default AuctionDetails;
