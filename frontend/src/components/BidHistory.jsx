import React from 'react';
import { formatINR } from './CurrentHighestBid';

const BidHistory = ({ bids = [] }) => {
  if (!bids || bids.length === 0) {
    return (
      <div className="card" style={{ marginTop: '16px', padding: '20px', textAlign: 'center', color: '#64748B' }}>
        No bids have been placed on this auction yet. Be the first to bid!
      </div>
    );
  }

  return (
    <div className="card" style={{ marginTop: '16px', padding: '20px' }}>
      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '16px' }}>📜 Bid History ({bids.length})</h3>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#64748B' }}>
              <th style={{ padding: '8px 12px' }}>Bidder</th>
              <th style={{ padding: '8px 12px' }}>Trust Score</th>
              <th style={{ padding: '8px 12px' }}>Bid Amount</th>
              <th style={{ padding: '8px 12px' }}>Time</th>
              <th style={{ padding: '8px 12px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {bids.map((bid, index) => {
              const isFirst = index === 0;
              return (
                <tr key={bid._id || index} style={{ borderBottom: '1px solid #F1F5F9', background: isFirst ? '#EFF6FF' : 'transparent' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                    {bid.bidder?.name || 'Anonymous'} {isFirst && '👑'}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <span className="badge badge-verified">
                      🛡️ {bid.bidder?.trustScore || 50}/100
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--primary)' }}>
                    {formatINR(bid.amount)}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#64748B' }}>
                    {new Date(bid.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <span className={`badge ${bid.status === 'WINNING' || bid.status === 'WON' ? 'badge-live' : 'badge-draft'}`}>
                      {bid.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BidHistory;
