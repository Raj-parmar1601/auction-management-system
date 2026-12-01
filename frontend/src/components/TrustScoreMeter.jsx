import React from 'react';

const TrustScoreMeter = ({ score = 50, showDetails = true, size = 'default' }) => {
  const numericScore = Math.min(Math.max(Number(score) || 0, 0), 100);

  let levelText = 'Standard Trust';
  let levelClass = 'trust-level-standard';
  let fillClass = 'standard';

  if (numericScore >= 80) {
    levelText = 'Excellent Trust';
    levelClass = 'trust-level-excellent';
    fillClass = 'excellent';
  } else if (numericScore >= 50) {
    levelText = 'Good Trust';
    levelClass = 'trust-level-good';
    fillClass = 'good';
  }

  return (
    <div className="trust-meter-card">
      <div className="trust-meter-header">
        <div className="trust-score-display">
          {numericScore} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-secondary)' }}>/ 100</span>
        </div>
        <span className={`trust-level-pill ${levelClass}`}>
          {levelText}
        </span>
      </div>

      <div className="trust-progress-track">
        <div
          className={`trust-progress-fill ${fillClass}`}
          style={{ width: `${numericScore}%` }}
        />
      </div>

      {showDetails && (
        <p className="form-hint" style={{ marginTop: '2px' }}>
          Calculated from verified deals, dispute records, and buyer feedback.
        </p>
      )}
    </div>
  );
};

export default TrustScoreMeter;
