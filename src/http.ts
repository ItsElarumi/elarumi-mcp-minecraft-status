import { createMcpHandler } from "@modelcontextprotocol/server";
import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpServer } from "./server.js";

const host = process.env.HOST ?? "127.0.0.1";
const port = Number.parseInt(process.env.PORT ?? "3001", 10);
const allowedHosts = (process.env.ALLOWED_HOSTS ?? "")
  .split(",").map((value) => value.trim()).filter(Boolean);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}
if (!["127.0.0.1", "localhost", "::1"].includes(host) && allowedHosts.length === 0) {
  throw new Error("Set ALLOWED_HOSTS before binding to a non-loopback interface.");
}

const app = ["127.0.0.1", "localhost", "::1"].includes(host)
  ? createMcpExpressApp({ host })
  : createMcpExpressApp({ host, allowedHosts });
const handler = createMcpHandler(createMcpServer);
const nodeHandler = toNodeHandler(handler);

app.get("/health", (_request, response) => {
  response.status(200).json({ status: "ok", service: "elarumi-minecraft-status" });
});
app.all("/mcp", (request, response) => {
  void nodeHandler(request, response, request.body);
});

const httpServer = app.listen(port, host, () => {
  console.error(`Elarumi Minecraft Status MCP listening at http://${host}:${port}/mcp`);
});

async function shutdown(signal: string): Promise<void> {
  console.error(`Received ${signal}; shutting down.`);
  httpServer.close(async () => {
    await handler.close();
    process.exit(0);
  });
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
