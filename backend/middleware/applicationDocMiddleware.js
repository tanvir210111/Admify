import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const APPLICATION_DOCS_DIR = path.resolve(__dirname, '../uploads/application-docs');

if (!fs.existsSync(APPLICATION_DOCS_DIR)) {
  fs.mkdirSync(APPLICATION_DOCS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp']);

const MIME_EXTENSION_MAP = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const MAX_APP_DOC_BYTES = 10 * 1024 * 1024; // 10MB per document

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, APPLICATION_DOCS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.pdf';
    const uid = String(req.user?._id || 'student').replace(/[^a-zA-Z0-9_-]/g, '');
    const rand = crypto.randomBytes(8).toString('hex');
    cb(null, `appdoc-${uid}-${Date.now()}-${rand}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_APP_DOC_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    const mime = file.mimetype?.toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();

    if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
      const err = new Error('Only PDF, JPG, PNG, or WEBP files are allowed for application documents.');
      err.statusCode = 415;
      err.code = 'UNSUPPORTED_MEDIA_TYPE';
      return cb(err, false);
    }

    const validExts = MIME_EXTENSION_MAP[mime] || [];
    if (!validExts.includes(ext)) {
      const err = new Error('File extension does not match its file type.');
      err.statusCode = 415;
      err.code = 'MIME_EXTENSION_MISMATCH';
      return cb(err, false);
    }

    return cb(null, true);
  },
});

export const handleApplicationDocUpload = (fieldName = 'file') => (req, res, next) => {
  upload.single(fieldName)(req, res, (err) => {
    if (!err) return next();

    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        message: 'Document file size must be 10MB or smaller.',
      });
    }
    if (err.statusCode === 415) {
      return res.status(415).json({
        success: false,
        message: err.message,
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message || 'Invalid application document upload.',
    });
  });
};
