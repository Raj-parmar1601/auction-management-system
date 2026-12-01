import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  getProductById,
  updateProduct,
  uploadProductImages,
  submitProductForApproval,
  getFullImageUrl,
} from '../../services/backendConnection';
import ProductStatusBadge from '../../components/ProductStatusBadge';
import { CATEGORIES, CATEGORY_STRUCTURE } from '../../constants/categories';

const EditProduct = () => {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Electronics',
    subCategory: '',
    condition: 'GOOD',
    brand: '',
    model: '',
    year: '',
    location: '',
  });

  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [newPreviewUrls, setNewPreviewUrls] = useState([]);
  const [currentStatus, setCurrentStatus] = useState('DRAFT');
  const [rejectionReason, setRejectionReason] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      const res = await getProductById(id, token);
      if (res.success && res.product) {
        const p = res.product;
        setFormData({
          title: p.title || '',
          description: p.description || '',
          category: p.category || 'Electronics',
          subCategory: p.subCategory || '',
          condition: p.condition || 'GOOD',
          brand: p.brand || '',
          model: p.model || '',
          year: p.year ? String(p.year) : '',
          location: p.location || '',
        });
        setExistingImages(p.images || []);
        setCurrentStatus(p.status || 'DRAFT');
        setRejectionReason(p.rejectionReason || '');
      } else {
        setError(res.message || 'Failed to load product details');
      }
      setLoading(false);
    };

    if (id && token) {
      fetchProduct();
    }
  }, [id, token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'category' ? { subCategory: '' } : {}),
    }));
    if (error) setError('');
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const totalImages = existingImages.length + newFiles.length + files.length;
    if (totalImages > 5) {
      setError('A maximum of 5 images is allowed per product.');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    for (const file of files) {
      if (!validTypes.includes(file.type)) {
        setError('Only JPG, PNG, and WebP images are allowed.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`File ${file.name} is too large. Maximum size is 5 MB.`);
        return;
      }
    }

    setNewFiles((prev) => [...prev, ...files]);
    const previews = files.map((file) => URL.createObjectURL(file));
    setNewPreviewUrls((prev) => [...prev, ...previews]);
  };

  const handleRemoveExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveNewFile = (index) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setNewPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdate = async (submitForReview = false) => {
    setError('');

    if (!formData.title.trim() || formData.title.trim().length < 3) {
      setError('Product title must be at least 3 characters.');
      return;
    }

    if (!formData.description.trim() || formData.description.trim().length < 10) {
      setError('Product description must be at least 10 characters.');
      return;
    }

    const totalImages = existingImages.length + newFiles.length;
    if (totalImages === 0) {
      setError('At least one product image is required.');
      return;
    }

    setSaving(true);

    try {
      let finalImages = [...existingImages];

      if (newFiles.length > 0) {
        const uploadFormData = new FormData();
        newFiles.forEach((f) => uploadFormData.append('images', f));

        const uploadRes = await uploadProductImages(token, uploadFormData);
        if (!uploadRes.success || !uploadRes.images) {
          setError(uploadRes.message || 'Image upload failed.');
          setSaving(false);
          return;
        }
        finalImages = [...finalImages, ...uploadRes.images];
      }

      const updatePayload = {
        ...formData,
        year: formData.year ? Number(formData.year) : undefined,
        images: finalImages,
      };

      const updateRes = await updateProduct(token, id, updatePayload);
      if (!updateRes.success || !updateRes.product) {
        setError(updateRes.message || 'Failed to update product.');
        setSaving(false);
        return;
      }

      if (submitForReview) {
        const submitRes = await submitProductForApproval(token, id);
        if (!submitRes.success) {
          setError(`Updated, but submission failed: ${submitRes.message}`);
          setSaving(false);
          return;
        }
      }

      navigate('/seller/products');
    } catch (err) {
      console.error('Update product error:', err);
      setError(err.message || 'An error occurred during update.');
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading listing details...</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Edit Listing</h1>
          <p className="page-subtitle">Update item specifications, photos, and review status.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ProductStatusBadge status={currentStatus} />
          <Link to="/seller/products" className="btn btn-secondary btn-sm">
            ← Back to Listings
          </Link>
        </div>
      </div>

      {/* Rejection Notice Banner */}
      {currentStatus === 'REJECTED' && (
        <div className="alert-box alert-error">
          <span>❌</span>
          <div>
            <strong>Product Revision Requested by Admin:</strong>
            <p style={{ marginTop: '2px' }}>{rejectionReason || 'Please modify product details and resubmit for approval.'}</p>
          </div>
        </div>
      )}

      {/* Approved Status Warning */}
      {currentStatus === 'APPROVED' && (
        <div className="alert-box alert-warning">
          <span>⚠️</span>
          <div>
            <strong>Notice:</strong> Modifying an approved product will return its status to{' '}
            <strong>Pending Review</strong> for admin re-verification.
          </div>
        </div>
      )}

      {error && (
        <div className="alert-box alert-error">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={(e) => e.preventDefault()} className="form-layout">
        {/* Section 1: Overview */}
        <div className="form-section-card">
          <div className="form-section-header">
            <h2>1. Item Overview</h2>
            <p>Title, classification, and detailed description.</p>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="title">
              Product Title <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="form-input"
              maxLength={150}
              required
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="category">
                Category <span className="text-danger">*</span>
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="form-select"
                required
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="subCategory">
                Sub-Category (Optional)
              </label>
              <select
                id="subCategory"
                name="subCategory"
                value={formData.subCategory}
                onChange={handleChange}
                disabled={!formData.category}
                className="form-select"
              >
                <option value="">
                  {!formData.category ? 'Select Category First' : '-- Select Sub-Category --'}
                </option>
                {formData.subCategory &&
                  formData.category &&
                  CATEGORY_STRUCTURE[formData.category] &&
                  !CATEGORY_STRUCTURE[formData.category].includes(formData.subCategory) && (
                    <option value={formData.subCategory}>
                      {formData.subCategory} (Current)
                    </option>
                  )}
                {formData.category &&
                  CATEGORY_STRUCTURE[formData.category] &&
                  CATEGORY_STRUCTURE[formData.category].map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">
              Detailed Description <span className="text-danger">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="form-textarea"
              rows={5}
              required
            />
          </div>
        </div>

        {/* Section 2: Photos */}
        <div className="form-section-card">
          <div className="form-section-header">
            <h2>3. Product Photos</h2>
            <p>Active photos and upload additions (Up to 5 total).</p>
          </div>

          {/* Existing Saved Photos */}
          {existingImages.length > 0 && (
            <div>
              <span className="form-label" style={{ display: 'block', marginBottom: '8px' }}>
                Saved Photos:
              </span>
              <div className="upload-previews-grid">
                {existingImages.map((imgPath, idx) => (
                  <div key={idx} className="upload-preview-item">
                    <img
                      src={getFullImageUrl(imgPath)}
                      alt={`Saved ${idx + 1}`}
                      className="upload-preview-img"
                    />
                    <button
                      type="button"
                      className="btn-remove-thumb"
                      onClick={() => handleRemoveExistingImage(idx)}
                      title="Remove image"
                    >
                      ✕
                    </button>
                    {idx === 0 && <span className="cover-tag">Cover</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload New Files */}
          {existingImages.length + newFiles.length < 5 && (
            <div className="dropzone-box" style={{ marginTop: '16px' }}>
              <input
                type="file"
                id="editProductImages"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <label htmlFor="editProductImages" className="dropzone-label">
                <span className="dropzone-icon">📷</span>
                <span className="dropzone-title">Upload additional photos</span>
                <span className="dropzone-sub">Max {5 - existingImages.length - newFiles.length} more (5MB each)</span>
              </label>
            </div>
          )}

          {/* New Previews */}
          {newPreviewUrls.length > 0 && (
            <div className="upload-previews-grid" style={{ marginTop: '12px' }}>
              {newPreviewUrls.map((url, idx) => (
                <div key={idx} className="upload-preview-item">
                  <img src={url} alt={`New preview ${idx + 1}`} className="upload-preview-img" />
                  <button
                    type="button"
                    className="btn-remove-thumb"
                    onClick={() => handleRemoveNewFile(idx)}
                    title="Remove image"
                  >
                    ✕
                  </button>
                  <span className="cover-tag" style={{ backgroundColor: 'var(--success)' }}>New</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => handleUpdate(false)}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>

          {(currentStatus === 'DRAFT' || currentStatus === 'REJECTED') && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleUpdate(true)}
              disabled={saving}
            >
              {saving ? 'Submitting...' : 'Save & Submit for Approval →'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default EditProduct;
