import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import Application from '../models/Application.js';
import Notification from '../models/Notification.js';
import StudentSeenItem from '../models/StudentSeenItem.js';
import University from '../models/University.js';
import User from '../models/User.js';
import devStore from './devStore.js';
import { APPLICATION_DOCS_DIR } from '../middleware/applicationDocMiddleware.js';
import { analyzeApplicationDocument } from '../services/geminiService.js';

export const STAGE_PROGRESS_DEFAULTS = {
  Submitted: 25,
  'Documents Pending': 35,
  'In Review': 65,
  Waitlisted: 80,
  Accepted: 100,
  Rejected: 100,
};

/**
 * Construct clean 4-step milestone array reflecting application stage transition.
 */
export const buildApplicationStepsForStage = (stage, customLabel = '') => {
  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  const stageClean = String(stage || 'Submitted').trim();

  if (stageClean === 'Documents Pending') {
    return [
      { label: 'Application Submitted', date: 'Completed', status: 'completed' },
      { label: customLabel || 'Document Re-upload Required', date: today, status: 'warning' },
      { label: 'Department Evaluation', date: 'On Hold', status: 'upcoming' },
      { label: 'Admission Decision', date: 'Pending', status: 'upcoming' },
    ];
  }
  if (stageClean === 'In Review') {
    return [
      { label: 'Application Submitted', date: 'Completed', status: 'completed' },
      { label: 'Documents Screened & Forwarded', date: today, status: 'completed' },
      { label: customLabel || 'University / Committee Review', date: 'In Progress', status: 'current' },
      { label: 'Admission Decision', date: 'Pending', status: 'upcoming' },
    ];
  }
  if (stageClean === 'Waitlisted') {
    return [
      { label: 'Application Submitted', date: 'Completed', status: 'completed' },
      { label: 'Documents Verified', date: 'Completed', status: 'completed' },
      { label: 'University Evaluation', date: 'Completed', status: 'completed' },
      { label: customLabel || 'Waitlisted for Seat Allocation', date: today, status: 'warning' },
    ];
  }
  if (stageClean === 'Accepted') {
    return [
      { label: 'Application Submitted', date: 'Completed', status: 'completed' },
      { label: 'Documents Verified', date: 'Completed', status: 'completed' },
      { label: 'University Evaluation', date: 'Completed', status: 'completed' },
      { label: customLabel || 'Admission Approved / Accepted', date: today, status: 'success' },
    ];
  }
  if (stageClean === 'Rejected') {
    return [
      { label: 'Application Submitted', date: 'Completed', status: 'completed' },
      { label: 'Documents Reviewed', date: 'Completed', status: 'completed' },
      { label: 'University Evaluation', date: 'Completed', status: 'completed' },
      { label: customLabel || 'Application Not Approved', date: today, status: 'warning' },
    ];
  }

  return [
    { label: 'Submitted', date: 'Today', status: 'completed' },
    { label: customLabel || 'Documents Uploaded & Under Review', date: 'In Progress', status: 'current' },
    { label: 'Department Evaluation', date: 'Pending', status: 'upcoming' },
    { label: 'Admission Decision', date: 'Pending', status: 'upcoming' },
  ];
};

const clearStudentSeenForApplication = async (studentId, appId) => {
  const idStr = String(appId || '');
  if (!studentId || !idStr) return;
  if (mongoose.connection.readyState === 1) {
    await StudentSeenItem.deleteMany({ user: studentId, entityId: idStr }).catch(() => {});
  } else {
    const db = devStore.read();
    db.studentSeenItems = (db.studentSeenItems || []).filter(
      (item) => !(String(item.user) === String(studentId) && String(item.entityId) === idStr)
    );
    devStore.write(db);
  }
};

const notifyUser = async ({ userId, title, message, type = 'info', link = '', entityType = 'application', entityId = '' }) => {
  if (!userId) return;
  if (mongoose.connection.readyState === 1) {
    await Notification.create({
      user: userId,
      title,
      message,
      type,
      link,
      actionUrl: link,
      relatedEntityType: entityType,
      relatedEntityId: String(entityId || ''),
    }).catch(() => {});
  } else {
    await devStore.createNotification({
      userId,
      title,
      message,
      type,
      link,
      actionUrl: link,
      relatedEntityType: entityType,
      relatedEntityId: String(entityId || ''),
    }).catch(() => {});
  }
};

const findLinkedUniReps = async (app) => {
  try {
    if (mongoose.connection.readyState === 1) {
      let uniId = app.universityId;
      if (!uniId && app.university) {
        const u = await University.findOne({ name: new RegExp(`^${app.university.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).select('_id');
        if (u) uniId = u._id;
      }
      if (!uniId) return [];
      return await User.find({
        role: { $in: ['university_rep', 'university representative', 'university'] },
        universityId: uniId,
      }).select('_id name');
    }
    const db = devStore.read();
    let uniId = app.universityId;
    if (!uniId && app.university) {
      const u = (db.universities || []).find((item) => item.name?.toLowerCase().trim() === app.university.toLowerCase().trim());
      if (u) uniId = u._id;
    }
    return (db.users || []).filter(
      (u) => ['university_rep', 'university representative', 'university'].includes(u.role) && uniId && String(u.universityId) === String(uniId)
    );
  } catch {
    return [];
  }
};

/**
 * Shared stage & assignment updater across Admin, Uni Rep, and Agent review flows.
 */
export const updateApplicationStageHelper = async ({
  appId,
  stage,
  progress,
  assignedAgent,
  notes,
  stepLabel,
  actorUser,
}) => {
  const actorRole = actorUser?.role || 'admin';
  const actorName = actorUser?.name || 'Reviewer';
  let app = null;
  let prevStage = '';
  let prevAgent = '';

  if (mongoose.connection.readyState === 1) {
    app = await Application.findById(appId);
    if (!app) return null;

    prevStage = app.stage;
    prevAgent = app.assignedAgent ? String(app.assignedAgent) : '';

    if (stage) app.stage = stage;
    if (progress !== undefined && progress !== null) {
      app.progress = Number(progress);
    } else if (stage && STAGE_PROGRESS_DEFAULTS[stage] !== undefined) {
      app.progress = STAGE_PROGRESS_DEFAULTS[stage];
    }

    if (assignedAgent !== undefined) {
      app.assignedAgent = assignedAgent || undefined;
    }
    if (notes !== undefined && String(notes).trim() !== '') {
      app.notes = notes;
      if (!Array.isArray(app.internalNotes)) app.internalNotes = [];
      app.internalNotes.push({
        text: `[${actorRole.toUpperCase()} - ${stage || app.stage}] ${String(notes).trim()}`,
        author: actorName,
        createdAt: new Date(),
      });
    }

    if (stage || stepLabel) {
      app.steps = buildApplicationStepsForStage(stage || app.stage, stepLabel || '');
    }

    if (actorRole === 'admin') {
      app.isSeenByAdmin = true;
      app.adminSeenAt = new Date();
    }
    app.isSeenByStudent = false;
    await app.save();
  } else {
    app = await devStore.findApplicationById(appId);
    if (!app) return null;
    prevStage = app.stage;
    prevAgent = app.assignedAgent ? String(app.assignedAgent) : '';

    const updates = { isSeenByStudent: false };
    if (stage) updates.stage = stage;
    if (progress !== undefined && progress !== null) {
      updates.progress = Number(progress);
    } else if (stage && STAGE_PROGRESS_DEFAULTS[stage] !== undefined) {
      updates.progress = STAGE_PROGRESS_DEFAULTS[stage];
    }
    if (assignedAgent !== undefined) updates.assignedAgent = assignedAgent || undefined;
    if (notes !== undefined && String(notes).trim() !== '') updates.notes = notes;
    if (stage || stepLabel) updates.steps = buildApplicationStepsForStage(stage || app.stage, stepLabel || '');
    app = await devStore.updateApplication(appId, updates);
  }

  await clearStudentSeenForApplication(app.user, app._id || appId);

  // Notify Student on stage or note change
  const stageChanged = stage && stage !== prevStage;
  const studentNotifType =
    app.stage === 'Accepted'
      ? 'success'
      : app.stage === 'Rejected' || app.stage === 'Documents Pending'
      ? 'warning'
      : 'info';

  await notifyUser({
    userId: app.user,
    title: stageChanged ? `Application ${app.stage}` : 'Application Update',
    message: `Your application to ${app.university} (${app.program}) is now "${app.stage}"${
      notes && String(notes).trim() ? ` — Note: ${String(notes).trim()}` : ''
    }.`,
    type: studentNotifType,
    link: '/student/applications',
    entityId: app._id || appId,
  });

  // Notify newly assigned Agent
  if (assignedAgent && String(assignedAgent) !== prevAgent) {
    await notifyUser({
      userId: assignedAgent,
      title: 'Application Assigned for Verification',
      message: `${app.university} (${app.program}) was assigned to you by ${actorName}.`,
      type: 'info',
      link: '/agent/applications',
      entityId: app._id || appId,
    });
  }

  // Notify University Rep when forwarded In Review by Admin
  if (actorRole === 'admin' && app.stage === 'In Review') {
    const reps = await findLinkedUniReps(app);
    for (const rep of reps) {
      await notifyUser({
        userId: rep._id,
        title: 'Verified Application Ready for Admission Review',
        message: `${app.program} candidate documents were screened by Admify Admin and moved to In Review.`,
        type: 'info',
        link: '/university-rep/applications',
        entityId: app._id || appId,
      });
    }
  }

  return { app, prevStage };
};

/**
 * Shared per-document Verify / Reject helper for Admin, Uni Rep, and Agent.
 */
export const reviewApplicationDocumentHelper = async ({
  appId,
  docId,
  status,
  reviewNote = '',
  actorUser,
}) => {
  const normalizedStatus = String(status || '').toUpperCase().trim();
  if (!['PENDING', 'VERIFIED', 'REJECTED'].includes(normalizedStatus)) {
    throw new Error('Invalid document verification status. Must be PENDING, VERIFIED, or REJECTED.');
  }

  const actorRole = actorUser?.role || 'admin';
  const actorName = actorUser?.name || 'Reviewer';

  let app = null;
  let targetDoc = null;

  if (mongoose.connection.readyState === 1) {
    app = await Application.findById(appId);
    if (!app) return null;

    if (!Array.isArray(app.documents)) app.documents = [];
    const idx = app.documents.findIndex(
      (d, i) => (d._id && String(d._id) === String(docId)) || String(i) === String(docId)
    );
    if (idx === -1) return { notFoundDoc: true };

    targetDoc = app.documents[idx];
    targetDoc.status = normalizedStatus;
    targetDoc.verified = normalizedStatus === 'VERIFIED';
    targetDoc.reviewNote = String(reviewNote || '').trim();
    targetDoc.reviewedByRole = actorRole;
    targetDoc.reviewedByName = actorName;
    targetDoc.reviewedAt = new Date();

    if (normalizedStatus === 'REJECTED' && !['Accepted', 'Rejected'].includes(app.stage)) {
      app.stage = 'Documents Pending';
      app.progress = 35;
      app.steps = buildApplicationStepsForStage('Documents Pending', `Re-upload Needed: ${targetDoc.name}`);
    } else if (
      normalizedStatus === 'VERIFIED' &&
      app.documents.length > 0 &&
      app.documents.every((d) => (d.status || (d.verified ? 'VERIFIED' : 'PENDING')) === 'VERIFIED') &&
      app.stage === 'Documents Pending'
    ) {
      app.stage = 'Submitted';
      app.progress = 50;
      app.steps = buildApplicationStepsForStage('Submitted', 'All Documents Verified');
    }

    app.isSeenByStudent = false;
    await app.save();
  } else {
    app = await devStore.findApplicationById(appId);
    if (!app) return null;
    const docs = Array.isArray(app.documents) ? [...app.documents] : [];
    const idx = docs.findIndex(
      (d, i) => (d._id && String(d._id) === String(docId)) || String(i) === String(docId)
    );
    if (idx === -1) return { notFoundDoc: true };

    docs[idx] = {
      ...docs[idx],
      status: normalizedStatus,
      verified: normalizedStatus === 'VERIFIED',
      reviewNote: String(reviewNote || '').trim(),
      reviewedByRole: actorRole,
      reviewedByName: actorName,
      reviewedAt: new Date().toISOString(),
    };
    targetDoc = docs[idx];

    const updates = { documents: docs, isSeenByStudent: false };
    if (normalizedStatus === 'REJECTED' && !['Accepted', 'Rejected'].includes(app.stage)) {
      updates.stage = 'Documents Pending';
      updates.progress = 35;
      updates.steps = buildApplicationStepsForStage('Documents Pending', `Re-upload Needed: ${targetDoc.name}`);
    }
    app = await devStore.updateApplication(appId, updates);
  }

  await clearStudentSeenForApplication(app.user, app._id || appId);

  if (normalizedStatus === 'REJECTED') {
    await notifyUser({
      userId: app.user,
      title: 'Document Re-upload Required',
      message: `"${targetDoc.name}" for ${app.university} was marked as rejected${
        reviewNote ? `: ${reviewNote}` : '.'
      } Please upload a clear corrected file.`,
      type: 'warning',
      link: '/student/direct-applications',
      entityId: app._id || appId,
    });
  } else if (normalizedStatus === 'VERIFIED') {
    const allVerified =
      Array.isArray(app.documents) &&
      app.documents.length > 0 &&
      app.documents.every((d) => (d.status || (d.verified ? 'VERIFIED' : 'PENDING')) === 'VERIFIED');
    if (allVerified) {
      await notifyUser({
        userId: app.user,
        title: 'All Application Documents Verified',
        message: `All ${app.documents.length} uploaded documents for ${app.university} (${app.program}) have been verified.`,
        type: 'success',
        link: '/student/applications',
        entityId: app._id || appId,
      });
    }
  }

  return { app, doc: targetDoc };
};

/**
 * Run Gemini multimodal AI verification across an application's uploaded documents.
 */
export const aiVerifyApplicationDocumentsHelper = async ({ appId }) => {
  let app = null;
  let studentProfile = {};

  if (mongoose.connection.readyState === 1) {
    app = await Application.findById(appId).populate('user', 'name email gpa ielts targetCountry');
    if (!app) return null;
    studentProfile = app.user || {};
  } else {
    app = await devStore.findApplicationById(appId);
    if (!app) return null;
    if (app.user) {
      studentProfile = (await devStore.findUserById(app.user)) || {};
    }
  }

  const docs = Array.isArray(app.documents) ? app.documents : [];
  for (let i = 0; i < docs.length; i += 1) {
    const doc = docs[i];
    const docUrl = String(doc.url || doc.fileUrl || '');
    const filename = docUrl.includes('/api/applications/documents/')
      ? path.basename(docUrl.split('?')[0])
      : '';
    const resolvedPath = filename ? path.resolve(APPLICATION_DOCS_DIR, filename) : '';
    const fileExists = Boolean(resolvedPath && resolvedPath.startsWith(APPLICATION_DOCS_DIR + path.sep) && fs.existsSync(resolvedPath));

    const aiResult = await analyzeApplicationDocument({
      filePath: fileExists ? resolvedPath : null,
      mimeType: doc.mimeType || (filename.endsWith('.pdf') ? 'application/pdf' : 'image/png'),
      expectedLabel: doc.name || doc.originalName || 'Supporting Document',
      expectedType: doc.type || 'Supporting Document',
      studentProfile: {
        name: studentProfile.name || '',
        gpa: studentProfile.gpa || '',
        ielts: studentProfile.ielts || '',
      },
      university: app.university,
      program: app.program,
    });

    doc.aiVerification = {
      verdict: aiResult.verdict,
      summary: aiResult.summary,
      confidence: aiResult.confidence,
      checkedAt: new Date(),
    };
  }

  if (mongoose.connection.readyState === 1) {
    app.markModified('documents');
    await app.save();
  } else {
    app = await devStore.updateApplication(appId, { documents: docs });
  }

  return app;
};
