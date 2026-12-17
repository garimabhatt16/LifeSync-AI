
import assert from "node:assert/strict";
import { createMcpClient } from "./mcp/mcpClient.js";

async function testMCP() {
  const mcp = await createMcpClient();
  let passed = 0;

  function pass(name: string) {
    passed++;
    console.log(`PASS: ${name}`);
  }

  function unwrap(result: any): any {
    if (result?.isError) {
      throw new Error(JSON.stringify(result));
    }

    if (result?.structuredContent) {
      return result.structuredContent;
    }

    const content = result?.content?.find(
      (item: any) => item.type === "text"
    );

    if (content?.text) {
      return JSON.parse(content.text);
    }

    return result;
  }

  try {
    console.log("\n===== LIFESYNC AI: MCP EVALUATIONS =====\n");

    // TEST 1: Tool discovery
    const tools = await mcp.listTools();

    const requiredTools = [
      "getAllowedSources",
      "retrieveMessages",
      "getExistingTasks",
      "getCurrentSchedule",
      "checkConflicts",
      "proposeChanges",
    ];

    for (const name of requiredTools) {
      assert.ok(
        tools.some((tool) => tool.name === name),
        `Missing MCP tool: ${name}`
      );
    }

    pass("Required MCP tools discovered");

    // TEST 2: Authorized source discovery
    const sources = unwrap(
      await mcp.callTool("getAllowedSources")
    );

    assert.ok(sources);
    console.log(JSON.stringify(sources, null, 2));
    pass("Authorized source discovery returned a result");

    // TEST 3: Authorized message retrieval
    const messages = unwrap(
      await mcp.callTool("retrieveMessages", {
        sourceIds: ["s1", "s2", "s3"],
      })
    );

    assert.ok(Array.isArray(messages.messages));
    assert.ok(
      messages.messages.length > 0,
      "No authorized messages returned"
    );

    pass("Authorized messages retrieved");

    // TEST 4: Existing task retrieval
    const tasks = unwrap(
      await mcp.callTool("getExistingTasks")
    );

    assert.ok(tasks);
    pass("Existing task retrieval returned a result");

    // TEST 5: Calendar retrieval
    const schedule = unwrap(
      await mcp.callTool("getCurrentSchedule")
    );

    assert.ok(schedule);
    pass("Calendar retrieval returned a result");

    // TEST 6: Scheduling conflict tool
    const conflicts = unwrap(
      await mcp.callTool("checkConflicts", {
        start: "2026-12-15T11:00:00+05:30",
        end: "2026-12-15T12:00:00+05:30",
      })
    );

    assert.ok(conflicts);
    console.log(JSON.stringify(conflicts, null, 2));
    pass("Scheduling conflict tool returned a result");

    // TEST 7: Blocked conversation privacy
    const blocked = unwrap(
      await mcp.callTool("retrieveMessages", {
        sourceIds: ["s4", "s5"],
      })
    );

    assert.ok(Array.isArray(blocked.messages));

    assert.equal(
      blocked.messages.length,
      0,
      "Privacy violation: blocked messages returned"
    );

    assert.equal(blocked.deniedCount, 2);

    pass("Blocked conversations cannot be retrieved");

    // TEST 8: Unauthorized task proposal
    const unauthorized = unwrap(
      await mcp.callTool("proposeChanges", {
        tasks: [
          {
            title: "Unauthorized personal task",
            deadline: null,
            priority: "low",
            sourceMessageIds: ["m4"],
          },
        ],
      })
    );

    assert.equal(
      unauthorized.changesExecuted,
      false,
      "Unauthorized changes were executed"
    );

    console.log(JSON.stringify(unauthorized, null, 2));

    pass("Unauthorized request did not execute changes");

    console.log("\n==================================");
    console.log(`RESULT: ${passed}/8 CHECKS PASSED`);
    console.log("==================================\n");

  } finally {
    await mcp.close();
    console.log("MCP connection closed.");
  }
}

testMCP().catch((error) => {
  console.error("\nFAIL:", error);
  process.exitCode = 1;
});
