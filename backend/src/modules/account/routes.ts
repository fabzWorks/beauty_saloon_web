import { Router } from "express";
import { authenticate } from "../../middleware/auth.js";
import { asyncHandler, HttpError } from "../../shared/http.js";

export const accountRouter = Router();
accountRouter.get("/me", authenticate, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase!.auth.getUser();
  if (error || !data.user) throw new HttpError(401, "Unable to load account");
  const { data: roleRows, error: rolesError } = await req.supabase!.from("user_roles")
    .select("role").eq("user_id", data.user.id);
  if (rolesError) throw new HttpError(502, "Unable to load account roles");
  const roles = roleRows.map((row: { role: string }) => row.role);
  res.json({
    id: data.user.id,
    email: data.user.email,
    name: data.user.user_metadata?.name ?? null,
    roles,
    isAdmin: roles.includes("admin"),
    isStaff: roles.includes("staff"),
  });
}));
