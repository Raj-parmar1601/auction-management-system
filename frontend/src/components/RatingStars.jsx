import React from 'react';

/**
 * Reusable RatingStars Component
 * @param {Object} props
 * @param {number} props.rating - Rating value (0 to 5)
 * @param {number} props.max - Max stars (default 5)
 * @param {boolean} props.interactive - If true, permits user clicks/hover
 * @param {Function} props.onChange - Callback when user clicks a star
 * @param {string} props.size - 'sm' | 'md' | 'lg'
 */
const RatingStars = ({ rating = 0, max = 5, interactive = false, onChange, size = 'md' }) => {
  const starSizes = {
    sm: '0.875rem',
    md: '1.125rem',
    lg: '1.5rem',
  };

  const currentSize = starSizes[size] || starSizes.md;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
      {[...Array(max)].map((_, i) => {
        const starNumber = i + 1;
        const isFilled = starNumber <= Math.round(rating);

        return (
          <span
            key={i}
            onClick={() => interactive && onChange && onChange(starNumber)}
            style={{
              fontSize: currentSize,
              color: isFilled ? '#EAB308' : '#CBD5E1',
              cursor: interactive ? 'pointer' : 'default',
              userSelect: 'none',
              transition: 'transform 0.1s ease',
            }}
            title={`${starNumber} Star${starNumber > 1 ? 's' : ''}`}
          >
            ★
          </span>
        );
      })}
      {!interactive && rating > 0 && (
        <span
          style={{
            marginLeft: '6px',
            fontSize: size === 'sm' ? '0.75rem' : '0.875rem',
            fontWeight: 700,
            color: 'var(--text)',
          }}
        >
          {Number(rating).toFixed(1)}
        </span>
      )}
    </div>
  );
};

export default RatingStars;
