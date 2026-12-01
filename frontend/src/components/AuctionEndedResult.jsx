import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatINR } from './CurrentHighestBid';
import {
  getMyBuyerTransactions,
  getMySellerTransactions,
  getAdminTransactions,
} from '../services/backendConnection';

const AuctionEndedResult = ({ auction, bids = [] }) => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [matchedTxn, setMatchedTxn] = useState(null);
  const [loadingTxn, setLoadingTxn] = useState(false);

  if (!auction) return null;

  // Extract winning amount & reserve logic
  const winningAmount = auction.winningAmount || auction.highestBidAmount || 0;
  const reservePrice = auction.reservePrice || 0;
  const bidCount = auction.bidCount || bids.length || 0;
  const hasBids = bidCount > 0;
  const reserveMet = reservePrice === 0 || winningAmount >= reservePrice;
  const hasWinner = hasBids && reserveMet && winningAmount > 0;

  // Extract Winner Name
  let winnerName = null;
  if (hasWinner) {
    if (auction.winner?.name) {
      winnerName = auction.winner.name;
    } else if (auction.highestBidder?.name) {
      winnerName = auction.highestBidder.name;
    } else {
      const winningBid = bids.find((b) => b.status === 'WON') || bids[0];
      if (winningBid && winningBid.bidder?.name) {
        winnerName = winningBid.bidder.name;
      } else {
        winnerName = 'Winning Bidder';
      }
    }
  }

  // Extract Winner ID for role check
  const winnerId =
    auction.winner?._id ||
    auction.winner ||
    auction.highestBidder?._id ||
    auction.highestBidder ||
    (bids.length > 0 ? bids[0]?.bidder?._id || bids[0]?.bidder : null);

  const currentUserId = user?._id?.toString() || user?.id?.toString();
  const isWinner = Boolean(currentUserId && winnerId && currentUserId === winnerId.toString());
  const isSeller = Boolean(currentUserId && auction.seller && (currentUserId === (auction.seller._id?.toString() || auction.seller.toString())));
  const isAdmin = user?.role === 'ADMIN';
  const isBuyer = user?.role === 'BUYER' || (!isSeller && !isAdmin);

  // Check for associated transaction record
  useEffect(() => {
    let isMounted = true;
    const fetchAssociatedTxn = async () => {
      if (!token || !hasWinner) return;
      setLoadingTxn(true);
      try {
        let res = null;
        if (user?.role === 'SELLER') {
          res = await getMySellerTransactions(token, { limit: 50 });
        } else if (user?.role === 'ADMIN') {
          res = await getAdminTransactions(token, { limit: 50 });
        } else {
          res = await getMyBuyerTransactions(token, { limit: 50 });
        }

        if (isMounted && res && res.success && Array.isArray(res.transactions)) {
          const found = res.transactions.find((t) => {
            const auctionId = t.auction?._id || t.auction;
            return auctionId?.toString() === auction._id?.toString();
          });
          if (found) {
            setMatchedTxn(found);
          }
        }
      } catch (err) {
        console.error('Error fetching transaction for ended auction:', err);
      } finally {
        if (isMounted) setLoadingTxn(false);
      }
    };

    fetchAssociatedTxn();
    return () => {
      isMounted = false;
    };
  }, [token, auction._id, hasWinner, user?.role]);

  // Transaction Status badge helper
  const renderTxnBadge = (status) => {
    if (!status) return null;
    let badgeClass = 'badge-secondary';
    if (status === 'COMPLETED') badgeClass = 'badge-success';
    else if (status === 'CONFIRMED') badgeClass = 'badge-primary';
    else if (status === 'PENDING' || status === 'CREATED') badgeClass = 'badge-pending';
    else if (status === 'DISPUTED') badgeClass = 'badge-danger';
    else if (status === 'CANCELLED') badgeClass = 'badge-secondary';

    return <span className={`badge ${badgeClass}`}>{status}</span>;
  };

  // Scroll to auction result / bid history
  const handleViewResult = () => {
    const el = document.getElementById('bid-history-section') || document.getElementById('auction-specs-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 500, behavior: 'smooth' });
    }
  };

  // Navigate to transaction
  const handleViewTransaction = () => {
    if (isAdmin) {
      navigate('/admin/dashboard');
    } else if (isSeller) {
      navigate('/seller/dashboard');
    } else if (user) {
      navigate('/buyer/dashboard');
    } else {
      navigate('/login');
    }
  };

  const isOfflineSold = Boolean(auction.offlineSold || auction.closureReason === 'Sold Offline');
  const isManualEnded = Boolean(auction.manualEnded || auction.closureReason);

  return (
    <div className="auction-ended-card">
      {/* Header Bar */}
      <div className="auction-ended-header">
        <div className="auction-ended-title">
          <span className="auction-ended-flag">🏁</span>
          <span>{isOfflineSold ? 'AUCTION ENDED — SOLD OFFLINE' : 'AUCTION ENDED'}</span>
        </div>
        <span className={`badge ${isOfflineSold ? 'badge-success' : 'badge-secondary'} auction-ended-badge`}>
          {isOfflineSold ? '✓ SOLD OFFLINE' : '🏁 ENDED'}
        </span>
      </div>

      <p className="auction-ended-subtitle">This auction has concluded.</p>

      {/* Manual Closure Notice */}
      {isManualEnded && (
        <div style={{ marginBottom: '16px', padding: '12px 16px', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', color: '#991B1B', fontSize: '0.875rem' }}>
          <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>🛑</span>
            <span>Ended by seller</span>
          </div>
          {auction.closureReason && (
            <div style={{ marginTop: '4px', color: '#7F1D1D' }}>
              <strong>Reason:</strong> {auction.closureReason}
              {auction.closureReasonDetails ? ` (${auction.closureReasonDetails})` : ''}
            </div>
          )}
        </div>
      )}

      {/* Result Breakdown Card */}
      {hasWinner ? (
        <div className="auction-ended-winner-box">
          {isWinner && (
            <div className="auction-ended-winner-banner">
              🏆 Congratulations! You won this auction.
            </div>
          )}
          {isBuyer && !isWinner && user && (
            <div className="auction-ended-lost-banner">
              You were not the winning bidder for this auction.
            </div>
          )}

          <div className="auction-ended-info-grid">
            <div className="auction-ended-info-item">
              <span className="auction-ended-label">🏆 Winning Bid</span>
              <span className="auction-ended-value-price">{formatINR(winningAmount)}</span>
            </div>

            <div className="auction-ended-info-item">
              <span className="auction-ended-label">Winner</span>
              <span className="auction-ended-value-name">{winnerName}</span>
            </div>

            {matchedTxn && (
              <div className="auction-ended-info-item">
                <span className="auction-ended-label">Transaction Status</span>
                <div style={{ marginTop: '4px' }}>
                  {renderTxnBadge(matchedTxn.transactionStatus)}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="auction-ended-nowinner-box">
          <div style={{ fontSize: '1.125rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
            No Winning Bidder Recorded
          </div>
          <div style={{ fontSize: '0.875rem', color: '#64748B' }}>
            {!hasBids
              ? 'No bids were placed before this auction expired.'
              : !reserveMet
              ? `Highest bid of ${formatINR(winningAmount)} did not meet the reserve price of ${formatINR(reservePrice)}.`
              : 'No valid winning bidder recorded.'}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="auction-ended-actions">
        <button
          type="button"
          className="btn btn-secondary auction-ended-btn"
          onClick={handleViewResult}
        >
          View Auction Result →
        </button>

        {hasWinner && (
          matchedTxn ? (
            <button
              type="button"
              className="btn btn-primary auction-ended-btn"
              onClick={handleViewTransaction}
            >
              View Transaction →
            </button>
          ) : (
            <div className="auction-ended-pending-tag">
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#1D4ED8', background: '#EFF6FF', padding: '8px 14px', borderRadius: '8px', border: '1px solid #BFDBFE', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                ⏳ Transaction Pending
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default AuctionEndedResult;
