import { tool } from "ai";
import { z } from "zod";
import { createMcpClient } from "../mcp/mcpClient.js";

type LifeSyncMcpClient = Awaited<
  ReturnType<typeof createMcpClient>
>;

export function createAgentTools(
  mcp: LifeSyncMcpClient,
  abortSignal?: AbortSignal
) {
  async function executeMcpTool(
    name: string,
    args: Record<string, unknown> = {}
  ) {
    abortSignal?.throwIfAborted();

    console.log(`[MCP] Executing tool: ${name}`);

    const result = await mcp.callTool(name, args);

    abortSignal?.throwIfAborted();

    console.log(`[MCP] Completed tool: ${name}`);

    return result;
  }

  return {
    // TOOL 1: Discover authorized sources

    getAllowedSources: tool({
      description:
        "Get conversation sources that the user has explicitly authorized.",

      inputSchema: z.object({}),

      execute: async () => {
        return executeMcpTool("getAllowedSources");
      },
    }),

    // TOOL 2: Retrieve authorized messages

    retrieveMessages: tool({
      description:
        "Retrieve messages from selected authorized conversation sources.",

      inputSchema: z.object({
        sourceIds: z.array(z.string()).min(1).max(20),
      }),

      execute: async ({ sourceIds }) => {
        return executeMcpTool("retrieveMessages", {
          sourceIds,
        });
      },
    }),

    // TOOL 3: Retrieve existing tasks

    getExistingTasks: tool({
      description:
        "Retrieve previously recorded commitments and pending tasks.",

      inputSchema: z.object({}),

      execute: async () => {
        return executeMcpTool("getExistingTasks");
      },
    }),

    // TOOL 4: Retrieve current schedule

    getCurrentSchedule: tool({
      description:
        "Retrieve existing calendar events and occupied time slots.",

      inputSchema: z.object({}),

      execute: async () => {
        return executeMcpTool("getCurrentSchedule");
      },
    }),

    // TOOL 5: Detect scheduling conflicts

    checkConflicts: tool({
      description:
        "Check whether a proposed task time overlaps with existing calendar events.",

      inputSchema: z.object({
        start: z.string().datetime({ offset: true }),
        end: z.string().datetime({ offset: true }),
      }),

      execute: async ({ start, end }) => {
        return executeMcpTool("checkConflicts", {
          start,
          end,
        });
      },
    }),

    // TOOL 6: Propose changes for user approval

    proposeChanges: tool({
      description:
        "Prepare proposed tasks for user approval. This tool does not save or execute changes.",

      inputSchema: z.object({
        tasks: z.array(
          z.object({
            title: z.string().min(1).max(200),

            deadline: z
              .string()
              .datetime({ offset: true })
              .nullable(),

            priority: z.enum([
              "high",
              "medium",
              "low",
            ]),

            sourceMessageIds: z
              .array(z.string())
              .min(1),
          })
        ).max(30),
      }),

      execute: async ({ tasks }) => {
        return executeMcpTool("proposeChanges", {
          tasks,
        });
      },
    }),
  };
}