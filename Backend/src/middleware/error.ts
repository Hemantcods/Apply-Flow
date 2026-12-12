import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { AppError } from "../utils/AppError";

interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function notFound(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.originalUrl}`,
      404,
      "NOT_FOUND",
    ),
  );
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const normalised = normalise(error);
  const requestId = req.requestId || "-";

  if (normalised.statusCode >= 500) {
    console.error(`[${requestId}] ${req.method} ${req.originalUrl}`, error);
  }

  if (normalised.statusCode === 429 || normalised.statusCode === 503) {
    res.setHeader("Retry-After", normalised.statusCode === 429 ? "60" : "30");
  }

  const body: ErrorBody = {
    success: false,
    error: {
      code: normalised.code,
      message: normalised.message,
    },
  };
  if (normalised.details) body.error.details = normalised.details;

  res.status(normalised.statusCode).json(body);
}

function normalise(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (error instanceof mongoose.Error.CastError) {
    return new AppError(`Invalid ${error.path}`, 400, "INVALID_ID", [
      { field: error.path, issue: "invalid id" },
    ]);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((item) => ({
      field: item.path,
      issue: item.message,
    }));
    return new AppError("Validation failed", 400, "VALIDATION_ERROR", details);
  }

  // Mongo duplicate-key error
  const mongoError = error as { code?: number; keyValue?: Record<string, unknown> };
  if (mongoError && mongoError.code === 11000) {
    const field = mongoError.keyValue ? Object.keys(mongoError.keyValue)[0] : undefined;
    return new AppError(
      field ? `Duplicate value for ${field}` : "Duplicate value",
      409,
      "DUPLICATE",
      field ? [{ field, issue: "already exists" }] : undefined,
    );
  }

  // body-parser malformed JSON
  if (
    error instanceof SyntaxError &&
    "body" in (error as unknown as Record<string, unknown>)
  ) {
    return new AppError("Malformed JSON body", 400, "VALIDATION_ERROR");
  }

  // multer upload errors (file too large, unexpected field, ...)
  const uploadError = error as { name?: string; code?: string; message?: string };
  if (uploadError && uploadError.name === "MulterError") {
    if (uploadError.code === "LIMIT_FILE_SIZE") {
      return new AppError("Resume exceeds the 5 MB limit", 400, "VALIDATION_ERROR");
    }
    return new AppError(
      uploadError.message || "Resume upload failed",
      400,
      "VALIDATION_ERROR",
    );
  }

  if (error instanceof Error) {
    return new AppError(error.message || "Internal server error", 500, "INTERNAL_ERROR");
  }

  return new AppError("Internal server error", 500, "INTERNAL_ERROR");
}
