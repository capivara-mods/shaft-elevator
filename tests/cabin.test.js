import { test } from "node:test";
import assert from "node:assert/strict";
import {
  floodFloor, floorFromPanel, panelsOfFloor, isInCabin, cabinBox, floorYsInColumn, covers, floorsToward, floorId,
} from "../packs/elevador_bp/scripts/lib/cabin.js";

const F = "elev:piso", P = "elev:painel";
// Mundo de mentira: mapa "x,y,z" -> tipo; o resto é pedra.
function mundo(blocos) {
  const m = new Map(Object.entries(blocos));
  return { read: (x, y, z) => m.get(`${x},${y},${z}`) ?? "minecraft:stone", set: (k, v) => m.set(k, v) };
}
function piso(y, celulas) {
  const o = {};
  for (const [x, z] of celulas) {
    o[`${x},${y},${z}`] = F;
    for (let h = 1; h <= 3; h++) o[`${x},${y + h},${z}`] = "minecraft:air";
  }
  return o;
}
const RET32 = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];

test("floodFloor junta os Pisos encostados (formato em L)", () => {
  const w = mundo(piso(10, [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]));
  const f = floodFloor(w.read, 0, 10, 0);
  assert.equal(f.cells.length, 5);
  assert.equal(f.tooBig, false);
  assert.deepEqual(f.anchor, { x: 0, z: 0 });
  assert.equal(floodFloor(w.read, 5, 10, 5), undefined);
});
test("floodFloor não junta na diagonal e para quando passa do máximo", () => {
  const w = mundo(piso(10, [[0, 0], [1, 1]]));
  assert.equal(floodFloor(w.read, 0, 10, 0).cells.length, 1);
  const grande = [];
  for (let x = 0; x < 9; x++) for (let z = 0; z < 8; z++) grande.push([x, z]);
  const g = floodFloor(mundo(piso(0, grande)).read, 0, 0, 0);
  assert.equal(g.tooBig, true);
  assert.equal(g.cells.length, 64);
});
test("cabine 3x2 antiga continua valendo: Painel no meio da parede, 2 acima do piso", () => {
  // Painel em (1, 12, -1) virado para o sul; piso em y=10, z=0..1
  const w = mundo({ ...piso(10, RET32), "1,12,-1": P });
  const f = floorFromPanel(w.read, { x: 1, y: 12, z: -1 }, "south");
  assert.equal(f.y, 10);
  assert.equal(f.cells.length, 6);
});
test("Painel em qualquer parede e altura de 1 a 3; mais alto ou sem piso na frente não pega", () => {
  const w = mundo(piso(10, RET32));
  for (const y of [11, 12, 13]) assert.equal(floorFromPanel(w.read, { x: 3, y, z: 1 }, "west").y, 10, `y=${y}`);
  assert.equal(floorFromPanel(w.read, { x: 3, y: 14, z: 1 }, "west"), undefined);
  assert.equal(floorFromPanel(w.read, { x: 3, y: 12, z: 1 }, "east"), undefined);
});
test("Painel em pé sobre o piso, virado para dentro", () => {
  const w = mundo({ ...piso(10, RET32), "0,11,0": P });
  assert.equal(floorFromPanel(w.read, { x: 0, y: 11, z: 0 }, "east").y, 10);
});
test("panelsOfFloor acha todos os Painéis do andar, inclusive em pé, e ignora os virados para fora", () => {
  const blocos = { ...piso(10, RET32), "1,12,-1": P, "3,11,1": P, "0,11,1": P, "1,12,3": P };
  const facing = { "1,12,-1": "south", "3,11,1": "west", "0,11,1": "east", "1,12,3": "south" };
  const w = mundo(blocos);
  const f = floodFloor(w.read, 0, 10, 0);
  const ps = panelsOfFloor(w.read, (x, y, z) => facing[`${x},${y},${z}`], f);
  assert.deepEqual(ps.map((p) => `${p.x},${p.y},${p.z}`).sort(), ["0,11,1", "1,12,-1", "3,11,1"]);
  assert.equal(panelsOfFloor(w.read, (x, y, z) => facing[`${x},${y},${z}`], f, { first: true }).length, 1);
});
test("isInCabin: em cima do piso, até 3 de altura", () => {
  const w = mundo(piso(10, [[0, 0], [1, 0], [0, 1]]));
  const f = floodFloor(w.read, 0, 10, 0);
  assert.equal(isInCabin({ x: 0.5, y: 11, z: 1.5 }, f), true);
  assert.equal(isInCabin({ x: 1.5, y: 11, z: 1.5 }, f), false, "fora do L");
  assert.equal(isInCabin({ x: 0.5, y: 14, z: 0.5 }, f), false, "acima da cabine");
  assert.equal(isInCabin({ x: 0.5, y: 10.9, z: 0.5 }, f), false, "abaixo do piso");
  assert.deepEqual(cabinBox(f), { min: { x: 0, y: 11, z: 0 }, max: { x: 2, y: 14, z: 2 } });
});
test("floorYsInColumn: Pisos empilhados contam como um (o de cima)", () => {
  const col = { 5: F, 20: F, 21: F, 40: F };
  assert.deepEqual(floorYsInColumn((y) => col[y] ?? "minecraft:stone", 0, 64), [5, 21, 40]);
  assert.deepEqual(floorYsInColumn((y) => (y < 3 ? F : undefined), 0, 10), [2]);
});
test("floorsToward", () => {
  assert.deepEqual(floorsToward([-40, 12, 72], 72, -1), [12, -40]);
  assert.deepEqual(floorsToward([-40, 12, 72], 12, 1), [72]);
  assert.deepEqual(floorsToward([12], 12, 1), []);
});
test("covers: destino maior serve, menor não", () => {
  const a = floodFloor(mundo(piso(0, RET32)).read, 0, 0, 0);
  const maior = floodFloor(mundo(piso(0, [...RET32, [3, 0], [3, 1]])).read, 0, 0, 0);
  const menor = floodFloor(mundo(piso(0, RET32.slice(0, 5))).read, 0, 0, 0);
  assert.equal(covers(maior, a), true);
  assert.equal(covers(menor, a), false);
  assert.equal(floorId("overworld", a), "f:overworld:0,0,0");
});
