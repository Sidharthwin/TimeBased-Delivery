import express from "express";
import cors from "cors";
// CORS allows the frontend to make requests to your backend
import testRoutes from "./routes/test.routes.js";
import healthRoutes from "./routes/health-routes.js";

const app = express();

app.use(express.json());
app.use(cors());

app.use("/api", testRoutes);
app.use("/api", healthRoutes);

export default app;

