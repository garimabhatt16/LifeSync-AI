import { runLifeSyncAgent } from "./agent/lifeSyncAgent.js";

async function testAgent() {
  try {
    const result = await runLifeSyncAgent(
      "Analyze my authorized conversations, identify pending tasks and updated deadlines, check my schedule, and propose a realistic action plan."
    );

    console.log("\n===== AGENT RESPONSE =====\n");
    console.log(result.answer);

    console.log("\n===== EXECUTION ACTIVITY =====\n");
    console.table(result.activity);

    console.log("\n===== PROPOSED CHANGES =====\n");
    console.log(JSON.stringify(result.proposals, null, 2));

    console.log("\n===== TOKEN USAGE =====\n");
    console.log(result.usage);

    console.log(
      "Total latency:",
      result.totalLatencyMs,
      "ms"
    );

  } catch (error) {
    console.error(
      "Agent failed:",
      error instanceof Error ? error.message : error
    );

    process.exitCode = 1;
  }
}

testAgent();