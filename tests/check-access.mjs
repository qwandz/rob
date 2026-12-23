import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
const password = randomUUID();
const port = 3169;
const proc = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  { env: { ...process.env, ROB_OWNER_PASSWORD: password }, stdio: "inherit" },
);
try {
  const url = "http://127.0.0.1:" + port;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (proc.exitCode !== null) throw Error("Server stopped");
    try {
      await fetch(url);
      break;
    } catch {
      await wait(250);
    }
  }
  for (const path of [
    "/",
    "/tools",
    "/quick",
    "/mixer/effects.mp3",
    "/audio/night.m4a",
    "/api/catalog",
    "/api/youtube?id=G0Zu4faJv-U",
    "/ocr/worker.js",
  ]) {
    const res = await fetch(url + path);
    assert.equal(res.status, 401, path);
    assert.match(res.headers.get("www-authenticate"), /^Basic/);
  }
  const auth = (pw) => ({
    headers: {
      Authorization: "Basic " + Buffer.from("owner:" + pw).toString("base64"),
    },
  });
  assert.equal((await fetch(url, auth(randomUUID()))).status, 401);
  assert.equal((await fetch(url, auth(password))).status, 200);
  console.log("Owner gate passed");
} finally {
  proc.kill();
}
