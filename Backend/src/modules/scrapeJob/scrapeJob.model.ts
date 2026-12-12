import { HydratedDocument, InferSchemaType, Schema, model } from "mongoose";

export const SCRAPE_STATUSES = [
  "queued",
  "scraping",
  "filtering",
  "ready_for_review",
  "extracting",
  "completed",
  "failed",
  "cancelled",
] as const;

export type ScrapeStatus = (typeof SCRAPE_STATUSES)[number];

const OptionsSchema = new Schema(
  {
    maxPosts: { type: Number, default: 25 },
    postedWithinHours: { type: Number, default: 24 },
    requireEmail: { type: Boolean, default: true },
    autoProcess: { type: Boolean, default: true },
  },
  { _id: false, id: false },
);

const CountsSchema = new Schema(
  {
    found: { type: Number, default: 0 },
    kept: { type: Number, default: 0 },
    withEmail: { type: Number, default: 0 },
    processed: { type: Number, default: 0 },
    jobsCreated: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
  },
  { _id: false, id: false },
);

const ScrapeJobSchema = new Schema(
  {
    query: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: SCRAPE_STATUSES,
      default: "queued",
      index: true,
    },
    stage: {
      type: String,
      enum: ["scrape", "filter", "extract"],
      default: "scrape",
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    options: {
      type: OptionsSchema,
      default: () => ({}),
    },
    counts: {
      type: CountsSchema,
      default: () => ({}),
    },
    cancelRequested: {
      type: Boolean,
      default: false,
    },
    durationMs: {
      type: Number,
      default: null,
    },
    error: {
      type: String,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    finishedAt: {
      type: Date,
      default: null,
    },
    idempotencyKey: {
      type: String,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

ScrapeJobSchema.index({ createdAt: -1 });

export type ScrapeJob = InferSchemaType<typeof ScrapeJobSchema>;
export type ScrapeJobDocument = HydratedDocument<ScrapeJob>;

export const ScrapeJobModel = model("ScrapeJob", ScrapeJobSchema);
