import axios from "axios";

const BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

export default api;

export interface AgentActivity {
  step: number;
  tools: string[];
  latencyMs: number;
}

export interface ProposedTask {
  title: string;
  deadline: string | null;
  priority: "high" | "medium" | "low";
  sourceMessageIds: string[];
}

export interface AgentProposal {
  status: string;
  tasks?: ProposedTask[];
  changesExecuted?: boolean;
  reason?: string;
}

export interface AgentResponse {
  success: boolean;
  answer: string;
  activity: AgentActivity[];
  proposals: AgentProposal[];
  usage: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
  totalLatencyMs: number;
}

interface StreamOptions {
  signal?: AbortSignal;
  onText?: (text: string) => void;
  onActivity?: (activity: AgentActivity) => void;
  onStarted?: () => void;
}

// Existing non-streaming API

export async function runAgent(
  prompt: string
): Promise<AgentResponse> {
  const response = await fetch(
    `${BASE_URL}/api/agent/run`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt }),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || "Agent execution failed."
    );
  }

  return data;
}

// New streaming API

export async function streamAgent(
  prompt: string,
  options: StreamOptions = {}
): Promise<AgentResponse> {
  const response = await fetch(
    `${BASE_URL}/api/agent/stream`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },

      body: JSON.stringify({ prompt }),

      signal: options.signal,
    }
  );

  if (!response.ok) {
    const errorData = await response
      .json()
      .catch(() => null);

    throw new Error(
      errorData?.message ||
        `Request failed (${response.status}).`
    );
  }

  if (!response.body) {
    throw new Error("Streaming is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let finalResult: AgentResponse | null = null;

  function processEvent(event: string) {
    const payload = event
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");

    if (!payload) return;

    const message = JSON.parse(payload);

    switch (message.type) {
      case "started":
        options.onStarted?.();
        break;

      case "text":
        if (typeof message.data === "string") {
          options.onText?.(message.data);
        }
        break;

      case "activity":
        options.onActivity?.(message.data);
        break;

      case "completed":
        if (!message.data?.success) {
          throw new Error("Agent execution failed.");
        }

        finalResult = message.data;
        break;

      case "error":
        throw new Error(
          message.data?.message ||
            "Agent execution failed."
        );
    }
  }

  try {
    while (true) {
      options.signal?.throwIfAborted();

      const { done, value } = await reader.read();

      if (done) {
        buffer += decoder.decode();
        break;
      }

      buffer += decoder.decode(value, {
        stream: true,
      });

      const events = buffer.split(/\r?\n\r?\n/);

      buffer = events.pop() ?? "";

      for (const event of events) {
        processEvent(event);
      }
    }

    if (buffer.trim()) {
      processEvent(buffer);
    }

    options.signal?.throwIfAborted();

    if (!finalResult) {
      throw new Error(
        "Stream ended before execution completed."
      );
    }

    return finalResult;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export interface ConversationSource {
  id: string;
  application: string;
  conversation: string;
  allowed: boolean;
}

export interface PrivacyStats {
  totalSources: number;
  authorizedSources: number;
  blockedSources: number;
}

export interface PrivacyResponse {
  success: boolean;
  sources: ConversationSource[];
  stats: PrivacyStats;
}

export interface PermissionResponse {
  success: boolean;
  message: string;
  source: ConversationSource;
  stats: PrivacyStats;
}

// Get all conversation sources
export async function getPrivacySources(): Promise<PrivacyResponse> {
  const response = await api.get<PrivacyResponse>(
    "/api/privacy/sources"
  );

  return response.data;
}

// Allow or block a conversation
export async function updateSourcePermission(
  sourceId: string,
  allowed: boolean
): Promise<PermissionResponse> {
  const response = await api.patch<PermissionResponse>(
    `/api/privacy/sources/${sourceId}`,
    { allowed }
  );

  return response.data;
}

// ==========================================
// TASK MANAGEMENT APIs
// ==========================================

export interface ManagedTask {
  id: string;
  title: string;
  deadline: string | null;
  priority: "high" | "medium" | "low";
  sourceMessageIds: string[];
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
}

export interface TaskStats {
  totalTasks: number;
  pendingTasks: number;
  approvedTasks: number;
  rejectedTasks: number;
}

export interface TaskListResponse {
  success: boolean;
  tasks: ManagedTask[];
  stats: TaskStats;
}

export interface TaskActionResponse {
  success: boolean;
  message: string;
  task: ManagedTask;
  stats: TaskStats;
}

// Retrieve all registered tasks

export async function fetchTasks(): Promise<TaskListResponse> {
  const response = await api.get<TaskListResponse>(
    "/api/tasks"
  );

  return response.data;
}

// Approve a pending task

export async function approveTask(
  taskId: string
): Promise<TaskActionResponse> {
  const response = await api.patch<TaskActionResponse>(
    `/api/tasks/${encodeURIComponent(taskId)}/approve`
  );

  return response.data;
}

// Reject a pending task

export async function rejectTask(
  taskId: string
): Promise<TaskActionResponse> {
  const response = await api.patch<TaskActionResponse>(
    `/api/tasks/${encodeURIComponent(taskId)}/reject`
  );

  return response.data;
}
