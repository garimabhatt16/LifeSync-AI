
import { createMcpClient } from "./mcp/mcpClient.js";

async function testMCP() {
  const mcp = await createMcpClient();

  try {
    console.log("\n===== MCP CONNECTION TEST =====");

    // TEST 1: Discover available tools

    const tools = await mcp.listTools();

    console.log("\n===== AVAILABLE MCP TOOLS =====");

    tools.forEach((tool, index) => {
      console.log(`${index + 1}. ${tool.name}`);
    });

    console.log("Total tools:", tools.length);

    // TEST 2: Get authorized sources

    const allowedSources = await mcp.callTool(
      "getAllowedSources"
    );

    console.log("\n===== AUTHORIZED SOURCES =====");
    console.log(allowedSources);

    // TEST 3: Retrieve authorized messages

    const retrievedMessages = await mcp.callTool(
      "retrieveMessages",
      {
        sourceIds: ["s1", "s2", "s3"],
      }
    );

    console.log("\n===== RETRIEVED MESSAGES =====");
    console.log(retrievedMessages);

    // TEST 4: Get existing tasks

    const existingTasks = await mcp.callTool(
      "getExistingTasks"
    );

    console.log("\n===== EXISTING TASKS =====");
    console.log(existingTasks);

    // TEST 5: Get calendar schedule

    const schedule = await mcp.callTool(
      "getCurrentSchedule"
    );

    console.log("\n===== CALENDAR SCHEDULE =====");
    console.log(schedule);

    // TEST 6: Check scheduling conflicts

    const conflicts = await mcp.callTool(
      "checkConflicts",
      {
        start: "2026-12-15T11:00:00+05:30",
        end: "2026-12-15T12:00:00+05:30",
      }
    );

    console.log("\n===== CONFLICT CHECK =====");
    console.log(conflicts);

    // TEST 7: Propose task changes

    const proposals = await mcp.callTool(
      "proposeChanges",
      {
        tasks: [
          {
            title: "Submit GenAI assignment",
            deadline: "2026-12-15T22:00:00+05:30",
            priority: "high",
            sourceMessageIds: ["m1"],
          },
        ],
      }
    );

    console.log("\n===== TASK PROPOSALS =====");
    console.log(JSON.stringify(proposals, null, 2));

    console.log("\n===== MCP PRIVACY TEST =====");

    // TEST 8: Attempt to retrieve blocked sources

    const blockedMessages = await mcp.callTool(
      "retrieveMessages",
      {
        sourceIds: ["s4", "s5"],
      }
    );

    console.log(blockedMessages);

    // TEST 9: Attempt unauthorized task proposal

    const unauthorizedProposal = await mcp.callTool(
      "proposeChanges",
      {
        tasks: [
          {
            title: "Unauthorized personal task",
            deadline: null,
            priority: "low",
            sourceMessageIds: ["m4"],
          },
        ],
      }
    );

    console.log("\n===== UNAUTHORIZED PROPOSAL =====");
    console.log(unauthorizedProposal);

    console.log("\nMCP test execution completed!");

  } finally {
    await mcp.close();
    console.log("MCP connection closed.");
  }
}

testMCP().catch((error) => {
  console.error("MCP test failed:", error);
  process.exitCode = 1;
});
