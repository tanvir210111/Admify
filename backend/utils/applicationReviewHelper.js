import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import Application from '../models/Application.js';
import Notification from '../models/Notification.js';
import StudentSeenItem from '../models/StudentSeenItem.js';
import AdminSeenItem from '../models/AdminSeenItem.js';
import AgentSeenItem from '../models/AgentSeenItem.js';
import UniRepSeenItem from '../models/UniRepSeenItem.js';
import University from '../models/University.js';
import User from '../models/User.js';
import devStore from './devStore.js';
import { APPLICATION_DOCS_DIR } from '../middleware/applicationDocMiddleware.js';
import { analyzeApplicationDocument } from '../services/geminiService.js';

export const STAGE_PROGRESS_DEFAULTS = {
  Submitted: 25,
  'Documents Pending': 35,
  'Forwarded to Agent': 50,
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
  if (stageClean === 'Forwarded to Agent') {
    return [
      { label: 'Application Submitted', date: 'Completed', status: 'completed' },
      { label: 'Documents Screened by Admin', date: today, status: 'completed' },
      { label: customLabel || 'Forwarded to Agent for University Submission', date: 'In Progress', status: 'current' },
      { label: 'University Review & Decision', date: 'Pending', status: 'upcoming' },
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
 * Enrich an array of applications with `hasLinkedUniRep` and `universityWebsite`.
 */
export const enrichApplicationsWithUniRepStatus = async (applications = []) => {
  if (!Array.isArray(applications) || applications.length === 0) return [];
  const plainApps = applications.map((a) => (a.toObject ? a.toObject() : { ...a }));

  try {
    if (mongoose.connection.readyState === 1) {
      const repUsers = await User.find({
        role: { $in: ['university_rep', 'university representative', 'university'] },
        universityId: { $ne: null },
      })
        .select('universityId name email')
        .lean();
      const repByUniId = new Map();
      repUsers.forEach((u) => {
        const key = String(u.universityId);
        if (!repByUniId.has(key)) repByUniId.set(key, []);
        repByUniId.get(key).push(u);
      });
      const uniDocs = await University.find({}).select('name website').lean();
      const uniById = new Map();
      const uniByName = new Map();
      uniDocs.forEach((u) => {
        uniById.set(String(u._id), u);
        if (u.name) uniByName.set(u.name.toLowerCase().trim(), u);
      });

      return plainApps.map((item) => {
        const matchedUni =
          (item.universityId && uniById.get(String(item.universityId))) ||
          (item.university && uniByName.get(String(item.university).toLowerCase().trim())) ||
          null;
        const resolvedUniId = item.universityId || matchedUni?._id;
        const reps = resolvedUniId ? (repByUniId.get(String(resolvedUniId)) || []) : [];
        return {
          ...item,
          hasLinkedUniRep: reps.length > 0,
          linkedUniRepName: reps[0]?.name || '',
          linkedUniRepEmail: reps[0]?.email || '',
          universityWebsite: matchedUni?.website || item.universityWebsite || '',
        };
      });
    }

    const db = devStore.read();
    const repUniIdSet = new Set(
      (db.users || [])
        .filter((u) => ['university_rep', 'university representative', 'university'].includes(u.role) && u.universityId)
        .map((u) => String(u.universityId))
    );
    const uniByName = new Map();
    const uniById = new Map();
    (db.universities || []).forEach((u) => {
      uniById.set(String(u._id), u);
      if (u.name) uniByName.set(u.name.toLowerCase().trim(), u);
    });
    return plainApps.map((item) => {
      const matchedUni =
        (item.universityId && uniById.get(String(item.universityId))) ||
        (item.university && uniByName.get(String(item.university).toLowerCase().trim())) ||
        null;
      const resolvedUniId = item.universityId || matchedUni?._id;
      return {
        ...item,
        hasLinkedUniRep: Boolean(resolvedUniId && repUniIdSet.has(String(resolvedUniId))),
        universityWebsite: matchedUni?.website || item.universityWebsite || '',
      };
    });
  } catch {
    return plainApps;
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
  forwardTarget,
  notes,
  stepLabel,
  externalPortalRef,
  actorUser,
}) => {
  const actorRole = actorUser?.role || 'admin';
  const actorName = actorUser?.name || 'Reviewer';
  let app = null;
  let prevStage = '';
  let prevAgent = '';
  let repsForApp = [];
  let assignedAgentDoc = null;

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
    if (externalPortalRef !== undefined && String(externalPortalRef).trim() !== '') {
      app.externalPortalRef = String(externalPortalRef).trim();
      app.externalSubmittedAt = new Date();
      app.externalSubmittedBy = actorName;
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

    repsForApp = await findLinkedUniReps(app);
    const effectiveAgentId = assignedAgent || app.assignedAgent;
    if (effectiveAgentId) {
      assignedAgentDoc = await User.findById(effectiveAgentId).select('_id name email').lean().catch(() => null);
    }

    if ((app.stage === 'Forwarded to Agent' || app.stage === 'In Review') && actorRole === 'admin' && effectiveAgentId) {
      app.forwardedToRole = 'agent';
      app.forwardedToName = 'Agent';
      app.forwardedAt = new Date();
      app.forwardedBy = actorName;
    } else if (app.stage === 'In Review' && actorRole === 'agent') {
      if (repsForApp.length > 0) {
        app.forwardedToRole = 'university_rep';
        app.forwardedToName = repsForApp.map((r) => r.name).join(', ');
        app.forwardedAt = new Date();
        app.forwardedBy = actorName;
      } else {
        app.forwardedToRole = 'external_portal';
        app.forwardedToName = `${app.university}${app.externalPortalRef ? ` (Ref: ${app.externalPortalRef})` : ''}`;
        app.forwardedAt = new Date();
        app.forwardedBy = actorName;
      }
    }

    if (actorRole === 'admin') {
      app.isSeenByAdmin = true;
      app.adminSeenAt = new Date();
    } else if (actorRole === 'agent') {
      app.isSeenByAdmin = false;
      await AdminSeenItem.deleteMany({ entityType: 'application', entityId: String(app._id) }).catch(() => {});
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
    if (externalPortalRef !== undefined && String(externalPortalRef).trim() !== '') {
      updates.externalPortalRef = String(externalPortalRef).trim();
      updates.externalSubmittedAt = new Date().toISOString();
      updates.externalSubmittedBy = actorName;
    }
    if (notes !== undefined && String(notes).trim() !== '') updates.notes = notes;
    if (stage || stepLabel) updates.steps = buildApplicationStepsForStage(stage || app.stage, stepLabel || '');
    if (actorRole === 'agent') updates.isSeenByAdmin = false;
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
      app.externalPortalRef ? ` (Uni Portal Ref: ${app.externalPortalRef})` : ''
    }${notes && String(notes).trim() ? ` — Note: ${String(notes).trim()}` : ''}.`,
    type: studentNotifType,
    link: '/student/applications',
    entityId: app._id || appId,
  });

  // Notify newly assigned Agent (and clear seen marker when Admin forwards to Agent)
  const targetModeClean = String(forwardTarget || '').toLowerCase().trim();
  const targetAgentId = assignedAgent || (targetModeClean === 'agent' ? app.assignedAgent : null);
  const isAgentForward = actorRole === 'admin' && (targetModeClean === 'agent' || app.stage === 'Forwarded to Agent');
  if (targetAgentId && (String(targetAgentId) !== prevAgent || isAgentForward)) {
    if (mongoose.connection.readyState === 1) {
      await AgentSeenItem.deleteMany({ agent: targetAgentId, entityType: 'application', entityId: String(app._id) }).catch(() => {});
    }
    await notifyUser({
      userId: targetAgentId,
      title: isAgentForward ? 'Application Forwarded to Agent' : 'Application Assigned for Verification',
      message: `${app.university} (${app.program}) was ${isAgentForward ? 'forwarded to Agent for university submission' : 'assigned to you'} by ${actorName}.`,
      type: 'info',
      link: '/agent/applications',
      entityId: app._id || appId,
    });
  }

  // Forward / notify University Rep ONLY when Agent forwards (Admin forwards to Agent only)
  if (app.stage === 'In Review' && actorRole === 'agent') {
    const reps = repsForApp.length > 0 ? repsForApp : await findLinkedUniReps(app);
    for (const rep of reps) {
      if (mongoose.connection.readyState === 1) {
        await UniRepSeenItem.deleteMany({ user: rep._id, entityType: 'application', entityId: String(app._id) }).catch(() => {});
      }
      await notifyUser({
        userId: rep._id,
        title: 'Verified Application Ready for Admission Review',
        message: `${app.program} candidate documents were verified by Agent and forwarded to In Review.`,
        type: 'info',
        link: '/university-rep/applications',
        entityId: app._id || appId,
      });
    }

    if (actorRole === 'agent' && mongoose.connection.readyState === 1) {
      const admins = await User.find({ role: 'admin' }).select('_id');
      for (const a of admins) {
        await notifyUser({
          userId: a._id,
          title: reps.length > 0 ? 'Agent Forwarded Case to Uni Rep' : 'Agent Applied Externally to University',
          message:
            reps.length > 0
              ? `Agent ${actorName} verified ${app.university} (${app.program}) and forwarded it to the University Representative.`
              : `Agent ${actorName} verified & submitted ${app.university} (${app.program}) externally (No Uni Rep on Admify)${
                  app.externalPortalRef ? ` • Ref: ${app.externalPortalRef}` : ''
                }.`,
          type: 'info',
          link: '/admin/applications',
          entityId: app._id || appId,
        });
      }
    }
  } else if (actorRole === 'agent' && mongoose.connection.readyState === 1) {
    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const a of admins) {
      await notifyUser({
        userId: a._id,
        title: 'Agent Updated Application Stage',
        message: `Agent ${actorName} updated ${app.university} (${app.program}) to "${app.stage}".`,
        type: 'info',
        link: '/admin/applications',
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

/**
 * Generate country-tailored Visa & Pre-Departure checklist items after offer acceptance.
 */
export const buildDefaultVisaChecklist = (country = '', university = '') => {
  const c = String(country || '').toLowerCase();
  const u = String(university || '').toLowerCase();

  if (c.includes('germany') || u.includes('munich') || u.includes('heidelberg') || u.includes('iu international')) {
    return [
      { key: 'admission_letter', title: 'Official Admission Letter (Zulassungsbescheid)', description: 'Download and print your signed offer letter for embassy visa filing.', required: true, completed: true },
      { key: 'blocked_account', title: 'German Blocked Account (Sperrkonto — €11,904)', description: 'Open Expatrio / Coracle blocked account and upload confirmation PDF.', required: true, completed: false },
      { key: 'health_insurance', title: 'German Student Health Insurance', description: 'Obtain incoming travel + public statutory health coverage (TK / AOK / Mawista).', required: true, completed: false },
      { key: 'visa_appointment', title: 'National Student Visa (Type D) Biometrics', description: 'Book German Embassy / VFS appointment and submit original academic files.', required: true, completed: false },
      { key: 'accommodation_travel', title: 'Studentenwerk Housing & Pre-Departure', description: 'Confirm city registration (Anmeldung) plan, dorm booking, and flight.', required: false, completed: false },
    ];
  }

  if (c.includes('united kingdom') || c.includes('uk') || u.includes('coventry') || u.includes('greenwich') || u.includes('oxford') || u.includes('imperial')) {
    return [
      { key: 'cas_letter', title: 'CAS (Confirmation of Acceptance for Studies)', description: 'Confirm passport & deposit details so the university issues your CAS number.', required: true, completed: false },
      { key: 'ihs_surcharge', title: 'Immigration Health Surcharge (IHS) Receipt', description: 'Complete UKVI IHS healthcare fee payment and save reference number.', required: true, completed: false },
      { key: 'tb_test', title: 'UKVI Approved TB Test Certificate', description: 'Complete tuberculosis screening at IOM / approved clinic.', required: true, completed: false },
      { key: 'financial_proof', title: '28-Day Bank Solvency Statement', description: 'Ensure tuition balance + UKVI living maintenance funds held for 28+ consecutive days.', required: true, completed: false },
      { key: 'uk_visa', title: 'UK Student Route Visa & Biometrics', description: 'Submit UKVI online application and attend VFS biometrics appointment.', required: true, completed: false },
    ];
  }

  if (c.includes('canada') || u.includes('toronto') || u.includes('ubc') || u.includes('windsor')) {
    return [
      { key: 'loa_pal', title: 'Official LOA & Provincial Attestation Letter (PAL)', description: 'Confirm your signed Offer Letter and PAL from the institution.', required: true, completed: true },
      { key: 'gic_funds', title: 'GIC Certificate & Tuition Fee Receipt', description: 'Provide proof of CAD $20,635+ living funds / GIC and first-year tuition receipt.', required: true, completed: false },
      { key: 'medical_exam', title: 'IRCC Upfront Medical Exam (IME)', description: 'Complete panel physician exam and upload eMedical information sheet.', required: true, completed: false },
      { key: 'study_permit', title: 'Canada Study Permit & Biometrics', description: 'Submit IRCC portal application and complete VAC biometrics.', required: true, completed: false },
    ];
  }

  if (c.includes('united states') || c.includes('usa') || u.includes('stanford') || u.includes('mit') || u.includes('arizona') || u.includes('texas')) {
    return [
      { key: 'i20_form', title: 'Signed Form I-20 Issuance', description: 'Submit financial affidavit to receive your official Form I-20.', required: true, completed: false },
      { key: 'sevis_fee', title: 'SEVIS I-901 Fee Receipt', description: 'Pay US $350 SEVIS fee and download confirmation receipt.', required: true, completed: false },
      { key: 'ds160_visa', title: 'DS-160 Confirmation & F-1 Visa Interview', description: 'Complete DS-160 and schedule US Embassy consular interview.', required: true, completed: false },
      { key: 'immunization', title: 'Campus Housing & Immunization Clearance', description: 'Submit vaccination forms and confirm campus arrival check-in.', required: false, completed: false },
    ];
  }

  return [
    { key: 'official_offer', title: 'Official Admission / Offer Letter Verified', description: 'Keep signed admission offer ready for embassy / immigration submission.', required: true, completed: true },
    { key: 'financial_solvency', title: 'Proof of Financial Means / Bank Solvency', description: 'Upload recent bank solvency or scholarship funding proof covering tuition & living.', required: true, completed: false },
    { key: 'health_insurance', title: 'International Student Health Insurance', description: 'Arrange valid health/travel insurance for your study destination.', required: true, completed: false },
    { key: 'visa_permit', title: 'Student Visa / Residence Permit Application', description: 'Submit embassy / immigration visa application and upload submission slip.', required: true, completed: false },
    { key: 'housing_arrival', title: 'Accommodation & Flight Itinerary', description: 'Finalize student housing reservation and pre-departure orientation.', required: false, completed: false },
  ];
};

/**
 * Attach official Offer Letter PDF/image by Admin or University Rep and issue Offer to Student.
 */
export const attachOfferLetterHelper = async ({ appId, offerData, actorUser }) => {
  const actorRole = actorUser?.role || 'admin';
  const actorName = actorUser?.name || 'Admify Reviewer';
  const offerType = ['UNCONDITIONAL', 'CONDITIONAL'].includes(String(offerData?.offerType || '').toUpperCase())
    ? String(offerData.offerType).toUpperCase()
    : 'UNCONDITIONAL';

  const offerPayload = {
    title: String(offerData?.title || `${offerType === 'CONDITIONAL' ? 'Conditional' : 'Unconditional'} Offer Letter`).trim(),
    offerType,
    url: String(offerData?.url || '').trim(),
    originalName: String(offerData?.originalName || 'Offer_Letter.pdf').trim(),
    mimeType: String(offerData?.mimeType || 'application/pdf').trim(),
    size: Number(offerData?.size) || 0,
    conditions: String(offerData?.conditions || '').trim(),
    uploadedByRole: actorRole,
    uploadedByName: actorName,
    uploadedAt: new Date(),
  };

  let app = null;
  if (mongoose.connection.readyState === 1) {
    app = await Application.findById(appId);
    if (!app) return null;

    app.offerLetter = offerPayload;
    app.stage = 'Accepted';
    app.progress = 100;
    app.steps = buildApplicationStepsForStage('Accepted', `${offerPayload.title} Issued`);
    if (!app.offerAcceptance || !app.offerAcceptance.status) {
      app.offerAcceptance = { status: 'PENDING', respondedAt: null, note: '' };
    }
    app.isSeenByStudent = false;
    await app.save();
  } else {
    app = await devStore.findApplicationById(appId);
    if (!app) return null;
    app = await devStore.updateApplication(appId, {
      offerLetter: { ...offerPayload, uploadedAt: new Date().toISOString() },
      stage: 'Accepted',
      progress: 100,
      steps: buildApplicationStepsForStage('Accepted', `${offerPayload.title} Issued`),
      offerAcceptance: app.offerAcceptance || { status: 'PENDING', respondedAt: null, note: '' },
      isSeenByStudent: false,
    });
  }

  await clearStudentSeenForApplication(app.user, app._id || appId);

  await notifyUser({
    userId: app.user,
    title: 'Official Offer Letter Issued!',
    message: `${app.university} (${app.program}) issued your ${offerPayload.title}. Accept the offer to unlock your Visa & Pre-Departure Checklist.`,
    type: 'success',
    link: '/student/applications',
    entityId: app._id || appId,
  });

  return app;
};

/**
 * Student accepts or declines an issued admission offer; acceptance initializes Visa Checklist.
 */
export const respondToOfferHelper = async ({ appId, studentId, decision, note = '' }) => {
  const normalized = String(decision || '').toUpperCase().trim();
  if (!['ACCEPTED', 'DECLINED'].includes(normalized)) {
    throw new Error('Decision must be ACCEPTED or DECLINED.');
  }

  let app = null;
  if (mongoose.connection.readyState === 1) {
    app = await Application.findOne({ _id: appId, user: studentId });
    if (!app) return null;

    if (app.stage !== 'Accepted' && !app.offerLetter?.url) {
      throw new Error('Offer acceptance is available once an application is Accepted or an Offer Letter is issued.');
    }

    app.offerAcceptance = {
      status: normalized,
      respondedAt: new Date(),
      note: String(note || '').trim(),
    };

    if (normalized === 'ACCEPTED') {
      if (!Array.isArray(app.visaChecklist) || app.visaChecklist.length === 0) {
        app.visaChecklist = buildDefaultVisaChecklist(app.country, app.university);
      }
      app.steps = buildApplicationStepsForStage('Accepted', 'Offer Accepted • Visa & Pre-Departure Active');
    } else {
      app.steps = buildApplicationStepsForStage('Accepted', 'Offer Declined by Student');
    }

    app.isSeenByAdmin = false;
    await app.save();
  } else {
    app = await devStore.findApplicationById(appId);
    if (!app || String(app.user) !== String(studentId)) return null;
    const checklist =
      normalized === 'ACCEPTED'
        ? (Array.isArray(app.visaChecklist) && app.visaChecklist.length > 0
            ? app.visaChecklist
            : buildDefaultVisaChecklist(app.country, app.university))
        : (app.visaChecklist || []);

    app = await devStore.updateApplication(appId, {
      offerAcceptance: {
        status: normalized,
        respondedAt: new Date().toISOString(),
        note: String(note || '').trim(),
      },
      visaChecklist: checklist,
      isSeenByAdmin: false,
    });
  }

  // Notify Admins + Uni Reps + Assigned Agent
  if (mongoose.connection.readyState === 1) {
    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const a of admins) {
      await notifyUser({
        userId: a._id,
        title: normalized === 'ACCEPTED' ? 'Student Accepted Admission Offer' : 'Student Declined Offer',
        message: `Student ${normalized === 'ACCEPTED' ? 'accepted' : 'declined'} the offer for ${app.university} (${app.program}).`,
        type: normalized === 'ACCEPTED' ? 'success' : 'warning',
        link: '/admin/applications',
        entityId: app._id || appId,
      });
    }
  }
  const reps = await findLinkedUniReps(app);
  for (const rep of reps) {
    await notifyUser({
      userId: rep._id,
      title: normalized === 'ACCEPTED' ? 'Applicant Accepted Offer' : 'Applicant Declined Offer',
      message: `Applicant ${normalized === 'ACCEPTED' ? 'confirmed enrollment for' : 'declined'} ${app.program}.`,
      type: normalized === 'ACCEPTED' ? 'success' : 'warning',
      link: '/university-rep/applications',
      entityId: app._id || appId,
    });
  }
  if (app.assignedAgent) {
    await notifyUser({
      userId: app.assignedAgent,
      title: normalized === 'ACCEPTED' ? 'Offer Accepted — Visa Phase Started' : 'Offer Declined',
      message: `${app.university} (${app.program}) offer was ${normalized.toLowerCase()} by the student.`,
      type: 'info',
      link: '/agent/applications',
      entityId: app._id || appId,
    });
  }

  return app;
};

/**
 * Update completion or attached document on a Student Visa Checklist item.
 */
export const updateVisaChecklistItemHelper = async ({ appId, studentId, itemKey, completed, documentUrl, documentName }) => {
  let app = null;

  if (mongoose.connection.readyState === 1) {
    app = await Application.findOne({ _id: appId, user: studentId });
    if (!app) return null;

    if (!Array.isArray(app.visaChecklist) || app.visaChecklist.length === 0) {
      app.visaChecklist = buildDefaultVisaChecklist(app.country, app.university);
    }

    const idx = app.visaChecklist.findIndex((item) => item.key === itemKey || String(item._id) === String(itemKey));
    if (idx === -1) return { notFoundItem: true };

    if (completed !== undefined) app.visaChecklist[idx].completed = Boolean(completed);
    if (documentUrl !== undefined) {
      app.visaChecklist[idx].documentUrl = String(documentUrl || '').trim();
      if (documentUrl && completed === undefined) {
        app.visaChecklist[idx].completed = true;
      }
    }
    if (documentName !== undefined) app.visaChecklist[idx].documentName = String(documentName || '').trim();
    app.visaChecklist[idx].updatedAt = new Date();
    app.markModified('visaChecklist');
    await app.save();
  } else {
    app = await devStore.findApplicationById(appId);
    if (!app || String(app.user) !== String(studentId)) return null;

    const list = Array.isArray(app.visaChecklist) && app.visaChecklist.length > 0
      ? [...app.visaChecklist]
      : buildDefaultVisaChecklist(app.country, app.university);
    const idx = list.findIndex((item) => item.key === itemKey || String(item._id) === String(itemKey));
    if (idx === -1) return { notFoundItem: true };

    list[idx] = {
      ...list[idx],
      ...(completed !== undefined ? { completed: Boolean(completed) } : {}),
      ...(documentUrl !== undefined ? { documentUrl: String(documentUrl || '').trim(), completed: documentUrl && completed === undefined ? true : list[idx].completed } : {}),
      ...(documentName !== undefined ? { documentName: String(documentName || '').trim() } : {}),
      updatedAt: new Date().toISOString(),
    };
    app = await devStore.updateApplication(appId, { visaChecklist: list });
  }

  return { app };
};
