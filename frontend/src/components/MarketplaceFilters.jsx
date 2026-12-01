import React from 'react';
import { MARKETPLACE_CATEGORY_STRUCTURE } from '../constants/categories';

const MarketplaceFilters = ({
  category,
  setCategory,
  subCategory,
  setSubCategory,
  search,
  setSearch,
  onClearAll,
  isMobileOpen,
  onCloseMobile,
}) => {
  return (
    <aside className={`marketplace-filters-sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
      <div className="filters-header">
        <div className="filters-header-title">
          <span className="filters-icon">⚙️</span>
          <h3>Categories & Filters</h3>
        </div>
        <div className="filters-header-actions">
          <button
            type="button"
            className="btn-clear-filters-link"
            onClick={onClearAll}
            title="Reset all filters"
          >
            Clear All
          </button>
          {isMobileOpen && (
            <button
              type="button"
              className="btn-close-mobile-filters"
              onClick={onCloseMobile}
              aria-label="Close filters"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="filters-body">
        {/* Category Selection */}
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="filter-select"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSubCategory('');
            }}
          >
            <option value="All Categories">🌐 All Categories</option>
            {Object.keys(MARKETPLACE_CATEGORY_STRUCTURE).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Subcategory Selection */}
        {category && category !== 'All Categories' && MARKETPLACE_CATEGORY_STRUCTURE[category] && (
          <div className="filter-group">
            <label className="filter-label">Subcategory</label>
            <select
              className="filter-select"
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
            >
              <option value="">All {category} Subcategories</option>
              {MARKETPLACE_CATEGORY_STRUCTURE[category].map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {isMobileOpen && (
        <div className="filters-mobile-footer">
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={onCloseMobile}
          >
            Apply Filters
          </button>
        </div>
      )}
    </aside>
  );
};

export default MarketplaceFilters;
