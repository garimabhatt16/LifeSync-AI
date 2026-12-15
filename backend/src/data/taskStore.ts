import { readRecords, saveRecord } from "./database.js";
import { randomUUID } from "node:crypto";
import { messages, isSourceAllowed } from "./conversations.js";
import { GMAIL_SOURCE_ID, isGmailConnected } from "../integrations/gmail.js";

export interface ProposedTaskInput {
  title: string;
  deadline: string | null;
  priority: "high" | "medium" | "low";
  sourceMessageIds: string[];
}
export interface StoredTask extends ProposedTaskInput {
  id: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
  verifiedGmailIds?: string[];
}
const taskStore = readRecords<StoredTask>("tasks");

function hasAuthorizedSources(task: StoredTask) {
  return task.sourceMessageIds.length > 0 && task.sourceMessageIds.every(id => {
    if (id.startsWith("gmail:")) {
      return isSourceAllowed(GMAIL_SOURCE_ID) && isGmailConnected() &&
        (task.verifiedGmailIds?.includes(id) ?? false);
    }
    return messages.some(m => m.id === id && isSourceAllowed(m.sourceId));
  });
}

export function registerProposedTasks(tasks: ProposedTaskInput[], validatedIds: ReadonlySet<string> = new Set()): StoredTask[] {
  const registeredTasks: StoredTask[] = [];
  for (const task of tasks) {
    const verifiedGmailIds = task.sourceMessageIds.filter(id => id.startsWith("gmail:") && validatedIds.has(id));
    const now = new Date().toISOString();
    const newTask: StoredTask = { ...task, verifiedGmailIds, id: randomUUID(), status: "pending", createdAt: now, updatedAt: now };
    if (!hasAuthorizedSources(newTask)) continue;
    const existing = taskStore.find(item =>
      item.title.trim().toLowerCase() === task.title.trim().toLowerCase() &&
      item.deadline === task.deadline &&
      item.sourceMessageIds.length === task.sourceMessageIds.length &&
      item.sourceMessageIds.every(id => task.sourceMessageIds.includes(id)));
    if (existing) {
      if (existing.status !== "rejected" && hasAuthorizedSources(existing)) registeredTasks.push(existing);
      continue;
    }
    saveRecord("tasks", newTask.id, newTask);
    taskStore.push(newTask);
    registeredTasks.push(newTask);
  }
  return registeredTasks;
}
export function getTasks() { return taskStore.filter(hasAuthorizedSources); }
export function getTaskById(id: string) { return getTasks().find(task => task.id === id); }
export function updateTaskStatus(id: string, status: StoredTask["status"]) {
  const task = getTaskById(id);
  if (!task) return { success: false, message: "Task not found or access denied." };
  if (status === "pending" ? task.status === "pending" : task.status !== "pending") {
    return { success: false, message: "Invalid task status transition." };
  }
  const updated = { ...task, status, updatedAt: new Date().toISOString() };
  saveRecord("tasks", task.id, updated);
  Object.assign(task, updated);
  return { success: true, message: status === "pending" ? "Task restored to pending successfully." : `Task ${status} successfully.`, task };
}
export function getTaskStats() {
  const tasks = getTasks();
  return { totalTasks: tasks.length, pendingTasks: tasks.filter(t => t.status === "pending").length, approvedTasks: tasks.filter(t => t.status === "approved").length, rejectedTasks: tasks.filter(t => t.status === "rejected").length };
}
