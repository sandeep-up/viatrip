import env from "./config/env.js";
import { connectDB } from "./config/db.js";
import app from "./app.js";

async function start() {
  await connectDB();

  const server = app.listen(env.port, () => {
    console.log(`[viatrip] API listening on http://localhost:${env.port}`);
    console.log(`[viatrip] env=${env.nodeEnv} · client=${env.clientUrl}`);
  });

  // Graceful shutdown
  const shutdown = (signal) => {
    console.log(`\n[viatrip] ${signal} received — shutting down…`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  process.on("unhandledRejection", (err) => {
    console.error("[unhandledRejection]", err);
  });
  process.on("uncaughtException", (err) => {
    console.error("[uncaughtException]", err);
    process.exit(1);
  });
}

start();
