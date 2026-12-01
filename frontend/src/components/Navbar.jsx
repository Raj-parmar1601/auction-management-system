import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMobileMenuOpen(false);
  };

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        {/* Logo / Brand */}
        <Link to="/" className="navbar-brand" onClick={() => setMobileMenuOpen(false)}>
          <span className="brand-emblem">AT</span>
          <span className="brand-name">
            Auction<span>Trust</span>
          </span>
        </Link>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="mobile-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>
        
        {/* Navigation Links */}
        <nav className={`navbar-links ${mobileMenuOpen ? 'open' : ''}`}>
          {/* Guest or Non-Admin Public Links */}
          {(!user || user.role !== 'ADMIN') && (
            <Link
                to="/products"
                className={`nav-link ${isActive('/products')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                 Marketplace
              </Link>
          )}


        
          {/* Buyer Navigation */}
          {user && user.role === 'BUYER' && (
            <>
              <Link
                to="/auctions"
                className={`nav-link ${isActive('/auctions')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Auctions
              </Link>
              <Link
                to="/buyer/bids"
                className={`nav-link ${isActive('/buyer/bids')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                My Bids
              </Link>
              <Link
                to="/buyer/disputes"
                className={`nav-link ${isActive('/buyer/disputes')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Disputes
              </Link>
              <Link
                to="/buyer/dashboard"
                className={`nav-link ${isActive('/buyer/dashboard')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Dashboard
              </Link>
            </>
          )}

          {/* Seller Navigation */}
          {user && user.role === 'SELLER' && (
            <>
              <Link
                to="/seller/products"
                className={`nav-link ${isActive('/seller/products')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Inventory
              </Link>
              <Link
                to="/seller/auctions"
                className={`nav-link ${isActive('/seller/auctions')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                My Auctions
              </Link>
              <Link
                to="/seller/disputes"
                className={`nav-link ${isActive('/seller/disputes')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Disputes
              </Link>
              <Link
                to="/seller/dashboard"
                className={`nav-link ${isActive('/seller/dashboard')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Dashboard
              </Link>
            </>
          )}

          {/* Admin Navigation */}
          {user && user.role === 'ADMIN' && (
            <>
              <Link
                to="/admin/products"
                className={`nav-link ${isActive('/admin/products')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Product Review
              </Link>
              <Link
                to="/admin/disputes"
                className={`nav-link ${isActive('/admin/disputes')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Disputes
              </Link>
              <Link
                to="/admin/bids"
                className={`nav-link ${isActive('/admin/bids')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Audit Bids
              </Link>
              <Link
                to="/admin/analytics"
                className={`nav-link ${isActive('/admin/analytics')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Analytics
              </Link>
              <Link
                to="/admin/audit-logs"
                className={`nav-link ${isActive('/admin/audit-logs')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Audit Logs
              </Link>
              <Link
                to="/admin/dashboard"
                className={`nav-link ${isActive('/admin/dashboard')}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Governance
              </Link>
            </>
          )}

          {/* Guest Auctions link if not logged in */}
          {!user && (
            <Link
              to="/auctions"
              className={`nav-link ${isActive('/auctions')}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              Auctions
            </Link>
          )}

          {/* User Profile / Auth Actions */}
          {user ? (
            <div className="navbar-user-actions">
              <NotificationBell />

              <Link
                to="/profile"
                className="user-trust-pill"
                onClick={() => setMobileMenuOpen(false)}
                title="View Account & Trust Profile"
              >
                <span className="user-initial">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </span>
                <span className="user-name">{user.name}</span>
                <span className="trust-score-tag">
                  Trust {user.trustScore !== undefined ? user.trustScore : 50}/100
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="navbar-auth-actions">
              <Link
                to="/login"
                className={`btn btn-sm ${location.pathname === '/login' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn btn-primary btn-sm"
                onClick={() => setMobileMenuOpen(false)}
              >
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
