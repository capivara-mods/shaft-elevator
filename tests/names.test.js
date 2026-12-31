import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeName, nameKey, floorLabel } from "../packs/elevador_bp/scripts/lib/names.js";

test("sanitizeName", () => {
  assert.equal(sanitizeName("  §aMina   Funda  "), "Mina Funda");
  assert.equal(sanitizeName("   "), undefined);
  assert.equal(sanitizeName("x".repeat(40)).length, 24);
  assert.equal(sanitizeName(42), undefined);
});
test("sanitizeName: § solto e emojis", () => {
  assert.equal(sanitizeName("Mina§"), "Mina");
  assert.equal(sanitizeName("§a"), undefined);
  const r = sanitizeName("😀".repeat(30));
  assert.equal(Array.from(r).length, 24);
  assert.ok(!/[\ud800-\udbff](?![\udc00-\udfff])/.test(r));
});
test("nameKey e floorLabel", () => {
  assert.equal(nameKey("minecraft:overworld", { x: 214, y: -40, z: -87 }), "elev:nome:minecraft:overworld:214,-40,-87");
  assert.deepEqual(floorLabel(undefined, -40), { translate: "elev.andar_y", with: ["-40"] });
  assert.deepEqual(floorLabel("Mina", -40), { text: "Mina" });
});
