import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  uploadProductImages,
  createProduct,
  submitProductForApproval,
} from '../../services/backendConnection';
import { CATEGORIES, CATEGORY_STRUCTURE } from '../../constants/categories';

const AddProduct = () => {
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

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

    if (selectedFiles.length + files.length > 5) {
      setError('You can upload a maximum of 5 images per product.');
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

    const newFiles = [...selectedFiles, ...files];
    setSelectedFiles(newFiles);

    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setPreviewUrls((prev) => [...prev, ...newPreviews]);
  };

  const handleRemoveImage = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (submitForReview = false) => {
    setError('');

    if (!formData.title.trim() || formData.title.trim().length < 3) {
      setError('Product title must be at least 3 characters.');
      return;
    }

    if (!formData.description.trim() || formData.description.trim().length < 10) {
      setError('Product description must be at least 10 characters.');
      return;
    }

    if (selectedFiles.length === 0) {
      setError('Please upload at least one image of the product.');
      return;
    }

    setLoading(true);

    try {
      // 1. Upload images
      const uploadFormData = new FormData();
      selectedFiles.forEach((file) => {
        uploadFormData.append('images', file);
      });

      const uploadRes = await uploadProductImages(token, uploadFormData);
      if (!uploadRes.success || !uploadRes.images) {
        setError(uploadRes.message || 'Image upload failed. Please try again.');
        setLoading(false);
        return;
      }

      // 2. Create product draft
      const productPayload = {
        ...formData,
        year: formData.year ? Number(formData.year) : undefined,
        images: uploadRes.images,
      };

      const createRes = await createProduct(token, productPayload);
      if (!createRes.success || !createRes.product) {
        setError(createRes.message || 'Failed to save product draft.');
        setLoading(false);
        return;
      }

      // 3. Optional direct submit
      if (submitForReview) {
        const submitRes = await submitProductForApproval(token, createRes.product._id);
        if (!submitRes.success) {
          setError(`Draft saved, but submission failed: ${submitRes.message}`);
          setLoading(false);
          return;
        }
      }

      navigate('/seller/products');
    } catch (err) {
      console.error('Error creating product:', err);
      setError(err.message || 'An unexpected error occurred.');
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">List New Product</h1>
          <p className="page-subtitle">
            Provide detailed specifications and photos before submitting for admin review.
          </p>
        </div>
        <Link to="/seller/products" className="btn btn-secondary btn-sm">
          ← Back to My Listings
        </Link>
      </div>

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
              placeholder="e.g. Sony PlayStation 5 Console (Disc Edition)"
              className="form-input"
              maxLength={150}
              required
            />
            <span className="form-hint">{formData.title.length}/150 characters (Min. 3)</span>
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
              placeholder="Describe product functionality, features, included items, etc."
              className="form-textarea"
              rows={5}
              required
            />
            <span className="form-hint">Min. 10 characters</span>
          </div>
        </div>

        {/* Section 2: Photos */}
        <div className="form-section-card">
          <div className="form-section-header">
            <h2>3. Product Photos (1 to 5 Images)</h2>
            <p>Upload clear, well-lit photos showing your product.</p>
          </div>

          <div className="dropzone-box">
            <input
              type="file"
              id="productImages"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              style={{ display: 'none' }}
              disabled={selectedFiles.length >= 5}
            />
            <label htmlFor="productImages" className="dropzone-label">
              <span className="dropzone-icon">📷</span>
              <span className="dropzone-title">Click to upload photos from your device</span>
              <span className="dropzone-sub">JPG, PNG, or WebP up to 5MB each (Max 5 photos)</span>
            </label>
          </div>

          {previewUrls.length > 0 && (
            <div className="upload-previews-grid">
              {previewUrls.map((url, idx) => (
                <div key={idx} className="upload-preview-item">
                  <img src={url} alt={`Upload preview ${idx + 1}`} className="upload-preview-img" />
                  <button
                    type="button"
                    className="btn-remove-thumb"
                    onClick={() => handleRemoveImage(idx)}
                    title="Remove image"
                  >
                    ✕
                  </button>
                  {idx === 0 && <span className="cover-tag">Main Cover</span>}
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
            onClick={() => handleSave(false)}
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save as Draft'}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleSave(true)}
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Submit for Admin Approval →'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;
