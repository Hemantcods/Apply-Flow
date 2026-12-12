import { HydratedDocument, InferSchemaType, Schema, model } from "mongoose";

const ProjectSchema = new Schema(
  {
    name: { type: String, default: null },
    // Historical field names kept for compatibility with the LLM parser.
    skillsUsed: { type: [String], default: [] },
    summary: { type: String, default: null },
    // API-facing additions.
    tech: { type: String, default: "" },
    bullets: { type: [String], default: [] },
  },
  { _id: true, id: false },
);

const ExperienceSchema = new Schema(
  {
    // Historical field names kept for compatibility with the LLM parser.
    title: { type: String, default: null },
    company: { type: String, default: null },
    summary: { type: String, default: null },
    // API-facing additions.
    role: { type: String, default: "" },
    period: { type: String, default: "" },
    location: { type: String, default: "" },
    bullets: { type: [String], default: [] },
  },
  { _id: true, id: false },
);

const EducationSchema = new Schema(
  {
    school: { type: String, default: "" },
    degree: { type: String, default: "" },
    period: { type: String, default: "" },
  },
  { _id: false, id: false },
);

const SkillGroupSchema = new Schema(
  {
    category: { type: String, default: "Skills" },
    items: { type: [String], default: [] },
  },
  { _id: false, id: false },
);

const CandidateSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    headline: {
      type: String,
      default: "",
    },

    website: {
      type: String,
      default: "",
    },

    summary: {
      type: String,
      default: "",
    },

    linkedin: {
      type: String,
      default: null,
    },

    phone: {
      type: String,
      default: null,
    },

    location: {
      type: String,
      default: null,
    },

    experienceYears: {
      type: String,
      default: null,
    },

    availability: {
      type: String,
      default: "",
    },

    openToRelocate: {
      type: Boolean,
      default: null,
    },

    workAuthorization: {
      type: String,
      default: "",
    },

    skills: {
      type: [String],
      default: [],
    },

    skillGroups: {
      type: [SkillGroupSchema],
      default: [],
    },

    projects: {
      type: [ProjectSchema],
      default: [],
    },

    experience: {
      type: [ExperienceSchema],
      default: [],
    },

    education: {
      type: [EducationSchema],
      default: [],
    },

    certifications: {
      type: [String],
      default: [],
    },

    resumeFilePath: {
      type: String,
      required: true,
    },

    parsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

export type Candidate = InferSchemaType<typeof CandidateSchema>;

export type CandidateDocument = HydratedDocument<Candidate>;

export const CandidateModel = model<Candidate>("Candidate", CandidateSchema);
