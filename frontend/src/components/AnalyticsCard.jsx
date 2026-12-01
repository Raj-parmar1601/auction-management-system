import React from 'react';

const AnalyticsCard = ({
  title,
  value,
  subtitle,
  icon,
  badge,
  badgeType = 'default',
  trend,
  color = 'primary',
}) => {
  return (
    <div className={`analytics-kpi-card kpi-${color}`}>
      <div className="kpi-header">
        <div className="kpi-title-group">
          <span className="kpi-title">{title}</span>
          {badge && <span className={`badge badge-${badgeType}`}>{badge}</span>}
        </div>
        {icon && <div className="kpi-icon-wrapper">{icon}</div>}
      </div>

      <div className="kpi-value-row">
        <span className="kpi-value">{value}</span>
        {trend && (
          <span className={`kpi-trend ${trend > 0 ? 'trend-up' : 'trend-neutral'}`}>
            {trend > 0 ? `+${trend}` : trend}
          </span>
        )}
      </div>

      {subtitle && <p className="kpi-subtitle">{subtitle}</p>}
    </div>
  );
};

export default AnalyticsCard;
