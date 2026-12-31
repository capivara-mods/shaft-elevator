import { test } from "node:test";
import assert from "node:assert/strict";
import { selectTravelers, isVehicle } from "../packs/elevador_bp/scripts/lib/travelers.js";

const dentro = (loc) => loc.x >= 0 && loc.x < 3;
const e = (typeId, x, extra = {}) => ({ ref: typeId + x, typeId, location: { x, y: 1, z: 1 }, isPlayer: typeId === "minecraft:player", hasHealth: typeId !== "minecraft:item", ...extra });

test("jogadores primeiro, chefes ficam, teto de 12", () => {
  const cands = [e("minecraft:cow", 1), e("minecraft:player", 2), e("minecraft:wither", 1), e("minecraft:item", 9)];
  assert.deepEqual(selectTravelers(cands, dentro).map(c => c.ref), ["minecraft:player2", "minecraft:cow1"]);
  const many = Array.from({ length: 20 }, (_, i) => e("minecraft:item", 1 + i * 0.05));
  assert.equal(selectTravelers(many, dentro).length, 12);
});
test("montado viaja com a montaria, e a montaria conta no teto", () => {
  const cavalo = e("minecraft:horse", 1);
  const jog = e("minecraft:player", 1.1, { mountRef: cavalo.ref });
  assert.deepEqual(selectTravelers([cavalo, jog], dentro).map(c => c.ref).sort(), [cavalo.ref, jog.ref].sort());
  // sem espaço para o par: nenhum dos dois vai
  const itens = Array.from({ length: 11 }, (_, i) => e("minecraft:player", 1.2 + i * 0.01));
  const r = selectTravelers([...itens, cavalo, jog], dentro);
  assert.equal(r.length, 11);
  assert.ok(!r.includes(jog) && !r.includes(cavalo));
});
test("montaria fora da cabine: quem está montado fica", () => {
  const cavalo = e("minecraft:horse", 5);
  const jog = e("minecraft:player", 2.9, { mountRef: cavalo.ref });
  assert.equal(selectTravelers([cavalo, jog], dentro).length, 0);
});
test("barco e carrinho de mina viajam; quadro e suporte de armadura não", () => {
  assert.equal(isVehicle("minecraft:boat"), true);
  assert.equal(isVehicle("minecraft:chest_minecart"), true);
  assert.equal(isVehicle("minecraft:pig"), false);
  const r = selectTravelers([
    e("minecraft:boat", 1, { hasHealth: false }),
    e("minecraft:painting", 1.2, { hasHealth: false }),
    e("minecraft:armor_stand", 1.4, { hasHealth: true }),
    e("minecraft:xp_orb", 1.6, { hasHealth: false }),
  ], dentro);
  assert.deepEqual(r.map(c => c.typeId).sort(), ["minecraft:boat", "minecraft:xp_orb"]);
});
