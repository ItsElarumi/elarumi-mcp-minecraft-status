import test from "node:test";
import assert from "node:assert/strict";
import { getMinecraftStatus, validateServerAddress } from "../dist/status.js";

test("normalizes a valid hostname and optional port", () => {
  assert.equal(validateServerAddress(" Play.Example.NET:25565 "), "play.example.net:25565");
});

test("rejects URLs and path-like input", () => {
  assert.throws(() => validateServerAddress("https://example.net"), /hostname or IPv4/i);
  assert.throws(() => validateServerAddress("example.net/path"), /hostname or IPv4/i);
});

test("rejects local and private IPv4 targets", () => {
  assert.throws(() => validateServerAddress("127.0.0.1"), /Private, local/i);
  assert.throws(() => validateServerAddress("192.168.1.10"), /Private, local/i);
});

test("rejects invalid ports", () => {
  assert.throws(() => validateServerAddress("example.net:70000"), /1 and 65535/i);
});

test("maps a Java status response without exposing player sample lists", async () => {
  let requested;
  const fakeFetch = async (url) => {
    requested = String(url);
    return Response.json({
      online: true,
      host: "play.example.net",
      port: 25565,
      players: { online: 4, max: 20, list: [{ name_clean: "DoNotExpose" }] },
      version: { name_clean: "1.21.1", protocol: 767 },
      motd: { clean: "Example server" },
      retrieved_at: 1000,
      expires_at: 2000
    });
  };

  const result = await getMinecraftStatus("play.example.net", "java", fakeFetch);
  assert.equal(result.online, true);
  assert.equal(result.playersOnline, 4);
  assert.equal(result.version, "1.21.1");
  assert.equal(requested.includes("/java/play.example.net"), true);
  assert.equal("list" in result, false);
});

test("rejects unexpected provider responses", async () => {
  const fakeFetch = async () => Response.json({ unexpected: true });
  await assert.rejects(
    getMinecraftStatus("play.example.net", "java", fakeFetch),
    /unexpected response/i
  );
});
