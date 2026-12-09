import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env, isProduction } from "../config/env.js";
import { User, type Role, type UserDoc } from "../models/user.js";
import { ApiError, forbidden } from "../utils/http.js";

declare global {
  namespace Express { interface Request { user?: UserDoc } }
}

const COOKIE = "cosmos_session";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: isProduction, path: "/" };

export function startSession(res: Response, userId: string) {
  const token = jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: "7d", algorithm: "HS256" });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: WEEK });
}
export const endSession = (res: Response) => res.clearCookie(COOKIE, cookieOptions);

/** Loads the signed-in user, if any. The user is read on every request so role changes apply at once. */
export async function loadUser(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (typeof token === "string") {
    try {
      const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
      const user = await User.findById(payload.sub);
      if (user && !user.suspended) req.user = user;
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    }
  }
  next();
}

export function requireUser(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) throw new ApiError(401, "SIGN_IN_REQUIRED", "Please sign in to continue.");
  next();
}

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) throw new ApiError(401, "SIGN_IN_REQUIRED", "Please sign in to continue.");
  if (!roles.includes(req.user.role)) throw forbidden();
  next();
};
