import express from 'express';
import {
  getMyApplications,
  getAllApplications,
  createApplication,
  updateApplicationStatus,
  uploadApplicationDocument,
  serveApplicationDocument,
  reuploadApplicationDocument,
  respondToApplicationOffer,
  updateApplicationVisaChecklistItem,
} from '../controllers/applicationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { handleApplicationDocUpload } from '../middleware/applicationDocMiddleware.js';

const router = express.Router();

router.get('/documents/:filename', serveApplicationDocument);
router.post('/upload-document', protect, handleApplicationDocUpload('file'), uploadApplicationDocument);
router.put('/:id/documents/:docId', protect, reuploadApplicationDocument);
router.post('/:id/offer-response', protect, respondToApplicationOffer);
router.put('/:id/visa-checklist/:itemKey', protect, updateApplicationVisaChecklistItem);
router.get('/my', protect, getMyApplications);
router.get('/', protect, authorize('admin', 'agent', 'agency', 'university'), getAllApplications);
router.post('/', protect, createApplication);
router.put('/:id/status', protect, authorize('admin', 'agent', 'agency', 'university'), updateApplicationStatus);

export default router;
