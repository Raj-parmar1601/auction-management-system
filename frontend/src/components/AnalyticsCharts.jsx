import React from 'react';

/**
 * Donut Chart Component using SVG
 */
export const DonutChart = ({ data = [], title, totalLabel = 'Total' }) => {
  const total = data.reduce((sum, item) => sum + (item.value || 0), 0);
  let accumulatedAngle = 0;

  const radius = 65;
  const strokeWidth = 24;
  const center = 90;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="chart-card">
      {title && <h4 className="chart-title">{title}</h4>}
      <div className="donut-chart-container">
        <div className="donut-svg-wrapper">
          <svg viewBox="0 0 180 180" className="donut-svg">
            {total === 0 ? (
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth={strokeWidth}
              />
            ) : (
              data.map((item, idx) => {
                const ratio = item.value / total;
                const strokeDasharray = `${ratio * circumference} ${circumference}`;
                const strokeDashoffset = -accumulatedAngle * circumference;
                accumulatedAngle += ratio;

                return (
                  <circle
                    key={idx}
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={item.color || '#1D4ED8'}
                    strokeWidth={strokeWidth}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="donut-segment"
                  />
                );
              })
            )}
          </svg>
          <div className="donut-center-text">
            <span className="donut-center-val">{total}</span>
            <span className="donut-center-label">{totalLabel}</span>
          </div>
        </div>

        <div className="chart-legend">
          {data.map((item, idx) => {
            const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
            return (
              <div key={idx} className="legend-item">
                <span
                  className="legend-bullet"
                  style={{ backgroundColor: item.color || '#1D4ED8' }}
                />
                <span className="legend-label">{item.label}</span>
                <span className="legend-value">{item.value}</span>
                <span className="legend-pct">({pct}%)</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Horizontal Bar Chart Component
 */
export const HorizontalBarChart = ({ data = [], title }) => {
  const maxVal = Math.max(...data.map((d) => d.value || 0), 1);

  return (
    <div className="chart-card">
      {title && <h4 className="chart-title">{title}</h4>}
      <div className="bar-chart-list">
        {data.map((item, idx) => {
          const pct = Math.min(100, Math.max(0, (item.value / maxVal) * 100));
          return (
            <div key={idx} className="bar-chart-row">
              <div className="bar-row-info">
                <span className="bar-label">{item.label}</span>
                <span className="bar-val">
                  <strong>{item.value}</strong>
                  {item.extra && <span className="bar-extra"> ({item.extra})</span>}
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: item.color || '#1D4ED8',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Trust Score Distribution Histogram
 */
export const TrustHistogram = ({ distribution = {}, averageScore = 50, title }) => {
  const tiers = [
    { label: '0–20', key: 'tier1', count: distribution.tier1 || 0, desc: 'Critical / Restricted', color: '#EF4444' },
    { label: '21–40', key: 'tier2', count: distribution.tier2 || 0, desc: 'Low Trust', color: '#F97316' },
    { label: '41–60', key: 'tier3', count: distribution.tier3 || 0, desc: 'Standard Baseline', color: '#EAB308' },
    { label: '61–80', key: 'tier4', count: distribution.tier4 || 0, desc: 'High Trust', color: '#3B82F6' },
    { label: '81–100', key: 'tier5', count: distribution.tier5 || 0, desc: 'Elite Reputation', color: '#10B981' },
  ];

  const maxCount = Math.max(...tiers.map((t) => t.count), 1);

  return (
    <div className="chart-card">
      <div className="chart-header-row">
        <div>
          {title && <h4 className="chart-title">{title}</h4>}
          <p className="chart-subtitle">Distribution of all active community trust scores</p>
        </div>
        <div className="avg-trust-badge">
          <span className="avg-trust-label">Platform Avg</span>
          <span className="avg-trust-val">{averageScore}/100</span>
        </div>
      </div>

      <div className="histogram-grid">
        {tiers.map((t, idx) => {
          const heightPct = Math.max(8, (t.count / maxCount) * 100);
          return (
            <div key={idx} className="histogram-col">
              <div className="histogram-bar-wrapper">
                <span className="histogram-count-tag">{t.count}</span>
                <div
                  className="histogram-bar"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: t.color,
                  }}
                />
              </div>
              <span className="histogram-tier-label">{t.label}</span>
              <span className="histogram-desc">{t.desc}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
