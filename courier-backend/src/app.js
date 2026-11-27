import "dotenv/config";
import express from "express";
import cors from "cors";
import testRoutes from "./routes/test.routes.js";
import healthRoutes from "./routes/health-routes.js";
import authRoutes from "./routes/auth.routes.js";
import agencyRoutes from "./routes/agency.routes.js";
import consignmentRoutes from "./routes/consignment.routes.js";
import deliveryRoutes from "./routes/delivery.routes.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

app.use(express.json({ limit: "1mb" }));

const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:5173",
  "http://localhost:5174",
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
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

app.get("/", (req, res) => {
  res.send("Courier Platform API is running");
});

app.use(notFound);
app.use(errorHandler);

export default app;
