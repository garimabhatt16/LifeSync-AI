
import { readRecords, saveRecord } from "./database.js";

export interface ConversationSource {
  id: string;
  application: string;
  conversation: string;
  allowed: boolean;
}

export const sources: ConversationSource[] = [
  {
    id: "s1",
    application: "Gmail",
    conversation: "College Placement Cell",
    allowed: true,
  },
  {
    id: "s2",
    application: "WhatsApp",
    conversation: "Office Manager",
    allowed: true,
  },
  {
    id: "s3",
    application: "WhatsApp",
    conversation: "Project Team",
    allowed: true,
  },
  {
    id: "s4",
    application: "Instagram",
    conversation: "Personal Chat",
    allowed: false,
  },
  {
    id: "s5",
    application: "WhatsApp",
    conversation: "Family Group",
    allowed: false,
  },

  // Real Gmail Integration
  {
    id: "gmail-live",
    application: "Gmail",
    conversation: "Live Gmail — LifeSync Label",
    allowed: false,
  },
];

const permissions = readRecords<{
  id: string;
  allowed: boolean;
}>("permissions");

for (const source of sources) {
  const saved = permissions.find(
    (p) => p.id === source.id
  );

  if (saved) source.allowed = saved.allowed;
}

export function getAllSources() {
  return sources.map((source) => ({ ...source }));
}

export function getAuthorizedSources() {
  return sources
    .filter((source) => source.allowed)
    .map((source) => ({ ...source }));
}

export function isSourceAllowed(
  sourceId: string
): boolean {
  return sources.some(
    (source) =>
      source.id === sourceId && source.allowed
  );
}

export function updateSourcePermission(
  sourceId: string,
  allowed: boolean
) {
  const source = sources.find(
    (item) => item.id === sourceId
  );

  if (!source) return null;

  saveRecord("permissions", sourceId, {
    id: sourceId,
    allowed,
  });

  source.allowed = allowed;

  return { ...source };
}

export function getPrivacyStats() {
  const authorized = sources.filter(
    (source) => source.allowed
  ).length;

  return {
    totalSources: sources.length,
    authorizedSources: authorized,
    blockedSources: sources.length - authorized,
  };
}

export const messages = [
  {
    id: "m1",
    sourceId: "s1",
    sender: "Placement Coordinator",
    timestamp: "2026-12-14T10:00:00+05:30",
    content:
      "Please submit your GenAI assignment by 15 December at 10 PM.",
  },
  {
    id: "m2",
    sourceId: "s2",
    sender: "Manager",
    timestamp: "2026-12-14T11:00:00+05:30",
    content:
      "Complete the regression testing report by 15 December at 5 PM.",
  },
  {
    id: "m3",
    sourceId: "s3",
    sender: "Team Member",
    timestamp: "2026-12-14T12:00:00+05:30",
    content:
      "We need to finish the project presentation by 16 December at 2 PM.",
  },
  {
    id: "m4",
    sourceId: "s4",
    sender: "Friend",
    timestamp: "2026-12-14T13:00:00+05:30",
    content: "Let's meet tomorrow at 6 PM.",
  },
  {
    id: "m5",
    sourceId: "s5",
    sender: "Family Member",
    timestamp: "2026-12-14T14:00:00+05:30",
    content: "Book the tickets before tomorrow evening.",
  },
  {
    id: "m6",
    sourceId: "s2",
    sender: "Manager",
    timestamp: "2026-12-14T17:00:00+05:30",
    content:
      "Update: The regression testing report deadline has been moved to 16 December at 11 AM.",
  },
];

export const existingTasks = [
  {
    id: "t1",
    title: "Prepare for technical interview",
    deadline: "2026-12-17T10:00:00+05:30",
    estimatedMinutes: 120,
    status: "pending",
  },
];

export const schedule = [
  {
    title: "Office working hours",
    start: "2026-12-15T10:00:00+05:30",
    end: "2026-12-15T18:00:00+05:30",
  },
  {
    title: "Project team meeting",
    start: "2026-12-16T10:00:00+05:30",
    end: "2026-12-16T11:00:00+05:30",
  },
];
