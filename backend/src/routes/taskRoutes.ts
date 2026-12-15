import { Router } from "express";
import { getTasks, getTaskById, updateTaskStatus, getTaskStats } from "../data/taskStore.js";
const router = Router();
router.get("/", (_req, res) => {
  res.json({ success: true, tasks: getTasks(), stats: getTaskStats() });
});
router.get("/stats", (_req, res) => {
  res.json({ success: true, stats: getTaskStats() });
});
router.get("/:id", (req, res) => {
  const task = getTaskById(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: "Task not found." });
  return res.json({ success: true, task });
});
router.patch("/:id/approve", (req, res) => {
  const result = updateTaskStatus(req.params.id, "approved");
  if (!result.success) return res.status(400).json(result);
  return res.json({ ...result, stats: getTaskStats() });
});
router.patch("/:id/reject", (req, res) => {
  const result = updateTaskStatus(req.params.id, "rejected");
  if (!result.success) return res.status(400).json(result);
  return res.json({ ...result, stats: getTaskStats() });
});
router.patch("/:id/restore", (req, res) => {
  const result = updateTaskStatus(req.params.id, "pending");
  if (!result.success) return res.status(400).json(result);
  return res.json({ ...result, stats: getTaskStats() });
});
export default router;
