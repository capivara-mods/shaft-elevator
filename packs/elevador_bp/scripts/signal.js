// Pulso de redstone do Painel quando alguém chega. O estado SIGNAL_STATE liga o redstone_producer do bloco.
// Os Painéis ligados ficam numa lista no mundo, para desligar depois de um reinício no meio do pulso.
import { system, world } from "@minecraft/server";
import { PANEL_ID, SIGNAL_STATE, SIGNAL_TICKS } from "./lib/config.js";
import { warn } from "./log.js";

const LIST = "elev:sinais";
const active = new Set();
const keyOf = (dimId, p) => `${dimId}|${p.x},${p.y},${p.z}`;

function readList() {
  try {
    const v = world.getDynamicProperty(LIST);
    const arr = typeof v === "string" ? JSON.parse(v) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeList(arr) {
  try {
    world.setDynamicProperty(LIST, arr.length ? JSON.stringify(arr.slice(-64)) : undefined);
  } catch (e) { warn("sinal.lista", e); }
}

function setSignal(block, on) {
  if (!block || block.typeId !== PANEL_ID) return false;
  try {
    if (block.permutation.getState(SIGNAL_STATE) === on) return true;
    block.setPermutation(block.permutation.withState(SIGNAL_STATE, on));
    return true;
  } catch (e) {
    warn("sinal", e);
    return false;
  }
}

function blockByKey(key) {
  const [dimId, xyz] = key.split("|");
  const [x, y, z] = xyz.split(",").map(Number);
  try {
    return world.getDimension(dimId).getBlock({ x, y, z });
  } catch {
    return undefined;
  }
}

function turnOff(key) {
  const b = blockByKey(key);
  if (b === undefined) return false; // chunk descarregado: tenta de novo depois
  setSignal(b, false);
  return true;
}

export function pulseSignal(dim, panels) {
  const keys = [];
  for (const p of panels) {
    const key = keyOf(dim.id, p);
    if (setSignal(blockByKey(key), true)) {
      keys.push(key);
      active.add(key);
    }
  }
  if (keys.length === 0) return;
  writeList([...new Set([...readList(), ...keys])]);
  system.runTimeout(() => {
    const left = [];
    for (const key of keys) {
      active.delete(key);
      if (!turnOff(key)) left.push(key);
    }
    writeList([...readList().filter((k) => !keys.includes(k)), ...left]);
  }, SIGNAL_TICKS);
}

// Painel tocado que ficou ligado sem pulso em andamento (reinício no meio do pulso): desliga.
export function clearStuckSignal(block) {
  try {
    if (block.permutation.getState(SIGNAL_STATE) !== true) return;
    const key = keyOf(block.dimension.id, block.location);
    if (active.has(key)) return;
    setSignal(block, false);
    writeList(readList().filter((k) => k !== key));
  } catch { /* sem o estado */ }
}

// Depois de carregar o mundo, desliga o que ficou ligado.
export function clearSignalsOnLoad() {
  const left = readList().filter((k) => !turnOff(k));
  writeList(left);
}
