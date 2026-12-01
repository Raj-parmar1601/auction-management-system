import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { getApprovedProducts } from '../../services/backendConnection';
import ProductCard from '../../components/ProductCard';

const BrowseProducts = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'All Categories';
  const initialSubCategory = searchParams.get('subCategory') || '';

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [subCategory, setSubCategory] = useState(initialSubCategory);

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProducts = async (
    currentPage = 1,
    searchVal = search,
    catVal = category,
    subCatVal = subCategory
  ) => {
    setLoading(true);
    setError('');

    const res = await getApprovedProducts({
      search: searchVal,
      category: catVal === 'All Categories' ? '' : catVal,
      subCategory: subCatVal,
      page: currentPage,
      limit: 12,
    });

    if (res.success) {
      setProducts(res.products || []);
      setPagination(res.pagination || { page: 1, limit: 12, total: 0, pages: 1 });
    } else {
      setError(res.message || 'Failed to load marketplace products');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts(1, search, category, subCategory);
  }, [category, subCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProducts(1, search, category, subCategory);
  };

  const handleClearFilters = () => {
    setSearch('');
    setCategory('All Categories');
    setSubCategory('');
    setPage(1);
    fetchProducts(1, '', 'All Categories', '');
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    fetchProducts(newPage, search, category, subCategory);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = Boolean(
    search || (category && category !== 'All Categories') || subCategory
  );

  return (
    <div className="page-container">
      {/* 1. Marketplace Hero Banner */}
      <section className="marketplace-hero">
        {/* Hero Left Content */}
        <div className="marketplace-hero-left">
          <div className="marketplace-hero-badge">
            <span>🛡️</span> TRUSTED AUCTION MARKETPLACE
          </div>
          <h1 className="marketplace-hero-title">
            Discover. Bid. <span>Own.</span>
          </h1>
          <p className="marketplace-hero-subtitle">
            Explore verified products, participate in trusted auctions, and discover premium items from authenticated sellers across our marketplace.
          </p>
          <div className="marketplace-hero-actions">
            <Link to="/auctions" className="btn btn-primary" style={{ padding: '12px 24px', fontSize: '0.9375rem', fontWeight: 700 }}>
              Explore Auctions →
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                const el = document.querySelector('.marketplace-layout');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              style={{ padding: '12px 24px', fontSize: '0.9375rem', fontWeight: 600 }}
            >
              Browse Products
            </button>
          </div>
          <div className="marketplace-hero-trust-row">
            <span>Verified Sellers</span> • <span>Secure Bidding</span> • <span>Trusted Transactions</span>
          </div>
        </div>

        {/* Hero Right Visual Composition */}
        <div className="marketplace-hero-right">
          <div className="hero-visual-card">
            {/* Visual Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>FEATURED LISTINGS</span>
              <span className="badge badge-live" style={{ fontSize: '0.75rem' }}>🟢 LIVE AUCTION</span>
            </div>

            {/* Product Composition Graphics / Grid */}
            <div style={{ height: '180px', borderRadius: '12px', background: 'linear-gradient(135deg, #F1F5F9 0%, #E2E8F0 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '12px', width: '100%', height: '100%' }}>
                <div style={{ background: '#FFFFFF', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
                  <span style={{ fontSize: '2rem' }}>💻</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1E293B', marginTop: '4px' }}>Electronics</span>
                </div>
                <div style={{ background: '#FFFFFF', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
                  <span style={{ fontSize: '2rem' }}>📷</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1E293B', marginTop: '4px' }}>Cameras</span>
                </div>
                <div style={{ background: '#FFFFFF', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
                  <span style={{ fontSize: '2rem' }}>⌚</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1E293B', marginTop: '4px' }}>Watches</span>
                </div>
                <div style={{ background: '#FFFFFF', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
                  <span style={{ fontSize: '2rem' }}>🏎️</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1E293B', marginTop: '4px' }}>Vehicles</span>
                </div>
              </div>
            </div>

            {/* Visual Footer info */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>TOP ACTIVE BID</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 800, color: '#0F172A' }}>₹ 45,000</div>
              </div>
              <span style={{ background: '#EFF6FF', color: '#1D4ED8', padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                Verified Exchange
              </span>
            </div>

            {/* Floating Trust Cards */}
            <div className="hero-floating-card hero-floating-card-1">
              <span>✓</span> Verified Seller
            </div>
            <div className="hero-floating-card hero-floating-card-2">
              <span>🛡️</span> Trust Score 98/100
            </div>
            <div className="hero-floating-card hero-floating-card-3">
              <span>🔒</span> Escrow Secured
            </div>
          </div>
        </div>
      </section>

      {/* 2. Quick Trust Statistics Strip */}
      <div className="marketplace-stats-strip">
        <div className="marketplace-stat-item">
          <div className="marketplace-stat-icon">✓</div>
          <div className="marketplace-stat-info">
            <strong>Verified Products</strong>
            <span>Inspected listings</span>
          </div>
        </div>
        <div className="marketplace-stat-item">
          <div className="marketplace-stat-icon">🛡️</div>
          <div className="marketplace-stat-info">
            <strong>Trusted Sellers</strong>
            <span>Transparent scoring</span>
          </div>
        </div>
        <div className="marketplace-stat-item">
          <div className="marketplace-stat-icon">⚡</div>
          <div className="marketplace-stat-info">
            <strong>Live Auctions</strong>
            <span>Real-time bidding</span>
          </div>
        </div>
        <div className="marketplace-stat-item">
          <div className="marketplace-stat-icon">🔒</div>
          <div className="marketplace-stat-info">
            <strong>Secure Transactions</strong>
            <span>Protected payments</span>
          </div>
        </div>
      </div>

      {/* Page Header */}
      <div className="page-header-row" style={{ alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Marketplace Catalog</h1>
          <p className="page-subtitle">
            Explore verified, seller-listed items inspected and approved for community exchange.
          </p>
        </div>
        {!loading && (
          <div className="catalog-count-badge">
            <strong>{pagination.total}</strong> {pagination.total === 1 ? 'item' : 'items'} available
          </div>
        )}
      </div>

      {/* Marketplace Layout */}
      <div className="marketplace-layout">
        {/* Catalog Main Area */}
        <main className="catalog-main">
          {/* Top Control Bar */}
          <div className="catalog-header-bar">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="search-bar-inline">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search title, brand, model..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Search
              </button>
            </form>

            <div className="catalog-header-actions">
              <span className="text-secondary" style={{ fontSize: '0.875rem' }}>
                Showing <strong>{products.length}</strong> of <strong>{pagination.total}</strong> items
              </span>
            </div>
          </div>

          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="active-filters-row">
              <span className="active-filters-label">Active Filters:</span>
              {category && category !== 'All Categories' && (
                <span className="active-filter-tag">
                  Category: {category}
                  <button type="button" onClick={() => { setCategory('All Categories'); setSubCategory(''); }}>✕</button>
                </span>
              )}
              {subCategory && (
                <span className="active-filter-tag">
                  Subcategory: {subCategory}
                  <button type="button" onClick={() => setSubCategory('')}>✕</button>
                </span>
              )}
              {search && (
                <span className="active-filter-tag">
                  Keyword: "{search}"
                  <button type="button" onClick={() => setSearch('')}>✕</button>
                </span>
              )}
              <button
                type="button"
                onClick={handleClearFilters}
                className="btn-clear-all"
              >
                Clear all
              </button>
            </div>
          )}

          {error && (
            <div className="alert-box alert-error" style={{ marginBottom: '16px' }}>
              <span>⚠️</span>
              <p>{error}</p>
            </div>
          )}

          {/* Loading, Empty, or Product Grid */}
          {loading ? (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>Loading verified marketplace listings...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">🔍</span>
              <h3 className="empty-title">No products found</h3>
              <p className="empty-text">
                {hasActiveFilters
                  ? 'No approved items matched your current filter criteria. Try resetting filters or broadening keywords.'
                  : 'There are currently no approved products listed in the marketplace.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="btn btn-secondary"
                  style={{ marginTop: '16px' }}
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="products-grid">
                {products.map((item) => (
                  <ProductCard key={item._id} product={item} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="pagination-bar" style={{ marginTop: '24px', borderRadius: 'var(--radius-lg)' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page <= 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                  >
                    ← Previous
                  </button>
                  <span className="pagination-indicator">
                    Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong> ({pagination.total} total)
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => handlePageChange(pagination.page + 1)}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default BrowseProducts;

