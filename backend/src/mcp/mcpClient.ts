
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import { createMcpServer } from "./mcpServer.js";

export async function createMcpClient() {
  const server = createMcpServer();

  const client = new Client({
    name: "lifesync-mcp-client",
    version: "1.0.0",
  });

  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();

  try {
    await server.connect(serverTransport);

    await client.connect(clientTransport);

    console.log("MCP Client connected successfully!");

    return {
      client,

      async listTools() {
        const result = await client.listTools();

        return result.tools;
      },

      async callTool(
        name: string,
        args: Record<string, unknown> = {}
      ) {
        const result = await client.callTool({
          name,
          arguments: args,
        });

        if (result.isError) {
          throw new Error(
            `MCP tool execution failed: ${name}`
          );
        }

        const content = result.content;

        if (Array.isArray(content)) {
          const textContent = content.find(
            (item) => item.type === "text"
          );

          if (
            textContent &&
            typeof textContent.text === "string"
          ) {
            try {
              return JSON.parse(textContent.text);
            } catch {
              return textContent.text;
            }
          }
        }

        return result;
      },

      async close() {
        try {
          await client.close();
        } finally {
          await server.close();
        }
      },
    };
  } catch (error) {
    await Promise.allSettled([
      client.close(),
      server.close(),
    ]);

    throw error;
  }
}
