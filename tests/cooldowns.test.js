import { test } from "node:test";
import assert from "node:assert/strict";
import { Cooldowns, panelKey, playerKey } from "../packs/elevador_bp/scripts/lib/cooldowns.js";

test("Cooldowns: ocupado dentro da janela, livre depois, mapa limpo", () => {
  const c = new Cooldowns();
  c.mark("p:a", 100, 60); c.mark("p:b", 100, 60);
  assert.equal(c.isBusy("p:a", 159), true);
  assert.equal(c.isBusy("p:a", 160), false);
  c.mark("u:1", 200, 20);
  assert.equal(c.size, 1);
});
test("destino ocupado por outra viagem", () => {
  const c = new Cooldowns(); const dest = panelKey("minecraft:overworld", { x: 1, y: 12, z: 1 });
  c.mark(dest, 0, 60);
  assert.equal(c.isBusy(dest, 30), true);
});
test("chaves", () => {
  assert.equal(panelKey("d", { x: 1, y: 2, z: 3 }), "p:d:1,2,3");
  assert.equal(playerKey("7"), "u:7");
});
