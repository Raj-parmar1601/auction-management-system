import React, { useState, useEffect } from 'react';

export const getAuctionStatusInfo = (auction) => {
  if (!auction) {
    return { statusKey: 'NO_AUCTION', label: 'No Auction', className: 'badge-draft' };
  }

  if (auction.status === 'CANCELLED') {
    return { statusKey: 'CANCELLED', label: '🚫 CANCELLED', className: 'badge-rejected' };
  }

  if (auction.offlineSold || auction.closureReason === 'Sold Offline') {
    return { statusKey: 'ENDED_OFFLINE', label: '✓ SOLD OFFLINE', className: 'badge-success' };
  }

  if (auction.status === 'ENDED' || auction.manualEnded) {
    return { statusKey: 'ENDED', label: '🏁 ENDED', className: 'badge-ended' };
  }

  const startVal = auction.startTime || auction.startDate;
  const endVal = auction.endTime || auction.endDate;

  if (!startVal || !endVal) {
    return { statusKey: 'NO_AUCTION', label: 'No Auction', className: 'badge-draft' };
  }

  const now = Date.now();
  const start = new Date(startVal).getTime();
  const end = new Date(endVal).getTime();

  if (isNaN(start) || isNaN(end)) {
    return { statusKey: 'NO_AUCTION', label: 'No Auction', className: 'badge-draft' };
  }

  if (now < start) {
    return { statusKey: 'ON_SCHEDULE', label: '🟡 ON SCHEDULE', className: 'badge-scheduled' };
  } else if (now >= start && now < end) {
    return { statusKey: 'LIVE', label: '🟢 LIVE', className: 'badge-live' };
  } else {
    return { statusKey: 'ENDED', label: '🏁 ENDED', className: 'badge-ended' };
  }
};

export const RealTimeAuctionBadge = ({ auction }) => {
  const [statusInfo, setStatusInfo] = useState(() => getAuctionStatusInfo(auction));

  useEffect(() => {
    setStatusInfo(getAuctionStatusInfo(auction));

    if (!auction) return;
    const startVal = auction.startTime || auction.startDate;
    const endVal = auction.endTime || auction.endDate;
    if (!startVal || !endVal) return;

    const timer = setInterval(() => {
      setStatusInfo(getAuctionStatusInfo(auction));
    }, 1000);

    return () => clearInterval(timer);
  }, [auction]);

  return <span className={`badge ${statusInfo.className}`}>{statusInfo.label}</span>;
};

const AuctionStatusBadge = ({ status }) => {
  const normalized = (status || 'DRAFT').toUpperCase();

  let badgeClass = 'badge-draft';
  let label = normalized;

  switch (normalized) {
    case 'LIVE':
      badgeClass = 'badge-live';
      label = '🟢 LIVE NOW';
      break;
    case 'SCHEDULED':
      badgeClass = 'badge-scheduled';
      label = '🟡 SCHEDULED';
      break;
    case 'ENDED':
      badgeClass = 'badge-ended';
      label = '⚫ ENDED';
      break;
    case 'CANCELLED':
      badgeClass = 'badge-rejected';
      label = '🚫 CANCELLED';
      break;
    case 'DRAFT':
    default:
      badgeClass = 'badge-draft';
      label = '📝 DRAFT';
      break;
  }

  return <span className={`badge ${badgeClass}`}>{label}</span>;
};

export default AuctionStatusBadge;
