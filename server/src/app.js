import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import env from "./config/env.js";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";

const app = express();

// --- Security & infra middleware ---
app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl.split(",").map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

if (!env.isProd) app.use(morgan("dev"));

// Global rate limit — the auth & contact routers stack tighter limits on top.
app.use(
  "/api",
  rateLimit({
    windowMs: env.rateLimit.windowMinutes * 60 * 1000,
    max: env.rateLimit.maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Static — served for local Cloudinary fallback.
app.use("/uploads", express.static("uploads"));

// --- API ---
app.use("/api/v1", routes);

// --- 404 + error ---
app.use(notFound);
app.use(errorHandler);

export default app;
