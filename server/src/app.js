import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";

import { notFoundHandler } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { healthRouter } from "./routes/health.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { imagesRouter } from "./routes/images.routes.js";

export function createApp() {
  const app = express();

  // Basic security & performance middlewares
  app.use(helmet());

  const corsOptions = {
    origin: [
      "http://localhost:5173", // Vite dev server
      // Add your production URL here, e.g. "https://gympyx.app"
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  };

  app.use(cors(corsOptions));
  app.use(compression());
  app.use(express.json({ limit: "10mb" }));
  app.use(morgan("dev"));

  // Public routes
  app.use("/api/health", healthRouter);

  // Authenticated routes
  app.use("/api/auth", authRouter);
  app.use("/api/images", imagesRouter);

  // 404 handler
  app.use(notFoundHandler);

  // Centralized error handler
  app.use(errorHandler);

  return app;
}
