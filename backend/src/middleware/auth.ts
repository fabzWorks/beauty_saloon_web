import type { RequestHandler } from "express";
import { createSupabaseClient } from "../infrastructure/supabase.js";
import { HttpError } from "../shared/http.js";

declare global {
  namespace Express {
    interface Request {
      supabase?: ReturnType<typeof createSupabaseClient>;
      userId?: string;
    }
  }
}

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const token = req.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new HttpError(401, "Authentication required");
    const client = createSupabaseClient(token);
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) throw new HttpError(401, "Invalid or expired session");
    req.supabase = client;
    req.userId = data.user.id;
    next();
  } catch (error) { next(error); }
};

export const requireAdmin: RequestHandler = async (req, _res, next) => {
  try {
    const { data, error } = await req.supabase!.rpc("has_role", {
      _user_id: req.userId!, _role: "admin",
    });
    if (error) throw new HttpError(403, "Unable to verify administrator access");
    if (!data) throw new HttpError(403, "Administrator access required");
    next();
  } catch (error) { next(error); }
};
