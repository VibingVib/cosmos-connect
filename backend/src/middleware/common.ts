import type { NextFunction, Request, Response } from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { ApiError } from "../utils/http.js";

const limiter = (windowMs: number, limit: number, message: string) => rateLimit({
  windowMs, limit, standardHeaders: true, legacyHeaders: false,
  skip: () => env.NODE_ENV === "test",
  keyGenerator: (req: Request) => req.user?.id ?? ipKeyGenerator(req.ip ?? "unknown"),
  handler: () => { throw new ApiError(429, "TOO_MANY_REQUESTS", message); },
});
export const generalLimit = limiter(60_000, 300, "Too many requests. Please wait a minute.");
export const authLimit = limiter(15 * 60_000, 20, "Too many sign-in attempts. Please try again in 15 minutes.");
export const writeLimit = limiter(60_000, 20, "You're posting very quickly. Please wait a minute.");
export const aiLimit = limiter(60_000, 8, "COSMO needs a moment. Please wait a minute.");

export function unknownRoute(_req: Request, _res: Response) {
  throw new ApiError(404, "NOT_FOUND", "That address doesn't exist.");
}

export function handleErrors(error: unknown, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(error);
  let out = new ApiError(500, "SERVER_ERROR", "Something went wrong on our side. Please try again.");
  if (error instanceof ApiError) out = error;
  else if (error instanceof ZodError) {
    const details = error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    out = new ApiError(400, "INVALID_INPUT", details[0]?.message ?? "Please check your input.", details);
  } else if (error instanceof mongoose.Error.CastError) out = new ApiError(400, "INVALID_INPUT", "That link or ID isn't valid.");
  else if ((error as { type?: string })?.type === "entity.parse.failed") out = new ApiError(400, "INVALID_INPUT", "The request wasn't valid JSON.");
  else if ((error as { type?: string })?.type === "entity.too.large") out = new ApiError(413, "TOO_LARGE", "That request is too large.");
  else console.error(error);
  res.status(out.status).json({ success: false, error: { code: out.code, message: out.message, details: out.details } });
}
