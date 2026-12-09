import type { Response } from "express";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}
export const notFound = (what: string) => new ApiError(404, "NOT_FOUND", `${what} not found.`);
export const forbidden = (message = "You don't have permission to do that.") => new ApiError(403, "FORBIDDEN", message);

export function ok(res: Response, data: unknown, meta?: Record<string, unknown>, status = 200) {
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
}
