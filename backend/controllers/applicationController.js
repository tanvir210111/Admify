import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import Application from '../models/Application.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import StudentSeenItem from '../models/StudentSeenItem.js';
import AgencySeenItem from '../models/AgencySeenItem.js';
import UniRepSeenItem from '../models/UniRepSeenItem.js';
import University from '../models/University.js';
import PaymentOrder from '../models/PaymentOrder.js';
import CreditTransaction from '../models/CreditTransaction.js';
import devStore from '../utils/devStore.js';
import { getActiveCreditsBreakdown } from './walletController.js';
import { CREDIT_COSTS } from '../utils/creditConstants.js';
import { APPLICATION_DOCS_DIR } from '../middleware/applicationDocMiddleware.js';
import {
  buildApplicationStepsForStage,
  respondToOfferHelper,
  updateVisaChecklistItemHelper,
} from '../utils/applicationReviewHelper.js';

// @desc    Get current user applications
// @route   GET /api/applications/my
// @access  Private
export const getMyApplications = async (req, res, next) => {
  try {
    let applications;
    if (mongoose.connection.readyState === 1) {
      const rawApps = await Application.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
      const seenItems = await StudentSeenItem.find({ user: req.user._id }).lean();
      const seenMap = new Map();
      for (const s of seenItems) {
        seenMap.set(`${s.entityType}:${s.entityId}`, true);
        seenMap.set(s.entityId, true);
      }

      applications = rawApps.map((a) => {
        const docId = a._id?.toString();
        const isSeen = a.isSeenByStudent !== false || seenMap.has(`application:${docId}`) || seenMap.has(docId);
        return {
          ...a,
          isSeenByStudent: isSeen,
        };
      });
    } else {
      const rawApps = await devStore.findApplications({ user: req.user._id });
      const db = devStore.read();
      const seenList = (db.studentSeenItems || []).filter((s) => s.user === req.user._id.toString());
      applications = rawApps.map((a) => {
        const docId = a._id?.toString() || a.id?.toString();
        const isSeen = a.isSeenByStudent !== false || seenList.some((s) => s.entityId === docId);
        return {
          ...a,
          isSeenByStudent: isSeen,
        };
      });
    }
    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
      data: { applications },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all applications (Admin / Agent)
// @route   GET /api/applications
// @access  Private (Admin, Agent, Agency, University)
export const getAllApplications = async (req, res, next) => {
  try {
    let applications;
    if (mongoose.connection.readyState === 1) {
      const query = {};
      if (req.user.role === 'agent') {
        // Agents see their assigned applications or all unassigned
        query.$or = [{ assignedAgent: req.user._id }, { assignedAgent: { $exists: false } }];
      }

      applications = await Application.find(query)
        .populate('user', 'name email phone gpa ielts')
        .sort({ createdAt: -1 });
    } else {
      applications = await devStore.findApplications(
        req.user.role === 'agent' ? { assignedAgent: req.user._id } : {}
      );
    }

    return res.status(200).json({
      success: true,
      count: applications.length,
      data: { applications },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload a single supporting document for a student application
// @route   POST /api/applications/upload-document
// @access  Private
export const uploadApplicationDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a PDF, JPG, PNG, or WEBP file to upload.',
      });
    }

    const docLabel = String(req.body?.label || req.body?.name || req.file.originalname || 'Supporting Document').trim();
    const docType = String(req.body?.type || 'Supporting Document').trim();
    const fileUrl = `/api/applications/documents/${req.file.filename}`;

    return res.status(200).json({
      success: true,
      message: 'Document uploaded successfully',
      data: {
        document: {
          name: docLabel,
          type: docType,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
          filename: req.file.filename,
          url: fileUrl,
          fileUrl,
          uploadedAt: new Date().toISOString(),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Serve an uploaded application supporting document
// @route   GET /api/applications/documents/:filename
// @access  Public (unguessable filename)
export const serveApplicationDocument = async (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!filename) {
    return res.status(404).json({ success: false, message: 'Document not found' });
  }
  const resolved = path.resolve(APPLICATION_DOCS_DIR, filename);
  if (!resolved.startsWith(APPLICATION_DOCS_DIR + path.sep) || !fs.existsSync(resolved)) {
    return res.status(404).json({ success: false, message: 'Document not found' });
  }
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
  res.setHeader('Cache-Control', 'private, max-age=86400');
  return res.sendFile(resolved);
};

// @desc    Student re-uploads/replaces a supporting document on an existing application
// @route   PUT /api/applications/:id/documents/:docId
// @access  Private (Student owner)
export const reuploadApplicationDocument = async (req, res, next) => {
  try {
    const { id, docId } = req.params;
    const { name, type, url, fileUrl, originalName, mimeType, size } = req.body || {};
    const docUrl = String(url || fileUrl || '').trim();
    if (!docUrl) {
      return res.status(400).json({
        success: false,
        message: 'Uploaded document file URL is required.',
      });
    }

    let application = null;
    if (mongoose.connection.readyState === 1) {
      application = await Application.findOne({ _id: id, user: req.user._id });
      if (!application) {
        return res.status(404).json({ success: false, message: 'Application not found.' });
      }
      const docs = Array.isArray(application.documents) ? application.documents : [];
      const idx = docs.findIndex(
        (d, i) => (d._id && String(d._id) === String(docId)) || String(i) === String(docId)
      );
      if (idx === -1) {
        return res.status(404).json({ success: false, message: 'Document field not found.' });
      }
      docs[idx].url = docUrl;
      docs[idx].fileUrl = docUrl;
      if (name) docs[idx].name = String(name).trim();
      if (type) docs[idx].type = String(type).trim();
      if (originalName) docs[idx].originalName = String(originalName).trim();
      if (mimeType) docs[idx].mimeType = String(mimeType).trim();
      if (size !== undefined) docs[idx].size = Number(size) || 0;
      docs[idx].status = 'PENDING';
      docs[idx].verified = false;
      docs[idx].reviewNote = '';
      docs[idx].aiVerification = { verdict: 'UNSCANNED', summary: '', confidence: 0, checkedAt: null };
      docs[idx].uploadedAt = new Date();

      const hasOtherRejected = docs.some((d, i) => i !== idx && d.status === 'REJECTED');
      if (!hasOtherRejected && application.stage === 'Documents Pending') {
        application.stage = 'Submitted';
        application.progress = 35;
        application.steps = buildApplicationStepsForStage('Submitted', 'Updated Documents Re-uploaded');
      }
      application.isSeenByAdmin = false;
      application.markModified('documents');
      await application.save();

      // Notify Admins & assigned Agent / Uni Rep
      const admins = await User.find({ role: 'admin' }).select('_id');
      for (const a of admins) {
        await Notification.create({
          user: a._id,
          title: 'Student Re-uploaded Document',
          message: `${req.user.name || 'Student'} re-uploaded "${docs[idx].name}" for ${application.university}.`,
          type: 'info',
          link: '/admin/applications',
          actionUrl: '/admin/applications',
          relatedEntityType: 'application',
          relatedEntityId: application._id.toString(),
        }).catch(() => {});
      }
      if (application.assignedAgent) {
        await Notification.create({
          user: application.assignedAgent,
          title: 'Updated Document Uploaded',
          message: `${req.user.name || 'Student'} re-uploaded "${docs[idx].name}" for ${application.university}.`,
          type: 'info',
          link: '/agent/documents',
          actionUrl: '/agent/documents',
          relatedEntityType: 'application',
          relatedEntityId: application._id.toString(),
        }).catch(() => {});
      }
    } else {
      application = await devStore.findApplicationById(id);
      if (!application || String(application.user) !== String(req.user._id)) {
        return res.status(404).json({ success: false, message: 'Application not found.' });
      }
      const docs = Array.isArray(application.documents) ? [...application.documents] : [];
      const idx = docs.findIndex(
        (d, i) => (d._id && String(d._id) === String(docId)) || String(i) === String(docId)
      );
      if (idx === -1) {
        return res.status(404).json({ success: false, message: 'Document field not found.' });
      }
      docs[idx] = {
        ...docs[idx],
        url: docUrl,
        fileUrl: docUrl,
        name: name ? String(name).trim() : docs[idx].name,
        type: type ? String(type).trim() : docs[idx].type,
        originalName: originalName ? String(originalName).trim() : docs[idx].originalName,
        mimeType: mimeType ? String(mimeType).trim() : docs[idx].mimeType,
        size: size !== undefined ? Number(size) || 0 : docs[idx].size,
        status: 'PENDING',
        verified: false,
        reviewNote: '',
        uploadedAt: new Date().toISOString(),
      };
      application = await devStore.updateApplication(id, {
        documents: docs,
        isSeenByAdmin: false,
        stage: application.stage === 'Documents Pending' ? 'Submitted' : application.stage,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Document updated and submitted for review.',
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Student accepts or declines an issued admission offer (unlocks Visa Checklist)
// @route   POST /api/applications/:id/offer-response
// @access  Private (Student owner)
export const respondToApplicationOffer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { decision, note = '' } = req.body || {};

    const app = await respondToOfferHelper({
      appId: id,
      studentId: req.user._id,
      decision,
      note,
    });

    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    return res.status(200).json({
      success: true,
      message:
        String(decision).toUpperCase() === 'ACCEPTED'
          ? 'Offer accepted! Visa & Pre-Departure Checklist is now unlocked.'
          : 'Offer response recorded.',
      data: { application: app },
    });
  } catch (error) {
    if (error.message && (error.message.includes('Decision') || error.message.includes('available'))) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

// @desc    Student updates completion or uploads file for a Visa Checklist item
// @route   PUT /api/applications/:id/visa-checklist/:itemKey
// @access  Private (Student owner)
export const updateApplicationVisaChecklistItem = async (req, res, next) => {
  try {
    const { id, itemKey } = req.params;
    const { completed, documentUrl, documentName } = req.body || {};

    const result = await updateVisaChecklistItemHelper({
      appId: id,
      studentId: req.user._id,
      itemKey,
      completed,
      documentUrl,
      documentName,
    });

    if (!result) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }
    if (result.notFoundItem) {
      return res.status(404).json({ success: false, message: 'Checklist item not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Visa checklist updated.',
      data: { application: result.app },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit a new university application
// @route   POST /api/applications
// @access  Private
export const createApplication = async (req, res, next) => {
  try {
    const university = req.body.university || req.body.universityName;
    const program = req.body.program || req.body.programTitle;
    const {
      notes,
      logo,
      intake = '',
      country = '',
      degreeLevel = '',
      academicSnapshot = null,
      applicationType = 'direct',
      isFreeApplication = false,
      applicationFeeStatus = '',
      assignedFeeAgent = '',
      feeReceipt = '',
      feePaymentOrderId = '',
      documents = [],
      deductCredits = false,
      creditServiceCode = '',
    } = req.body;

    const cleanDegreeLevel = String(degreeLevel || '').trim();
    const cleanSnapshot =
      academicSnapshot && typeof academicSnapshot === 'object'
        ? {
            completedEducation: String(academicSnapshot.completedEducation || '').trim(),
            institution: String(academicSnapshot.institution || '').trim(),
            gpa: String(academicSnapshot.gpa || '').trim(),
            gpaScale: String(academicSnapshot.gpaScale || '4.0').trim(),
            englishTest: String(academicSnapshot.englishTest || 'IELTS').trim(),
            englishScore: String(academicSnapshot.englishScore || '').trim(),
          }
        : undefined;

    if (!university || !program) {
      return res.status(400).json({
        success: false,
        message: 'University name and program are required',
      });
    }

    const sanitizedDocuments = Array.isArray(documents)
      ? documents
          .filter((d) => d && typeof d === 'object' && String(d.name || '').trim() && String(d.url || d.fileUrl || '').trim())
          .map((d) => {
            const docUrl = String(d.url || d.fileUrl).trim();
            return {
              name: String(d.name).trim(),
              type: String(d.type || 'Supporting Document').trim(),
              url: docUrl,
              fileUrl: docUrl,
              originalName: String(d.originalName || d.name).trim(),
              mimeType: String(d.mimeType || '').trim(),
              size: Number(d.size) || 0,
              required: Boolean(d.required),
              verified: false,
              uploadedAt: d.uploadedAt ? new Date(d.uploadedAt) : new Date(),
            };
          })
      : [];

    if (applicationType === 'direct' && sanitizedDocuments.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Required supporting documents must be uploaded before submitting a direct application.',
      });
    }

    let creditService = null;
    let balanceAfter = undefined;
    const shouldDeduct = Boolean(deductCredits && applicationType === 'direct');
    if (shouldDeduct) {
      const code = creditServiceCode || (isFreeApplication ? 'UNIVERSITY_APPLICATION_FREE' : 'UNIVERSITY_APPLICATION_FREE');
      creditService = CREDIT_COSTS[code];
      if (!creditService) {
        return res.status(400).json({ success: false, message: 'Invalid application credit service code.' });
      }
    }

    let application;
    if (mongoose.connection.readyState === 1) {
      const dupFilter = {
        user: req.user._id,
        university: new RegExp(`^${String(university).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
        program: new RegExp(`^${String(program).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
        intake: String(intake || '').trim(),
        stage: { $ne: 'Rejected' },
      };
      if (cleanDegreeLevel) {
        dupFilter.degreeLevel = cleanDegreeLevel;
      }
      const existingDuplicate = await Application.findOne(dupFilter);
      if (existingDuplicate) {
        return res.status(409).json({
          success: false,
          message: `You already have an active application to ${university} for ${program}${cleanDegreeLevel ? ` (${cleanDegreeLevel})` : ''}.`,
        });
      }

      if (shouldDeduct && creditService) {
        const userDoc = await User.findById(req.user._id);
        if (!userDoc) {
          return res.status(404).json({ success: false, message: 'User not found' });
        }
        const breakdown = getActiveCreditsBreakdown(userDoc);
        if (breakdown.availableCredits < creditService.credits) {
          return res.status(400).json({
            success: false,
            message: `Insufficient Credits! Requires ${creditService.credits} CR (Available: ${breakdown.availableCredits} CR).`,
            requiredCredits: creditService.credits,
            availableCredits: breakdown.availableCredits,
          });
        }

        const balanceBefore = breakdown.availableCredits;
        let rem = creditService.credits;
        if (breakdown.freeCredits > 0) {
          const fromFree = Math.min(breakdown.freeCredits, rem);
          userDoc.freeCredits = Math.max(0, (userDoc.freeCredits ?? 0) - fromFree);
          rem -= fromFree;
        }
        if (rem > 0) {
          userDoc.paidCredits = Math.max(0, (userDoc.paidCredits ?? 0) - rem);
        }
        userDoc.totalUsedCredits = (userDoc.totalUsedCredits ?? 0) + creditService.credits;
        const afterBreakdown = getActiveCreditsBreakdown(userDoc);
        userDoc.walletCredits = afterBreakdown.availableCredits;
        balanceAfter = afterBreakdown.availableCredits;
        await userDoc.save();

        await CreditTransaction.create({
          transactionId: `CTX-APP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
          user: userDoc._id,
          type: 'USAGE',
          credits: -creditService.credits,
          balanceBefore,
          balanceAfter,
          referenceType: creditService.code,
          referenceId: `${university} - ${program}`,
          desc: `${creditService.name} (${creditService.credits} CR)`,
          status: 'COMPLETED',
        });
      }

      application = await Application.create({
        user: req.user._id,
        university,
        program,
        degreeLevel: cleanDegreeLevel,
        academicSnapshot: cleanSnapshot,
        notes: notes || '',
        logo: logo || '🎓',
        intake,
        country,
        applicationType,
        isFreeApplication: Boolean(isFreeApplication),
        applicationFeeStatus,
        assignedFeeAgent,
        feeReceipt,
        feePaymentOrderId,
        documents: sanitizedDocuments,
        stage: 'Submitted',
        progress: 25,
        steps: [
          { label: 'Submitted', date: 'Today', status: 'completed' },
          { label: 'Documents Uploaded & Under Review', date: 'In Progress', status: 'current' },
          { label: 'Department Evaluation', date: 'Pending', status: 'upcoming' },
          { label: 'Decision', date: 'Pending', status: 'upcoming' },
        ],
      });

      // Keep student profile GPA & English score in sync for reviewers & AI pre-checks
      if (cleanSnapshot && (cleanSnapshot.gpa || cleanSnapshot.englishScore)) {
        const profilePatch = {};
        if (cleanSnapshot.gpa) {
          profilePatch.gpa = cleanSnapshot.gpaScale && cleanSnapshot.gpaScale !== '%'
            ? `${cleanSnapshot.gpa} / ${cleanSnapshot.gpaScale}`
            : `${cleanSnapshot.gpa}${cleanSnapshot.gpaScale === '%' ? '%' : ''}`;
        }
        if (cleanSnapshot.englishScore) {
          profilePatch.ielts =
            cleanSnapshot.englishTest && cleanSnapshot.englishTest.toUpperCase() !== 'IELTS'
              ? `${cleanSnapshot.englishTest}: ${cleanSnapshot.englishScore}`
              : cleanSnapshot.englishScore;
        }
        if (cleanDegreeLevel) {
          profilePatch.targetCourse = `${cleanDegreeLevel} - ${program}`;
        }
        if (country) {
          profilePatch.targetCountry = country;
        }
        await User.findByIdAndUpdate(req.user._id, { $set: profilePatch }).catch(() => {});
      }

      // Mark linked university fee payment order as used for this application
      if (feePaymentOrderId) {
        try {
          const orderFilter = mongoose.isValidObjectId(feePaymentOrderId)
            ? { $or: [{ _id: feePaymentOrderId }, { orderId: feePaymentOrderId }], user: req.user._id }
            : { orderId: feePaymentOrderId, user: req.user._id };
          await PaymentOrder.updateOne(orderFilter, { consumedByApplicationId: application._id.toString() });
        } catch {}
      }

      // Notify user
      await Notification.create({
        user: req.user._id,
        title: 'Application Received',
        message: `Your application to ${university} for ${program} has been logged.`,
        type: 'info',
      });

      // Notify Admins
      try {
        const admins = await User.find({ role: 'admin' });
        for (const a of admins) {
          await Notification.create({
            user: a._id,
            title: 'New University Application Submitted',
            message: `A new application for ${university} (${program}) was submitted by ${req.user.name || 'Student'}.`,
            type: 'info',
            link: '/admin/applications',
            actionUrl: '/admin/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id ? application._id.toString() : '',
          });
        }
      } catch {}

      // Notify assigned agency if applicable
      if (req.body.assignedAgency) {
        try {
          application.assignedAgency = req.body.assignedAgency;
          await application.save();
          await Notification.create({
            user: req.body.assignedAgency,
            title: 'New Student Application Assigned',
            message: `A new application for ${university} (${program}) was submitted by ${req.user.name || 'Student'} and assigned to your agency.`,
            type: 'info',
            link: '/agency/applications',
            actionUrl: '/agency/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id ? application._id.toString() : '',
          });
        } catch {}
      }

      // Notify University Representative
      try {
        let uniRepUsers = [];
        if (application.universityId) {
          uniRepUsers = await User.find({
            role: { $in: ['university_rep', 'university representative', 'university'] },
            universityId: application.universityId,
          });
        }
        if (uniRepUsers.length === 0 && application.university) {
          const u = await University.findOne({ name: new RegExp(`^${application.university.trim()}$`, 'i') });
          if (u) {
            uniRepUsers = await User.find({
              role: { $in: ['university_rep', 'university representative', 'university'] },
              universityId: u._id,
            });
          }
        }
        for (const rep of uniRepUsers) {
          await Notification.create({
            user: rep._id,
            title: 'New Candidate Application Received',
            message: `A new application for ${application.program} was submitted by ${req.user.name || 'Student'}.`,
            type: 'info',
            link: '/university-rep/applications',
            actionUrl: '/university-rep/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id ? application._id.toString() : '',
          });
        }
      } catch {}
    } else {
      application = await devStore.createApplication({
        user: req.user._id,
        university,
        program,
        notes: notes || '',
        logo: logo || '🎓',
        intake,
        country,
        applicationType,
        isFreeApplication: Boolean(isFreeApplication),
        applicationFeeStatus,
        assignedFeeAgent,
        feeReceipt,
        feePaymentOrderId,
        documents: sanitizedDocuments,
        stage: 'Submitted',
        progress: 25,
        assignedAgency: req.body.assignedAgency || undefined,
      });

      if (feePaymentOrderId) {
        try {
          await devStore.updatePaymentOrder(feePaymentOrderId, {
            consumedByApplicationId: (application._id || application.id || '').toString(),
          });
        } catch {}
      }

      // Notify user
      await devStore.createNotification({
        userId: req.user._id,
        title: 'Application Received',
        message: `Your application to ${university} for ${program} has been logged.`,
        type: 'info',
      });

      // Notify Admins
      try {
        const admins = (await devStore.findUsers({ role: 'admin' })) || [];
        for (const a of admins) {
          await devStore.createNotification({
            userId: a._id,
            title: 'New University Application Submitted',
            message: `A new application for ${university} (${program}) was submitted by ${req.user.name || 'Student'}.`,
            type: 'info',
            link: '/admin/applications',
            actionUrl: '/admin/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id ? application._id.toString() : '',
          });
        }
      } catch {}

      // Notify assigned agency if applicable
      if (req.body.assignedAgency) {
        try {
          await devStore.createNotification({
            userId: req.body.assignedAgency,
            title: 'New Student Application Assigned',
            message: `A new application for ${university} (${program}) was submitted by ${req.user.name || 'Student'} and assigned to your agency.`,
            type: 'info',
            link: '/agency/applications',
            actionUrl: '/agency/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id ? application._id.toString() : '',
          });
        } catch {}
      }

      // Notify target University Representative in devStore
      try {
        const db = devStore.read();
        let targetUniId = application.universityId;
        if (!targetUniId && application.university) {
          const matchUni = (db.universities || []).find(
            (u) => u.name && u.name.toLowerCase() === application.university.toLowerCase()
          );
          if (matchUni) targetUniId = matchUni._id;
        }
        const uniReps = (db.users || []).filter(
          (u) =>
            ['university_rep', 'university representative', 'university'].includes(u.role) &&
            (targetUniId ? u.universityId?.toString() === targetUniId.toString() : false)
        );
        for (const rep of uniReps) {
          await devStore.createNotification({
            userId: rep._id,
            title: 'New Candidate Application Received',
            message: `A new application for ${application.program} was submitted by ${req.user.name || 'Student'}.`,
            type: 'info',
            link: '/university-rep/applications',
            actionUrl: '/university-rep/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id ? application._id.toString() : '',
          });
        }
      } catch {}
    }

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: {
        application,
        ...(balanceAfter !== undefined ? { balanceAfter } : {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update application status / stage / progress
// @route   PUT /api/applications/:id/status
// @access  Private (Admin, Agent, Agency, University)
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { stage, progress, steps, notes } = req.body;

    let application;
    if (mongoose.connection.readyState === 1) {
      application = await Application.findById(req.params.id);
      if (!application) {
        return res.status(404).json({
          success: false,
          message: 'Application not found',
        });
      }

      if (stage) application.stage = stage;
      if (progress !== undefined) application.progress = progress;
      if (steps) application.steps = steps;
      if (notes) application.notes = notes;

      application.isSeenByStudent = false;
      await application.save();

      // Clear student seen item for this updated application
      await StudentSeenItem.deleteMany({
        user: application.user,
        entityId: application._id.toString(),
      });

      // Notify the applicant with rich relation metadata
      await Notification.create({
        user: application.user,
        title: 'Application Status Updated',
        message: `Your application for ${application.university} is now: ${application.stage}`,
        type: application.stage === 'Accepted' ? 'success' : 'info',
        link: '/student/applications',
        actionUrl: '/student/applications',
        relatedEntityType: 'application',
        relatedEntityId: application._id.toString(),
      });

      // If application is assigned to an agency, reset seen and notify
      if (application.assignedAgency) {
        try {
          await AgencySeenItem.deleteMany({
            agency: application.assignedAgency,
            entityId: application._id.toString(),
          });
          await Notification.create({
            user: application.assignedAgency,
            title: 'Application Status Updated',
            message: `Application for ${application.university} is now: ${application.stage}`,
            type: 'info',
            link: '/agency/applications',
            actionUrl: '/agency/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id.toString(),
          });
        } catch {}
      }

      // Reset Uni Rep seen item for this updated application and notify Uni Rep
      try {
        await UniRepSeenItem.deleteMany({
          entityType: 'application',
          entityId: application._id.toString(),
        });

        let uniRepUsers = [];
        if (application.universityId) {
          uniRepUsers = await User.find({
            role: { $in: ['university_rep', 'university representative', 'university'] },
            universityId: application.universityId,
          });
        }
        if (uniRepUsers.length === 0 && application.university) {
          const u = await University.findOne({ name: new RegExp(`^${application.university.trim()}$`, 'i') });
          if (u) {
            uniRepUsers = await User.find({
              role: { $in: ['university_rep', 'university representative', 'university'] },
              universityId: u._id,
            });
          }
        }
        for (const rep of uniRepUsers) {
          await Notification.create({
            user: rep._id,
            title: 'Application Stage Updated',
            message: `Application for ${application.studentName || application.program || 'applicant'} stage changed to: ${application.stage}`,
            type: 'info',
            link: '/university-rep/applications',
            actionUrl: '/university-rep/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id.toString(),
          });
        }
      } catch {}
    } else {
      application = await devStore.findApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({
          success: false,
          message: 'Application not found',
        });
      }

      const updates = {};
      if (stage) updates.stage = stage;
      if (progress !== undefined) updates.progress = progress;
      if (steps) updates.steps = steps;
      if (notes) updates.notes = notes;
      updates.isSeenByStudent = false;

      application = await devStore.updateApplication(req.params.id, updates);

      const db = devStore.read();
      db.studentSeenItems = (db.studentSeenItems || []).filter(
        (item) => !(item.user === application.user?.toString() && item.entityId === req.params.id.toString())
      );
      if (application.assignedAgency) {
        db.agencySeenItems = (db.agencySeenItems || []).filter(
          (item) => !(item.agency?.toString() === application.assignedAgency?.toString() && item.entityId === req.params.id.toString())
        );
      }
      db.uniRepSeenItems = (db.uniRepSeenItems || []).filter(
        (item) => !(item.entityType === 'application' && item.entityId === req.params.id.toString())
      );
      devStore.write(db);

      // Notify the applicant with rich relation metadata
      await devStore.createNotification({
        userId: application.user,
        title: 'Application Status Updated',
        message: `Your application for ${application.university} is now: ${application.stage}`,
        type: application.stage === 'Accepted' ? 'success' : 'info',
        link: '/student/applications',
        actionUrl: '/student/applications',
        relatedEntityType: 'application',
        relatedEntityId: application._id ? application._id.toString() : req.params.id,
      });

      if (application.assignedAgency) {
        try {
          await devStore.createNotification({
            userId: application.assignedAgency,
            title: 'Application Status Updated',
            message: `Application for ${application.university} is now: ${application.stage}`,
            type: 'info',
            link: '/agency/applications',
            actionUrl: '/agency/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id ? application._id.toString() : req.params.id,
          });
        } catch {}
      }

      // Notify Uni Rep in devStore
      try {
        let targetUniId = application.universityId;
        if (!targetUniId && application.university) {
          const matchUni = (db.universities || []).find(
            (u) => u.name && u.name.toLowerCase() === application.university.toLowerCase()
          );
          if (matchUni) targetUniId = matchUni._id;
        }
        const uniReps = (db.users || []).filter(
          (u) =>
            ['university_rep', 'university representative', 'university'].includes(u.role) &&
            (targetUniId ? u.universityId?.toString() === targetUniId.toString() : false)
        );
        for (const rep of uniReps) {
          await devStore.createNotification({
            userId: rep._id,
            title: 'Application Stage Updated',
            message: `Application for ${application.studentName || application.program || 'applicant'} stage changed to: ${application.stage}`,
            type: 'info',
            link: '/university-rep/applications',
            actionUrl: '/university-rep/applications',
            relatedEntityType: 'application',
            relatedEntityId: application._id ? application._id.toString() : req.params.id,
          });
        }
      } catch {}
    }

    return res.status(200).json({
      success: true,
      message: 'Application status updated',
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};
