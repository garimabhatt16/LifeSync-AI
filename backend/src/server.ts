
import plannerRoutes from "./routes/plannerRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import agentRoutes from "./routes/agentRoutes.js";
import privacyRoutes from "./routes/privacyRoutes.js";
import integrationRoutes from "./routes/integrationRoutes.js";

import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      "http://localhost:5173",
  })
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "LifeSync AI Backend is running",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "success",
    service: "LifeSync AI",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/agent", agentRoutes);
app.use("/api/privacy", privacyRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api/integrations", integrationRoutes);

app.listen(PORT, "127.0.0.1", () => {
  console.log(
    `LifeSync AI server running on port ${PORT}`
  );
});
