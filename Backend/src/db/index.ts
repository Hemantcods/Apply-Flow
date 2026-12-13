import { env } from "../config/env";
import mongoose from "mongoose";

export const connectDB = async (): Promise<void> => {
  try {
    if (!env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in .env");
    }

    // `dbName` wins over any database name embedded in the connection string,
    // so the app always talks to the intended database (e.g. `jobPilot`)
    // even when MONGO_URI points at a shared cluster with `/test`.
    await mongoose.connect(env.MONGO_URI, { dbName: env.MONGO_DB_NAME });

    console.log(`MongoDB connected (db: ${env.MONGO_DB_NAME})`);
  } catch (error) {
    console.error("DB connection error:", error);
    process.exit(1);
  }
};
