import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protected Route wrapper enforcing authentication and role-based permissions
 * @param {Object} props
 * @param {React.ReactNode} props.children
 * @param {string[]} [props.allowedRoles] - List of permitted roles (e.g. ['ADMIN'])
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Verifying authentication...</p>
      </div>
    );
  }

  // If not authenticated, redirect to /login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If specific roles are required and user does not have permission
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // Redirect to the user's appropriate dashboard
    let targetDashboard = '/buyer/dashboard';
    if (user.role === 'ADMIN') {
      targetDashboard = '/admin/dashboard';
    } else if (user.role === 'SELLER') {
      targetDashboard = '/seller/dashboard';
    }
    return <Navigate to={targetDashboard} replace />;
  }

  return children;
};

export default ProtectedRoute;
