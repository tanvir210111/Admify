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
      enum: ['Submitted', 'Documents Pending', 'In Review', 'Accepted', 'Rejected', 'Waitlisted'],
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
