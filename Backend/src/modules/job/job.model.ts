import { HydratedDocument, InferSchemaType, Schema, model } from "mongoose";

const JobSchema = new Schema(
  {
    postUrl: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    title: {
      type: String,
      default: null,
    },

    companyName: {
      type: String,
      default: null,
    },

    recruiterName: {
      type: String,
      default: null,
    },

    recruiterEmail: {
      type: String,
      default: null,
    },

    linkedinProfile: {
      type: String,
      default: null,
    },

    location: {
      type: String,
      default: null,
    },

    employmentType: {
      type: String,
      default: null,
    },

    experienceRequired: {
      type: String,
      default: null,
    },

    salary: {
      type: String,
      default: "",
    },

    skills: {
      type: [String],
      default: [],
    },

    jobSummary: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["new", "applied", "shortlisted", "ignored"],
      default: "new",
      index: true,
    },

    source: {
      type: String,
      default: "linkedin",
    },

    postedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },

    scrapeJobId: {
      type: String,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

JobSchema.index({ companyName: 1 });
JobSchema.index({ recruiterEmail: 1 });
JobSchema.index({ title: 1 });
JobSchema.index({ createdAt: -1 });

export type Job = InferSchemaType<typeof JobSchema>;

export type JobDocument = HydratedDocument<Job>;

export const JobModel = model("Job", JobSchema);
