import { HydratedDocument, InferSchemaType, Schema, model } from "mongoose";

const ApplicationSchema = new Schema(
  {
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "ApplicationBatch",
      default: null,
      index: true,
    },
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      index: true,
    },
    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
      index: true,
    },
    resumeId: {
      type: Schema.Types.ObjectId,
      ref: "TailoredResume",
      default: null,
    },
    recruiterEmail: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: [
        "sent",
        "opened",
        "replied",
        "interview",
        "offer",
        "rejected",
        "failed",
      ],
      default: "sent",
      index: true,
    },
    mode: {
      type: String,
      enum: ["live", "dry_run"],
      default: "live",
    },

    // Snapshots so the tracker can be rebuilt without re-reading the job.
    jobTitle: { type: String, default: "" },
    company: { type: String, default: "" },
    location: { type: String, default: "" },
    employmentType: { type: String, default: "" },
    salary: { type: String, default: "" },
    jobSummary: { type: String, default: "" },
    sourceUrl: { type: String, default: "" },

    emailSubject: { type: String, default: "" },
    emailBody: { type: String, default: "" },
    emailHtml: { type: String, default: "" },
    tailoredSummary: { type: String, default: "" },
    matchedSkills: { type: [String], default: [] },
    tailoredResumePath: { type: String, default: null },
    error: { type: String, default: null },

    appliedAt: {
      type: Date,
      default: Date.now,
    },
    repliedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

ApplicationSchema.index({ candidateId: 1, jobId: 1, status: 1 });

export type Application = InferSchemaType<typeof ApplicationSchema>;

export type ApplicationDocument = HydratedDocument<Application>;

export const ApplicationModel = model("Application", ApplicationSchema);

const BatchCountsSchema = new Schema(
  {
    processed: { type: Number, default: 0 },
    sent: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    skipped: { type: Number, default: 0 },
  },
  { _id: false, id: false },
);

const ApplicationBatchSchema = new Schema(
  {
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      index: true,
    },

    // Older batches used searchQuery; new batches use explicit jobIds.
    searchQuery: {
      type: String,
      default: "",
    },
    jobIds: {
      type: [Schema.Types.ObjectId],
      ref: "Job",
      default: [],
    },

    mode: {
      type: String,
      enum: ["live", "dry_run"],
      default: "live",
    },

    totalJobs: {
      type: Number,
      required: true,
    },

    counts: {
      type: BatchCountsSchema,
      default: () => ({}),
    },

    // Historical counters kept so old documents still serialise.
    completedJobs: {
      type: Number,
      default: 0,
    },
    failedJobs: {
      type: Number,
      default: 0,
    },

    progress: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed", "cancelled"],
      default: "pending",
      index: true,
    },

    cancelRequested: {
      type: Boolean,
      default: false,
    },

    options: {
      dryRun: { type: Boolean, default: false },
      maxApplications: { type: Number, default: 10 },
      skipExisting: { type: Boolean, default: true },
      tailorResume: { type: Boolean, default: true },
    },

    error: {
      type: String,
      default: null,
    },

    idempotencyKey: {
      type: String,
      default: null,
      index: true,
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    finishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

export type ApplicationBatch = InferSchemaType<typeof ApplicationBatchSchema>;

export type ApplicationBatchDocument = HydratedDocument<ApplicationBatch>;

export const ApplicationBatchModel = model(
  "ApplicationBatch",
  ApplicationBatchSchema,
);
