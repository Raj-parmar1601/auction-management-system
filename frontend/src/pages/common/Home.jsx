import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApprovedProducts } from '../../services/backendConnection';
import ProductCard from '../../components/ProductCard';
import { MARKETPLACE_CATEGORIES } from '../../constants/categories';

const Home = () => {
  const navigate = useNavigate();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      setLoading(true);
      const prodRes = await getApprovedProducts({ limit: 8 });
      if (prodRes.success && prodRes.products) {
        setFeaturedProducts(prodRes.products);
      }
      setLoading(false);
    };

    fetchHomeData();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <span className="hero-badge">Verified P2P Marketplace</span>
          <h1 className="hero-title">
            The Trust-First Platform for Verified P2P Products
          </h1>
          <p className="hero-subtitle">
            Every seller is evaluated with transparent trust scores. Every item is verified by administrators before going live in the marketplace catalog.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="hero-search-box">
            <input
              type="text"
              placeholder="Search verified products, electronics, vehicles, collectibles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="hero-search-input"
            />
            <button type="submit" className="hero-search-btn">
              Explore Products
            </button>
          </form>

          {/* Department Chips */}
          <div className="category-chips">
            {MARKETPLACE_CATEGORIES.map((cat) => (
              <Link
                key={cat}
                to={`/products?category=${encodeURIComponent(cat)}`}
                className="category-chip"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Verified Marketplace Listings */}
      <section className="section-container">
        <div className="section-header-row">
          <div>
            <h2 className="section-title">Verified Marketplace Catalog</h2>
            <p className="section-subtitle">
              Admin-audited products available for public discovery.
            </p>
          </div>
          <Link to="/products" className="section-link">
            Browse All Products →
          </Link>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading verified items...</p>
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📦</span>
            <p className="empty-title">Catalog is updating</p>
            <p className="empty-text">Check back soon for newly approved listings.</p>
          </div>
        ) : (
          <div className="products-grid">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3-Step Trust Workflow */}
      <section className="process-section">
        <div className="process-container">
          <div className="process-header">
            <h2 className="process-title">How AuctionTrust Protects Buyers & Sellers</h2>
            <p className="process-subtitle">
              Built on transparency, product verification, and seller reputation scoring.
            </p>
          </div>

          <div className="process-grid">
            <div className="process-card">
              <div className="step-number">1</div>
              <h3 className="process-card-title">Strict Product Verification</h3>
              <p className="process-card-text">
                Every listing submitted by a seller is reviewed by platform administrators before entering public marketplace streams.
              </p>
            </div>

            <div className="process-card">
              <div className="step-number">2</div>
              <h3 className="process-card-title">Dynamic Trust Scoring</h3>
              <p className="process-card-text">
                Sellers start at a base score of 50/100. Verified item descriptions, prompt delivery, and buyer reviews increase seller reputation.
              </p>
            </div>

            <div className="process-card">
              <div className="step-number">3</div>
              <h3 className="process-card-title">Verified Community Exchange</h3>
              <p className="process-card-text">
                Engage with high-trust sellers backed by authentic ratings, platform dispute safeguards, and transparent product inspection details.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
