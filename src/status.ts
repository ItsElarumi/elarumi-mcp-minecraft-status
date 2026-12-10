export type Edition = "java" | "bedrock";

export interface MinecraftStatus {
  edition: Edition;
  address: string;
  online: boolean;
  host: string | null;
  port: number | null;
  playersOnline: number | null;
  playersMax: number | null;
  version: string | null;
  motd: string | null;
  retrievedAt: number | null;
  cacheExpiresAt: number | null;
}

type JsonRecord = Record<string, unknown>;
type FetchLike = (input: URL | RequestInfo, init?: RequestInit) => Promise<Response>;

function record(value: unknown): JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function validateServerAddress(address: string): string {
  const normalized = address.trim().toLowerCase();

  if (normalized.length === 0 || normalized.length > 253) {
    throw new Error("Server address must contain 1 to 253 characters.");
  }

  if (/[\\/\s?#@]/.test(normalized) || normalized.includes("://")) {
    throw new Error("Provide a hostname or IPv4 address, optionally followed by :port.");
  }

  const parts = normalized.split(":");
  if (parts.length > 2) {
    throw new Error("IPv6 addresses are not supported; use a hostname or IPv4 address.");
  }

  const host = parts[0] ?? "";
  const portText = parts[1];

  const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
  const isDomain = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host);

  if (!isIpv4 && !isDomain) {
    throw new Error("Server address must be a valid hostname or IPv4 address.");
  }

  if (isIpv4) {
    const octets = host.split(".").map(Number);
    if (octets.some((octet) => octet < 0 || octet > 255)) {
      throw new Error("IPv4 address contains an invalid octet.");
    }
    const a = Number(octets[0] ?? -1);
    const b = Number(octets[1] ?? -1);
    if (a === 0 || a === 10 || a === 127 || a === 169 && b === 254 ||
        a === 172 && b >= 16 && b <= 31 ||
        a === 192 && b === 168 || a >= 224) {
      throw new Error("Private, local, and reserved IPv4 addresses are not supported.");
    }
  } else if (host === "localhost" || host.endsWith(".localhost") ||
             host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Local-only hostnames are not supported.");
  }

  if (portText !== undefined) {
    if (!/^\d{1,5}$/.test(portText)) {
      throw new Error("Port must be a number between 1 and 65535.");
    }
    const port = Number(portText);
    if (port < 1 || port > 65535) {
      throw new Error("Port must be a number between 1 and 65535.");
    }
  }

  return normalized;
}

export async function getMinecraftStatus(
  address: string,
  edition: Edition,
  fetcher: FetchLike = fetch
): Promise<MinecraftStatus> {
  const safeAddress = validateServerAddress(address);
  const endpoint = new URL(
    `https://api.mcstatus.io/v2/status/${edition}/${encodeURIComponent(safeAddress)}`
  );
  endpoint.searchParams.set("timeout", "5");
  if (edition === "java") endpoint.searchParams.set("query", "false");

  let response: Response;
  try {
    response = await fetcher(endpoint, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(7_000)
    });
  } catch {
    throw new Error("Minecraft status provider could not be reached or timed out.");
  }

  if (!response.ok) {
    throw new Error(`Minecraft status provider returned HTTP ${response.status}.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Minecraft status provider returned invalid JSON.");
  }

  const data = record(payload);
  if (typeof data.online !== "boolean") {
    throw new Error("Minecraft status provider returned an unexpected response.");
  }

  const players = record(data.players);
  const version = record(data.version);
  const motd = record(data.motd);

  return {
    edition,
    address: safeAddress,
    online: data.online,
    host: stringOrNull(data.host),
    port: numberOrNull(data.port),
    playersOnline: numberOrNull(players.online),
    playersMax: numberOrNull(players.max),
    version: stringOrNull(version.name_clean) ?? stringOrNull(version.name),
    motd: stringOrNull(motd.clean),
    retrievedAt: numberOrNull(data.retrieved_at),
    cacheExpiresAt: numberOrNull(data.expires_at)
  };
}
