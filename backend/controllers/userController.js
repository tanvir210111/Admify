import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import User from '../models/User.js';
import devStore from '../utils/devStore.js';
import { AVATARS_DIR } from '../middleware/avatarMiddleware.js';

const AVATAR_URL_PREFIX = '/api/users/avatar/';

const sanitizeUserPayload = (user) => {
  if (!user) return null;
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete obj.password;
  delete obj.activationTokenHash;
  delete obj.activationTokenExpires;
  return obj;
};

const removeExistingAvatarFile = (avatarUrl) => {
  if (!avatarUrl || typeof avatarUrl !== 'string' || !avatarUrl.startsWith(AVATAR_URL_PREFIX)) {
    return;
  }
  const filename = path.basename(avatarUrl.slice(AVATAR_URL_PREFIX.length));
  if (!filename) return;
  const resolved = path.resolve(AVATARS_DIR, filename);
  if (!resolved.startsWith(AVATARS_DIR + path.sep)) return;
  if (fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Non-fatal cleanup warning
    }
  }
};

// @desc    Upload / update authenticated user's profile photo
// @route   POST /api/users/avatar
// @access  Private
export const uploadUserAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a JPG, PNG, or WEBP image to upload.',
      });
    }

    const avatarUrl = `${AVATAR_URL_PREFIX}${req.file.filename}`;
    let previousAvatar = req.user?.avatar || '';
    let updatedUser = null;

    if (mongoose.connection.readyState === 1) {
      const existing = await User.findById(req.user._id).select('avatar');
      if (!existing) {
        removeExistingAvatarFile(avatarUrl);
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      previousAvatar = existing.avatar || '';
      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $set: { avatar: avatarUrl } },
        { new: true }
      ).select('-password');
    } else {
      const existing = await devStore.findUserById(req.user._id);
      if (!existing) {
        removeExistingAvatarFile(avatarUrl);
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      previousAvatar = existing.avatar || '';
      updatedUser = await devStore.updateUser(req.user._id, { avatar: avatarUrl });
    }

    if (previousAvatar && previousAvatar !== avatarUrl) {
      removeExistingAvatarFile(previousAvatar);
    }

    return res.status(200).json({
      success: true,
      message: 'Profile photo updated successfully',
      data: {
        avatar: avatarUrl,
        user: sanitizeUserPayload(updatedUser),
      },
    });
  } catch (error) {
    if (req.file?.filename) {
      removeExistingAvatarFile(`${AVATAR_URL_PREFIX}${req.file.filename}`);
    }
    next(error);
  }
};

// @desc    Remove authenticated user's profile photo
// @route   DELETE /api/users/avatar
// @access  Private
export const removeUserAvatar = async (req, res, next) => {
  try {
    let previousAvatar = req.user?.avatar || '';
    let updatedUser = null;

    if (mongoose.connection.readyState === 1) {
      const existing = await User.findById(req.user._id).select('avatar');
      if (!existing) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      previousAvatar = existing.avatar || '';
      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $set: { avatar: '' } },
        { new: true }
      ).select('-password');
    } else {
      const existing = await devStore.findUserById(req.user._id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      previousAvatar = existing.avatar || '';
      updatedUser = await devStore.updateUser(req.user._id, { avatar: '' });
    }

    removeExistingAvatarFile(previousAvatar);

    return res.status(200).json({
      success: true,
      message: 'Profile photo removed',
      data: {
        avatar: '',
        user: sanitizeUserPayload(updatedUser),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Serve uploaded user profile photo
// @route   GET /api/users/avatar/:filename
// @access  Public
export const serveUserAvatar = async (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!filename) {
    return res.status(404).json({ success: false, message: 'Avatar not found' });
  }
  const resolved = path.resolve(AVATARS_DIR, filename);
  if (!resolved.startsWith(AVATARS_DIR + path.sep) || !fs.existsSync(resolved)) {
    return res.status(404).json({ success: false, message: 'Avatar not found' });
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.sendFile(resolved);
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    let user = null;
    if (mongoose.connection.readyState === 1) {
      user = await User.findById(req.user._id);
    } else {
      user = await devStore.findUserById(req.user._id);
    }
    return res.status(200).json({
      success: true,
      data: { user: sanitizeUserPayload(user) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const { name, phone, gpa, ielts, targetCountry, targetCourse, bio, password } = req.body;

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(req.user._id).select('+password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      if (name) user.name = name;
      if (phone) user.phone = phone;
      if (gpa !== undefined) user.gpa = gpa;
      if (ielts !== undefined) user.ielts = ielts;
      if (targetCountry !== undefined) user.targetCountry = targetCountry;
      if (targetCourse !== undefined) user.targetCourse = targetCourse;
      if (bio !== undefined) user.bio = bio;
      if (password) user.password = password;

      const updatedUser = await user.save();

      return res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: sanitizeUserPayload(updatedUser),
        },
      });
    }

    const updates = {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (gpa !== undefined) updates.gpa = gpa;
    if (ielts !== undefined) updates.ielts = ielts;
    if (targetCountry !== undefined) updates.targetCountry = targetCountry;
    if (targetCourse !== undefined) updates.targetCourse = targetCourse;
    if (bio !== undefined) updates.bio = bio;
    const updatedUser = await devStore.updateUser(req.user._id, updates);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: sanitizeUserPayload(updatedUser),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all students (for admin / agents)
// @route   GET /api/users/students
// @access  Private (Admin, Agent, Agency)
export const getStudents = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const query = { role: 'student' };

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const students = await User.find(query).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: students.length,
      data: { students },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all agents (for admin)
// @route   GET /api/users/agents
// @access  Private (Admin)
export const getAgents = async (req, res, next) => {
  try {
    const agents = await User.find({ role: { $in: ['agent', 'agency'] } }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: agents.length,
      data: { agents },
    });
  } catch (error) {
    next(error);
  }
};
