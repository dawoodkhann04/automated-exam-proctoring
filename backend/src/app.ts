import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.routes.js";
import examinerRoutes from "./routes/examiner.routes.js";
import studentRoutes from "./routes/student.routes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

/**
 * Builds the Express app (routes + middleware) without starting it.
 * server.ts starts it; keeping them apart makes testing easier later.
 */
const app = express();

// Only our frontend may call this API from a browser.
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.send("Automated Exam Proctoring API is running!");
});

// Reports the REAL database state (readyState 1 = connected), so this check
// fails honestly when MongoDB is down instead of always saying "Connected".
app.get("/api/health", (_req, res) => {
  const databaseUp = mongoose.connection.readyState === 1;
  res.status(databaseUp ? 200 : 503).json({
    success: databaseUp,
    message: databaseUp ? "API is healthy" : "Database is not connected",
    database: databaseUp ? "connected" : "disconnected",
    timestamp: new Date(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/examiner", examinerRoutes);
app.use("/api/student", studentRoutes);

// These two must stay last.
app.use(notFound);
app.use(errorHandler);

export default app;
