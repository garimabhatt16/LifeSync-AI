import { Router } from "express";
import {
  schedule,
  existingTasks,
} from "../data/conversations.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json({
    success: true,
    events: schedule,
    existingTasks,
  });
});

export default router;