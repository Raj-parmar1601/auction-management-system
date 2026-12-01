import React, { useState } from 'react';
import { placeBid } from '../services/backendConnection';
import { useAuth } from '../context/AuthContext';
import { formatINR } from './CurrentHighestBid';

const BidForm = ({ auction, onBidPlaced }) => {
  const { user, token } = useAuth();
  const [bidAmount, setBidAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!auction || auction.status !== 'LIVE') {
    return (
      <div className="alert-box alert-info" style={{ marginTop: '16px' }}>
        <span>ℹ️</span>
        <p>Bidding is only available on LIVE auctions.</p>
      </div>
    );
  }

  if (user && auction.seller && (auction.seller._id === user.id || auction.seller === user.id)) {
    return (
      <div className="alert-box alert-warning" style={{ marginTop: '16px' }}>
        <span>⚠️</span>
        <p>Sellers are not permitted to bid on their own auctions.</p>
      </div>
    );
  }

  const minIncrement = auction.minBidIncrement || 100;
  const currentHighest = auction.highestBidAmount || auction.startingPrice || 0;
  const minRequired = auction.bidCount > 0 ? currentHighest + minIncrement : auction.startingPrice;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!user || !token) {
      setError('You must be logged in as a buyer to place a bid.');
      return;
    }

    const val = Number(bidAmount);
    if (!val || val < minRequired) {
      setError(`Your bid must be at least ${formatINR(minRequired)}.`);
      return;
    }

    setLoading(true);

    try {
      const res = await placeBid(token, { auctionId: auction._id, amount: val });
      if (res.success) {
        setSuccessMsg(`Bid placed successfully for ${formatINR(val)}!`);
        setBidAmount('');
        if (onBidPlaced) onBidPlaced(res.bid, res.auction);
      } else {
        setError(res.message || 'Failed to place bid.');
      }
    } catch (err) {
      setError(err.message || 'Error submitting bid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ marginTop: '16px', padding: '20px' }}>
      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '12px' }}>⚡ Place Your Bid</h3>
      <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '16px' }}>
        Minimum required bid: <strong style={{ color: 'var(--primary)' }}>{formatINR(minRequired)}</strong>
      </p>

      {error && (
        <div className="alert-box alert-error" style={{ marginBottom: '12px' }}>
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="alert-box alert-success" style={{ marginBottom: '12px' }}>
          <span>✅</span>
          <p>{successMsg}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <input
          type="number"
          className="form-input"
          placeholder={`Min ${minRequired}`}
          value={bidAmount}
          onChange={(e) => setBidAmount(e.target.value)}
          min={minRequired}
          step={minIncrement}
          required
          disabled={loading}
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Bid →'}
        </button>
      </form>
    </div>
  );
};

export default BidForm;
