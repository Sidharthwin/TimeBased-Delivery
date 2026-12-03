import "dotenv/config";
import express from "express";
import cors from "cors";
import testRoutes from "./routes/test.routes.js";
import healthRoutes from "./routes/health-routes.js";
import authRoutes from "./routes/auth.routes.js";
import agencyRoutes from "./routes/agency.routes.js";
import consignmentRoutes from "./routes/consignment.routes.js";
import deliveryRoutes from "./routes/delivery.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import supportRoutes from "./routes/support.routes.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

// Render (and most hosts) sit behind one reverse proxy. Trusting that single
// hop makes req.ip the real client IP from X-Forwarded-For, so per-IP rate
// limits work instead of every user sharing the proxy's address.
app.set("trust proxy", 1);

app.use(express.json({ limit: "1mb" }));
// Limits request payload size to 1 MB to prevent excessively large requests.

// Browsers send Origin as "scheme://host[:port]" with no trailing slash, so
// configured values are normalised the same way. FRONTEND_URL may hold several
// comma-separated origins (e.g. production plus a Vercel preview domain).
const normalizeOrigin = (value) => value.trim().replace(/\/+$/, "").toLowerCase();

const allowedOrigins = new Set(
  [
    ...(process.env.FRONTEND_URL || "").split(","),
    "http://localhost:5173",
    "http://localhost:5174",
  ]
    .map(normalizeOrigin)
    .filter(Boolean)
);

app.use(
  cors({
    // A disallowed origin simply gets no CORS headers (the browser blocks it)
    // instead of an error that would surface as a misleading 500.
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(normalizeOrigin(origin))),
    credentials: true,
  })
);

// Preserve the local health and test endpoints while mounting the delivery API.
app.use("/api", testRoutes);
app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/agencies", agencyRoutes);
app.use("/api", consignmentRoutes);
app.use("/api/delivery", deliveryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/support", supportRoutes);

app.get("/", (req, res) => {
  res.send("Courier Platform API is running");
});

app.use(notFound);
app.use(errorHandler);

export default app;
