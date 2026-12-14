import cors from "cors";
import express from "express";
import helmet from "helmet";
import { readFileSync } from "node:fs";
import swaggerUi from "swagger-ui-express";
import { corsOrigins } from "./config/env.js";
import { createSupabaseClient } from "./infrastructure/supabase.js";
import { accountRouter } from "./modules/account/routes.js";
import { adminRouter } from "./modules/admin/routes.js";
import { bookingsRouter } from "./modules/bookings/routes.js";
import { agentRouter } from "./modules/agent/routes.js";
import { publicRouter } from "./modules/public/routes.js";
import { errorHandler } from "./shared/http.js";

export const app = express();
const openApiSpec = JSON.parse(readFileSync(new URL("../openapi.json", import.meta.url), "utf8"));
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.get("/api/health/ready", async (_req, res) => {
  const { error } = await createSupabaseClient()
    .from("services")
    .select("id")
    .eq("is_active", true)
    .limit(1);
  if (error) return res.status(503).json({ status: "not_ready", dependency: "supabase" });
  return res.json({ status: "ready", dependency: "supabase" });
});
app.get("/api/docs/openapi.json", (_req, res) => res.json(openApiSpec));
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.use("/api/public", publicRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/agent", agentRouter);
app.use("/api/auth", accountRouter);
app.use("/api/admin", adminRouter);
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.use(errorHandler);
