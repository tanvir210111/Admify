import express from 'express';
import {
  getUserProfile,
  updateUserProfile,
  uploadUserAvatar,
  removeUserAvatar,
  serveUserAvatar,
  getStudents,
  getAgents,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { handleAvatarUpload } from '../middleware/avatarMiddleware.js';

const router = express.Router();

router.get('/avatar/:filename', serveUserAvatar);
router.post('/avatar', protect, handleAvatarUpload('avatar'), uploadUserAvatar);
router.delete('/avatar', protect, removeUserAvatar);
router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.get('/students', protect, authorize('admin', 'agent', 'agency'), getStudents);
router.get('/agents', protect, authorize('admin'), getAgents);

export default router;
