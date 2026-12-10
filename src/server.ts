import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { getMinecraftStatus } from "./status.js";

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "elarumi-minecraft-status",
    version: "0.1.0"
  });

  const addressSchema = z.string().trim().min(1).max(253)
    .describe("Public Minecraft server hostname or IPv4 address, optionally with port.");

  server.registerTool(
    "get_minecraft_java_status",
    {
      title: "Get Minecraft Java server status",
      description: "Read-only lookup of a public Minecraft Java server's online state, player counts, version and MOTD. Does not connect to or modify the server.",
      inputSchema: z.object({ address: addressSchema })
    },
    async ({ address }) => {
      const status = await getMinecraftStatus(address, "java");
      return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
    }
  );

  server.registerTool(
    "get_minecraft_bedrock_status",
    {
      title: "Get Minecraft Bedrock server status",
      description: "Read-only lookup of a public Minecraft Bedrock server's online state, player counts, version and MOTD. Does not connect to or modify the server.",
      inputSchema: z.object({ address: addressSchema })
    },
    async ({ address }) => {
      const status = await getMinecraftStatus(address, "bedrock");
      return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
    }
  );

  return server;
}
