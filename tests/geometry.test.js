import { test } from "node:test";
import assert from "node:assert/strict";
import { frontVector, isFrontFace, faceZone, shiftY, bodyCells } from "../packs/elevador_bp/scripts/lib/geometry.js";

test("frontVector", () => {
  assert.deepEqual(frontVector("south"), { x: 0, z: 1 });
  assert.deepEqual(frontVector("west"), { x: -1, z: 0 });
});
test("faceZone com coordenada relativa e absoluta", () => {
  const B = { x: 10, y: 64, z: 20 };
  assert.equal(faceZone({ x: 0.5, y: 0.80, z: 1 }, B), "menu");
  assert.equal(faceZone({ x: 0.5, y: 0.6875, z: 1 }, B), "menu");
  assert.equal(faceZone({ x: 0.5, y: 0.50, z: 1 }, B), "up");
  assert.equal(faceZone({ x: 0.5, y: 0.34375, z: 1 }, B), "up");
  assert.equal(faceZone({ x: 0.5, y: 0.20, z: 1 }, B), "down");
  assert.equal(faceZone({ x: 10.5, y: 64.80, z: 21 }, B), "menu");
  assert.equal(faceZone({ x: 10.5, y: 64.20, z: 21 }, B), "down");
});
test("isFrontFace", () => {
  assert.equal(isFrontFace("South", "south"), true);
  assert.equal(isFrontFace("Up", "south"), false);
});
test("viagem só muda a altura", () => {
  assert.deepEqual(shiftY({ x: 10.3, y: 63, z: -4.7 }, -51), { x: 10.3, y: 12, z: -4.7 });
});
test("bodyCells: pés e cabeça, com coordenada negativa", () => {
  assert.deepEqual(bodyCells({ x: -0.5, y: 63.06, z: 2.9 }), [{ x: -1, y: 63, z: 2 }, { x: -1, y: 64, z: 2 }]);
});
import { aimHeightOnFront, zoneFromHeight } from "../packs/elevador_bp/scripts/lib/geometry.js";

test("mira: Painel virado para o sul, olhando reto para a frente", () => {
  const B = { x: 10, y: -59, z: 20 };
  // olhos 2 blocos ao sul da face (z=21), na altura do verde
  const ly = aimHeightOnFront({ x: 10.5, y: -58.5, z: 23 }, { x: 0, y: 0, z: -1 }, B, "south");
  assert.ok(Math.abs(ly - 0.5) < 1e-9);
  assert.equal(zoneFromHeight(ly), "up");
});
test("mira inclinada para baixo acha o vermelho; para o lado ou para trás não acha", () => {
  const B = { x: 10, y: 64, z: 20 };
  const d = Math.SQRT1_2;
  // olhos em y 65.62, 1.5 bloco a leste da face (x=11), mirando 45° para baixo -> cruza a face em y 64.12
  const ly = aimHeightOnFront({ x: 12.5, y: 65.62, z: 20.5 }, { x: -d, y: -d, z: 0 }, B, "east");
  assert.ok(Math.abs(ly - 0.12) < 1e-9);
  assert.equal(zoneFromHeight(ly), "down");
  assert.equal(aimHeightOnFront({ x: 12.5, y: 64.5, z: 20.5 }, { x: d, y: 0, z: d }, B, "east"), undefined);
  assert.equal(aimHeightOnFront({ x: 12.5, y: 64.5, z: 23.5 }, { x: -1, y: 0, z: 0 }, B, "east"), undefined, "passa ao lado do bloco");
});
test("mira norte e oeste usam a face do lado menor", () => {
  const B = { x: 0, y: 0, z: 0 };
  assert.ok(Math.abs(aimHeightOnFront({ x: 0.5, y: 0.8, z: -2 }, { x: 0, y: 0, z: 1 }, B, "north") - 0.8) < 1e-9);
  assert.ok(Math.abs(aimHeightOnFront({ x: -2, y: 0.2, z: 0.5 }, { x: 1, y: 0, z: 0 }, B, "west") - 0.2) < 1e-9);
});
