import dotenv from "dotenv";

dotenv.config();

export const APP_VERSION = "1.0.0";

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  return value === "1" || value.toLowerCase() === "true";
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || "4000"),

  MONGO_URI: process.env.MONGO_URI || "",
  // Database name to use, regardless of the name embedded in MONGO_URI.
  MONGO_DB_NAME:
    process.env.MONGO_DB_NAME || process.env.DB_NAME || "jobPilot",

  // Mailbox (kept in sync with the historical variable names)
  GMAIL_USER_ID: process.env.GMAIL_USER || "",
  GMAIL_PASSWORD: process.env.GMAIL_PASS || "",
  SENDER_EMAIL: process.env.SENDER_EMAIL || process.env.GMAIL_USER || "",

  GROQ_API_KEY: process.env.GROQ_API_KEY || "",
  LLM_MODEL: process.env.LLM_MODEL || "qwen/qwen3-32b",

  // Single-user auth
  APP_LOGIN_PASSWORD: process.env.APP_LOGIN_PASSWORD || "demo123",
  BACKEND_API_TOKEN: process.env.BACKEND_API_TOKEN || "",
  APP_SESSION_SECRET:
    process.env.APP_SESSION_SECRET ||
    process.env.BACKEND_API_TOKEN ||
    process.env.APP_LOGIN_PASSWORD ||
    "applyflow-dev-secret",
  SESSION_COOKIE: "applyflow_session",
  SESSION_TTL_MS: Number(process.env.SESSION_TTL_MS || 7 * 24 * 60 * 60 * 1000),

  // Browser access
  FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || "http://localhost:3000",
  ALLOW_ALL_ORIGINS: bool(process.env.CORS_ALLOW_ALL, true),

  // Runtime
  UPLOAD_DIR: process.env.UPLOAD_DIR || "uploads",
  GENERATED_DIR: process.env.GENERATED_DIR || "generated",
  LINKEDIN_STATE_FILE: process.env.LINKEDIN_STATE_FILE || "state.json",
  ENABLE_SCRAPER: bool(process.env.ENABLE_SCRAPER, true),
};
