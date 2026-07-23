import mongoose from "mongoose";
import env from "./env.js";

/**
 * Connect to MongoDB Atlas (or local Mongo).
 * Exits the process on connection failure — the app can't serve without it.
 */
export async function connectDB() {
  mongoose.set("strictQuery", true);

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      autoIndex: !env.isProd,
      serverSelectionTimeoutMS: 10_000,
    });
    console.log(`[db] Connected → ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.error("[db] Connection failed:", err.message);
    process.exit(1);
  }

  mongoose.connection.on("disconnected", () => {
    console.warn("[db] disconnected");
  });
}
