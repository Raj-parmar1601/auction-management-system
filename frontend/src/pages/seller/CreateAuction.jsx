import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getSellerProducts, createAuction } from '../../services/backendConnection';
import { useAuth } from '../../context/AuthContext';
import { AUCTION_CATEGORIES } from '../../constants/categories';

const CreateAuction = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    productId: '',
    description: '',
    startingPrice: '',
    reservePrice: '',
    minBidIncrement: '100',
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    const fetchApprovedProducts = async () => {
      setLoadingProducts(true);
      const res = await getSellerProducts(token, { status: 'APPROVED' });
      if (res.success && res.products) {
        // Filter products strictly belonging to AUCTION_CATEGORIES
        const allowedProds = res.products.filter((p) =>
          AUCTION_CATEGORIES.includes(p.category)
        );
        setProducts(allowedProds);
      }
      setLoadingProducts(false);
    };

    if (token) fetchApprovedProducts();
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'productId') {
        const selectedProd = products.find((p) => p._id === value);
        if (selectedProd) {
          if (!updated.title) updated.title = `Auction: ${selectedProd.title}`;
          if (!updated.startingPrice) updated.startingPrice = selectedProd.price || '';
          if (!updated.description) updated.description = selectedProd.description || '';
        }
      }
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.productId) {
      setError('Please select an approved product.');
      return;
    }
    if (!formData.title || !formData.startingPrice || !formData.startDate || !formData.endDate) {
      setError('Title, starting price, start date, and end date are required.');
      return;
    }

    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    if (end <= start) {
      setError('End date must be after start date.');
      return;
    }

    setLoading(true);

    try {
      const res = await createAuction(token, {
        title: formData.title.trim(),
        description: formData.description.trim(),
        productId: formData.productId,
        startingPrice: Number(formData.startingPrice),
        reservePrice: formData.reservePrice ? Number(formData.reservePrice) : 0,
        minBidIncrement: Number(formData.minBidIncrement || 100),
        startDate: formData.startDate,
        endDate: formData.endDate,
      });

      const backPath = user?.role === 'BUYER' ? '/buyer/auctions' : '/seller/auctions';
      if (res.success) {
        navigate(backPath);
      } else if (
        res.message &&
        (res.message.includes('expired') || res.message.includes('Invalid') || res.message.includes('token'))
      ) {
        logout();
        navigate('/login', { state: { message: 'Session expired. Please log in again.' } });
      } else {
        setError(res.message || 'Failed to create auction.');
      }
    } catch (err) {
      setError(err.message || 'Error submitting auction creation form.');
    } finally {
      setLoading(false);
    }
  };

  const backPath = user?.role === 'BUYER' ? '/buyer/auctions' : '/seller/auctions';

  return (
    <div className="page-container">
      <div style={{ marginBottom: '16px' }}>
        <Link to={backPath} className="btn btn-secondary btn-sm">
          ← Back to My Auctions
        </Link>
      </div>

      <div className="card" style={{ maxWidth: '700px', margin: '0 auto', padding: '32px' }}>
        <h1 className="page-title" style={{ fontSize: '1.5rem', marginBottom: '8px' }}>
          ➕ Create New Auction
        </h1>
        <p className="page-subtitle" style={{ marginBottom: '24px' }}>
          Select an approved product from your inventory to configure and launch a public auction.
        </p>

        {error && (
          <div className="alert-box alert-error" style={{ marginBottom: '20px' }}>
            <span>⚠️</span>
            <p>{error}</p>
          </div>
        )}

        {loadingProducts ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading approved products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="alert-box alert-warning">
            <span>⚠️</span>
            <p>
              You currently have no APPROVED products available for auction. Submissions must be reviewed and approved by platform administrators before an auction can be launched.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label className="form-label" htmlFor="productId">
                Select Approved Product <span className="text-danger">*</span>
              </label>
              <select
                id="productId"
                name="productId"
                className="form-input"
                value={formData.productId}
                onChange={handleChange}
                required
              >
                <option value="">-- Choose an Approved Product --</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title} (Category: {p.category}) - Listed Price: ₹{p.price?.toLocaleString('en-IN')}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="title">
                Auction Listing Title <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                id="title"
                name="title"
                className="form-input"
                placeholder="e.g. Rare Vintage PS5 Console Limited Edition"
                value={formData.title}
                onChange={handleChange}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="startingPrice">
                  Starting Price (₹) <span className="text-danger">*</span>
                </label>
                <input
                  type="number"
                  id="startingPrice"
                  name="startingPrice"
                  className="form-input"
                  placeholder="e.g. 5000"
                  value={formData.startingPrice}
                  onChange={handleChange}
                  min="0"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reservePrice">
                  Reserve Price (₹)
                </label>
                <input
                  type="number"
                  id="reservePrice"
                  name="reservePrice"
                  className="form-input"
                  placeholder="e.g. 10000 (Optional)"
                  value={formData.reservePrice}
                  onChange={handleChange}
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="minBidIncrement">
                  Min Bid Increment (₹)
                </label>
                <input
                  type="number"
                  id="minBidIncrement"
                  name="minBidIncrement"
                  className="form-input"
                  value={formData.minBidIncrement}
                  onChange={handleChange}
                  min="1"
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="startDate">
                  Start Date & Time <span className="text-danger">*</span>
                </label>
                <input
                  type="datetime-local"
                  id="startDate"
                  name="startDate"
                  className="form-input"
                  value={formData.startDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="endDate">
                  End Date & Time <span className="text-danger">*</span>
                </label>
                <input
                  type="datetime-local"
                  id="endDate"
                  name="endDate"
                  className="form-input"
                  value={formData.endDate}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="description">
                Auction Notes / Description
              </label>
              <textarea
                id="description"
                name="description"
                className="form-input"
                rows="4"
                placeholder="Include details about shipping, condition guarantees, or special instructions..."
                value={formData.description}
                onChange={handleChange}
              ></textarea>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating Auction...' : '🚀 Publish Auction'}
              </button>
              <Link to="/seller/auctions" className="btn btn-secondary">
                Cancel
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default CreateAuction;
