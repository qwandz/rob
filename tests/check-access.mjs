import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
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
  { env: { ...process.env, ROB_OWNER_PASSWORD: "" }, stdio: "inherit" },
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
    "/api/direct",
    "/ocr/worker.js",
  ]) {
    const res = await fetch(url + path);
    assert.equal(res.status, 200, path);
    assert.equal(res.headers.has("www-authenticate"), false, path);
  }
  console.log("Public studio access passed");
} finally {
  proc.kill();
}
