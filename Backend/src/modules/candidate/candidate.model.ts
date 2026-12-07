import { HydratedDocument, InferSchemaType, Schema, model } from "mongoose";

const ProjectSchema = new Schema(
  {
    name: {
      type: String,
      default: null,
    },
    skillsUsed: {
      type: [String],
      default: [],
    },
    summary: {
      type: String,
      default: null,
    },
  },
  {
    _id: true,
    id: false,
  },
);

const ExperienceSchema = new Schema(
  {
    title: {
      type: String,
      default: null,
    },
    company: {
      type: String,
      default: null,
    },
    summary: {
      type: String,
      default: null,
    },
  },
  {
    _id: true,
    id: false,
  },
);

const CandidateSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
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

    projects: {
      type: [ProjectSchema],
      default: [],
    },

    experience: {
      type: [ExperienceSchema],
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
