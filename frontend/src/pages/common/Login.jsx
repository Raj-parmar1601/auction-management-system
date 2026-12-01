

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateField = (name, value) => {
    let err = '';
    if (name === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value.trim()) err = 'Email address is required.';
      else if (!emailRegex.test(value.trim())) err = 'Please enter a valid email address.';
    } else if (name === 'password') {
      if (!value) err = 'Password is required.';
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
      email: validateField('email', formData.email),
      password: validateField('password', formData.password),
    };

    setErrors(newErrors);

    if (newErrors.email || newErrors.password) {
      return;
    }

    setLoading(true);

    try {
      const result = await login(formData.email.trim().toLowerCase(), formData.password);

      if (result.success && result.user) {
        if (result.user.role === 'ADMIN') {
          navigate('/admin/dashboard');
        } else if (result.user.role === 'SELLER') {
          navigate('/seller/dashboard');
        } else {
          navigate('/buyer/dashboard');
        }
      } else {
        setServerError(result.message || 'Invalid email or password.');
      }
    } catch (err) {
      console.error('Login error:', err);
      setServerError(err.message || 'An unexpected error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  const fillAdminCredentials = () => {
    setFormData({
      email: 'admin@auction.com',
      password: 'Admin@12345',
    });
    setErrors({});
    setServerError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-login">
        {/* Header without duplicate logo */}
        <div className="auth-header">
          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">
            Sign in to your Verified P2P Marketplace account to browse products, manage inventory, and inspect reputation.
          </p>
        </div>

        {/* Admin Quick Credentials Assistant */}
        <div
          style={{
            background: 'rgba(238, 242, 255, 0.85)',
            border: '1px solid #c7d2fe',
            borderRadius: '10px',
            padding: '10px 14px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '0.85rem',
            color: '#3730a3',
          }}
        >
          <div>
            <strong>🛡️ Admin Portal:</strong> <code>admin@auction.com</code> / <code>Admin@12345</code>
          </div>
          <button
            type="button"
            onClick={fillAdminCredentials}
            className="btn btn-secondary btn-sm"
            style={{ padding: '4px 10px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
          >
            Auto-fill Admin
          </button>
        </div>

        {serverError && (
          <div className="alert-box alert-error" style={{ marginBottom: '20px' }}>
            <span>⚠️</span>
            <p>{serverError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          {/* Email Address */}
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              Email Address <span className="text-danger">*</span>
            </label>
            <input
              type="email"
              id="login-email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="name@example.com"
              className={`form-input ${errors.email ? 'input-error' : ''}`}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              autoFocus
            />
            {errors.email && (
              <span id="login-email-error" className="field-error-text">
                {errors.email}
              </span>
            )}
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              Password <span className="text-danger">*</span>
            </label>
            <div className="password-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                id="login-password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter your password"
                className={`form-input ${errors.password ? 'input-error' : ''}`}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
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
              <span id="login-password-error" className="field-error-text">
                {errors.password}
              </span>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In →'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Don't have an account?{' '}
            <Link to="/register" className="auth-footer-link">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
