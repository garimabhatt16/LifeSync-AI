
import { Router } from "express";
import { z } from "zod";

import {
  getAllSources,
  getPrivacyStats,
  updateSourcePermission,
} from "../data/conversations.js";

const router = Router();

// API 1: Get all conversation sources

router.get("/sources", (_req, res) => {
  return res.json({
    success: true,
    sources: getAllSources(),
    stats: getPrivacyStats(),
  });
});

// API 2: Get privacy statistics

router.get("/stats", (_req, res) => {
  return res.json({
    success: true,
    stats: getPrivacyStats(),
  });
});

// Validate permission update request

const permissionSchema = z.object({
  allowed: z.boolean(),
});

// API 3: Update conversation permission

router.patch("/sources/:id", (req, res) => {
  const validation = permissionSchema.safeParse(
    req.body
  );

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message:
        "Invalid request. Allowed must be a boolean.",
    });
  }

  const sourceId = req.params.id;

  const updatedSource = updateSourcePermission(
    sourceId,
    validation.data.allowed
  );

  if (!updatedSource) {
    return res.status(404).json({
      success: false,
      message: "Conversation source not found.",
    });
  }

  return res.json({
    success: true,
    message: updatedSource.allowed
      ? "Conversation access allowed."
      : "Conversation access blocked.",
    source: updatedSource,
    stats: getPrivacyStats(),
  });
});

export default router;
