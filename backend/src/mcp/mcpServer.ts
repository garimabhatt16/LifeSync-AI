
import { registerProposedTasks } from "../data/taskStore.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  sources,
  messages,
  existingTasks,
  schedule,
  isSourceAllowed,
} from "../data/conversations.js";

import {
  fetchGmailMessages,
  isGmailConnected,
  GMAIL_SOURCE_ID,
} from "../integrations/gmail.js";

export function createMcpServer() {
  const server = new McpServer({
    name: "lifesync-mcp-server",
    version: "1.0.0",
  });

  const retrievedGmailIds = new Set<string>();

  function formatResult(data: unknown) {
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(data),
        },
      ],
    };
  }

  // TOOL 1: Discover authorized sources

  server.registerTool(
    "getAllowedSources",
    {
      description:
        "Get conversation sources authorized by the user, including connected live Gmail.",
      inputSchema: {},
    },
    async () => {
      const allowedSources = sources
        .filter(
          (source) =>
            source.allowed &&
            (source.id !== GMAIL_SOURCE_ID ||
              isGmailConnected())
        )
        .map(({ id, application, conversation }) => ({
          id,
          application,
          conversation,
          mode:
            id === GMAIL_SOURCE_ID ? "live" : "demo",
        }));

      return formatResult(allowedSources);
    }
  );

  // TOOL 2: Retrieve authorized messages

  server.registerTool(
    "retrieveMessages",
    {
      description:
        "Retrieve messages from authorized sources. Use gmail-live to retrieve real Gmail emails with the LifeSync label.",
      inputSchema: {
        sourceIds: z.array(z.string()).min(1).max(20),
      },
    },
    async ({ sourceIds }) => {
      const authorizedIds = sourceIds.filter((id) =>
        isSourceAllowed(id)
      );

      const demoMessages = messages.filter((message) =>
        authorizedIds.includes(message.sourceId)
      );

      let liveMessages: Awaited<
        ReturnType<typeof fetchGmailMessages>
      > = [];

      let gmailError: string | null = null;

      if (authorizedIds.includes(GMAIL_SOURCE_ID)) {
        if (!isGmailConnected()) {
          gmailError = "Gmail is not connected.";
        } else {
          try {
            console.log("[GMAIL] Fetching LifeSync emails...");

            liveMessages = await fetchGmailMessages();

            if (
              !isSourceAllowed(GMAIL_SOURCE_ID) ||
              !isGmailConnected()
            ) {
              liveMessages = [];
              retrievedGmailIds.clear();
              gmailError = "Gmail access is no longer authorized.";
            } else {
              for (const message of liveMessages) {
                retrievedGmailIds.add(message.id);
              }

              console.log(
                `[GMAIL] Retrieved ${liveMessages.length} live emails`
              );
            }
          } catch {
            gmailError =
              "Unable to retrieve Gmail emails. Check Gmail API access and connection.";

            console.error("[GMAIL] Email retrieval failed.");
          }
        }
      }

      const combinedMessages = [
        ...demoMessages,
        ...liveMessages,
      ].filter((message) =>
        isSourceAllowed(message.sourceId)
      );

      return formatResult({
        messages: combinedMessages,
        demoMessageCount: combinedMessages.filter(
          (message) => message.sourceId !== GMAIL_SOURCE_ID
        ).length,
        liveMessageCount: combinedMessages.filter(
          (message) => message.sourceId === GMAIL_SOURCE_ID
        ).length,
        deniedCount:
          sourceIds.length - authorizedIds.length,
        gmailError,
      });
    }
  );

  // TOOL 3: Retrieve existing tasks

  server.registerTool(
    "getExistingTasks",
    {
      description:
        "Retrieve existing tasks and pending commitments.",
      inputSchema: {},
    },
    async () => {
      return formatResult(existingTasks);
    }
  );

  // TOOL 4: Retrieve calendar schedule

  server.registerTool(
    "getCurrentSchedule",
    {
      description:
        "Retrieve existing calendar events and occupied time slots.",
      inputSchema: {},
    },
    async () => {
      return formatResult(schedule);
    }
  );

  // TOOL 5: Check scheduling conflicts

  server.registerTool(
    "checkConflicts",
    {
      description:
        "Check whether a proposed time slot overlaps with existing calendar events.",
      inputSchema: {
        start: z.string().datetime({ offset: true }),
        end: z.string().datetime({ offset: true }),
      },
    },
    async ({ start, end }) => {
      const taskStart = new Date(start).getTime();
      const taskEnd = new Date(end).getTime();

      if (taskEnd <= taskStart) {
        return formatResult({
          error: "End time must be after start time.",
        });
      }

      const conflicts = schedule.filter((event) => {
        const eventStart = new Date(event.start).getTime();
        const eventEnd = new Date(event.end).getTime();

        return (
          taskStart < eventEnd &&
          taskEnd > eventStart
        );
      });

      return formatResult({
        hasConflict: conflicts.length > 0,
        conflicts,
      });
    }
  );

  // TOOL 6: Propose changes for user approval

  server.registerTool(
    "proposeChanges",
    {
      description:
        "Register pending task proposals from authorized demo messages or retrieved live Gmail emails. No task is approved automatically.",
      inputSchema: {
        tasks: z.array(
          z.object({
            title: z.string().min(1).max(200),
            deadline: z
              .string()
              .datetime({ offset: true })
              .nullable(),
            priority: z.enum(["high", "medium", "low"]),
            sourceMessageIds: z.array(z.string()).min(1),
          })
        ).min(1).max(30),
      },
    },
    async ({ tasks }) => {
      const validMessageIds = new Set(
        messages
          .filter((message) =>
            isSourceAllowed(message.sourceId)
          )
          .map((message) => message.id)
      );

      const hasGmailReferences = tasks.some((task) =>
        task.sourceMessageIds.some((id) =>
          id.startsWith("gmail:")
        )
      );

      if (
        hasGmailReferences &&
        isSourceAllowed(GMAIL_SOURCE_ID) &&
        isGmailConnected()
      ) {
        try {
          const currentEmails = await fetchGmailMessages();

          if (
            isSourceAllowed(GMAIL_SOURCE_ID) &&
            isGmailConnected()
          ) {
            for (const email of currentEmails) {
              if (retrievedGmailIds.has(email.id)) {
                validMessageIds.add(email.id);
              }
            }
          }
        } catch {
          return formatResult({
            status: "rejected",
            reason: "Unable to validate live Gmail references.",
            changesExecuted: false,
          });
        }
      }

      const validTasks = tasks.every((task) =>
        task.sourceMessageIds.every((id) =>
          validMessageIds.has(id) &&
          (
            id.startsWith("gmail:")
              ? isSourceAllowed(GMAIL_SOURCE_ID) &&
                isGmailConnected()
              : messages.some(
                  (message) =>
                    message.id === id &&
                    isSourceAllowed(message.sourceId)
                )
          )
        )
      );

      if (!validTasks) {
        return formatResult({
          status: "rejected",
          reason:
            "Invalid or unauthorized message references.",
          changesExecuted: false,
        });
      }

      const registeredTasks = registerProposedTasks(
  tasks,
  validMessageIds
);

if (registeredTasks.length === 0) {
  return formatResult({
    status: "rejected",
    reason: "No eligible task proposals were registered.",
    changesExecuted: false,
  });
}

      return formatResult({
        status: "approval_required",
        tasks: registeredTasks,
        changesExecuted: false,
      });
    }
  );

  return server;
}
