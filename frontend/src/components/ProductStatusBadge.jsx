import React from 'react';

/**
 * Standardized light-theme status badge
 * @param {Object} props
 * @param {string} props.status - 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'
 */
const ProductStatusBadge = ({ status }) => {
  const norm = (status || 'DRAFT').toUpperCase();
  switch (norm) {
    case 'APPROVED':
      return (
        <span className="badge badge-approved">
          ● Approved
        </span>
      );
    case 'PENDING_APPROVAL':
    case 'PENDING':
    case 'PENDING_REVIEW':
      return (
        <span className="badge badge-pending">
          ● Pending Review
        </span>
      );
    case 'REJECTED':
    case 'NEEDS_REVISION':
      return (
        <span className="badge badge-rejected">
          ● Rejected
        </span>
      );
    case 'DRAFT':
    default:
      return (
        <span className="badge badge-draft">
          ● Draft
        </span>
      );
  }
};

export default ProductStatusBadge;
