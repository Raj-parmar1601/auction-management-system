import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { registerUser } from '../../services/backendConnection';

const Register = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'BUYER',
    phone: '',
    city: '',
    state: '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateField = (name, value) => {
    let err = '';
    if (name === 'name') {
      if (!value.trim()) err = 'Full name is required.';
      else if (value.trim().length < 2) err = 'Name must be at least 2 characters.';
    } else if (name === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value.trim()) err = 'Email address is required.';
      else if (!emailRegex.test(value.trim())) err = 'Please enter a valid email address.';
    } else if (name === 'password') {
      if (!value) err = 'Password is required.';
      else if (value.length < 6) err = 'Password must be at least 6 characters.';
    } else if (name === 'phone') {
      if (!value || !value.trim()) {
        err = 'Phone number is required.';
      } else {
        let digits = value.trim().replace(/\D/g, '');
        if (digits.length === 12 && digits.startsWith('91')) {
          digits = digits.slice(2);
        } else if (digits.length === 11 && digits.startsWith('0')) {
          digits = digits.slice(1);
        }
        if (digits.length !== 10) {
          err = 'Phone number must be a valid 10-digit number.';
        }
      }
    } else if (name === 'city') {
      if (!value || !value.trim()) {
        err = 'City is required.';
      }
    } else if (name === 'state') {
      if (!value || !value.trim()) {
        err = 'State is required.';
      }
    }
    return err;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      const fieldErr = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: fieldErr }));
    }

    if (serverError) setServerError('');
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const fieldErr = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: fieldErr }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const newErrors = {
      name: validateField('name', formData.name),
      email: validateField('email', formData.email),
      password: validateField('password', formData.password),
      phone: validateField('phone', formData.phone),
      city: validateField('city', formData.city),
      state: validateField('state', formData.state),
    };

    setErrors(newErrors);

    if (
      newErrors.name ||
      newErrors.email ||
      newErrors.password ||
      newErrors.phone ||
      newErrors.city ||
      newErrors.state
    ) {
      return;
    }

    if (formData.role === 'ADMIN') {
      setServerError('Admin accounts cannot be registered publicly.');
      return;
    }

    setLoading(true);

    try {
      const result = await registerUser({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: formData.role,
        phone: formData.phone.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        address: `${formData.city.trim()}, ${formData.state.trim()}`,
      });

      if (result.success && result.token && result.user) {
        login(result.user, result.token);

        if (result.user.role === 'SELLER') {
          navigate('/seller/dashboard');
        } else {
          navigate('/buyer/dashboard');
        }
      } else {
        setServerError(result.message || 'Registration failed. Please try again.');
      }
    } catch (err) {
      console.error('Registration error:', err);
      setServerError(err.message || 'An unexpected error occurred during registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Header without duplicate logo */}
        <div className="auth-header">
          <h1 className="auth-title">Create an Account</h1>
          <p className="auth-subtitle">
            Join Verified P2P Marketplace to discover approved products or list items with transparent seller trust scores.
          </p>
        </div>

        {serverError && (
          <div className="alert-box alert-error" style={{ marginBottom: '20px' }}>
            <span>⚠️</span>
            <p>{serverError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          {/* Full Name */}
          <div className="form-group">
            <label className="form-label" htmlFor="name">
              Full Name <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="e.g. Rahul Patel"
              className={`form-input ${errors.name ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
              autoFocus
            />
            {errors.name && (
              <span id="name-error" className="field-error-text">
                {errors.name}
              </span>
            )}
          </div>

          {/* Email Address */}
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email Address <span className="text-danger">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="name@example.com"
              className={`form-input ${errors.email ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
            {errors.email && (
              <span id="email-error" className="field-error-text">
                {errors.email}
              </span>
            )}
          </div>

          {/* Password with Show/Hide Toggle */}
          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password <span className="text-danger">*</span>
            </label>
            <div className="password-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Minimum 6 characters"
                className={`form-input ${errors.password ? 'input-error' : ''}`}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '🙈 Hide' : '👁️ Show'}
              </button>
            </div>
            {errors.password && (
              <span id="password-error" className="field-error-text">
                {errors.password}
              </span>
            )}
          </div>

          {/* Account Purpose / Role Selector */}
          <div className="form-group">
            <label className="form-label" htmlFor="role">
              Account Purpose <span className="text-danger">*</span>
            </label>
            <div className="role-selector-grid">
              <button
                type="button"
                className={`role-option-card ${formData.role === 'BUYER' ? 'selected' : ''}`}
                onClick={() => setFormData((prev) => ({ ...prev, role: 'BUYER' }))}
              >
                <div className="role-option-title">Buyer</div>
                <div className="role-option-desc">Explore listings & place bids</div>
              </button>
              <button
                type="button"
                className={`role-option-card ${formData.role === 'SELLER' ? 'selected' : ''}`}
                onClick={() => setFormData((prev) => ({ ...prev, role: 'SELLER' }))}
              >
                <div className="role-option-title">Seller</div>
                <div className="role-option-desc">List verified products & host auctions</div>
              </button>
            </div>
          </div>

          {/* Phone Number */}
          <div className="form-group">
            <label className="form-label" htmlFor="phone">
              Phone Number <span className="text-danger">*</span>
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="+91 98765 43210"
              className={`form-input ${errors.phone ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'phone-error' : undefined}
            />
            {errors.phone && (
              <span id="phone-error" className="field-error-text">
                {errors.phone}
              </span>
            )}
          </div>

          {/* City and State */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="city">
                City <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Mumbai"
                className={`form-input ${errors.city ? 'input-error' : ''}`}
                aria-invalid={Boolean(errors.city)}
                aria-describedby={errors.city ? 'city-error' : undefined}
              />
              {errors.city && (
                <span id="city-error" className="field-error-text">
                  {errors.city}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="state">
                State <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                id="state"
                name="state"
                value={formData.state}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Maharashtra"
                className={`form-input ${errors.state ? 'input-error' : ''}`}
                aria-invalid={Boolean(errors.state)}
                aria-describedby={errors.state ? 'state-error' : undefined}
              />
              {errors.state && (
                <span id="state-error" className="field-error-text">
                  {errors.state}
                </span>
              )}
            </div>
          </div>

          {/* Trust Score Baseline Info Callout */}
          <div className="trust-info-callout">
            <span className="trust-info-icon">ℹ️</span>
            <div>
              <div className="trust-info-title">Starting Trust Score</div>
              <div className="trust-info-text">
                Your account initializes with a baseline Trust Score of <strong>50/100</strong>. Successful deals and positive counterparty reviews will improve your reputation over time.
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Complete Registration →'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="auth-footer-link">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
