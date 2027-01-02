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

test("authentication uses the dedicated responsive wordmark on both entry screens", () => {
  for (const page of ["LoginPage", "RegisterPage"]) {
    assert.match(read(`src/pages/${page}.tsx`), /<MarketingBrand variant="auth"\s*\/>/);
  }
  assert.match(read("src/styles/components/auth.css"), /\.auth-shell \.auth-brand \.mlp-brand--auth > img\s*\{[^}]*width: clamp\(196px, 64vw, 260px\)/);
});

test("the mini game uses the orbital lockup and uppercase edition label", () => {
  const run = read("src/components/minigame/AuraloviRun.tsx");
  assert.match(run, /aria-label="AURALOVI RUN"/);
  assert.match(run, /<BrandMark variant="horizontal" decorative\s*\/>\s*<span className="auralovi-run__edition">RUN<\/span>/);
  assert.match(read("src/pages/consorcios/ResumenEconomicoPage.tsx"), /<span className="finance-hub__brand"><BrandMark\s*\/><\/span>/);
  assert.match(read("src/components/ui/PageHeader.tsx"), /<BrandMark\s*\/>/);
});

test("landing and game illustrations are alpha-enabled WebP cutouts", () => {
  for (const name of ["auralovi-run-building", "auralovi-run-market", "auralovi-run-package", "auralovi-run-rider", "landing-consorcio-3d", "landing-comercio-3d", "landing-delivery-3d"]) {
    const bytes = readFileSync(new URL(`src/assets/landing/${name}.webp`, root));
    assert.equal(bytes.toString("ascii", 8, 16), "WEBPVP8X", name);
    assert.ok(bytes[20] & 0x10, `${name} must have an alpha channel`);
  }
});
