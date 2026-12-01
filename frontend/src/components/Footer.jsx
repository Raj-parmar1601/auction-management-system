import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-grid">
          {/* Brand Column */}
          <div className="footer-brand-col">
            <Link to="/" className="footer-brand">
              <span className="brand-emblem">AT</span>
              <span className="brand-name">
                Auction<span>Trust</span>
              </span>
            </Link>
            <span className="footer-brand-tagline">Verified P2P Marketplace</span>
            <p className="footer-brand-desc">
              A trusted online marketplace connecting verified sellers and buyers through transparent product verification and reputation-based trust.
            </p>
          </div>

          {/* Column 1: Marketplace */}
          <div className="footer-col">
            <h4 className="footer-col-title">Marketplace</h4>
            <ul className="footer-links">
              <li><Link to="/products">Browse Products</Link></li>
              <li><Link to="/products">Categories</Link></li>
              <li><Link to="/register">Become a Seller</Link></li>
            </ul>
          </div>

          {/* Column 2: Platform Services */}
          <div className="footer-col">
            <h4 className="footer-col-title">Platform Services</h4>
            <ul className="footer-links">
              <li><a href="#product-verification">Product Verification</a></li>
              <li><a href="#seller-verification">Seller Verification</a></li>
              <li><a href="#trust-score">Trust Score</a></li>
              <li><a href="#customer-support">Customer Support</a></li>
            </ul>
          </div>

          {/* Column 3: Trust & Safety */}
          <div className="footer-col">
            <h4 className="footer-col-title">Trust & Safety</h4>
            <ul className="footer-links">
              <li><a href="#verified-sellers">Verified Sellers</a></li>
              <li><a href="#trust-reputation">Trust & Reputation</a></li>
              <li><a href="#dispute-resolution">Dispute Resolution</a></li>
            </ul>
          </div>

          {/* Column 4: Legal */}
          <div className="footer-col">
            <h4 className="footer-col-title">Legal</h4>
            <ul className="footer-links">
              <li><a href="#terms">Terms</a></li>
              <li><a href="#privacy">Privacy</a></li>
              <li><a href="#help-center">Help Center</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <p>© 2026 AuctionTrust Platform — Verified P2P Marketplace</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
