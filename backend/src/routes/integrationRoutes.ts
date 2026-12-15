
import { Router } from "express";
import { randomBytes } from "node:crypto";

import {
  getGmailAuthUrl,
  connectGmail,
  disconnectGmail,
  isGmailConnected,
} from "../integrations/gmail.js";

import {
  updateSourcePermission,
} from "../data/conversations.js";

const router = Router();

const pendingStates = new Map<string, number>();

router.get("/gmail/status", (_req, res) => {
  res.json({
    success: true,
    connected: isGmailConnected(),
    label: "LifeSync",
    access: "read-only",
  });
});

router.get("/gmail/connect", (_req, res) => {
  try {
    const now = Date.now();

    for (const [key, expiry] of pendingStates) {
      if (expiry < now) pendingStates.delete(key);
    }

    const state = randomBytes(32).toString("hex");

    pendingStates.set(state, now + 10 * 60 * 1000);

    res.redirect(getGmailAuthUrl(state));
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to initialize Gmail connection.",
    });
  }
});

router.get("/gmail/callback", async (req, res) => {
  const code = req.query.code;
  const state = req.query.state;

  if (
    typeof state !== "string" ||
    !pendingStates.has(state) ||
    pendingStates.get(state)! < Date.now()
  ) {
    return res.status(400).send("Invalid OAuth state.");
  }

  pendingStates.delete(state);

  if (typeof code !== "string") {
    return res.status(400).send("Authorization cancelled.");
  }

  try {
    await connectGmail(code);

    updateSourcePermission("gmail-live", false);

    return res.redirect(
      process.env.FRONTEND_URL || "http://localhost:5173"
    );
  } catch {
    return res.status(500).send(
      "Gmail connection failed."
    );
  }
});

router.post("/gmail/disconnect", async (_req, res) => {
  updateSourcePermission("gmail-live", false);

  try {
    await disconnectGmail();

    return res.json({
      success: true,
      message: "Gmail disconnected.",
    });
  } catch {
    return res.status(500).json({
      success: false,
      message:
        "Local access removed, but Google token revocation failed.",
    });
  }
});

export default router;
