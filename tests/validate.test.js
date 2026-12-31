import { test } from "node:test";
import assert from "node:assert/strict";
import { isPassable, checkDestination } from "../packs/elevador_bp/scripts/lib/validate.js";
import { floodFloor } from "../packs/elevador_bp/scripts/lib/cabin.js";

test("isPassable: o que já valia", () => {
  for (const t of ["minecraft:air", "minecraft:water", "minecraft:torch", "minecraft:oak_sign", "minecraft:white_carpet",
                   "minecraft:snow_layer", "minecraft:short_grass", "minecraft:stone_button", "minecraft:lever",
                   "minecraft:rail", "minecraft:ladder", "minecraft:poppy"]) assert.equal(isPassable(t), true, t);
  for (const t of ["minecraft:stone", "minecraft:glass", "minecraft:oak_planks", "minecraft:lava", undefined,
                   "minecraft:oak_stairs", "minecraft:iron_block", "minecraft:flowering_azalea"]) assert.equal(isPassable(t), false, String(t));
});
test("isPassable: enfeites novos", () => {
  for (const t of ["minecraft:lantern", "minecraft:soul_lantern", "minecraft:copper_lantern", "minecraft:chain",
                   "minecraft:iron_chain", "minecraft:copper_chain", "minecraft:stone_pressure_plate",
                   "minecraft:light_weighted_pressure_plate", "minecraft:spruce_trapdoor", "minecraft:candle",
                   "minecraft:red_candle", "minecraft:skeleton_skull", "minecraft:creeper_head", "minecraft:flower_pot",
                   "minecraft:frame", "minecraft:glow_frame", "minecraft:wall_banner", "minecraft:end_rod"])
    assert.equal(isPassable(t), true, t);
  for (const t of ["minecraft:sea_lantern", "minecraft:jack_o_lantern", "minecraft:chain_command_block", "minecraft:candle_cake"])
    assert.equal(isPassable(t), false, t);
});
test("isPassable: addon só com a tag elev:passavel", () => {
  assert.equal(isPassable("org:condutor"), false);
  assert.equal(isPassable("x:lustre", ["elev:passavel"]), true);
  assert.equal(isPassable("x:lustre", ["outra"]), false);
  assert.equal(isPassable("sols_space:iron_railing"), false);
});

const F = "elev:piso";
const chao = (cells) => {
  const m = new Set(cells.map(([x, z]) => `${x},${z}`));
  return floodFloor((x, y, z) => (y === 0 && m.has(`${x},${z}`) ? F : "minecraft:stone"), cells[0][0], 0, cells[0][1]);
};
test("checkDestination na ordem de prioridade", () => {
  const o = chao([[0, 0], [1, 0]]);
  const ok = { dest: chao([[0, 0], [1, 0], [2, 0]]), origin: o, hasPanel: true, cabinTypes: ["minecraft:air"], bodyOk: [true] };
  assert.deepEqual(checkDestination(ok), { ok: true });
  assert.equal(checkDestination({ ...ok, dest: undefined }).reason, "sumiu");
  assert.equal(checkDestination({ ...ok, hasPanel: false }).reason, "sumiu");
  assert.equal(checkDestination({ ...ok, dest: chao([[0, 0]]) }).reason, "piso_destino");
  assert.equal(checkDestination({ ...ok, cabinTypes: ["minecraft:flowing_lava"] }).reason, "lava");
  assert.equal(checkDestination({ ...ok, bodyOk: [true, false] }).reason, "bloqueado");
});
