const User = require('../models/User');
const { createAuditLog } = require('../services/auditService');

/**
 * @desc    Get user profile
 * @route   GET /api/users/profile
 * @access  Private
 */
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving profile',
      error: error.message,
    });
  }
};

/**
 * @desc    Update user profile (name, phone, profileImage ONLY)
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const { name, phone, profileImage, address } = req.body;

    // Only update permitted fields
    if (name !== undefined) {
      user.name = name.trim();
    }
    if (phone !== undefined) {
      user.phone = phone.trim();
    }
    if (profileImage !== undefined) {
      user.profileImage = profileImage.trim();
    }
    if (address !== undefined && typeof address === 'object') {
      user.address = {
        street: address.street !== undefined ? address.street.trim() : (user.address?.street || ''),
        city: address.city !== undefined ? address.city.trim() : (user.address?.city || ''),
        state: address.state !== undefined ? address.state.trim() : (user.address?.state || ''),
        pincode: address.pincode !== undefined ? address.pincode.trim() : (user.address?.pincode || ''),
        country: address.country !== undefined ? address.country.trim() : (user.address?.country || 'India'),
      };
    }

    // Save updated user (protected fields remain intact)
    const updatedUser = await user.save();

    await createAuditLog({
      action: 'PROFILE_UPDATED',
      entityType: 'User',
      entityId: updatedUser._id,
      description: `User profile updated: ${updatedUser.name}`,
      metadata: { updatedFields: Object.keys(req.body) },
      req,
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
        profileImage: updatedUser.profileImage,
        address: updatedUser.address,
        trustScore: updatedUser.trustScore,
        isVerified: updatedUser.isVerified,
        isBlocked: updatedUser.isBlocked,
        totalDeals: updatedUser.totalDeals,
        successfulDeals: updatedUser.successfulDeals,
        cancelledDeals: updatedUser.cancelledDeals,
        disputeCount: updatedUser.disputeCount,
        averageRating: updatedUser.averageRating,
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating profile',
      error: error.message,
    });
  }
};

/**
 * @desc    Update user password
 * @route   PUT /api/users/password
 * @access  Private
 */
const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    // Set new password (pre-save hook hashes it automatically)
    user.password = newPassword;
    await user.save();

    await createAuditLog({
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: user._id,
      actorName: user.name,
      actorRole: user.role,
      description: `User password updated for ${user.name}`,
      req,
    });

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    console.error('Update password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating password',
      error: error.message,
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updatePassword,
};
