import { test } from "node:test";
import assert from "node:assert/strict";
import { installPlatform, installedDisplayMode } from "../src/utils/pwaInstall.ts";

test("iPhone and iPad, including desktop UA, use the Apple installation guide", () => {
  assert.equal(installPlatform("Mozilla iPhone", "iPhone", 5), "ios");
  assert.equal(installPlatform("Mozilla iPad", "iPad", 5), "ios");
  assert.equal(installPlatform("Mozilla Macintosh", "MacIntel", 5), "ios");
});
test("Android and desktop get their own fallback installation instructions", () => {
  assert.equal(installPlatform("Mozilla Android", "Linux", 5), "android");
  assert.equal(installPlatform("Mozilla Macintosh", "MacIntel", 0), "desktop");
  assert.equal(installPlatform("Mozilla Windows", "Win32", 2), "desktop");
});
test("installed app mode includes standard and iOS standalone", () => {
  assert.equal(installedDisplayMode(true), true);
  assert.equal(installedDisplayMode(false, true), true);
  assert.equal(installedDisplayMode(false, false), false);
  assert.equal(installedDisplayMode(false), false);
});
