import React, { useState, useEffect } from 'react';
import { getPublicAuctions } from '../../services/backendConnection';
import AuctionCard from '../../components/AuctionCard';

const Auctions = () => {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchAuctions = async () => {
    setLoading(true);
    const res = await getPublicAuctions({
      status: statusFilter === 'ALL' ? '' : statusFilter,
      search: search.trim(),
      sortBy,
      page,
      limit: 9,
    });

    if (res.success) {
      setAuctions(res.auctions || []);
      if (res.pagination) {
        setTotalPages(res.pagination.pages || 1);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAuctions();
  }, [statusFilter, sortBy, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchAuctions();
  };

  return (
    <div className="page-container">
      <div className="dashboard-header-card" style={{ marginBottom: '24px' }}>
        <div>
          <h1 className="page-title">🏆 Verified Auctions</h1>
          <p className="page-subtitle">
            Browse and bid on authenticated items from verified sellers in real-time.
          </p>
        </div>
      </div>

      {/* Top Search & Status Bar */}
      <div className="card" style={{ padding: '16px', marginBottom: '24px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Search auctions by title or keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: '220px' }}
          />
          <button type="submit" className="btn btn-primary btn-sm">Search</button>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginLeft: 'auto' }}>
            <span style={{ fontSize: '0.875rem', color: '#64748B', fontWeight: 500 }}>Status:</span>
            {['ALL', 'LIVE', 'SCHEDULED', 'ENDED'].map((st) => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => { setStatusFilter(st); setPage(1); }}
              >
                {st === 'LIVE' ? '🔴 LIVE' : st === 'SCHEDULED' ? '⏰ SCHEDULED' : st === 'ENDED' ? '🏁 ENDED' : 'ALL'}
              </button>
            ))}
          </div>
        </form>
      </div>

      {/* Auctions Main Grid Content (Full Width) */}
      <main className="marketplace-content" style={{ width: '100%' }}>
        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading auctions...</p>
          </div>
        ) : auctions.length === 0 ? (
          <div className="card" style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
            <h3>No auctions found</h3>
            <p style={{ marginTop: '8px' }}>Try adjusting your search query or status filter.</p>
          </div>
        ) : (
          <>
            <div className="product-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', padding: '8px 4px 16px 4px' }}>
              {auctions.map((auction) => (
                <AuctionCard key={auction._id} auction={auction} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '32px' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  ← Previous
                </button>
                <span style={{ padding: '6px 12px', fontSize: '0.875rem', fontWeight: 600, color: '#475569' }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Auctions;
