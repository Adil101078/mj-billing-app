import express, { Application, Request, Response } from "express";
import cors, { CorsOptions } from "cors";
import dotenv from "dotenv";
import connectDB from "./config/database";
import seedAdmin from "./scripts/seedAdmin";
import authRoutes from "./routes/authRoutes";
import customerRoutes from "./routes/customerRoutes";
import invoiceRoutes from "./routes/invoiceRoutes";
import settingsRoutes from "./routes/settingsRoutes";
import marketRateRoutes from "./routes/marketRateRoutes";
import deviceRegistrationRoutes from "./routes/deviceRegistrationRoutes";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { authMiddleware } from "./middleware/auth";

// Load environment variables
dotenv.config();

// Create Express app
const app: Application = express();

// Browser origins look like "https://example.com": no path, no trailing slash
const normalizeOrigin = (value: string) => value.trim().replace(/\/+$/, "").toLowerCase();

// FRONTEND_URL may list several origins, comma-separated
const frontendOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = new Set([
  ...frontendOrigins,
  // The Android app (Capacitor) serves its bundled files from this origin
  "https://localhost",
  "http://localhost:3003",
  "http://localhost:3004",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://138.201.203.103:3003",
]);

console.log(`CORS allowed origins: ${[...allowedOrigins].join(", ")}`);

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(normalizeOrigin(origin))) {
      callback(null, true);
    } else {
      // Reject without throwing, so the request doesn't turn into a 500
      console.warn(`CORS blocked origin: ${origin}`);
      callback(null, false);
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

// Apply CORS middleware
app.use(cors(corsOptions));

app.use(
  express.json({
    limit: "10mb",
  })
);
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req: Request, res: Response, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check route
app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.get("/api", (req: Request, res: Response) => {
  res.json({
    message: "MJ Jewellers - Invoice Management API",
    version: "1.0.0",
    endpoints: {
      customers: "/api/customers",
      invoices: "/api/invoices",
      dashboard: "/api/invoices/stats/dashboard",
      settings: "/api/settings",
      marketRates: "/api/market-rates",
      deviceRegistration: "/api/v1/device-registration?deviceId=",
    },
  });
});

// Auth routes (public)
app.use("/api/auth", authRoutes);
app.use("/api/v1/device-registration", deviceRegistrationRoutes);

// Protected routes
app.use("/api/customers", authMiddleware, customerRoutes);
app.use("/api/invoices", authMiddleware, invoiceRoutes);
app.use("/api/settings", authMiddleware, settingsRoutes);
app.use("/api/market-rates", authMiddleware, marketRateRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Connect to MongoDB and start server
const PORT = process.env.PORT || 3004;

const startServer = async () => {
  try {
    await connectDB();
    await seedAdmin().catch((error) => console.error("Admin seeding failed:", error));

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📍 API available at http://localhost:${PORT}/api`);
      console.log(`🏥 Health check at http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

export default app;
