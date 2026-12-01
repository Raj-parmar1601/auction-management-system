const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { createAuditLog } = require('../services/auditService');

/**
 * @desc    Register a new user (SELLER or BUYER only)
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res) => {
  try {
    const { name, email, password, phone, role, city, state, address } = req.body;

    let userCity = (city || (address && typeof address === 'object' ? address.city : '') || '').trim();
    let userState = (state || (address && typeof address === 'object' ? address.state : '') || '').trim();

    if ((!userCity || !userState) && typeof address === 'string' && address.includes(',')) {
      const parts = address.split(',').map((s) => s.trim());
      if (!userCity && parts[0]) userCity = parts[0];
      if (!userState && parts[1]) userState = parts[1];
    }

    // Validate required fields
    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and phone number are required',
      });
    }

    if (!userCity) {
      return res.status(400).json({
        success: false,
        message: 'City is required',
      });
    }

    if (!userState) {
      return res.status(400).json({
        success: false,
        message: 'State is required',
      });
    }

    // Email format validation
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    // Phone number format validation (10 digits)
    const rawPhone = String(phone).trim();
    let digits = rawPhone.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }

    if (!rawPhone || digits.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit phone number',
      });
    }

    // Password length validation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    // Explicitly reject ADMIN registration
    const targetRole = role ? role.toUpperCase() : 'BUYER';
    if (targetRole === 'ADMIN') {
      return res.status(400).json({
        success: false,
        message: 'Registration as ADMIN is not permitted',
      });
    }

    if (targetRole !== 'BUYER' && targetRole !== 'SELLER') {
      return res.status(400).json({
        success: false,
        message: 'Role must be either BUYER or SELLER',
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists',
      });
    }

    // Create new user (password is automatically hashed by User pre-save hook)
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone ? phone.trim() : '',
      role: targetRole,
      address: {
        city: userCity,
        state: userState,
        country: 'India',
      },
      trustScore: 50,
      isVerified: false,
      isBlocked: false,
    });

    // Create Audit Log
    await createAuditLog({
      actor: user._id,
      actorRole: user.role,
      actorName: user.name,
      actorEmail: user.email,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user._id,
      description: `New ${user.role} account registered: ${user.name}`,
      metadata: { role: user.role, email: user.email },
      req,
    });

    // Generate JWT token
    const token = generateToken(user._id, user.role);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        trustScore: user.trustScore,
        isVerified: user.isVerified,
        totalDeals: user.totalDeals,
        successfulDeals: user.successfulDeals,
        cancelledDeals: user.cancelledDeals,
        disputeCount: user.disputeCount,
        averageRating: user.averageRating,
      },
      token,
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: error.message,
    });
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate inputs
    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid email and password',
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      await createAuditLog({
        action: 'USER_LOGIN_FAILED',
        entityType: 'User',
        description: `Failed login attempt for non-existent email: ${email}`,
        metadata: { attemptedEmail: email },
        req,
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      await createAuditLog({
        actor: user._id,
        actorRole: user.role,
        actorName: user.name,
        actorEmail: user.email,
        action: 'USER_LOGIN_FAILED',
        entityType: 'User',
        entityId: user._id,
        description: `Failed login attempt for user ${user.email} (incorrect password)`,
        req,
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if account is blocked
    if (user.isBlocked) {
      await createAuditLog({
        actor: user._id,
        actorRole: user.role,
        actorName: user.name,
        actorEmail: user.email,
        action: 'USER_LOGIN_BLOCKED',
        entityType: 'User',
        entityId: user._id,
        description: `Blocked user attempted login: ${user.email}`,
        req,
      });
      return res.status(403).json({
        success: false,
        message: 'Your account has been blocked',
      });
    }

    // Create Audit Log
    await createAuditLog({
      actor: user._id,
      actorRole: user.role,
      actorName: user.name,
      actorEmail: user.email,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user._id,
      description: `User logged in: ${user.name} (${user.role})`,
      req,
    });

    // Generate JWT token
    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
        trustScore: user.trustScore,
        isVerified: user.isVerified,
        totalDeals: user.totalDeals,
        successfulDeals: user.successfulDeals,
        cancelledDeals: user.cancelledDeals,
        disputeCount: user.disputeCount,
        averageRating: user.averageRating,
      },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message,
    });
  }
};

/**
 * @desc    Get currently logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    console.error('Get me error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching user details',
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
};
