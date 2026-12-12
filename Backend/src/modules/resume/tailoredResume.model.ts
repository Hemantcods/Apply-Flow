import { HydratedDocument, InferSchemaType, Schema, model } from "mongoose";

const TailoredResumeSchema = new Schema(
  {
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      default: null,
      index: true,
    },
    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      default: null,
      index: true,
    },
    jobTitle: {
      type: String,
      default: "",
    },
    company: {
      type: String,
      default: "",
    },
    summary: {
      type: String,
      default: "",
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    fileName: {
      type: String,
      default: "resume.docx",
    },
    filePath: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

TailoredResumeSchema.index({ createdAt: -1 });

export type TailoredResume = InferSchemaType<typeof TailoredResumeSchema>;
export type TailoredResumeDocument = HydratedDocument<TailoredResume>;

export const TailoredResumeModel = model<TailoredResume>(
  "TailoredResume",
  TailoredResumeSchema,
);
