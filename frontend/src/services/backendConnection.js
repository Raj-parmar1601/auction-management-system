/**
 * Backend Connection Service
 * Communicates exclusively with our Express.js backend server.
 */

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

/**
 * Embedded SVG fallback image for products with missing or broken image assets.
 * Self-contained data URI loads instantly with 0ms network latency.
 */
export const DEFAULT_PRODUCT_FALLBACK_IMAGE = 'data:image/svg+xml;utf8,' + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450" fill="none">
  <rect width="600" height="450" fill="#F8FAFC"/>
  <rect x="20" y="20" width="560" height="410" rx="12" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
  <g transform="translate(260, 140)">
    <circle cx="40" cy="40" r="36" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/>
    <path d="M28 48L38 32L50 48H28ZM54 52H26C23.79 52 22 50.21 22 48V28C22 25.79 23.79 24 26 24H34L37 20H43L46 24H54C56.21 24 58 25.79 58 28V48C58 50.21 56.21 52 54 52Z" fill="#3B82F6"/>
  </g>
  <text x="300" y="260" text-anchor="middle" fill="#0F172A" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700">Product Image</text>
  <text x="300" y="288" text-anchor="middle" fill="#64748B" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="500">No Image Available</text>
</svg>
`);

/**
 * Resolves image paths (relative paths, uploaded files, bare filenames, or full URLs) to valid browser URLs
 * @param {string} imagePath - Relative path, filename, or full URL
 * @returns {string} - Full image URL or embedded SVG fallback
 */
export const getFullImageUrl = (imageInput) => {
  if (!imageInput) {
    return DEFAULT_PRODUCT_FALLBACK_IMAGE;
  }

  let rawPath = imageInput;
  if (Array.isArray(imageInput) && imageInput.length > 0) {
    rawPath = imageInput[0];
  }
  if (typeof rawPath === 'object' && rawPath !== null) {
    rawPath = rawPath.url || rawPath.path || rawPath.filename || rawPath.src || '';
  }

  if (typeof rawPath !== 'string' || !rawPath.trim()) {
    return DEFAULT_PRODUCT_FALLBACK_IMAGE;
  }

  // Normalize backslashes (Windows system paths) to forward slashes
  const cleanPath = rawPath.trim().replace(/\\/g, '/');

  if (
    cleanPath.startsWith('http://') ||
    cleanPath.startsWith('https://') ||
    cleanPath.startsWith('data:image/') ||
    cleanPath.startsWith('blob:')
  ) {
    return cleanPath;
  }

  const stripped = cleanPath.replace(/^\/+/, '');
  if (stripped.startsWith('uploads/')) {
    return `${BACKEND_URL}/${stripped}`;
  }
  if (!stripped.includes('/')) {
    return `${BACKEND_URL}/uploads/products/${stripped}`;
  }
  return `${BACKEND_URL}/${stripped}`;
};

/**
 * Checks the health status of the backend API
 */
export const checkBackendHealth = async () => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      message: data.message || 'Connected to backend successfully',
      data: data,
    };
  } catch (error) {
    console.error('Backend connection error:', error);
    return {
      success: false,
      message: 'Failed to connect to backend server',
      error: error.message,
    };
  }
};

/* ==========================================================================
   Auth Services
   ========================================================================== */

export const registerUser = async (userData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Registration failed' };
    }
    return { success: true, message: data.message, user: data.user, token: data.token };
  } catch (error) {
    return { success: false, message: error.message || 'Network error during registration' };
  }
};

export const loginUser = async (credentials) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Login failed' };
    }
    return { success: true, message: data.message, user: data.user, token: data.token };
  } catch (error) {
    return { success: false, message: error.message || 'Network error during login' };
  }
};

export const getCurrentUser = async (token) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auth/me`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to authenticate user' };
    }
    return { success: true, user: data.user };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching current user' };
  }
};

export const getProfile = async (token) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/users/profile`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to retrieve profile' };
    }
    return { success: true, user: data.user };
  } catch (error) {
    return { success: false, message: error.message || 'Network error retrieving profile' };
  }
};

export const updateProfile = async (token, profileData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/users/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profileData),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update profile' };
    }
    return { success: true, message: data.message, user: data.user };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating profile' };
  }
};

export const updateUserProfile = updateProfile;

export const updatePassword = async (token, passwordData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/users/password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(passwordData),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update password' };
    }
    return { success: true, message: data.message };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating password' };
  }
};

export const uploadProfileImage = async (token, formData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/users/profile/image`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to upload profile image' };
    }
    return { success: true, imageUrl: data.imageUrl || data.url, user: data.user };
  } catch (error) {
    return { success: false, message: error.message || 'Network error uploading profile image' };
  }
};

export const adminGetAllUsers = async (token, { role = '', status = '', page = 1, limit = 20 } = {}) => {
  try {
    const queryParams = new URLSearchParams();
    if (role) queryParams.append('role', role);
    if (status) queryParams.append('status', status);
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/admin/users?${queryParams.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch users' };
    }
    return { success: true, users: data.users || [], pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching users' };
  }
};

export const adminGetUserById = async (token, userId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/users/${userId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch user' };
    }
    return { success: true, user: data.user };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching user' };
  }
};

export const adminUpdateUserStatus = async (token, userId, statusData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(statusData),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update user status' };
    }
    return { success: true, message: data.message, user: data.user };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating user status' };
  }
};

export const adminUpdateTrustScore = async (token, userId, trustScoreData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/users/${userId}/trust-score`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(trustScoreData),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update trust score' };
    }
    return { success: true, message: data.message, user: data.user };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating trust score' };
  }
};

export const adminVerifySeller = async (token, userId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/users/${userId}/verify`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to verify seller' };
    }
    return { success: true, message: data.message, user: data.user };
  } catch (error) {
    return { success: false, message: error.message || 'Network error verifying seller' };
  }
};

export const adminReviewProduct = async (token, productId, action, reason = '') => {
  try {
    const endpoint = action === 'APPROVE' ? 'approve' : 'reject';
    const response = await fetch(`${BACKEND_URL}/api/admin/products/${productId}/${endpoint}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || `Failed to ${action.toLowerCase()} product` };
    }
    return { success: true, message: data.message, product: data.product };
  } catch (error) {
    return { success: false, message: error.message || `Network error during product review` };
  }
};



/* ==========================================================================
   Product Services
   ========================================================================== */

export const uploadProductImages = async (token, formData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/products/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to upload images' };
    }
    return { success: true, images: data.images };
  } catch (error) {
    return { success: false, message: error.message || 'Network error uploading images' };
  }
};

export const createProduct = async (token, productData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(productData),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to create product' };
    }
    return { success: true, message: data.message, product: data.product };
  } catch (error) {
    return { success: false, message: error.message || 'Network error creating product' };
  }
};

export const getMyProducts = async (token, status = '') => {
  try {
    const url = status
      ? `${BACKEND_URL}/api/products/my-products?status=${status}`
      : `${BACKEND_URL}/api/products/my-products`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch products' };
    }
    return { success: true, products: data.products, count: data.count };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching products' };
  }
};

export const getSellerProducts = (token, opts) => getMyProducts(token, typeof opts === 'object' ? opts?.status || '' : opts);

export const getProductById = async (productId, token = null) => {
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${BACKEND_URL}/api/products/${productId}`, {
      method: 'GET',
      headers,
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Product not found' };
    }
    return { success: true, product: data.product };
  } catch (error) {
    return { success: false, message: error.message || 'Network error retrieving product' };
  }
};

export const updateProduct = async (token, productId, updateData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/products/${productId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updateData),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update product' };
    }
    return { success: true, message: data.message, product: data.product };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating product' };
  }
};

export const deleteProduct = async (token, productId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/products/${productId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to delete product' };
    }
    return { success: true, message: data.message };
  } catch (error) {
    return { success: false, message: error.message || 'Network error deleting product' };
  }
};

export const submitProductForApproval = async (token, productId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/products/${productId}/submit`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to submit product' };
    }
    return { success: true, message: data.message, product: data.product };
  } catch (error) {
    return { success: false, message: error.message || 'Network error submitting product' };
  }
};

export const getApprovedProducts = async ({ category = '', subCategory = '', search = '', page = 1, limit = 12 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (subCategory) params.append('subCategory', subCategory);
    if (search) params.append('search', search);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/products?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch products' };
    }
    return {
      success: true,
      products: data.products,
      pagination: data.pagination,
    };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching marketplace' };
  }
};

export const getPublicProducts = getApprovedProducts;

export const adminGetAllProducts = async (token, { status = '', search = '', page = 1, limit = 10 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (search) params.append('search', search);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/admin/products?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch admin products' };
    }
    return {
      success: true,
      products: data.products,
      pagination: data.pagination,
    };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching admin products' };
  }
};

export const adminApproveProduct = async (token, productId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/products/${productId}/approve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to approve product' };
    }
    return { success: true, message: data.message, product: data.product };
  } catch (error) {
    return { success: false, message: error.message || 'Network error approving product' };
  }
};

export const adminRejectProduct = async (token, productId, rejectionReason) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/products/${productId}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ rejectionReason }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to reject product' };
    }
    return { success: true, message: data.message, product: data.product };
  } catch (error) {
    return { success: false, message: error.message || 'Network error rejecting product' };
  }
};

export const adminDeleteProduct = async (token, productId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/products/${productId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to delete product' };
    }
    return { success: true, message: data.message };
  } catch (error) {
    return { success: false, message: error.message || 'Network error deleting product' };
  }
};

/* ==========================================================================
   Auction Services (Phase 4)
   ========================================================================== */

export const createAuction = async (token, auctionData) => {
  let authToken = token;
  let payload = auctionData;

  // Defensive fallback if called as createAuction(auctionData)
  if (token && typeof token === 'object' && !auctionData) {
    payload = token;
    authToken = localStorage.getItem('auction_auth_token');
  }

  if (!authToken || typeof authToken !== 'string') {
    authToken = localStorage.getItem('auction_auth_token');
  }

  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to create auction' };
    }
    return { success: true, message: data.message, auction: data.auction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error creating auction' };
  }
};

export const getMyAuctions = async (token, { status = '', page = 1, limit = 10 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/auctions/my-auctions?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch your auctions' };
    }
    return { success: true, auctions: data.auctions, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching your auctions' };
  }
};

export const getSellerAuctions = getMyAuctions;

export const getAuctionById = async (auctionId, token = null) => {
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${BACKEND_URL}/api/auctions/${auctionId}`, {
      method: 'GET',
      headers,
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Auction not found' };
    }
    return { success: true, auction: data.auction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error retrieving auction' };
  }
};

export const updateAuction = async (token, auctionId, updateData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions/${auctionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updateData),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update auction' };
    }
    return { success: true, message: data.message, auction: data.auction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating auction' };
  }
};

export const publishAuction = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions/${auctionId}/publish`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to publish auction' };
    }
    return { success: true, message: data.message, auction: data.auction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error publishing auction' };
  }
};

export const cancelAuction = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions/${auctionId}/cancel`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to cancel auction' };
    }
    return { success: true, message: data.message };
  } catch (error) {
    return { success: false, message: error.message || 'Network error cancelling auction' };
  }
};

export const deleteAuction = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions/${auctionId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to delete auction' };
    }
    return { success: true, message: data.message };
  } catch (error) {
    return { success: false, message: error.message || 'Network error deleting auction' };
  }
};

export const endLiveAuction = async (token, auctionId, { closureReason, closureReasonDetails = '' }) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions/${auctionId}/end`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ closureReason, closureReasonDetails }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to end live auction' };
    }
    return { success: true, message: data.message, auction: data.auction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error ending live auction' };
  }
};

export const getPublicAuctions = async ({
  search = '',
  category = '',
  subCategory = '',
  condition = '',
  status = '',
  minPrice = '',
  maxPrice = '',
  location = '',
  minTrust = '',
  minRating = '',
  sort = 'newest',
  page = 1,
  limit = 20,
} = {}) => {
  try {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (category && category !== 'All Categories') params.append('category', category);
    if (subCategory) params.append('subCategory', subCategory);
    if (condition) params.append('condition', condition);
    if (status) params.append('status', status);
    if (minPrice !== '' && minPrice !== null && minPrice !== undefined) params.append('minPrice', minPrice);
    if (maxPrice !== '' && maxPrice !== null && maxPrice !== undefined) params.append('maxPrice', maxPrice);
    if (location) params.append('location', location);
    if (minTrust !== '' && minTrust !== null && minTrust !== undefined) params.append('minTrust', minTrust);
    if (minRating !== '' && minRating !== null && minRating !== undefined) params.append('minRating', minRating);
    if (sort) params.append('sort', sort);
    if (page) params.append('page', page);
    if (limit) params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/auctions?${params.toString()}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch auctions' };
    }
    return {
      success: true,
      auctions: data.auctions,
      pagination: data.pagination,
    };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching auctions' };
  }
};

export const getMarketplaceAuctions = getPublicAuctions;
export const getAuctions = getPublicAuctions;

export const getAdminAuctions = async (token, { status = '', search = '', page = 1, limit = 10 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (search) params.append('search', search);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/admin/auctions?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch admin auctions' };
    }
    return {
      success: true,
      auctions: data.auctions,
      pagination: data.pagination,
    };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching admin auctions' };
  }
};

export const getAdminAuctionById = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/auctions/${auctionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Auction not found' };
    }
    return { success: true, auction: data.auction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching auction audit' };
  }
};

export const adminCancelAuction = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/auctions/${auctionId}/cancel`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to cancel auction' };
    }
    return { success: true, message: data.message };
  } catch (error) {
    return { success: false, message: error.message || 'Network error cancelling auction' };
  }
};

/* ==========================================================================
   Bidding Services (Phase 5)
   ========================================================================== */

export const placeBid = async (token, bidPayload) => {
  try {
    let actualToken = token;
    let payload = bidPayload;

    if (typeof token === 'object' && token !== null) {
      payload = token;
      actualToken = localStorage.getItem('auction_auth_token') || '';
    } else if (!actualToken) {
      actualToken = localStorage.getItem('auction_auth_token') || '';
    }

    const { auctionId, amount } = payload || {};

    if (!auctionId || amount === undefined) {
      return { success: false, message: 'Auction ID and bid amount are required' };
    }

    const response = await fetch(`${BACKEND_URL}/api/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${actualToken}`,
      },
      body: JSON.stringify({ auctionId, amount: Number(amount) }),
    });

    const data = await response.json();
    if (!response.ok) {
      return {
        success: false,
        message: data.message || 'Failed to place bid',
        minimumRequired: data.minimumRequired,
      };
    }
    return {
      success: true,
      message: data.message,
      bid: data.bid,
      auction: data.auction,
    };
  } catch (error) {
    return { success: false, message: error.message || 'Network error placing bid' };
  }
};

export const getAuctionBids = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/bids/auction/${auctionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch auction bids' };
    }
    return { success: true, count: data.count, bids: data.bids };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching bids' };
  }
};

export const getMyBids = async (token, { status = '', page = 1, limit = 10 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/bids/my-bids?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch your bids' };
    }
    return { success: true, bids: data.bids, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching bids' };
  }
};

export const getMyActiveBids = async (token) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/bids/my-bids/active`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch active bids' };
    }
    return { success: true, count: data.count, bids: data.bids };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching active bids' };
  }
};

export const getMyWinningBids = async (token) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/bids/my-bids/won`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch won bids' };
    }
    return { success: true, count: data.count, bids: data.bids };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching won bids' };
  }
};

export const getBidById = async (token, bidId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/bids/${bidId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Bid not found' };
    }
    return { success: true, bid: data.bid };
  } catch (error) {
    return { success: false, message: error.message || 'Network error retrieving bid' };
  }
};

export const getAdminBids = async (token, { status = '', auctionId = '', page = 1, limit = 10 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (auctionId) params.append('auctionId', auctionId);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/admin/bids?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch platform bids' };
    }
    return { success: true, bids: data.bids, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching admin bids' };
  }
};

export const getAdminBidById = async (token, bidId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/bids/${bidId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Bid audit not found' };
    }
    return { success: true, bid: data.bid };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching bid audit' };
  }
};

export const getAdminAuctionBids = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/auctions/${auctionId}/bids`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch auction bids' };
    }
    return { success: true, count: data.count, bids: data.bids };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching auction bids' };
  }
};

/**
 * Soft delete / Archive an auction (Owner only)
 */

/**
 * Mark auction as Offline Sold (Owner only)
 */
export const markAuctionOfflineSold = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions/${auctionId}/offline-sold`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to mark auction as offline sold' };
    }
    return { success: true, message: data.message || 'Auction marked as offline sold successfully' };
  } catch (error) {
    return { success: false, message: error.message || 'Network error marking auction as offline sold' };
  }
};

/**
 * Get Admin Log of Archived & Offline Sold Auctions
 */
export const getAdminArchivedAuctions = async (token, { page = 1, limit = 15 } = {}) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions/admin/archived?page=${page}&limit=${limit}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch archived auctions log' };
    }
    return { success: true, auctions: data.auctions, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching archived auctions log' };
  }
};

/**
 * Admin creates a transaction record from an ended auction with a winning bid
 */
export const adminCreateTransaction = async (token, auctionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/transactions/from-auction/${auctionId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to create transaction', transaction: data.transaction };
    }
    return { success: true, message: data.message, transaction: data.transaction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error creating transaction' };
  }
};

export const createTransaction = adminCreateTransaction;

/**
 * Get single transaction details
 */
export const getTransactionById = async (token, transactionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/transactions/${transactionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Transaction not found' };
    }
    return { success: true, transaction: data.transaction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error retrieving transaction' };
  }
};

/**
 * Get Buyer's own transactions
 */
export const getMyBuyerTransactions = async (token, { status = '', page = 1, limit = 10 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/transactions/my-buyer-transactions?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch buyer transactions' };
    }
    return { success: true, transactions: data.transactions, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching buyer transactions' };
  }
};

/**
 * Get Seller's own transactions
 */
export const getMySellerTransactions = async (token, { status = '', page = 1, limit = 10 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/transactions/my-seller-transactions?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch seller transactions' };
    }
    return { success: true, transactions: data.transactions, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching seller transactions' };
  }
};

/**
 * Update transaction status (Buyer / Seller / Admin)
 */
export const updateTransactionStatus = async (token, transactionId, transactionStatus) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/transactions/${transactionId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ transactionStatus }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update transaction status' };
    }
    return { success: true, message: data.message, transaction: data.transaction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating transaction status' };
  }
};

/**
 * Admin gets all transactions
 */
export const getAdminTransactions = async (
  token,
  { transactionStatus = '', search = '', page = 1, limit = 10 } = {}
) => {
  try {
    const params = new URLSearchParams();
    if (transactionStatus) params.append('transactionStatus', transactionStatus);
    if (search) params.append('search', search);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/admin/transactions?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch platform transactions' };
    }
    return { success: true, transactions: data.transactions, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching admin transactions' };
  }
};

export const getAdminTransactionById = async (token, transactionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/transactions/${transactionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Transaction audit not found' };
    }
    return { success: true, transaction: data.transaction };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching transaction audit' };
  }
};

/* ==========================================================================
   Review & Rating Services (Phase 6)
   ========================================================================== */

/**
 * Submit review for completed transaction
 */
export const createReview = async (token, { transactionId, rating, comment }) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ transactionId, rating: Number(rating), comment }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to submit review' };
    }
    return { success: true, message: data.message, review: data.review };
  } catch (error) {
    return { success: false, message: error.message || 'Network error submitting review' };
  }
};

/**
 * Get reviews received by a user
 */
export const getUserReviews = async (userId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/reviews/user/${userId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch reviews' };
    }
    return { success: true, count: data.count, reviews: data.reviews };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching reviews' };
  }
};

/**
 * Get reviews for a specific transaction
 */
export const getTransactionReviews = async (token, transactionId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/reviews/transaction/${transactionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch transaction reviews' };
    }
    return { success: true, count: data.count, reviews: data.reviews };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching transaction reviews' };
  }
};

export const updateReview = async (token, reviewId, { rating, comment }) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ rating: Number(rating), comment }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update review' };
    }
    return { success: true, message: data.message, review: data.review };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating review' };
  }
};

export const deleteReview = async (token, reviewId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/reviews/${reviewId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to delete review' };
    }
    return { success: true, message: data.message };
  } catch (error) {
    return { success: false, message: error.message || 'Network error deleting review' };
  }
};

/* ==========================================================================
   Dispute & Resolution Services (Phase 8)
   ========================================================================== */

export const createDispute = async (token, { transactionId, reason, description }) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/disputes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ transactionId, reason, description }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to submit dispute' };
    }
    return { success: true, message: data.message, dispute: data.dispute };
  } catch (error) {
    return { success: false, message: error.message || 'Network error submitting dispute' };
  }
};

export const getMyDisputes = async (token, { status = '', page = 1, limit = 10 } = {}) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/disputes/my-disputes?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch disputes' };
    }
    return { success: true, disputes: data.disputes, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching disputes' };
  }
};

export const getDisputeById = async (token, disputeId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/disputes/${disputeId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Dispute not found' };
    }
    return { success: true, dispute: data.dispute, responses: data.responses };
  } catch (error) {
    return { success: false, message: error.message || 'Network error retrieving dispute' };
  }
};

export const respondToDispute = async (token, disputeId, message) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/disputes/${disputeId}/respond`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to submit response' };
    }
    return { success: true, message: data.message, response: data.response };
  } catch (error) {
    return { success: false, message: error.message || 'Network error submitting response' };
  }
};

export const cancelDispute = async (token, disputeId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/disputes/${disputeId}/cancel`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to cancel dispute' };
    }
    return { success: true, message: data.message, dispute: data.dispute };
  } catch (error) {
    return { success: false, message: error.message || 'Network error cancelling dispute' };
  }
};

export const getAdminDisputes = async (
  token,
  { status = '', priority = '', search = '', page = 1, limit = 10 } = {}
) => {
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (priority) params.append('priority', priority);
    if (search) params.append('search', search);
    params.append('page', page);
    params.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/admin/disputes?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch platform disputes' };
    }
    return { success: true, disputes: data.disputes, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching admin disputes' };
  }
};

export const getAdminDisputeById = async (token, disputeId) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/disputes/${disputeId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Dispute audit not found' };
    }
    return { success: true, dispute: data.dispute, responses: data.responses };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching dispute audit' };
  }
};

export const updateAdminDisputeStatus = async (token, disputeId, { status, priority }) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/disputes/${disputeId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status, priority }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to update dispute triage' };
    }
    return { success: true, message: data.message, dispute: data.dispute };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating dispute triage' };
  }
};

export const resolveDispute = async (token, disputeId, { decision, note }) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/disputes/${disputeId}/resolve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ decision, note }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to resolve dispute' };
    }
    return { success: true, message: data.message, dispute: data.dispute };
  } catch (error) {
    return { success: false, message: error.message || 'Network error resolving dispute' };
  }
};

/* ==========================================================================
   Notification Services (Phase 9)
   ========================================================================== */

/**
 * Get stored auth token from localStorage
 */
export function getToken() {
  return localStorage.getItem('auction_auth_token') || '';
}

/**
 * Get paginated notifications for the current authenticated user
 */
export const getNotifications = async (optionsOrToken = {}, maybeOptions = {}) => {
  try {
    let authToken;
    let page = 1;
    let limit = 20;
    let isRead;
    let type;

    if (typeof optionsOrToken === 'string') {
      authToken = optionsOrToken;
      page = maybeOptions.page || 1;
      limit = maybeOptions.limit || 20;
      isRead = maybeOptions.isRead;
      type = maybeOptions.type;
    } else if (typeof optionsOrToken === 'object' && optionsOrToken !== null) {
      authToken = optionsOrToken.token || getToken();
      page = optionsOrToken.page || 1;
      limit = optionsOrToken.limit || 20;
      isRead = optionsOrToken.isRead;
      type = optionsOrToken.type;
    } else {
      authToken = getToken();
    }

    if (!authToken) {
      return { success: false, message: 'Authentication token is required to fetch notifications' };
    }
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (isRead !== undefined && isRead !== null) queryParams.append('isRead', isRead);
    if (type) queryParams.append('type', type);

    const response = await fetch(`${BACKEND_URL}/api/notifications?${queryParams.toString()}`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch notifications' };
    }
    return {
      success: true,
      notifications: data.notifications || [],
      unreadCount: data.unreadCount || 0,
      pagination: data.pagination,
    };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching notifications' };
  }
};

/**
 * Get unread notification count
 */
export const getUnreadNotificationCount = async (tokenOverride) => {
  try {
    const authToken = tokenOverride || getToken();
    if (!authToken) return { success: true, unreadCount: 0 };

    const response = await fetch(`${BACKEND_URL}/api/notifications/unread-count`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, unreadCount: 0 };
    }
    return { success: true, unreadCount: data.unreadCount || 0 };
  } catch (error) {
    return { success: false, unreadCount: 0 };
  }
};

/**
 * Mark single notification as read
 */
export const markNotificationRead = async (id, tokenOverride) => {
  try {
    const authToken = tokenOverride || getToken();
    const response = await fetch(`${BACKEND_URL}/api/notifications/${id}/read`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to mark notification as read' };
    }
    return { success: true, notification: data.notification };
  } catch (error) {
    return { success: false, message: error.message || 'Network error updating notification' };
  }
};

/**
 * Mark all notifications as read
 */
export const markAllNotificationsRead = async (tokenOverride) => {
  try {
    const authToken = tokenOverride || getToken();
    const response = await fetch(`${BACKEND_URL}/api/notifications/read-all`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to mark all notifications as read' };
    }
    return { success: true, message: data.message, modifiedCount: data.modifiedCount };
  } catch (error) {
    return { success: false, message: error.message || 'Network error marking notifications as read' };
  }
};

/**
 * Delete a notification
 */
export const deleteNotification = async (id, tokenOverride) => {
  try {
    const authToken = tokenOverride || getToken();
    const response = await fetch(`${BACKEND_URL}/api/notifications/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to delete notification' };
    }
    return { success: true, message: data.message };
  } catch (error) {
    return { success: false, message: error.message || 'Network error deleting notification' };
  }
};

/**
 * Get platform analytics overview for Admin (Phase 11)
 * @param {string} token
 * @param {string} dateRange - 'today' | '7d' | '30d' | '90d' | 'all'
 */
export const getAdminAnalytics = async (token, dateRange = '30d') => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/analytics/overview?dateRange=${dateRange}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch platform analytics' };
    }
    return { success: true, analytics: data.analytics };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching analytics' };
  }
};

/**
 * Get platform audit logs for Admin (Phase 12)
 * @param {string} token
 * @param {object} params
 */
export const getAdminAuditLogs = async (token, {
  page = 1,
  limit = 20,
  action = '',
  actor = '',
  entityType = '',
  search = '',
  dateFrom = '',
  dateTo = '',
} = {}) => {
  try {
    const params = new URLSearchParams();
    if (page) params.append('page', page);
    if (limit) params.append('limit', limit);
    if (action) params.append('action', action);
    if (actor) params.append('actor', actor);
    if (entityType) params.append('entityType', entityType);
    if (search) params.append('search', search);
    if (dateFrom) params.append('dateFrom', dateFrom);
    if (dateTo) params.append('dateTo', dateTo);

    const response = await fetch(`${BACKEND_URL}/api/admin/audit-logs?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch audit logs' };
    }
    return { success: true, logs: data.logs, pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching audit logs' };
  }
};

/**
 * Get single audit log entry by ID or AuditID
 */
export const getAdminAuditLogById = async (token, id) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/audit-logs/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch audit log details' };
    }
    return { success: true, log: data.log };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching audit log details' };
  }
};

export const getBackendUrl = () => BACKEND_URL;

export const adminGetAllBids = async (token, { status = '', page = 1, limit = 15 } = {}) => {
  try {
    const queryParams = new URLSearchParams();
    if (status) queryParams.append('status', status);
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);

    const response = await fetch(`${BACKEND_URL}/api/admin/bids?${queryParams.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, message: data.message || 'Failed to fetch admin bids' };
    }
    return { success: true, bids: data.bids || [], pagination: data.pagination };
  } catch (error) {
    return { success: false, message: error.message || 'Network error fetching admin bids' };
  }
};

export default {
  checkBackendHealth,
  getFullImageUrl,
  registerUser,
  loginUser,
  getCurrentUser,
  updateUserProfile,
  updatePassword,
  uploadProfileImage,
  adminGetAllUsers,
  adminGetUserById,
  adminUpdateUserStatus,
  adminUpdateTrustScore,
  adminVerifySeller,
  createProduct,
  getSellerProducts,
  getPublicProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  submitProductForApproval,
  adminGetAllProducts,
  adminReviewProduct,
  createAuction,
  getSellerAuctions,
  getPublicAuctions,
  getMarketplaceAuctions,
  getAuctions,
  getAuctionById,
  updateAuction,
  publishAuction,
  cancelAuction,
  deleteAuction,
  placeBid,
  getMyBids,
  getAuctionBids,
  adminGetAllBids,
  getMyBuyerTransactions,
  getMySellerTransactions,
  getTransactionById,
  createReview,
  getUserReviews,
  updateReview,
  deleteReview,
  createDispute,
  getMyDisputes,
  getDisputeById,
  respondToDispute,
  cancelDispute,
  getAdminDisputes,
  getAdminDisputeById,
  updateAdminDisputeStatus,
  resolveDispute,
  getToken,
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getAdminAnalytics,
  getAdminAuditLogs,
  getAdminAuditLogById,
  getBackendUrl,
  DEFAULT_PRODUCT_FALLBACK_IMAGE,
};
