import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Application from '../models/Application.js';
import AgentApplication from '../models/AgentApplication.js';
import AgencyProfile from '../models/AgencyProfile.js';
import AgencyServiceOrder from '../models/AgencyServiceOrder.js';
import University from '../models/University.js';
import UniversityAgencyConnection from '../models/UniversityAgencyConnection.js';
import Notification from '../models/Notification.js';
import ChatMessage from '../models/ChatMessage.js';
import Report from '../models/Report.js';
import Task from '../models/Task.js';
import AuditLog from '../models/AuditLog.js';
import AgentSeenItem from '../models/AgentSeenItem.js';
import devStore from '../utils/devStore.js';
import {
  updateApplicationStageHelper,
  reviewApplicationDocumentHelper,
  aiVerifyApplicationDocumentsHelper,
  attachOfferLetterHelper,
  enrichApplicationsWithUniRepStatus,
} from '../utils/applicationReviewHelper.js';
import {
  resolveConversation,
  createMessage,
  verifyMessagingPermission,
  getUserById,
} from '../services/messagingService.js';

// ── Helper: Agent Seen Tracking & Counts ─────────────────────────────────────
export const isAgentDocSeen = (entityType, doc, seenItems = []) => {
  if (!doc) return true;
  if (doc.isSeenByAgent === true) return true;

  const docId = (doc._id || doc.id || doc.applicationId || doc.reportId || doc.taskId)?.toString();
  if (!docId) return true;

  if (Array.isArray(seenItems)) {
    return seenItems.some(
      (item) => item.entityType === entityType && item.entityId === docId
    );
  }

  if (seenItems instanceof Map) {
    return seenItems.has(`${entityType}:${docId}`) || seenItems.has(docId);
  }

  return false;
};

export const getAgentSeenMap = async (agentId) => {
  const aidStr = agentId.toString();
  const seenMap = new Map();
  if (mongoose.connection.readyState === 1) {
    const items = await AgentSeenItem.find({ agent: agentId }).lean();
    for (const item of items) {
      seenMap.set(`${item.entityType}:${item.entityId}`, true);
      seenMap.set(item.entityId, true);
    }
  } else {
    const db = devStore.read();
    const items = (db.agentSeenItems || []).filter(
      (item) => (item.agent || item.user)?.toString() === aidStr
    );
    for (const item of items) {
      seenMap.set(`${item.entityType}:${item.entityId}`, true);
      seenMap.set(item.entityId, true);
    }
  }
  return seenMap;
};

export const markAgentEntityAsSeenHelper = async (agentId, entityType, entityId) => {
  if (!agentId || !entityType || !entityId) return false;
  const idStr = entityId.toString();
  const aidStr = agentId.toString();
  const now = new Date();

  if (mongoose.connection.readyState === 1) {
    // 1. Record in persistent AgentSeenItem
    try {
      await AgentSeenItem.findOneAndUpdate(
        { agent: agentId, entityType, entityId: idStr },
        { agent: agentId, user: agentId, entityType, entityId: idStr, seenAt: now },
        { upsert: true, new: true }
      );
    } catch (err) {
      console.warn('[AgentSeen] Error saving seen item:', err.message);
    }

    // 2. Update target document directly
    if (['application', 'applications'].includes(entityType)) {
      await Application.updateOne(
        { _id: entityId, assignedAgent: agentId },
        { isSeenByAgent: true, agentSeenAt: now }
      );
    } else if (['task', 'tasks'].includes(entityType)) {
      await Task.updateOne(
        { _id: entityId, agent: agentId },
        { isSeenByAgent: true, agentSeenAt: now }
      );
    } else if (['chat_message', 'message', 'messages'].includes(entityType)) {
      await ChatMessage.updateMany(
        {
          $or: [{ sessionId: entityId }, { _id: entityId }, { conversationId: entityId }, { user: entityId }, { senderId: entityId }],
          $and: [{ $or: [{ user: agentId }, { receiver: agentId }, { senderId: agentId }, { receiverId: agentId }] }]
        },
        { isSeenByAgent: true, agentSeenAt: now }
      );
    } else if (['report', 'reports'].includes(entityType)) {
      await Report.updateOne(
        { $or: [{ _id: entityId }, { reportId: entityId }], reportedBy: agentId },
        { isSeenByAgent: true, agentSeenAt: now }
      );
    }

    // 3. Automatically synchronize any related unread notification for this agent
    await Notification.updateMany(
      {
        user: agentId,
        read: false,
        $or: [
          { relatedEntityId: idStr },
          { relatedEntityType: entityType, link: { $regex: idStr } },
        ],
      },
      { read: true }
    );

    return true;
  } else {
    return devStore.markAgentEntitySeen(agentId, entityType, entityId);
  }
};

export const calculateAgentUnseenCounts = async (agentId) => {
  const aidStr = agentId.toString();
  const seenMap = await getAgentSeenMap(agentId);

  let applications = [];
  let serviceOrders = [];
  let tasks = [];
  let notifications = [];
  let messages = [];
  let reports = [];

  if (mongoose.connection.readyState === 1) {
    const agentUser = await User.findById(agentId);
    const agencyIdStr = agentUser?.agencyId ? agentUser.agencyId.toString() : null;

    [applications, tasks, notifications, messages, reports] = await Promise.all([
      Application.find({ assignedAgent: agentId }).lean(),
      Task.find({ agent: agentId }).lean(),
      Notification.find({ user: agentId, read: false }).lean(),
      ChatMessage.find({
        receiver: agentId,
        sender: { $ne: 'agent' },
      }).lean(),
      Report.find({ reportedBy: agentId }).lean(),
    ]);

    if (agencyIdStr) {
      serviceOrders = await AgencyServiceOrder.find({
        'assignedAgency.agencyId': agencyIdStr,
        $or: [
          { 'assignedAgency.agentName': agentUser.name },
          { 'assignedAgency.agentId': aidStr },
        ],
      }).lean();
    }
  } else {
    const db = devStore.read();
    const agentUser = (db.users || []).find((u) => u._id === aidStr) || {};
    const agencyIdStr = agentUser?.agencyId ? agentUser.agencyId.toString() : null;

    applications = (db.applications || []).filter(
      (a) => a.assignedAgent?.toString() === aidStr
    );
    tasks = (db.tasks || []).filter((t) => t.agent?.toString() === aidStr);
    notifications = (db.notifications || []).filter(
      (n) => (n.user || n.userId)?.toString() === aidStr && !n.read
    );
    messages = (db.chatMessages || []).filter(
      (m) => m.receiver?.toString() === aidStr && m.sender !== 'agent'
    );
    reports = (db.reports || []).filter(
      (r) => r.reportedBy?.toString() === aidStr
    );

    if (agencyIdStr) {
      serviceOrders = (db.agencyServiceOrders || []).filter(
        (o) =>
          o.assignedAgency?.agencyId?.toString() === agencyIdStr &&
          (o.assignedAgency?.agentName === agentUser.name || o.assignedAgency?.agentId?.toString() === aidStr)
      );
    }
  }

  // 1. Applications unseen
  const unseenApplications = applications.filter(
    (a) => !isAgentDocSeen('application', a, seenMap)
  );

  // 2. Students unseen (unique assigned students)
  const studentIds = Array.from(new Set([
    ...applications.map((a) => (a.user?._id || a.user)?.toString()).filter(Boolean),
    ...serviceOrders.map((o) => (o.user?._id || o.user)?.toString()).filter(Boolean),
  ]));
  const unseenStudents = studentIds.filter(
    (sId) => !seenMap.has(`student:${sId}`) && !seenMap.has(sId)
  ).length;

  // 3. Documents unseen
  const docs = [];
  applications.forEach((a) => {
    if (Array.isArray(a.documents)) {
      a.documents.forEach((d, idx) => {
        docs.push({
          id: `${a._id}-${idx}`,
          docId: `${a._id}-${idx}`,
          applicationId: a._id,
          status: d.status || 'PENDING',
        });
      });
    }
  });
  const unseenDocs = docs.filter(
    (d) => !isAgentDocSeen('document', d, seenMap)
  );

  // 4. SOP / LOR drafts unseen
  const sopLorItems = applications
    .filter((a) => a.sopDraft || a.lorDraft)
    .map((a) => ({
      _id: a._id,
      applicationId: a._id,
      hasSop: !!a.sopDraft?.text,
      hasLor: !!a.lorDraft?.text,
      isSeen: isAgentDocSeen('sop_lor', a, seenMap),
    }));
  const unseenSopLor = sopLorItems.filter((i) => !i.isSeen).length;

  // 5. Messages unseen (distinct sessions with incoming unread/unseen messages)
  const unseenMessages = messages.filter(
    (m) => !isAgentDocSeen('message', m, seenMap)
  );
  const unseenMessageSessions = new Set(unseenMessages.map((m) => m.sessionId || m.user || m._id)).size;

  // 6. Tasks unseen
  const unseenTasks = tasks.filter(
    (t) => !isAgentDocSeen('task', t, seenMap) && t.status !== 'COMPLETED' && t.status !== 'CANCELLED'
  );

  // 7. Notifications unread
  const notificationsUnread = notifications.length;

  // 8. Reports unseen (reports with updates or responses)
  const unseenReports = reports.filter((r) => {
    const hasUpdate = r.status && r.status !== 'OPEN';
    return hasUpdate && !isAgentDocSeen('report', r, seenMap);
  });

  const statusCounts = {
    applications: {
      all: unseenApplications.length,
      Submitted: unseenApplications.filter((a) => a.stage === 'Submitted').length,
      'Documents Pending': unseenApplications.filter((a) => a.stage === 'Documents Pending').length,
      'Forwarded to Agent': unseenApplications.filter((a) => a.stage === 'Forwarded to Agent').length,
      'In Review': unseenApplications.filter((a) => a.stage === 'In Review' || a.stage === 'Under Review').length,
      Accepted: unseenApplications.filter((a) => a.stage === 'Accepted' || a.stage === 'OFFER_RECEIVED').length,
      Completed: unseenApplications.filter((a) => a.stage === 'Completed' || a.stage === 'COMPLETED').length,
      Rejected: unseenApplications.filter((a) => a.stage === 'Rejected').length,
    },
    students: {
      all: unseenStudents,
    },
    documents: {
      all: unseenDocs.length,
      PENDING: unseenDocs.filter((d) => d.status === 'PENDING').length,
      VERIFIED: unseenDocs.filter((d) => d.status === 'VERIFIED').length,
      REVIEWED: unseenDocs.filter((d) => d.status === 'REVIEWED').length,
      REJECTED: unseenDocs.filter((d) => d.status === 'REJECTED').length,
    },
    sopLor: {
      all: unseenSopLor,
      sop: sopLorItems.filter((i) => !i.isSeen && i.hasSop).length,
      lor: sopLorItems.filter((i) => !i.isSeen && i.hasLor).length,
    },
    messages: {
      all: unseenMessageSessions,
    },
    tasks: {
      all: unseenTasks.length,
      PENDING: unseenTasks.filter((t) => t.status === 'PENDING').length,
      IN_PROGRESS: unseenTasks.filter((t) => t.status === 'IN_PROGRESS').length,
      COMPLETED: 0,
      CANCELLED: 0,
    },
    notifications: {
      all: notificationsUnread,
      unread: notificationsUnread,
    },
    reports: {
      all: unseenReports.length,
    },
    agency: {
      all: 0,
    },
  };

  return {
    students: unseenStudents,
    applications: unseenApplications.length,
    documents: unseenDocs.length,
    sopLor: unseenSopLor,
    messages: unseenMessageSessions,
    tasks: unseenTasks.length,
    notifications: notificationsUnread,
    reports: unseenReports.length,
    agency: 0,
    statusCounts,
  };
};

// ── Helper: Audit Logging for Agent Actions ──────────────────────────────────
const recordAgentAuditLog = async ({
  req,
  action,
  module = 'agent',
  targetType = 'Agent',
  targetId = 'N/A',
  targetName = '',
  previousValue = null,
  newValue = null,
  reason = 'Action performed via Agent Portal',
}) => {
  try {
    const logData = {
      adminId: req.user._id,
      adminName: req.user.name,
      adminEmail: req.user.email,
      action: `AGENT_${action}`,
      module,
      targetType,
      targetId: targetId ? targetId.toString() : 'N/A',
      targetName: targetName || '',
      previousValue: previousValue || null,
      newValue: newValue || null,
      reason,
      ip: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent'] || 'AgentPortal',
    };

    if (mongoose.connection.readyState === 1) {
      await AuditLog.create(logData);
    } else {
      if (typeof devStore.createAuditLog === 'function') {
        await devStore.createAuditLog(logData);
      } else if (typeof devStore.addAuditLog === 'function') {
        await devStore.addAuditLog(logData);
      }
    }
  } catch (err) {
    console.warn('[Audit Log Warning] Failed to save agent audit record:', err.message);
  }
};

// ── 1. Agent Dashboard ────────────────────────────────────────────────────────
// @desc    Get real operational statistics and recent pipeline for the logged-in agent
// @route   GET /api/agent/dashboard
// @access  Private (Agent)
export const getAgentDashboard = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();
    const agencyIdStr = req.user.agencyId ? req.user.agencyId.toString() : null;

    let applications = [];
    let serviceOrders = [];
    let tasks = [];
    let notifications = [];
    let messages = [];

    if (mongoose.connection.readyState === 1) {
      // Find applications assigned to this agent
      applications = await Application.find({ assignedAgent: req.user._id })
        .populate('user', 'name email phone targetCountry gpa ielts')
        .sort({ updatedAt: -1 });

      // Find service orders where this agent is assigned
      if (agencyIdStr) {
        serviceOrders = await AgencyServiceOrder.find({
          'assignedAgency.agencyId': agencyIdStr,
          $or: [
            { 'assignedAgency.agentName': req.user.name },
            { 'assignedAgency.agentId': agentIdStr },
          ],
        }).populate('user', 'name email phone');
      }

      tasks = await Task.find({ agent: req.user._id }).sort({ dueDate: 1 });
      notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 });
      messages = await ChatMessage.find({
        $or: [{ user: req.user._id }, { receiver: req.user._id }],
      }).sort({ createdAt: -1 });
    } else {
      const db = devStore.read();
      applications = (db.applications || []).filter(
        (a) => a.assignedAgent?.toString() === agentIdStr
      );
      for (const app of applications) {
        if (!app.user?.name && app.user) {
          app.user = (db.users || []).find((u) => u._id === app.user.toString()) || app.user;
        }
      }

      if (agencyIdStr) {
        serviceOrders = (db.agencyServiceOrders || []).filter(
          (o) =>
            o.assignedAgency?.agencyId?.toString() === agencyIdStr &&
            (o.assignedAgency?.agentName === req.user.name || o.assignedAgency?.agentId?.toString() === agentIdStr)
        );
        for (const ord of serviceOrders) {
          if (!ord.user?.name && ord.user) {
            ord.user = (db.users || []).find((u) => u._id === ord.user.toString()) || ord.user;
          }
        }
      }

      tasks = (db.tasks || []).filter((t) => t.agent?.toString() === agentIdStr);
      notifications = (db.notifications || []).filter((n) => n.user?.toString() === agentIdStr);
      messages = (db.chatMessages || []).filter(
        (m) => m.user?.toString() === agentIdStr || m.receiver?.toString() === agentIdStr
      );
    }

    // Unique assigned students
    const studentIdSet = new Set([
      ...applications.map((a) => (a.user?._id || a.user)?.toString()).filter(Boolean),
      ...serviceOrders.map((o) => (o.user?._id || o.user)?.toString()).filter(Boolean),
    ]);

    const assignedStudents = studentIdSet.size;
    const activeApplications = applications.filter((a) => a.stage !== 'Completed' && a.stage !== 'Rejected').length;
    const pendingApplications = applications.filter((a) => ['Submitted', 'Documents Pending', 'In Review'].includes(a.stage)).length;
    const documentsPending = applications.filter((a) => a.stage === 'Documents Pending').length;
    const applicationsSubmitted = applications.filter((a) => a.stage === 'Submitted').length;
    const offersReceived = applications.filter((a) => a.stage === 'Accepted').length;
    const pendingTasks = tasks.filter((t) => t.status === 'PENDING' || t.status === 'IN_PROGRESS').length;

    // Upcoming deadlines in next 14 days
    const now = new Date();
    const twoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const upcomingDeadlinesList = tasks.filter((t) => t.dueDate && new Date(t.dueDate) >= now && new Date(t.dueDate) <= twoWeeks);
    const upcomingDeadlines = upcomingDeadlinesList.length;

    // Unread count
    const unreadNotifications = notifications.filter((n) => !n.read).length;

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          assignedStudents,
          activeApplications,
          pendingApplications,
          documentsPending,
          applicationsSubmitted,
          offersReceived,
          pendingTasks,
          upcomingDeadlines,
          unreadNotifications,
        },
        recentApplications: applications.slice(0, 5),
        recentTasks: tasks.slice(0, 5),
        upcomingDeadlines: upcomingDeadlinesList.slice(0, 5),
        recentNotifications: notifications.slice(0, 5),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── 2. My Students ───────────────────────────────────────────────────────────
// @desc    Get only students assigned to this agent (Strictly excludes wallet/credit data)
// @route   GET /api/agent/students
// @access  Private (Agent)
export const getAgentStudents = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();
    const agencyIdStr = req.user.agencyId ? req.user.agencyId.toString() : null;
    const { search = '' } = req.query;

    let applications = [];
    let serviceOrders = [];
    let students = [];

    if (mongoose.connection.readyState === 1) {
      applications = await Application.find({ assignedAgent: req.user._id });
      if (agencyIdStr) {
        serviceOrders = await AgencyServiceOrder.find({
          'assignedAgency.agencyId': agencyIdStr,
          $or: [
            { 'assignedAgency.agentName': req.user.name },
            { 'assignedAgency.agentId': agentIdStr },
          ],
        });
      }

      const studentIds = Array.from(new Set([
        ...applications.map((a) => a.user?.toString()).filter(Boolean),
        ...serviceOrders.map((o) => o.user?.toString()).filter(Boolean),
      ]));

      const query = { _id: { $in: studentIds }, role: 'student' };
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { targetCountry: { $regex: search, $options: 'i' } },
        ];
      }

      // STRICT PRIVACY: NEVER SELECT walletCredits, paidCredits, freeCredits, or private financial records
      students = await User.find(query).select(
        'name email phone targetCountry targetCourse gpa ielts bio status createdAt avatar'
      );
    } else {
      const db = devStore.read();
      applications = (db.applications || []).filter((a) => a.assignedAgent?.toString() === agentIdStr);
      if (agencyIdStr) {
        serviceOrders = (db.agencyServiceOrders || []).filter(
          (o) =>
            o.assignedAgency?.agencyId?.toString() === agencyIdStr &&
            (o.assignedAgency?.agentName === req.user.name || o.assignedAgency?.agentId?.toString() === agentIdStr)
        );
      }

      const studentIds = new Set([
        ...applications.map((a) => a.user?.toString()).filter(Boolean),
        ...serviceOrders.map((o) => o.user?.toString()).filter(Boolean),
      ]);

      students = (db.users || [])
        .filter((u) => studentIds.has(u._id) && u.role === 'student')
        .map((u) => ({
          _id: u._id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          targetCountry: u.targetCountry || '',
          targetCourse: u.targetCourse || '',
          gpa: u.gpa || '',
          ielts: u.ielts || '',
          bio: u.bio || '',
          createdAt: u.createdAt,
          avatar: u.avatar || '',
        }));

      if (search) {
        const q = search.toLowerCase();
        students = students.filter(
          (s) =>
            s.name?.toLowerCase().includes(q) ||
            s.email?.toLowerCase().includes(q) ||
            s.targetCountry?.toLowerCase().includes(q)
        );
      }
    }

    const seenMap = await getAgentSeenMap(req.user._id);
    const enriched = students.map((s) => {
      const sId = s._id.toString();
      const studentApps = applications.filter((a) => (a.user?._id || a.user)?.toString() === sId);
      const studentServices = serviceOrders.filter((o) => (o.user?._id || o.user)?.toString() === sId);
      const app = studentApps[0] || null;
      const srv = studentServices[0] || null;
      return {
        ...(s.toObject ? s.toObject() : s),
        activeApplication: app,
        applications: studentApps,
        activeService: srv,
        serviceOrders: studentServices,
        isSeenByAgent: isAgentDocSeen('student', s, seenMap),
      };
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: { students: enriched },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single assigned student profile (Strictly authorized)
// @route   GET /api/agent/students/:id
// @access  Private (Agent)
export const getAgentStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const agentIdStr = req.user._id.toString();

    // Verify assignment
    let isAssigned = false;
    if (mongoose.connection.readyState === 1) {
      const app = await Application.findOne({ user: id, assignedAgent: req.user._id });
      if (app) isAssigned = true;
      if (!isAssigned && req.user.agencyId) {
        const ord = await AgencyServiceOrder.findOne({
          user: id,
          'assignedAgency.agencyId': req.user.agencyId.toString(),
          $or: [
            { 'assignedAgency.agentName': req.user.name },
            { 'assignedAgency.agentId': agentIdStr },
          ],
        });
        if (ord) isAssigned = true;
      }
    } else {
      const db = devStore.read();
      const app = (db.applications || []).find((a) => a.user?.toString() === id && a.assignedAgent?.toString() === agentIdStr);
      if (app) isAssigned = true;
      if (!isAssigned && req.user.agencyId) {
        const ord = (db.agencyServiceOrders || []).find(
          (o) =>
            o.user?.toString() === id &&
            o.assignedAgency?.agencyId?.toString() === req.user.agencyId.toString() &&
            (o.assignedAgency?.agentName === req.user.name || o.assignedAgency?.agentId?.toString() === agentIdStr)
        );
        if (ord) isAssigned = true;
      }
    }

    if (!isAssigned) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. This student is not assigned to your counselor caseload.',
      });
    }

    let student = null;
    if (mongoose.connection.readyState === 1) {
      student = await User.findById(id).select('name email phone targetCountry targetCourse gpa ielts bio createdAt avatar');
    } else {
      student = await devStore.findUserById(id);
      if (student) {
        const copy = { ...student };
        delete copy.password;
        delete copy.walletCredits;
        delete copy.paidCredits;
        delete copy.freeCredits;
        student = copy;
      }
    }

    return res.status(200).json({
      success: true,
      data: { student },
    });
  } catch (error) {
    next(error);
  }
};

// ── 3. Application Management ────────────────────────────────────────────────
// @desc    Get applications assigned to this agent
// @route   GET /api/agent/applications
// @access  Private (Agent)
export const getAgentApplications = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();
    const { stage, search } = req.query;

    let applications = [];

    if (mongoose.connection.readyState === 1) {
      const query = { assignedAgent: req.user._id };
      if (stage && stage !== 'all') query.stage = stage;

      applications = await Application.find(query)
        .populate('user', 'name email phone targetCountry gpa ielts')
        .sort({ updatedAt: -1 });

      if (search) {
        const q = search.toLowerCase();
        applications = applications.filter(
          (a) =>
            a.university?.toLowerCase().includes(q) ||
            a.program?.toLowerCase().includes(q) ||
            a.user?.name?.toLowerCase().includes(q)
        );
      }
    } else {
      const db = devStore.read();
      applications = (db.applications || []).filter(
        (a) => a.assignedAgent?.toString() === agentIdStr
      );
      if (stage && stage !== 'all') {
        applications = applications.filter((a) => a.stage?.toLowerCase() === stage.toLowerCase());
      }
      for (const app of applications) {
        if (!app.user?.name && app.user) {
          app.user = (db.users || []).find((u) => u._id === app.user.toString()) || app.user;
        }
      }
      if (search) {
        const q = search.toLowerCase();
        applications = applications.filter(
          (a) =>
            a.university?.toLowerCase().includes(q) ||
            a.program?.toLowerCase().includes(q) ||
            a.user?.name?.toLowerCase().includes(q)
        );
      }
    }

    const seenMap = await getAgentSeenMap(req.user._id);
    const baseEnriched = applications.map((a) => {
      const item = a.toObject ? a.toObject() : { ...a };
      item.isSeenByAgent = isAgentDocSeen('application', a, seenMap);
      return item;
    });
    const enrichedApplications = await enrichApplicationsWithUniRepStatus(baseEnriched);

    return res.status(200).json({
      success: true,
      count: enrichedApplications.length,
      data: { applications: enrichedApplications },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update progress, stage, or step notes for an assigned application
// @route   PUT /api/agent/applications/:id
// @access  Private (Agent)
export const updateAgentApplication = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stage, progress, notes, stepLabel, externalPortalRef } = req.body;
    const agentIdStr = req.user._id.toString();

    const existing = mongoose.connection.readyState === 1
      ? await Application.findOne({ _id: id, assignedAgent: req.user._id })
      : await devStore.findApplicationById(id);

    if (!existing || (mongoose.connection.readyState !== 1 && existing.assignedAgent?.toString() !== agentIdStr)) {
      return res.status(404).json({ success: false, message: 'Application not found or unauthorized.' });
    }

    const result = await updateApplicationStageHelper({
      appId: id,
      stage,
      progress,
      notes,
      stepLabel,
      externalPortalRef,
      actorUser: req.user,
    });

    await recordAgentAuditLog({
      req,
      action: 'UPDATE_APPLICATION',
      module: 'applications',
      targetType: 'Application',
      targetId: id,
      targetName: `${result.app.university} - ${result.app.program}`,
      newValue: { stage: result.app.stage, progress: result.app.progress, externalPortalRef },
      reason: notes || 'Agent updated application progress',
    });

    const [enriched] = await enrichApplicationsWithUniRepStatus([result.app]);

    return res.status(200).json({
      success: true,
      message: 'Application progress updated successfully.',
      data: { application: enriched || result.app },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify or reject an assigned application document
// @route   PUT /api/agent/applications/:id/documents/:docId
// @access  Private (Agent)
export const reviewAgentApplicationDocument = async (req, res, next) => {
  try {
    const { id, docId } = req.params;
    const { status, reviewNote = '' } = req.body;
    const agentIdStr = req.user._id.toString();

    const existing = mongoose.connection.readyState === 1
      ? await Application.findOne({ _id: id, assignedAgent: req.user._id })
      : await devStore.findApplicationById(id);

    if (!existing || (mongoose.connection.readyState !== 1 && existing.assignedAgent?.toString() !== agentIdStr)) {
      return res.status(404).json({ success: false, message: 'Application not found or unauthorized.' });
    }

    const result = await reviewApplicationDocumentHelper({
      appId: id,
      docId,
      status,
      reviewNote,
      actorUser: req.user,
    });
    if (result?.notFoundDoc) {
      return res.status(404).json({ success: false, message: 'Document record not found.' });
    }

    await recordAgentAuditLog({
      req,
      action: `DOCUMENT_${String(status || '').toUpperCase()}`,
      module: 'documents',
      targetType: 'Application',
      targetId: id,
      targetName: `${existing.university} — ${result.doc.name}`,
      newValue: { status: result.doc.status, reviewNote },
      reason: reviewNote || 'Agent reviewed applicant document',
    });

    return res.status(200).json({
      success: true,
      message: `Document marked as ${result.doc.status}`,
      data: { application: result.app, document: result.doc },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Run Gemini AI verification on an assigned application's documents
// @route   POST /api/agent/applications/:id/ai-verify
// @access  Private (Agent)
export const aiVerifyAgentApplicationDocuments = async (req, res, next) => {
  try {
    const { id } = req.params;
    const agentIdStr = req.user._id.toString();

    const existing = mongoose.connection.readyState === 1
      ? await Application.findOne({ _id: id, assignedAgent: req.user._id })
      : await devStore.findApplicationById(id);

    if (!existing || (mongoose.connection.readyState !== 1 && existing.assignedAgent?.toString() !== agentIdStr)) {
      return res.status(404).json({ success: false, message: 'Application not found or unauthorized.' });
    }

    const updatedApp = await aiVerifyApplicationDocumentsHelper({ appId: id });
    return res.status(200).json({
      success: true,
      message: 'AI document verification screening completed',
      data: { application: updatedApp },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload and issue received university Offer Letter PDF/image on assigned case (Agent)
// @route   POST /api/agent/applications/:id/offer-letter
// @access  Private (Agent)
export const uploadAgentOfferLetter = async (req, res, next) => {
  try {
    const { id } = req.params;
    const agentIdStr = req.user._id.toString();

    const existing = mongoose.connection.readyState === 1
      ? await Application.findOne({ _id: id, assignedAgent: req.user._id })
      : await devStore.findApplicationById(id);

    if (!existing || (mongoose.connection.readyState !== 1 && existing.assignedAgent?.toString() !== agentIdStr)) {
      return res.status(404).json({ success: false, message: 'Application not found or unauthorized.' });
    }
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach an Offer Letter file (PDF, JPG, PNG, or WEBP).',
      });
    }

    const offerUrl = `/api/applications/documents/${req.file.filename}`;
    const updatedApp = await attachOfferLetterHelper({
      appId: id,
      offerData: {
        title: req.body?.title,
        offerType: req.body?.offerType,
        conditions: req.body?.conditions,
        url: offerUrl,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
      },
      actorUser: req.user,
    });

    await recordAgentAuditLog({
      req,
      action: 'ISSUED_OFFER_LETTER',
      module: 'applications',
      targetType: 'Application',
      targetId: id,
      targetName: `${existing.university} - ${existing.program}`,
      newValue: { offerType: updatedApp.offerLetter?.offerType, title: updatedApp.offerLetter?.title },
      reason: 'Agent uploaded received university offer letter',
    });

    return res.status(200).json({
      success: true,
      message: 'Official Offer Letter issued to student!',
      data: { application: updatedApp },
    });
  } catch (error) {
    next(error);
  }
};

// ── 4. Document Management ───────────────────────────────────────────────────
// @desc    Get documents for students/applications assigned to this agent
// @route   GET /api/agent/documents
// @access  Private (Agent)
export const getAgentDocuments = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();
    let applications = [];

    if (mongoose.connection.readyState === 1) {
      applications = await Application.find({ assignedAgent: req.user._id })
        .populate('user', 'name email')
        .select('university program documents user');
    } else {
      const db = devStore.read();
      applications = (db.applications || []).filter((a) => a.assignedAgent?.toString() === agentIdStr);
      for (const app of applications) {
        if (!app.user?.name && app.user) {
          app.user = (db.users || []).find((u) => u._id === app.user.toString()) || app.user;
        }
      }
    }

    const docs = [];
    applications.forEach((a) => {
      if (Array.isArray(a.documents)) {
        a.documents.forEach((d, idx) => {
          docs.push({
            id: `${a._id}-${idx}`,
            docId: d._id ? d._id.toString() : String(idx),
            applicationId: a._id,
            university: a.university,
            program: a.program,
            studentName: a.user?.name || 'Student',
            studentEmail: a.user?.email,
            name: d.name || 'Document',
            type: d.type || 'Supporting Document',
            fileUrl: d.fileUrl || d.url || '',
            status: d.status || (d.verified ? 'VERIFIED' : 'PENDING'),
            reviewNote: d.reviewNote || '',
            aiVerification: d.aiVerification || null,
            uploadedAt: d.uploadedAt || a.createdAt,
          });
        });
      }
    });

    const seenMap = await getAgentSeenMap(req.user._id);
    docs.forEach((d) => {
      d.isSeenByAgent = isAgentDocSeen('document', d, seenMap);
    });

    return res.status(200).json({
      success: true,
      count: docs.length,
      data: { documents: docs },
    });
  } catch (error) {
    next(error);
  }
};

// ── 5. SOP / LOR Assistance ──────────────────────────────────────────────────
// @desc    Get SOP / LOR drafts for assigned applications
// @route   GET /api/agent/sop-lor
// @access  Private (Agent)
export const getAgentSopLor = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();
    let applications = [];

    if (mongoose.connection.readyState === 1) {
      applications = await Application.find({ assignedAgent: req.user._id })
        .populate('user', 'name email targetCountry')
        .select('university program sopDraft lorDraft user createdAt');
    } else {
      const db = devStore.read();
      applications = (db.applications || []).filter((a) => a.assignedAgent?.toString() === agentIdStr);
      for (const app of applications) {
        if (!app.user?.name && app.user) {
          app.user = (db.users || []).find((u) => u._id === app.user.toString()) || app.user;
        }
      }
    }

    const seenMap = await getAgentSeenMap(req.user._id);
    const items = applications.map((a) => ({
      applicationId: a._id,
      university: a.university,
      program: a.program,
      studentName: a.user?.name || 'Student',
      studentEmail: a.user?.email,
      sop: a.sopDraft || { text: '', status: 'NOT_STARTED', comments: [] },
      lor: a.lorDraft || { text: '', status: 'NOT_STARTED', comments: [] },
      isSeenByAgent: isAgentDocSeen('sop_lor', a, seenMap),
    }));

    return res.status(200).json({
      success: true,
      count: items.length,
      data: { items },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add suggestion or review comments to SOP or LOR
// @route   PUT /api/agent/sop-lor/:id
// @access  Private (Agent)
export const updateAgentSopLor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type, comment, status, revisedText } = req.body; // type: 'sop' | 'lor'
    const agentIdStr = req.user._id.toString();

    let app = null;

    if (mongoose.connection.readyState === 1) {
      app = await Application.findOne({ _id: id, assignedAgent: req.user._id });
      if (!app) return res.status(404).json({ success: false, message: 'Application not found or unauthorized.' });

      const field = type === 'lor' ? 'lorDraft' : 'sopDraft';
      if (!app[field]) app[field] = { text: '', status: 'IN_REVIEW', comments: [] };

      if (status) app[field].status = status;
      if (revisedText !== undefined) app[field].revisedText = revisedText;
      if (comment) {
        if (!Array.isArray(app[field].comments)) app[field].comments = [];
        app[field].comments.push({
          author: req.user.name,
          role: 'agent',
          comment: comment.trim(),
          createdAt: new Date(),
        });
      }

      await app.save();
    } else {
      app = await devStore.findApplicationById(id);
      if (!app || app.assignedAgent?.toString() !== agentIdStr) {
        return res.status(404).json({ success: false, message: 'Application not found or unauthorized.' });
      }

      const field = type === 'lor' ? 'lorDraft' : 'sopDraft';
      const existingDraft = app[field] || { text: '', status: 'IN_REVIEW', comments: [] };
      if (status) existingDraft.status = status;
      if (revisedText !== undefined) existingDraft.revisedText = revisedText;
      if (comment) {
        if (!Array.isArray(existingDraft.comments)) existingDraft.comments = [];
        existingDraft.comments.push({
          author: req.user.name,
          role: 'agent',
          comment: comment.trim(),
          createdAt: new Date().toISOString(),
        });
      }

      app = await devStore.updateApplication(id, { [field]: existingDraft });
    }

    return res.status(200).json({
      success: true,
      message: `${type?.toUpperCase() || 'SOP'} feedback recorded successfully.`,
      data: { application: app },
    });
  } catch (error) {
    next(error);
  }
};

// ── 6. Universities & Programs Directory ──────────────────────────────────────
// @desc    Get master university & program catalog for student counseling
// @route   GET /api/agent/universities
// @access  Private (Agent)
export const getAgentUniversities = async (req, res, next) => {
  try {
    const { search = '', country = '' } = req.query;
    let list = [];

    if (mongoose.connection.readyState === 1) {
      const q = {};
      if (country) q.country = country;
      if (search) {
        q.$or = [
          { name: { $regex: search, $options: 'i' } },
          { location: { $regex: search, $options: 'i' } },
        ];
      }
      list = await University.find(q).sort({ name: 1 });
    } else {
      const db = devStore.read();
      list = db.universities || [];
      if (country) list = list.filter((u) => u.country?.toLowerCase() === country.toLowerCase());
      if (search) {
        const s = search.toLowerCase();
        list = list.filter((u) => u.name?.toLowerCase().includes(s) || u.location?.toLowerCase().includes(s));
      }
    }

    return res.status(200).json({
      success: true,
      count: list.length,
      data: { universities: list },
    });
  } catch (error) {
    next(error);
  }
};

// ── 7. Messaging ─────────────────────────────────────────────────────────────
// @desc    Get communication threads for authorized students, agency, and uni reps
// @route   GET /api/agent/messages
// @access  Private (Agent)
export const getAgentMessages = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();
    let messages = [];

    if (mongoose.connection.readyState === 1) {
      messages = await ChatMessage.find({
        $or: [
          { user: req.user._id },
          { receiver: req.user._id },
          { senderId: req.user._id },
          { receiverId: req.user._id },
        ],
      }).sort({ createdAt: 1 });
    } else {
      const db = devStore.read();
      messages = (db.chatMessages || []).filter(
        (m) =>
          m.user?.toString() === agentIdStr ||
          m.receiver?.toString() === agentIdStr ||
          m.senderId?.toString() === agentIdStr ||
          m.receiverId?.toString() === agentIdStr
      );
    }

    return res.status(200).json({
      success: true,
      count: messages.length,
      data: { messages },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send message from Agent to assigned student or agency
// @route   POST /api/agent/messages
// @access  Private (Agent)
export const sendAgentMessage = async (req, res, next) => {
  try {
    const { receiverId, text, context } = req.body;
    if (!receiverId) {
      return res.status(400).json({ success: false, message: 'Recipient ID (receiverId) is required.' });
    }
    const attachments = req.file
      ? [
          {
            originalName: req.file.originalname,
            filename: req.file.filename,
            mimeType: req.file.mimetype,
            size: req.file.size,
            path: req.file.path,
          },
        ]
      : [];

    if ((!text || !text.trim()) && attachments.length === 0) {
      return res.status(400).json({ success: false, message: 'Message must contain either text or an attachment.' });
    }

    const receiverUser = await getUserById(receiverId);
    if (!receiverUser) {
      return res.status(404).json({ success: false, message: 'Recipient user not found.' });
    }

    // Verify relationship authorization
    const permission = await verifyMessagingPermission(req.user, receiverUser);
    if (!permission.authorized) {
      return res.status(403).json({ success: false, message: permission.message });
    }

    // Resolve or retrieve persistent 1-to-1 conversation
    const conversation = await resolveConversation(req.user, receiverUser, context);

    const newMsg = await createMessage({
      conversationId: conversation._id,
      senderUser: req.user,
      text: text ? text.trim() : '',
      attachments,
    });

    return res.status(201).json({
      success: true,
      data: { message: newMsg, conversationId: conversation._id },
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    next(error);
  }
};


// ── 8. Tasks & Deadlines ─────────────────────────────────────────────────────
// @desc    Get personal tasks and deadlines for this agent
// @route   GET /api/agent/tasks
// @access  Private (Agent)
export const getAgentTasks = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();
    const { status } = req.query;

    let tasks = [];
    if (mongoose.connection.readyState === 1) {
      const q = { agent: req.user._id };
      if (status && status !== 'all') q.status = status;
      tasks = await Task.find(q)
        .populate('student', 'name email phone')
        .populate('application', 'university program')
        .sort({ dueDate: 1, createdAt: -1 });
    } else {
      tasks = await devStore.findTasks({ agent: req.user._id, status });
      const db = devStore.read();
      for (const t of tasks) {
        if (t.student && !t.student.name) {
          t.student = (db.users || []).find((u) => u._id === t.student.toString()) || t.student;
        }
        if (t.application && !t.application.university) {
          t.application = (db.applications || []).find((a) => a._id === t.application.toString()) || t.application;
        }
      }
    }

    const seenMap = await getAgentSeenMap(req.user._id);
    const enrichedTasks = tasks.map((t) => {
      const item = t.toObject ? t.toObject() : { ...t };
      item.isSeenByAgent = isAgentDocSeen('task', t, seenMap);
      return item;
    });

    return res.status(200).json({
      success: true,
      count: enrichedTasks.length,
      data: { tasks: enrichedTasks },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new personal task or deadline
// @route   POST /api/agent/tasks
// @access  Private (Agent)
export const createAgentTask = async (req, res, next) => {
  try {
    const { title, studentId, applicationId, dueDate, priority, notes } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required.' });
    }

    const payload = {
      title: title.trim(),
      agent: req.user._id,
      agency: req.user.agencyId || null,
      student: studentId || null,
      application: applicationId || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      priority: priority || 'MEDIUM',
      status: 'PENDING',
      notes: notes || '',
    };

    let newTask = null;
    if (mongoose.connection.readyState === 1) {
      newTask = await Task.create(payload);
    } else {
      newTask = await devStore.createTask(payload);
    }

    await recordAgentAuditLog({
      req,
      action: 'CREATE_TASK',
      module: 'tasks',
      targetType: 'Task',
      targetId: newTask._id,
      targetName: newTask.title,
      reason: 'Agent scheduled new follow-up task',
    });

    return res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      data: { task: newTask },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task status or details
// @route   PUT /api/agent/tasks/:id
// @access  Private (Agent)
export const updateAgentTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, title, dueDate, priority, notes } = req.body;
    const agentIdStr = req.user._id.toString();

    let task = null;
    if (mongoose.connection.readyState === 1) {
      task = await Task.findOne({ _id: id, agent: req.user._id });
      if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

      if (status) task.status = status;
      if (title) task.title = title.trim();
      if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : null;
      if (priority) task.priority = priority;
      if (notes !== undefined) task.notes = notes;

      await task.save();
    } else {
      task = await devStore.findTaskById(id);
      if (!task || task.agent?.toString() !== agentIdStr) {
        return res.status(404).json({ success: false, message: 'Task not found.' });
      }

      const updates = {};
      if (status) updates.status = status;
      if (title) updates.title = title.trim();
      if (dueDate !== undefined) updates.dueDate = dueDate;
      if (priority) updates.priority = priority;
      if (notes !== undefined) updates.notes = notes;

      task = await devStore.updateTask(id, updates);
    }

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

// ── 9. Performance Analytics ─────────────────────────────────────────────────
// @desc    Get real aggregated performance metrics for the logged-in agent
// @route   GET /api/agent/performance
// @access  Private (Agent)
export const getAgentPerformance = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();

    let applications = [];
    let tasks = [];

    if (mongoose.connection.readyState === 1) {
      applications = await Application.find({ assignedAgent: req.user._id });
      tasks = await Task.find({ agent: req.user._id });
    } else {
      const db = devStore.read();
      applications = (db.applications || []).filter((a) => a.assignedAgent?.toString() === agentIdStr);
      tasks = (db.tasks || []).filter((t) => t.agent?.toString() === agentIdStr);
    }

    const countryBreakdown = {};
    const stageBreakdown = {
      Submitted: 0,
      'Documents Pending': 0,
      'Forwarded to Agent': 0,
      'In Review': 0,
      Accepted: 0,
      Completed: 0,
      Rejected: 0,
    };

    applications.forEach((a) => {
      const c = a.country || 'Global';
      countryBreakdown[c] = (countryBreakdown[c] || 0) + 1;

      if (stageBreakdown[a.stage] !== undefined) {
        stageBreakdown[a.stage] += 1;
      }
    });

    const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
    const taskCompletionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
    const conversionRate = applications.length > 0 ? Math.round((stageBreakdown.Accepted / applications.length) * 100) : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalApplications: applications.length,
        activeApplications: applications.filter((a) => a.stage !== 'Completed' && a.stage !== 'Rejected').length,
        offersReceived: stageBreakdown.Accepted,
        completedApplications: stageBreakdown.Completed,
        conversionRate,
        completedTasks,
        totalTasks: tasks.length,
        taskCompletionRate,
        countryBreakdown,
        stageBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── 10. Notifications ────────────────────────────────────────────────────────
// @desc    Get notifications for agent
// @route   GET /api/agent/notifications
// @access  Private (Agent)
export const getAgentNotifications = async (req, res, next) => {
  try {
    let notifications = [];
    if (mongoose.connection.readyState === 1) {
      notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 });
    } else {
      const db = devStore.read();
      notifications = (db.notifications || []).filter((n) => n.user?.toString() === req.user._id.toString());
    }

    return res.status(200).json({
      success: true,
      count: notifications.length,
      data: { notifications },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark agent notification as read
// @route   PUT /api/agent/notifications/:id/read
// @access  Private (Agent)
export const markAgentNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await Notification.findOneAndUpdate({ _id: id, user: req.user._id }, { read: true });
    } else {
      const db = devStore.read();
      const n = (db.notifications || []).find((x) => x._id === id && x.user?.toString() === req.user._id.toString());
      if (n) {
        n.read = true;
        devStore.write(db);
      }
    }

    return res.status(200).json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    next(error);
  }
};

// ── 11. Reports & Operational Issues ──────────────────────────────────────────
// @desc    Get reports filed by this agent
// @route   GET /api/agent/reports
// @access  Private (Agent)
export const getAgentReports = async (req, res, next) => {
  try {
    const agentIdStr = req.user._id.toString();
    let reports = [];

    if (mongoose.connection.readyState === 1) {
      reports = await Report.find({ reportedBy: req.user._id }).sort({ createdAt: -1 });
    } else {
      const db = devStore.read();
      reports = (db.reports || []).filter((r) => r.reportedBy?.toString() === agentIdStr);
    }

    const seenMap = await getAgentSeenMap(req.user._id);
    const enrichedReports = reports.map((r) => {
      const item = r.toObject ? r.toObject() : { ...r };
      item.isSeenByAgent = isAgentDocSeen('report', r, seenMap);
      return item;
    });

    return res.status(200).json({
      success: true,
      count: enrichedReports.length,
      data: { reports: enrichedReports },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit a new operational issue / report
// @route   POST /api/agent/reports
// @access  Private (Agent)
export const createAgentReport = async (req, res, next) => {
  try {
    const { reason, details, targetType, targetId } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Report reason is required.' });
    }

    const payload = {
      reportedBy: req.user._id,
      reporterName: req.user.name,
      reporterRole: 'agent',
      targetType: targetType || 'operational_issue',
      targetId: targetId || req.user.agencyId?.toString() || 'agency',
      reason: reason.trim(),
      details: details ? details.trim() : '',
      status: 'OPEN',
      createdAt: new Date(),
    };

    let report = null;
    if (mongoose.connection.readyState === 1) {
      report = await Report.create(payload);
    } else {
      const db = devStore.read();
      if (!Array.isArray(db.reports)) db.reports = [];
      report = {
        _id: new mongoose.Types.ObjectId().toString(),
        ...payload,
        createdAt: new Date().toISOString(),
      };
      db.reports.unshift(report);
      devStore.write(db);
    }

    await recordAgentAuditLog({
      req,
      action: 'FILE_REPORT',
      module: 'reports',
      targetType: 'Report',
      targetId: report._id,
      targetName: report.reason,
      reason: details || 'Agent reported operational issue',
    });

    return res.status(201).json({
      success: true,
      message: 'Issue report submitted successfully for Admin review.',
      data: { report },
    });
  } catch (error) {
    next(error);
  }
};

// ── 12. My Agency ────────────────────────────────────────────────────────────
// @desc    Get details of the Agency this agent belongs to
// @route   GET /api/agent/agency
// @access  Private (Agent)
export const getAgentAgency = async (req, res, next) => {
  try {
    if (!req.user.agencyId) {
      return res.status(400).json({ success: false, message: 'No agency linked to your agent profile.' });
    }

    let agency = null;
    let agencyProfile = null;

    if (mongoose.connection.readyState === 1) {
      agency = await User.findById(req.user.agencyId).select('name email phone accountStatus agencyVerificationStatus createdAt');
      agencyProfile = await AgencyProfile.findOne({ user: req.user.agencyId });
    } else {
      agency = await devStore.findUserById(req.user.agencyId);
      agencyProfile = await devStore.findAgencyProfileByUserId(req.user.agencyId);
    }

    return res.status(200).json({
      success: true,
      data: {
        agency: {
          _id: agency?._id || req.user.agencyId,
          name: agency?.name || 'Affiliated Agency',
          email: agency?.email,
          phone: agency?.phone,
          accountStatus: agency?.accountStatus || 'ACTIVE',
          verificationStatus: agency?.agencyVerificationStatus || 'VERIFIED',
          profile: agencyProfile,
        },
        myStatus: {
          designation: req.user.designation || 'Educational Counselor',
          agentApplicationId: req.user.agentApplicationId,
          status: req.user.status || 'active',
          joinedAt: req.user.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── 13. My Profile ───────────────────────────────────────────────────────────
// @desc    Get Agent personal & counselor profile
// @route   GET /api/agent/profile
// @access  Private (Agent)
export const getAgentProfile = async (req, res, next) => {
  try {
    let currentUser = req.user;
    if (mongoose.connection.readyState === 1) {
      currentUser = await User.findById(req.user._id) || req.user;
    } else {
      currentUser = (await devStore.findUserById(req.user._id)) || req.user;
    }

    return res.status(200).json({
      success: true,
      data: {
        user: {
          _id: currentUser._id,
          name: currentUser.name,
          email: currentUser.email,
          phone: currentUser.phone,
          role: currentUser.role,
          status: currentUser.status,
          accountStatus: currentUser.accountStatus,
          agencyId: currentUser.agencyId,
          agentApplicationId: currentUser.agentApplicationId,
          designation: currentUser.designation,
          department: currentUser.department,
          dateOfBirth: currentUser.dateOfBirth,
          gender: currentUser.gender,
          country: currentUser.country,
          city: currentUser.city,
          address: currentUser.address,
          academicScope: currentUser.academicScope,
          professional: currentUser.professional,
          documents: currentUser.documents,
          avatar: currentUser.avatar,
          createdAt: currentUser.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update permitted agent profile fields
// @route   PUT /api/agent/profile
// @access  Private (Agent)
export const updateAgentProfile = async (req, res, next) => {
  try {
    // STRICT SECURITY: AGENT CANNOT CHANGE role, agencyId, agentApplicationId, accountStatus, walletCredits
    const {
      designation,
      phone,
      dateOfBirth,
      gender,
      country,
      city,
      address,
      academicScope,
      professional,
      avatar,
    } = req.body;

    const updates = {};
    if (designation) updates.designation = designation.trim();
    if (phone) updates.phone = phone.trim();
    if (dateOfBirth) updates.dateOfBirth = dateOfBirth;
    if (gender) updates.gender = gender;
    if (country) updates.country = country.trim();
    if (city) updates.city = city.trim();
    if (address) updates.address = address.trim();
    if (academicScope) updates.academicScope = academicScope;
    if (professional) updates.professional = professional;
    if (avatar) updates.avatar = avatar;

    let updatedUser = null;
    if (mongoose.connection.readyState === 1) {
      updatedUser = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
    } else {
      updatedUser = await devStore.updateUser(req.user._id, updates);
    }

    await recordAgentAuditLog({
      req,
      action: 'UPDATE_PROFILE',
      module: 'agent',
      targetType: 'User',
      targetId: req.user._id,
      newValue: updates,
      reason: 'Agent updated counselor profile',
    });

    return res.status(200).json({
      success: true,
      message: 'Counselor profile updated successfully.',
      data: { user: updatedUser },
    });
  } catch (error) {
    next(error);
  }
};

// ── 14. Settings ─────────────────────────────────────────────────────────────
// @desc    Update Agent account password and preferences
// @route   PUT /api/agent/settings
// @access  Private (Agent)
export const updateAgentSettings = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, phone } = req.body;

    if (newPassword) {
      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
      }

      if (mongoose.connection.readyState === 1) {
        const user = await User.findById(req.user._id).select('+password');
        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {
          return res.status(400).json({ success: false, message: 'Current password does not match.' });
        }
        user.password = newPassword;
        if (phone) user.phone = phone.trim();
        await user.save();
      } else {
        const user = await devStore.findUserById(req.user._id);
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
          return res.status(400).json({ success: false, message: 'Current password does not match.' });
        }
        user.password = await bcrypt.hash(newPassword, 10);
        if (phone) user.phone = phone.trim();
        const db = devStore.read();
        const idx = db.users.findIndex((u) => u._id === user._id);
        if (idx !== -1) db.users[idx] = user;
        devStore.write(db);
      }
    } else if (phone) {
      if (mongoose.connection.readyState === 1) {
        await User.findByIdAndUpdate(req.user._id, { phone: phone.trim() });
      } else {
        const user = await devStore.findUserById(req.user._id);
        user.phone = phone.trim();
        const db = devStore.read();
        const idx = db.users.findIndex((u) => u._id === user._id);
        if (idx !== -1) db.users[idx] = user;
        devStore.write(db);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Agent security settings saved successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── 15. Agent Sidebar & Status Unseen Counts & Seen Mutators ───────────────────
// @desc    Get agent sidebar unseen counts
// @route   GET /api/agent/sidebar-counts
// @access  Private (Agent)
export const getAgentSidebarCounts = async (req, res, next) => {
  try {
    const counts = await calculateAgentUnseenCounts(req.user._id);
    return res.status(200).json({
      success: true,
      data: counts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get internal page/status/tab unseen counts for agent
// @route   GET /api/agent/status-counts
// @access  Private (Agent)
export const getAgentStatusCounts = async (req, res, next) => {
  try {
    const counts = await calculateAgentUnseenCounts(req.user._id);
    return res.status(200).json({
      success: true,
      data: {
        ...counts.statusCounts,
        sidebarCounts: {
          students: counts.students,
          applications: counts.applications,
          documents: counts.documents,
          sopLor: counts.sopLor,
          messages: counts.messages,
          tasks: counts.tasks,
          notifications: counts.notifications,
          reports: counts.reports,
          agency: counts.agency,
        },
        statusCounts: counts.statusCounts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark an agent entity as seen
// @route   PUT /api/agent/seen/:entityType/:entityId
// @access  Private (Agent)
export const markAgentEntityAsSeen = async (req, res, next) => {
  try {
    const { entityType, entityId } = req.params;
    const agentId = req.user._id;

    if (!entityType || !entityId) {
      return res.status(400).json({
        success: false,
        message: 'entityType and entityId are required',
      });
    }

    const idStr = entityId.toString();
    const aidStr = agentId.toString();

    // Strict Authorization / IDOR Prevention: Verify that the authenticated agent has authorization
    if (mongoose.connection.readyState === 1) {
      if (['application', 'applications'].includes(entityType)) {
        const app = await Application.findById(entityId);
        if (app && app.assignedAgent?.toString() !== aidStr) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: You are not assigned to this application',
          });
        }
      } else if (['task', 'tasks'].includes(entityType)) {
        const task = await Task.findById(entityId);
        if (task && task.agent?.toString() !== aidStr) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: You do not own this task',
          });
        }
      } else if (['report', 'reports'].includes(entityType)) {
        const rep = await Report.findOne({ $or: [{ _id: entityId }, { reportId: entityId }] });
        if (rep && rep.reportedBy?.toString() !== aidStr) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: You do not own this report',
          });
        }
      } else if (['chat_message', 'message', 'messages'].includes(entityType)) {
        const msg = await ChatMessage.findOne({
          $or: [
            { sessionId: entityId },
            { _id: entityId },
            { conversationId: entityId },
            { user: entityId },
            { senderId: entityId },
            { receiverId: entityId }
          ]
        });
        if (msg && msg.user?.toString() !== aidStr && msg.receiver?.toString() !== aidStr && msg.senderId?.toString() !== aidStr && msg.receiverId?.toString() !== aidStr) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: You are not a participant in this conversation',
          });
        }
      }
    } else {
      const db = devStore.read();
      if (['application', 'applications'].includes(entityType)) {
        const app = (db.applications || []).find((a) => a._id === idStr || a.applicationId === idStr);
        if (app && app.assignedAgent?.toString() !== aidStr) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: You are not assigned to this application',
          });
        }
      } else if (['task', 'tasks'].includes(entityType)) {
        const task = (db.tasks || []).find((t) => t._id === idStr || t.taskId === idStr);
        if (task && task.agent?.toString() !== aidStr) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: You do not own this task',
          });
        }
      } else if (['report', 'reports'].includes(entityType)) {
        const rep = (db.reports || []).find((r) => r._id === idStr || r.reportId === idStr);
        if (rep && rep.reportedBy?.toString() !== aidStr) {
          return res.status(403).json({
            success: false,
            message: 'Forbidden: You do not own this report',
          });
        }
      }
    }

    await markAgentEntityAsSeenHelper(agentId, entityType, entityId);

    return res.status(200).json({
      success: true,
      message: `Entity [${entityType}/${entityId}] marked as seen by agent`,
      data: {
        entityType,
        entityId,
        isSeenByAgent: true,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark an agent entity as seen (POST variant)
// @route   POST /api/agent/seen
// @access  Private (Agent)
export const markAgentEntityAsSeenPost = async (req, res, next) => {
  req.params = { ...req.params, entityType: req.body.entityType, entityId: req.body.entityId };
  return markAgentEntityAsSeen(req, res, next);
};
