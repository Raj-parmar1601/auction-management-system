import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyBids, getFullImageUrl } from '../../services/backendConnection';
import { useAuth } from '../../context/AuthContext';
import { formatINR } from '../../components/CurrentHighestBid';

const MyBids = () => {
  const { token } = useAuth();
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBids = async () => {
    setLoading(true);
    const res = await getMyBids(token);
    if (res.success) {
      setBids(res.bids || []);
    } else {
      setError(res.message || 'Failed to load your bids.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) fetchBids();
  }, [token]);

  return (
    <div className="page-container">
      <div className="dashboard-header-card" style={{ marginBottom: '24px' }}>
        <div>
          <h1 className="page-title">🎯 My Bids & Submissions</h1>
          <p className="page-subtitle">
            Track all bids you have placed on live and concluded auctions across the platform.
          </p>
        </div>
        <Link to="/auctions" className="btn btn-primary btn-sm">
          Browse Live Auctions →
        </Link>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading your bids...</p>
        </div>
      ) : error ? (
        <div className="alert-box alert-error">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      ) : bids.length === 0 ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
          <h3>You haven't placed any bids yet</h3>
          <p style={{ marginTop: '8px', marginBottom: '16px' }}>Explore live auctions and place your first bid!</p>
          <Link to="/auctions" className="btn btn-primary">
            Explore Auctions →
          </Link>
        </div>
      ) : (
        <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#64748B' }}>
                <th style={{ padding: '12px 16px' }}>Auction Item</th>
                <th style={{ padding: '12px 16px' }}>Your Bid</th>
                <th style={{ padding: '12px 16px' }}>Highest Bid</th>
                <th style={{ padding: '12px 16px' }}>Bid Status</th>
                <th style={{ padding: '12px 16px' }}>Auction Status</th>
                <th style={{ padding: '12px 16px' }}>Placed Date</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {bids.map((bid) => {
                const auction = bid.auction || {};
                const product = auction.product || {};
                const imageSrc = getFullImageUrl(product.images || auction.images);

                let badgeClass = 'badge-draft';
                if (bid.status === 'WINNING' || bid.status === 'WON') badgeClass = 'badge-live';
                else if (bid.status === 'OUTBID' || bid.status === 'LOST') badgeClass = 'badge-rejected';

                return (
                  <tr key={bid._id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={imageSrc}
                          alt={auction.title}
                          style={{ width: '44px', height: '44px', borderRadius: '6px', objectFit: 'cover' }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{auction.title || 'Auction'}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{product.category || 'General'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--primary)' }}>
                      {formatINR(bid.amount)}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                      {formatINR(auction.highestBidAmount || bid.amount)}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className={`badge ${badgeClass}`}>
                        {bid.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className="badge badge-secondary">
                        {auction.status || 'UNKNOWN'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#64748B' }}>
                      {new Date(bid.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      {auction._id ? (
                        <Link to={`/auctions/${auction._id}`} className="btn btn-secondary btn-sm">
                          View Auction →
                        </Link>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MyBids;
