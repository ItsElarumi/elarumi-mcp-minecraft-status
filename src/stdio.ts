import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createMcpServer } from "./server.js";

void serveStdio(createMcpServer);
console.error("Elarumi Minecraft Status MCP ready on stdio.");
