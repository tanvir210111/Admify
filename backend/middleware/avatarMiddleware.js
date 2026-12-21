import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const AVATARS_DIR = path.resolve(__dirname, '../uploads/avatars');

if (!fs.existsSync(AVATARS_DIR)) {
  fs.mkdirSync(AVATARS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MIME_EXTENSION_MAP = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, AVATARS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    const uid = String(req.user?._id || 'user').replace(/[^a-zA-Z0-9_-]/g, '');
    const rand = crypto.randomBytes(8).toString('hex');
    cb(null, `avatar-${uid}-${Date.now()}-${rand}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_AVATAR_BYTES },
  fileFilter: (req, file, cb) => {
    const mime = file.mimetype?.toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error('Only JPG, PNG, or WEBP profile images are allowed.'));
    }
    const validExts = MIME_EXTENSION_MAP[mime] || [];
    if (!validExts.includes(ext)) {
      return cb(new Error('Image file extension does not match its MIME type.'));
    }
    return cb(null, true);
  },
});

export const handleAvatarUpload = (fieldName = 'avatar') => (req, res, next) => {
  upload.single(fieldName)(req, res, (err) => {
    if (!err) return next();
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Profile photo must be 3MB or smaller.'
        : err.message || 'Invalid profile photo upload.';
    return res.status(400).json({ success: false, message });
  });
};
