import React, { useState, useEffect } from 'react';

const formatEndDate = (dateStr) => {
  if (!dateStr) return 'Ended';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'Ended';
  return (
    d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }) +
    ', ' +
    d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  );
};

const AuctionCountdown = ({ startDate, endDate, status, onExpire }) => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isEnded: false,
  });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const target =
        status === 'SCHEDULED'
          ? new Date(startDate).getTime()
          : new Date(endDate).getTime();
      const difference = target - now;

      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isEnded: true });
        if (onExpire) onExpire();
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds, isEnded: false });
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, [startDate, endDate, status]);

  const normStatus = (status || '').toUpperCase();

  if (normStatus === 'ENDED' || timeLeft.isEnded) {
    return (
      <div>
        <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span>⏱</span> Auction Ended
        </div>
        <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#334155', marginTop: '2px' }}>
          {formatEndDate(endDate)}
        </div>
      </div>
    );
  }

  const isScheduled = normStatus === 'SCHEDULED';
  const label = isScheduled ? '⏱ Starts in' : '⏱ Ends in';
  const statusColor = isScheduled ? '#D97706' : '#16A34A';

  return (
    <div>
      <div style={{ fontSize: '0.75rem', color: statusColor, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
        {label}
      </div>
      <div style={{ fontSize: '1.125rem', fontWeight: 800, color: '#0F172A', marginTop: '2px', fontFamily: 'monospace, system-ui' }}>
        {timeLeft.days > 0 && <span>{String(timeLeft.days).padStart(2, '0')}d </span>}
        <span>{String(timeLeft.hours).padStart(2, '0')}h </span>
        <span>{String(timeLeft.minutes).padStart(2, '0')}m </span>
        <span>{String(timeLeft.seconds).padStart(2, '0')}s</span>
      </div>
    </div>
  );
};

export default AuctionCountdown;
