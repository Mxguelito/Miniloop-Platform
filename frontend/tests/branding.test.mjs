import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
test("AURALOVI is the visible identity and PWA identity remains stable", () => {
  const html = read("index.html");
  const manifest = read("vite.config.ts");
  assert.match(html, /<title>AURALOVI/);
  assert.match(manifest, /short_name: 'AURALOVI'/);
  assert.match(manifest, /id: '\/'/);
  assert.match(manifest, /start_url: '\/'/);
  assert.match(manifest, /scope: '\/'/);
  for (const path of ["auralovi-app-180.png", "auralovi-app-192.png", "auralovi-app-512.png", "auralovi-maskable-512.png", "auralovi-horizontal-white.svg", "auralovi-symbol-white.svg"]) {
    assert.ok(existsSync(new URL("public/" + path, root)), path);
  }
});
test("push updates the public brand without changing the installed app event protocol", () => {
  const push = read("public/push-notifications.js");
  assert.match(push, /AURALOVI/);
  assert.match(push, /MINILOOP_ACTIVITY_OPEN/);
  assert.match(push, /auralovi-app-192\.png/);
});
