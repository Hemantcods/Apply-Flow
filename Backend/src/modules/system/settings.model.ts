import { HydratedDocument, InferSchemaType, Schema, model } from "mongoose";
import { env } from "../../config/env";

const SettingsSchema = new Schema(
  {
    key: {
      type: String,
      default: "singleton",
      unique: true,
    },
    dryRunDefault: {
      type: Boolean,
      default: true,
    },
    maxApplications: {
      type: Number,
      default: 10,
    },
    dailyCap: {
      type: Number,
      default: 25,
    },
    blockedDomains: {
      type: [String],
      default: [],
    },
    senderEmail: {
      type: String,
      default: env.SENDER_EMAIL,
    },
    llmProvider: {
      type: String,
      default: "groq",
    },
    llmModel: {
      type: String,
      default: env.LLM_MODEL,
    },
  },
  {
    timestamps: true,
  },
);

export type Settings = InferSchemaType<typeof SettingsSchema>;
export type SettingsDocument = HydratedDocument<Settings>;

export const SettingsModel = model<Settings>("Settings", SettingsSchema);

export async function getSettings(): Promise<SettingsDocument> {
  const existing = await SettingsModel.findOne({ key: "singleton" });
  if (existing) return existing;
  return SettingsModel.create({ key: "singleton" });
}
