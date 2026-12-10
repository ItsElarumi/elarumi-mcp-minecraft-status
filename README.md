# Elarumi Minecraft Status MCP

Read-only Model Context Protocol connector for public Minecraft Java and Bedrock servers.

## Tools

- `get_minecraft_java_status` — online state, player counts, version and clean MOTD.
- `get_minecraft_bedrock_status` — same status fields for Bedrock Edition.

The connector does not log into, administer, modify, or execute commands on a Minecraft server. It does not return sample player names or UUIDs.

## Data provider

Status data is retrieved from the public mcstatus.io v2 status API. Its documentation describes Java and Bedrock status endpoints, response fields, caching and rate limits: https://mcstatus.io/docs.

The provider may cache observations. Treat returned data as a recent status snapshot, not a guarantee that a server remains online.

## Requirements

- Node.js 22+
- npm 10+

## Install and verify

```bash
npm install
npm run check
npm test
npm run build
```

## Run locally

```bash
npm run start:stdio
```

HTTP development mode:

```bash
npm run start:http
```

The HTTP endpoint defaults to `http://127.0.0.1:3001/mcp`. The health endpoint is `/health`.

## Claude Desktop

Build the project and add this server entry to Claude Desktop's MCP configuration. Replace the path with the absolute path to this repository:

```json
{
  "mcpServers": {
    "elarumi-minecraft-status": {
      "command": "node",
      "args": ["/absolute/path/to/elarumi-mcp-minecraft-status/dist/stdio.js"]
    }
  }
}
```

Restart Claude Desktop after editing its configuration.

## Security

Only public hostname and IPv4 targets are accepted. Localhost, private/reserved IPv4 ranges, URL schemes, path fragments and invalid ports are rejected. The connector sends requests only to the fixed HTTPS mcstatus.io API host.

The HTTP server binds to loopback by default. Public hosting requires HTTPS, authentication, host/origin restrictions, rate limiting and secret management. Do not expose an unauthenticated instance to the public internet.

## License

MIT. See [LICENSE](LICENSE).
