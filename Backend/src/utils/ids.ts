import mongoose from "mongoose";
import { AppError } from "./AppError";

export function toId(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof (value as { toString(): string }).toString === "function") {
    return (value as { toString(): string }).toString();
  }
  return "";
}

export function assertObjectId(value: string, field = "id"): void {
  if (!mongoose.isValidObjectId(value)) {
    throw new AppError(`Invalid ${field}`, 400, "INVALID_ID", [
      { field, issue: "must be a valid id" },
    ]);
  }
}

export function normaliseJobIds(input: unknown): string[] {
  if (!Array.isArray(input)) {
    throw new AppError("jobIds must be an array of ids", 400, "VALIDATION_ERROR", [
      { field: "jobIds", issue: "required array" },
    ]);
  }
  const ids = Array.from(
    new Set(
      input
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
  if (!ids.length) {
    throw new AppError("jobIds must contain at least one id", 400, "VALIDATION_ERROR", [
      { field: "jobIds", issue: "required" },
    ]);
  }
  ids.forEach((id) => assertObjectId(id, "jobIds"));
  return ids;
}
