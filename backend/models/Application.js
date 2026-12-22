import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    university: {
      type: String,
      required: true,
    },
    program: {
      type: String,
      required: true,
    },
    degreeLevel: {
      type: String,
      default: '',
    },
    academicSnapshot: {
      completedEducation: { type: String, default: '' },
      institution: { type: String, default: '' },
      gpa: { type: String, default: '' },
      gpaScale: { type: String, default: '4.0' },
      englishTest: { type: String, default: 'IELTS' },
      englishScore: { type: String, default: '' },
    },
    logo: {
      type: String,
      default: '🎓',
    },
    date: {
      type: String,
      default: () => new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
    },
    stage: {
      type: String,
      enum: ['Submitted', 'Documents Pending', 'Forwarded to Agent', 'In Review', 'Accepted', 'Rejected', 'Waitlisted'],
      default: 'Submitted',
    },
    progress: {
      type: Number,
      default: 25,
    },
    steps: [
      {
        label: String,
        date: String,
        status: {
          type: String,
          enum: ['completed', 'current', 'warning', 'upcoming', 'success'],
          default: 'upcoming',
        },
      },
    ],
    color: {
      type: String,
      default: 'from-blue-500 to-indigo-600',
    },
    notes: {
      type: String,
      default: '',
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    assignedAgency: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    applicationId: {
      type: String,
      default: '',
      index: true,
    },
    country: {
      type: String,
      default: '',
    },
    intake: {
      type: String,
      default: '',
    },
    applicationType: {
      type: String,
      default: 'direct',
    },
    isFreeApplication: {
      type: Boolean,
      default: false,
    },
    applicationFeeStatus: {
      type: String,
      default: '',
    },
    assignedFeeAgent: {
      type: String,
      default: '',
    },
    feeReceipt: {
      type: String,
      default: '',
    },
    feePaymentOrderId: {
      type: String,
      default: '',
    },
    externalPortalRef: {
      type: String,
      default: '',
    },
    externalSubmittedAt: {
      type: Date,
      default: null,
    },
    externalSubmittedBy: {
      type: String,
      default: '',
    },
    forwardedToRole: {
      type: String,
      default: '',
    },
    forwardedToName: {
      type: String,
      default: '',
    },
    forwardedAt: {
      type: Date,
      default: null,
    },
    forwardedBy: {
      type: String,
      default: '',
    },
    documents: [
      {
        name: String,
        type: { type: String },
        url: String,
        fileUrl: String,
        originalName: String,
        mimeType: String,
        size: { type: Number, default: 0 },
        required: { type: Boolean, default: false },
        verified: { type: Boolean, default: false },
        status: {
          type: String,
          enum: ['PENDING', 'VERIFIED', 'REJECTED'],
          default: 'PENDING',
        },
        reviewNote: { type: String, default: '' },
        reviewedByRole: { type: String, default: '' },
        reviewedByName: { type: String, default: '' },
        reviewedAt: { type: Date, default: null },
        aiVerification: {
          verdict: {
            type: String,
            enum: ['MATCH', 'WARNING', 'MISMATCH', 'UNSCANNED'],
            default: 'UNSCANNED',
          },
          summary: { type: String, default: '' },
          confidence: { type: Number, default: 0 },
          checkedAt: { type: Date, default: null },
        },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    internalNotes: [
      {
        text: String,
        author: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    offerLetter: {
      title: { type: String, default: '' },
      offerType: { type: String, enum: ['UNCONDITIONAL', 'CONDITIONAL', ''], default: '' },
      url: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      conditions: { type: String, default: '' },
      uploadedByRole: { type: String, default: '' },
      uploadedByName: { type: String, default: '' },
      uploadedAt: { type: Date, default: null },
    },
    offerAcceptance: {
      status: { type: String, enum: ['PENDING', 'ACCEPTED', 'DECLINED'], default: 'PENDING' },
      respondedAt: { type: Date, default: null },
      note: { type: String, default: '' },
    },
    visaChecklist: [
      {
        key: { type: String, required: true },
        title: { type: String, required: true },
        description: { type: String, default: '' },
        required: { type: Boolean, default: true },
        completed: { type: Boolean, default: false },
        documentUrl: { type: String, default: '' },
        documentName: { type: String, default: '' },
        updatedAt: { type: Date, default: null },
      },
    ],
    isSeenByAdmin: {
      type: Boolean,
      default: false,
      index: true,
    },
    adminSeenAt: {
      type: Date,
      default: null,
    },
    isSeenByStudent: {
      type: Boolean,
      default: true,
      index: true,
    },
    studentSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Application = mongoose.model('Application', applicationSchema);
export default Application;
