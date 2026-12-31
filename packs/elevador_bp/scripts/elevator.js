import { system, world } from "@minecraft/server";
import {
  MSG, SOUND_ERROR, SOUND_MOTOR, SOUND_DING, FADE, PANEL_BUSY_TICKS, PLAYER_COOLDOWN_TICKS,
  MAX_TRAVELERS, JUMP_DELAY_TICKS, ARRIVE_DELAY_TICKS, CABIN_HEIGHT,
} from "./lib/config.js";
import { isFrontFace, faceZone, zoneFromHeight, aimHeightOnFront, shiftY, bodyCells } from "./lib/geometry.js";
import {
  floorFromPanel, panelsOfFloor, isInCabin, cabinBox, floorYsInColumn, floodFloor, floorsToward,
  floorId, frontCell, cellKey,
} from "./lib/cabin.js";
import { isPassable, checkDestination } from "./lib/validate.js";
import { selectTravelers } from "./lib/travelers.js";
import { Cooldowns, playerKey } from "./lib/cooldowns.js";
import { floorLabel, nameKey } from "./lib/names.js";
import { pulseSignal, clearStuckSignal } from "./signal.js";
import { openMenu } from "./forms.js";
import { warn } from "./log.js";

const cooldowns = new Cooldowns();
const PLAYER_TYPE = "minecraft:player";

const REASON_MSG = {
  piso_destino: MSG.PISO_DESTINO,
  bloqueado: MSG.BLOQUEADO,
  lava: MSG.LAVA,
  sumiu: MSG.SUMIU,
};

// Único tradutor do estado do bloco para a direção da frente.
export function readFacing(block) {
  return block.permutation.getState("minecraft:cardinal_direction");
}

export function say(player, raw) {
  try {
    if (player.isValid) player.onScreenDisplay.setActionBar(raw);
  } catch { /* jogador saiu */ }
}

function blockAt(dim, x, y, z) {
  try {
    return dim.getBlock({ x, y, z });
  } catch {
    return undefined;
  }
}

export function reader(dim) {
  return (x, y, z) => blockAt(dim, x, y, z)?.typeId;
}

function facingReader(dim) {
  return (x, y, z) => {
    const b = blockAt(dim, x, y, z);
    try {
      return b ? readFacing(b) : undefined;
    } catch {
      return undefined;
    }
  };
}

function cellPassable(dim, c) {
  const b = blockAt(dim, c.x, c.y, c.z);
  if (!b) return false;
  const t = b.typeId;
  if (isPassable(t)) return true;
  if (t.startsWith("minecraft:")) return false;
  try {
    return isPassable(t, b.getTags());
  } catch {
    return false;
  }
}

// ---- andares ----

// Contexto do Painel tocado: o andar dele e a coluna onde os outros andares são procurados.
export function panelContext(block, facing) {
  const dim = block.dimension;
  const panel = block.location;
  const floor = floorFromPanel(reader(dim), panel, facing);
  return { dim, panel, facing, floor, column: frontCell(panel, facing) };
}

export function panelsOf(dim, floor, opts) {
  return panelsOfFloor(reader(dim), facingReader(dim), floor, opts);
}

// Andar no Y da coluna: só conta se o piso tem pelo menos um Painel.
function floorAtColumn(dim, column, y) {
  const floor = floodFloor(reader(dim), column.x, y, column.z);
  if (!floor) return undefined;
  const panels = panelsOf(dim, floor);
  if (panels.length === 0) return undefined;
  return { y, floor, panels };
}

function columnYs(dim, column) {
  const read = reader(dim);
  return floorYsInColumn((y) => read(column.x, y, column.z), dim.heightRange.min, dim.heightRange.max);
}

// Todos os andares da coluna, de cima para baixo (inclui o atual).
export function listFloors(ctx) {
  const out = [];
  for (const y of columnYs(ctx.dim, ctx.column).reverse()) {
    if (y === ctx.floor.y) {
      out.push({ y, floor: ctx.floor, panels: panelsOf(ctx.dim, ctx.floor), here: true });
      continue;
    }
    const f = floorAtColumn(ctx.dim, ctx.column, y);
    if (f) out.push(f);
  }
  return out;
}

function nextFloor(ctx, dir) {
  for (const y of floorsToward(columnYs(ctx.dim, ctx.column), ctx.floor.y, dir)) {
    const f = floorAtColumn(ctx.dim, ctx.column, y);
    if (f) return f;
  }
  return undefined;
}

export function floorName(panels) {
  for (const p of panels) {
    try {
      const v = world.getDynamicProperty(nameKey(p.dimId, p));
      if (typeof v === "string") return v;
    } catch { /* sem nome */ }
  }
  return undefined;
}

export function withDim(dim, panels) {
  return panels.map((p) => ({ ...p, dimId: dim.id }));
}

export function labelOf(dim, target) {
  return floorLabel(floorName(withDim(dim, target.panels)), target.y);
}

// ---- interação ----

function errorBar(player, raw) {
  say(player, raw);
  try {
    player.playSound(SOUND_ERROR);
  } catch (e) { warn("playSound(erro)", e); }
}

export function handleInteract(ev) {
  const { player, block, face, faceLocation } = ev;
  system.run(() => {
    try {
      if (!player || !player.isValid || !block.isValid) return;
      const facing = readFacing(block);
      if (!isFrontFace(face, facing)) return;
      const now = system.currentTick;
      const pKey = playerKey(player.id);
      if (cooldowns.isBusy(pKey, now)) return;
      clearStuckSignal(block);

      const ctx = panelContext(block, facing);
      if (!ctx.floor) {
        errorBar(player, { translate: MSG.PISO_ORIGEM });
        return;
      }
      if (ctx.floor.tooBig) {
        errorBar(player, { translate: MSG.GRANDE });
        return;
      }
      if (!isInCabin(player.location, ctx.floor)) {
        say(player, { translate: MSG.FORA });
        return;
      }
      cooldowns.mark(pKey, now, PLAYER_COOLDOWN_TICKS);
      const zone = player.isSneaking ? "menu" : clickZone(player, block, facing, faceLocation);
      if (zone === "menu") {
        openMenu(player, ctx).catch((e) => warn("openMenu", e));
        return;
      }
      const dir = zone === "up" ? 1 : -1;
      const target = nextFloor(ctx, dir);
      if (!target) {
        errorBar(player, { translate: dir > 0 ? MSG.SEM_ACIMA : MSG.SEM_ABAIXO });
        return;
      }
      tryTrip(player, ctx, target);
    } catch (e) { warn("interact", e); }
  });
}

// Zona do Painel (visor, verde, vermelho) pela mira do jogador; o faceLocation só entra se a mira falhar.
function clickZone(player, block, facing, faceLocation) {
  let ly;
  try {
    ly = aimHeightOnFront(player.getHeadLocation(), player.getViewDirection(), block.location, facing);
  } catch (e) { warn("mira", e); }
  const byFace = faceLocation ? faceZone(faceLocation, block.location) : undefined;
  if (ly === undefined) return byFace ?? "menu";
  const byAim = zoneFromHeight(ly);
  if (byFace !== undefined && byFace !== byAim) {
    warn("zona", `mira=${byAim} (${ly.toFixed(3)}) face=${byFace} (${JSON.stringify(faceLocation)})`);
  }
  return byAim;
}

// ---- viagem ----

function candidate(entity) {
  let location;
  try {
    location = entity.location;
  } catch {
    return undefined;
  }
  let mountRef;
  try {
    mountRef = entity.getComponent("minecraft:riding")?.entityRidingOn?.id;
  } catch { /* não está montado */ }
  let hasHealth = false;
  try {
    hasHealth = !!entity.getComponent("minecraft:health");
  } catch { /* sem componente */ }
  return {
    ref: entity.id,
    entity,
    location,
    typeId: entity.typeId,
    isPlayer: entity.typeId === PLAYER_TYPE,
    hasHealth,
    mountRef,
  };
}

function gather(dim, floor) {
  const box = cabinBox(floor);
  const volume = { x: box.max.x - box.min.x, y: box.max.y - box.min.y, z: box.max.z - box.min.z };
  const cands = [];
  try {
    for (const p of dim.getPlayers({ location: box.min, volume })) {
      if (!p.isValid) continue;
      const c = candidate(p);
      if (c) cands.push(c);
    }
  } catch { /* sem jogadores */ }
  try {
    const others = dim.getEntities({ location: box.min, volume, excludeTypes: [PLAYER_TYPE] });
    const limit = Math.min(others.length, 3 * MAX_TRAVELERS);
    for (let i = 0; i < limit; i++) {
      if (!others[i].isValid) continue;
      const c = candidate(others[i]);
      if (c) cands.push(c);
    }
  } catch { /* nada mais a levar */ }
  return selectTravelers(cands, (loc) => isInCabin(loc, floor));
}

function validate(dim, ctx, target, travelers) {
  const dy = target.y - ctx.floor.y;
  const read = reader(dim);
  const cabinTypes = [];
  for (const c of ctx.floor.cells) {
    for (let h = 1; h <= CABIN_HEIGHT; h++) cabinTypes.push(read(c.x, target.y + h, c.z));
  }
  const seen = new Set();
  const bodyOk = [];
  for (const t of travelers) {
    for (const c of bodyCells(shiftY(t.location, dy))) {
      const k = cellKey(c.x, c.z) + "," + c.y;
      if (seen.has(k)) continue;
      seen.add(k);
      bodyOk.push(cellPassable(dim, c));
    }
  }
  return checkDestination({
    dest: target.floor, origin: ctx.floor, hasPanel: target.panels.length > 0, cabinTypes, bodyOk,
  });
}

export function tryTrip(player, ctx, target) {
  const { dim } = ctx;
  const now = system.currentTick;
  const kFrom = floorId(dim.id, ctx.floor);
  const kTo = floorId(dim.id, target.floor);
  if (cooldowns.isBusy(kFrom, now) || cooldowns.isBusy(kTo, now)) {
    say(player, { translate: MSG.EM_USO });
    return;
  }
  const label = labelOf(dim, target);
  const check = validate(dim, ctx, target, gather(dim, ctx.floor));
  if (!check.ok) {
    errorBar(player, { translate: REASON_MSG[check.reason], with: { rawtext: [label] } });
    return;
  }

  cooldowns.mark(kFrom, now, PANEL_BUSY_TICKS);
  cooldowns.mark(kTo, now, PANEL_BUSY_TICKS);

  const goingUp = target.y > ctx.floor.y;
  const box = cabinBox(ctx.floor);
  for (const p of dim.getPlayers({ location: box.min, volume: { x: box.max.x - box.min.x, y: CABIN_HEIGHT, z: box.max.z - box.min.z } })) {
    if (!isInCabin(p.location, ctx.floor)) continue;
    say(p, { translate: goingUp ? MSG.SUBINDO : MSG.DESCENDO, with: { rawtext: [label] } });
    try {
      p.camera.fade({ fadeTime: FADE, fadeColor: { red: 0, green: 0, blue: 0 } });
    } catch (e) { warn("camera.fade", e); }
  }
  try {
    dim.playSound(SOUND_MOTOR, center(box));
  } catch (e) { warn("playSound(motor)", e); }

  system.runTimeout(() => {
    try {
      jump(ctx, target.y);
    } catch (e) { warn("jump", e); }
  }, JUMP_DELAY_TICKS);
}

function center(box) {
  return {
    x: (box.min.x + box.max.x) / 2,
    y: (box.min.y + box.max.y) / 2,
    z: (box.min.z + box.max.z) / 2,
  };
}

function jump(ctx, targetY) {
  const { dim } = ctx;
  const travelers = gather(dim, ctx.floor);
  const target = floorAtColumn(dim, ctx.column, targetY);
  const check = target
    ? validate(dim, ctx, target, travelers)
    : { ok: false, reason: "sumiu" };
  if (!check.ok) {
    const raw = { translate: REASON_MSG[check.reason], with: { rawtext: [floorLabel(undefined, targetY)] } };
    for (const t of travelers) if (t.isPlayer) say(t.entity, raw);
    return;
  }

  const dy = target.y - ctx.floor.y;
  const byRef = new Map(travelers.map((t) => [t.ref, t]));
  const remount = [];
  // Desmonta antes do teleporte e monta de novo na chegada.
  for (const t of travelers) {
    if (t.mountRef === undefined || !byRef.has(t.mountRef)) continue;
    const mount = byRef.get(t.mountRef).entity;
    try {
      mount.getComponent("minecraft:rideable")?.ejectRider(t.entity);
      remount.push({ mount, rider: t.entity });
    } catch (e) { warn("ejectRider", e); }
  }
  const moved = [];
  for (const t of travelers) {
    const e = t.entity;
    try {
      if (!e.isValid) continue;
      if (t.isPlayer && t.mountRef !== undefined && !byRef.has(t.mountRef)) {
        e.getComponent("minecraft:riding")?.entityRidingOn
          ?.getComponent("minecraft:rideable")?.ejectRider(e);
      }
      const rot = e.getRotation();
      e.teleport(shiftY(t.location, dy), { rotation: rot, keepVelocity: false });
      if (t.isPlayer) moved.push(e);
    } catch { /* pula esta entidade */ }
  }
  if (remount.length > 0) {
    system.runTimeout(() => {
      for (const { mount, rider } of remount) {
        try {
          if (mount.isValid && rider.isValid) mount.getComponent("minecraft:rideable")?.addRider(rider);
        } catch (e) { warn("addRider", e); }
      }
    }, 2);
  }

  const toBox = cabinBox(target.floor);
  const panels = withDim(dim, target.panels);
  system.runTimeout(() => {
    try {
      dim.playSound(SOUND_DING, center(toBox));
    } catch (e) { warn("playSound(ding)", e); }
    const name = floorName(panels);
    const raw = name
      ? { translate: MSG.CHEGADA, with: { rawtext: [{ text: name }, { text: String(target.y) }] } }
      : { translate: MSG.ANDAR_Y, with: [String(target.y)] };
    for (const p of moved) say(p, raw);
    pulseSignal(dim, target.panels);
  }, ARRIVE_DELAY_TICKS);
}

// ---- Painel colocado / quebrado ----

function clearName(ev) {
  system.run(() => {
    try {
      world.setDynamicProperty(nameKey(ev.dimension.id, ev.block.location), undefined);
    } catch { /* ignora */ }
  });
}

export function onPanelPlaced(ev) {
  clearName(ev);
}

export function onPanelBroken(ev) {
  clearName(ev);
}

