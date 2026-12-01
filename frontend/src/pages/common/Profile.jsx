import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getProfile, updateProfile, updatePassword, getUserReviews } from '../../services/backendConnection';
import TrustScoreMeter from '../../components/TrustScoreMeter';
import ReviewList from '../../components/ReviewList';

const Profile = () => {
  const { user, token, updateUser } = useAuth();

  const [isEditing, setIsEditing] = useState(false);

  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  });

  const [savedProfileData, setSavedProfileData] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  });

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [passwordUpdating, setPasswordUpdating] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchUserData = async () => {
      if (!token) return;
      setLoading(true);
      const [userRes, revRes] = await Promise.all([
        getProfile(token),
        user?._id ? getUserReviews(user._id) : Promise.resolve({ success: false }),
      ]);

      if (userRes.success && userRes.user) {
        const u = userRes.user;
        const addr = u.address || {};
        const initialData = {
          name: u.name || '',
          phone: u.phone || '',
          street: addr.street || '',
          city: addr.city || '',
          state: addr.state || '',
          pincode: addr.pincode || '',
          country: addr.country || 'India',
        };
        setProfileData(initialData);
        setSavedProfileData(initialData);
      } else {
        setMessage({ type: 'error', text: userRes.message || 'Failed to load profile' });
      }

      if (revRes.success && revRes.reviews) {
        setReviews(revRes.reviews);
      }

      setLoading(false);
    };

    fetchUserData();
  }, [token, user?._id]);

  const handleChange = (e) => {
    setProfileData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (message.text) setMessage({ type: '', text: '' });
  };

  const handlePasswordChange = (e) => {
    setPasswords((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (passwordMessage.text) setPasswordMessage({ type: '', text: '' });
  };

  const handleToggleEdit = () => {
    if (isEditing) {
      // Cancel edit mode: restore original saved data
      setProfileData(savedProfileData);
      setIsEditing(false);
      if (message.text) setMessage({ type: '', text: '' });
    } else {
      setIsEditing(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!profileData.name.trim()) {
      setMessage({ type: 'error', text: 'Name cannot be empty.' });
      return;
    }

    setUpdating(true);
    setMessage({ type: '', text: '' });

    try {
      const payload = {
        name: profileData.name.trim(),
        phone: profileData.phone.trim(),
        address: {
          street: profileData.street.trim(),
          city: profileData.city.trim(),
          state: profileData.state.trim(),
          pincode: profileData.pincode.trim(),
          country: profileData.country.trim() || 'India',
        },
      };

      const result = await updateProfile(token, payload);
      if (result.success && result.user) {
        const u = result.user;
        const addr = u.address || {};
        const updatedData = {
          name: u.name || profileData.name,
          phone: u.phone || profileData.phone,
          street: addr.street || profileData.street,
          city: addr.city || profileData.city,
          state: addr.state || profileData.state,
          pincode: addr.pincode || profileData.pincode,
          country: addr.country || profileData.country,
        };
        setProfileData(updatedData);
        setSavedProfileData(updatedData);
        updateUser(result.user);
        setIsEditing(false); // Exit edit mode
        setMessage({ type: 'success', text: 'Profile updated successfully.' });
      } else {
        setMessage({ type: 'error', text: result.message || 'Failed to update profile.' });
      }
    } catch (err) {
      console.error('Update profile error:', err);
      setMessage({ type: 'error', text: 'An unexpected error occurred while saving.' });
    } finally {
      setUpdating(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMessage({ type: '', text: '' });

    if (!passwords.currentPassword) {
      setPasswordMessage({ type: 'error', text: 'Please enter your current password.' });
      return;
    }

    if (!passwords.newPassword || passwords.newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: 'New password must be at least 6 characters long.' });
      return;
    }

    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setPasswordMessage({ type: 'error', text: 'New password and confirmation password do not match.' });
      return;
    }

    setPasswordUpdating(true);
    try {
      const res = await updatePassword(token, {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });

      if (res.success) {
        setPasswordMessage({ type: 'success', text: 'Password updated successfully.' });
        setPasswords({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      } else {
        setPasswordMessage({ type: 'error', text: res.message || 'Current password is incorrect.' });
      }
    } catch (err) {
      console.error('Password update error:', err);
      setPasswordMessage({ type: 'error', text: 'An unexpected error occurred.' });
    } finally {
      setPasswordUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading profile information...</p>
      </div>
    );
  }

  const initial = (user?.name || 'U').charAt(0).toUpperCase();

  return (
    <div className="page-container">
      {/* Header */}
      <div>
        <h1 className="page-title">Account & Trust Profile</h1>
        <p className="page-subtitle">
          Manage your verified contact info, security credentials, and inspect your platform trust score.
        </p>
      </div>

      {message.text && (
        <div
          className={`alert-box ${
            message.type === 'success' ? 'alert-success' : 'alert-error'
          }`}
        >
          <span>{message.type === 'success' ? '✓' : '⚠️'}</span>
          <p>{message.text}</p>
        </div>
      )}

      {/* Profile Overview Card */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <div className="seller-avatar" style={{ width: '64px', height: '64px', fontSize: '1.5rem' }}>
            {initial}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--text)' }}>
                {user?.name}
              </h2>
              <span className={`badge ${user?.role === 'ADMIN' ? 'badge-pending' : user?.role === 'SELLER' ? 'badge-approved' : 'badge-draft'}`}>
                {user?.role}
              </span>
              {user?.isVerified ? (
                <span className="verified-pill">✓ Identity Verified</span>
              ) : (
                <span className="badge badge-draft">Community Member</span>
              )}
            </div>
            <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
              {user?.email} • Member since {user?.createdAt ? new Date(user?.createdAt).getFullYear() : '2026'}
            </p>
          </div>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div className="product-view-layout">
        {/* Left Column: Personal & Address Form + Update Password */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Personal & Address Information Card */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 className="section-title" style={{ margin: 0 }}>Personal & Address Information</h2>
              <button
                type="button"
                className={`btn ${isEditing ? 'btn-secondary' : 'btn-secondary'}`}
                onClick={handleToggleEdit}
                style={{ fontSize: '0.8125rem', padding: '6px 14px' }}
              >
                {isEditing ? '✕ Cancel' : '✏️ Edit Profile'}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="form-layout" style={{ gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="name">
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={profileData.name}
                  onChange={handleChange}
                  readOnly={!isEditing}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="phone">
                  Phone Number
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={profileData.phone}
                  onChange={handleChange}
                  readOnly={!isEditing}
                  placeholder="+91 98765 43210"
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="street">
                  Street Address / Premises
                </label>
                <input
                  type="text"
                  id="street"
                  name="street"
                  value={profileData.street}
                  onChange={handleChange}
                  readOnly={!isEditing}
                  placeholder="e.g. Flat 4B, Lotus Apartments, 12th Main Road"
                  className="form-input"
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="city">
                    City
                  </label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={profileData.city}
                    onChange={handleChange}
                    readOnly={!isEditing}
                    placeholder="e.g. Bengaluru"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="state">
                    State
                  </label>
                  <input
                    type="text"
                    id="state"
                    name="state"
                    value={profileData.state}
                    onChange={handleChange}
                    readOnly={!isEditing}
                    placeholder="e.g. Karnataka"
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="pincode">
                    Postal Pincode
                  </label>
                  <input
                    type="text"
                    id="pincode"
                    name="pincode"
                    value={profileData.pincode}
                    onChange={handleChange}
                    readOnly={!isEditing}
                    placeholder="e.g. 560001"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="country">
                    Country
                  </label>
                  <input
                    type="text"
                    id="country"
                    name="country"
                    value={profileData.country}
                    onChange={handleChange}
                    readOnly={!isEditing}
                    className="form-input"
                  />
                </div>
              </div>

              {isEditing && (
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={updating}
                  style={{ alignSelf: 'flex-start', marginTop: '8px' }}
                >
                  {updating ? 'Saving Changes...' : 'Save Profile & Address'}
                </button>
              )}
            </form>
          </div>

          {/* Update Password Card */}
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: '6px' }}>Update Password</h2>
            <p className="text-secondary" style={{ fontSize: '0.875rem', marginBottom: '16px' }}>
              Ensure your account is using a long, random password to stay secure.
            </p>

            {passwordMessage.text && (
              <div
                className={`alert-box ${
                  passwordMessage.type === 'success' ? 'alert-success' : 'alert-error'
                }`}
                style={{ marginBottom: '16px' }}
              >
                <span>{passwordMessage.type === 'success' ? '✓' : '⚠️'}</span>
                <p>{passwordMessage.text}</p>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="form-layout" style={{ gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="currentPassword">
                  Current Password
                </label>
                <input
                  type="password"
                  id="currentPassword"
                  name="currentPassword"
                  value={passwords.currentPassword}
                  onChange={handlePasswordChange}
                  className="form-input"
                  placeholder="Enter current password"
                  required
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="newPassword">
                    New Password
                  </label>
                  <input
                    type="password"
                    id="newPassword"
                    name="newPassword"
                    value={passwords.newPassword}
                    onChange={handlePasswordChange}
                    className="form-input"
                    placeholder="Min. 6 characters"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="confirmNewPassword">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    id="confirmNewPassword"
                    name="confirmNewPassword"
                    value={passwords.confirmNewPassword}
                    onChange={handlePasswordChange}
                    className="form-input"
                    placeholder="Re-enter new password"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-secondary"
                disabled={passwordUpdating}
                style={{ alignSelf: 'flex-start' }}
              >
                {passwordUpdating ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Trust & Reputation Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: '16px' }}>Trust & Reputation Summary</h2>
            <TrustScoreMeter score={user?.trustScore || 50} />

            <div className="seller-stats-grid" style={{ marginTop: '16px', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
              <div className="seller-stat-box" style={{ padding: '8px 4px' }}>
                <div className="seller-stat-label" style={{ fontSize: '0.6875rem' }}>Rating</div>
                <div className="seller-stat-val" style={{ fontSize: '0.875rem' }}>
                  ★ {user?.averageRating?.toFixed(1) || '0.0'}
                </div>
              </div>
              <div className="seller-stat-box" style={{ padding: '8px 4px' }}>
                <div className="seller-stat-label" style={{ fontSize: '0.6875rem' }}>Successful</div>
                <div className="seller-stat-val text-success" style={{ fontSize: '0.875rem' }}>
                  {user?.successfulDeals || 0}
                </div>
              </div>
              <div className="seller-stat-box" style={{ padding: '8px 4px' }}>
                <div className="seller-stat-label" style={{ fontSize: '0.6875rem' }}>Cancelled</div>
                <div className="seller-stat-val" style={{ fontSize: '0.875rem', color: (user?.cancelledDeals || 0) > 0 ? 'var(--warning-text)' : 'var(--text-muted)' }}>
                  {user?.cancelledDeals || 0}
                </div>
              </div>
              <div className="seller-stat-box" style={{ padding: '8px 4px' }}>
                <div className="seller-stat-label" style={{ fontSize: '0.6875rem' }}>Disputes</div>
                <div className="seller-stat-val" style={{ fontSize: '0.875rem', color: (user?.disputeCount || 0) > 0 ? 'var(--danger-text)' : 'var(--text-muted)' }}>
                  {user?.disputeCount || 0}
                </div>
              </div>
            </div>
          </div>

          {/* Received Reviews */}
          <div className="card">
            <h2 className="section-title" style={{ marginBottom: '14px' }}>
              Received Reviews ({reviews.length})
            </h2>
            <ReviewList reviews={reviews} loading={false} emptyMessage="You have not received any reviews yet. Complete exchanges to earn ratings." />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
