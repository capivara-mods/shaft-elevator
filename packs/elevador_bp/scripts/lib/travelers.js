import { MAX_TRAVELERS, EXCLUDED_TYPES } from "./config.js";

export function isVehicle(typeId) {
  if (typeof typeId !== "string") return false;
  const name = typeId.includes(":") ? typeId.slice(typeId.indexOf(":") + 1) : typeId;
  return /(boat|minecart|raft)$/.test(name);
}

// cands: { ref, typeId, location, isPlayer, hasHealth, mountRef? } — inCabin(location) diz se está na cabine.
// Jogadores primeiro, teto de `cap`. Quem está montado leva a montaria junto (e vice-versa): os dois
// entram ou ficam juntos, e a montaria conta no teto.
export function selectTravelers(cands, inCabin, cap = MAX_TRAVELERS) {
  const ok = cands.filter((c) =>
    inCabin(c.location) &&
    !EXCLUDED_TYPES.includes(c.typeId) &&
    (c.isPlayer || c.typeId === "minecraft:item" || c.typeId === "minecraft:xp_orb" || c.hasHealth === true || isVehicle(c.typeId)));
  const byRef = new Map(ok.map((c) => [c.ref, c]));
  const order = [...ok.filter((c) => c.isPlayer), ...ok.filter((c) => !c.isPlayer)];
  const out = [];
  const taken = new Set();
  for (const c of order) {
    if (taken.has(c.ref)) continue;
    // grupo: a montaria e quem vai nela
    const mount = c.mountRef !== undefined ? byRef.get(c.mountRef) : c;
    if (c.mountRef !== undefined && !mount) continue; // montaria fora da cabine: fica
    const group = [mount, ...ok.filter((o) => o.mountRef === mount.ref)];
    const fresh = group.filter((g) => !taken.has(g.ref));
    if (out.length + fresh.length > cap) continue;
    for (const g of fresh) { taken.add(g.ref); out.push(g); }
  }
  return out;
}
