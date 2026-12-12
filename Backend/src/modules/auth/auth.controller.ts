import { Request, Response } from "express";
import { env } from "../../config/env";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError } from "../../utils/AppError";
import { ok } from "../../utils/http";
import {
  clearSessionCookie,
  createSessionToken,
  parseCookies,
  setSessionCookie,
} from "../../middleware/auth";

export const Login = asyncHandler(async (req: Request, res: Response) => {
  const password = req.body?.password;
  if (typeof password !== "string" || !password) {
    throw new AppError("password is required", 400, "VALIDATION_ERROR", [
      { field: "password", issue: "required" },
    ]);
  }

  if (password !== env.APP_LOGIN_PASSWORD) {
    throw new AppError("Invalid password", 401, "UNAUTHENTICATED");
  }

  const { token, expiresAt } = createSessionToken();
  setSessionCookie(res, token, expiresAt);

  ok(res, { authenticated: true, expiresAt: expiresAt.toISOString() });
});

export const Me = asyncHandler(async (req: Request, res: Response) => {
  const cookies = parseCookies(req.header("Cookie"));
  const token = cookies[env.SESSION_COOKIE];
  const expiresAt = sessionExpiry(token);

  ok(res, {
    authenticated: true,
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
  });
});

export const Logout = asyncHandler(async (_req: Request, res: Response) => {
  clearSessionCookie(res);
  res.status(204).send();
});

function sessionExpiry(token: string | undefined): Date | null {
  if (!token) return null;
  const [payload] = token.split(".");
  const value = Number(payload);
  if (!Number.isFinite(value)) return null;
  return new Date(value);
}
