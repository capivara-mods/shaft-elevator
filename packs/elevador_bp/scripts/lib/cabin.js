// Cabine de formato livre (sem @minecraft/server).
// Um andar = blocos de Piso encostados (vizinhos N/S/L/O) no mesmo Y, com pelo menos um Painel
// virado para dentro da cabine. A cabine é o espaço de CABIN_HEIGHT blocos acima do piso.
import { FLOOR_ID, PANEL_ID, MAX_FLOOR_CELLS, CABIN_HEIGHT } from "./config.js";
import { frontVector } from "./geometry.js";

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const cellKey = (x, z) => `${x},${z}`;

// read(x, y, z) -> typeId | undefined. Junta os Pisos encostados a partir de (x, y, z).
// Devolve undefined se ali não há Piso; tooBig quando passa de `max` blocos (a busca para ali).
export function floodFloor(read, x, y, z, max = MAX_FLOOR_CELLS) {
  if (read(x, y, z) !== FLOOR_ID) return undefined;
  const seen = new Set([cellKey(x, z)]);
  const cells = [{ x, z }];
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    for (const [dx, dz] of N4) {
      const nx = c.x + dx;
      const nz = c.z + dz;
      const k = cellKey(nx, nz);
      if (seen.has(k)) continue;
      seen.add(k);
      if (read(nx, y, nz) !== FLOOR_ID) continue;
      if (cells.length >= max) return makeFloor(y, cells, true);
      cells.push({ x: nx, z: nz });
    }
  }
  return makeFloor(y, cells, false);
}

function makeFloor(y, cells, tooBig) {
  const keys = new Set(cells.map((c) => cellKey(c.x, c.z)));
  let anchor = cells[0];
  for (const c of cells) if (c.x < anchor.x || (c.x === anchor.x && c.z < anchor.z)) anchor = c;
  return { y, cells, keys, tooBig, anchor };
}

// Célula da cabine logo à frente do Painel (é por ela que o Painel "pertence" a um andar).
export function frontCell(panel, facing) {
  const f = frontVector(facing);
  return { x: panel.x + f.x, z: panel.z + f.z };
}

// Y do piso debaixo da frente do Painel (o Painel fica de 1 a CABIN_HEIGHT blocos acima do piso).
export function floorYFromPanel(read, panel, facing) {
  const f = frontCell(panel, facing);
  for (let dy = 1; dy <= CABIN_HEIGHT; dy++) {
    if (read(f.x, panel.y - dy, f.z) === FLOOR_ID) return panel.y - dy;
  }
  return undefined;
}

export function floorFromPanel(read, panel, facing) {
  const y = floorYFromPanel(read, panel, facing);
  if (y === undefined) return undefined;
  const f = frontCell(panel, facing);
  return floodFloor(read, f.x, y, f.z);
}

// Painéis que pertencem ao andar: nas paredes em volta da cabine ou em pé sobre o piso,
// de 1 a CABIN_HEIGHT acima dele, com a frente caindo em cima deste piso.
// facingAt(x, y, z) -> direção do Painel. `first` para no primeiro encontrado.
export function panelsOfFloor(read, facingAt, floor, { first = false } = {}) {
  const spots = new Map();
  for (const c of floor.cells) {
    spots.set(cellKey(c.x, c.z), c);
    for (const [dx, dz] of N4) spots.set(cellKey(c.x + dx, c.z + dz), { x: c.x + dx, z: c.z + dz });
  }
  const out = [];
  for (const s of spots.values()) {
    for (let h = 1; h <= CABIN_HEIGHT; h++) {
      const y = floor.y + h;
      if (read(s.x, y, s.z) !== PANEL_ID) continue;
      const facing = facingAt(s.x, y, s.z);
      if (!facing) continue;
      const f = frontCell({ x: s.x, y, z: s.z }, facing);
      if (!floor.keys.has(cellKey(f.x, f.z))) continue;
      if (floorYFromPanel(read, { x: s.x, y, z: s.z }, facing) !== floor.y) continue;
      out.push({ x: s.x, y, z: s.z, facing });
      if (first) return out;
    }
  }
  return out;
}

export function isInCabin(loc, floor) {
  if (!(loc.y >= floor.y + 1 && loc.y < floor.y + 1 + CABIN_HEIGHT)) return false;
  return floor.keys.has(cellKey(Math.floor(loc.x), Math.floor(loc.z)));
}

// Caixa que contém a cabine inteira (para buscar entidades); max é exclusivo.
export function cabinBox(floor) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const c of floor.cells) {
    minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x);
    minZ = Math.min(minZ, c.z); maxZ = Math.max(maxZ, c.z);
  }
  return {
    min: { x: minX, y: floor.y + 1, z: minZ },
    max: { x: maxX + 1, y: floor.y + 1 + CABIN_HEIGHT, z: maxZ + 1 },
  };
}

// Y dos pisos na coluna (x, z), de minY a maxYExclusive. Num empilhado de Pisos, só conta o de cima.
// O laço é limitado por maxYExclusive - minY iterações.
export function floorYsInColumn(readY, minY, maxYExclusive) {
  const ys = [];
  let prev = false;
  for (let y = minY; y < maxYExclusive; y++) {
    const t = readY(y);
    if (t === undefined) break;
    const here = t === FLOOR_ID;
    if (here && prev) ys[ys.length - 1] = y;
    else if (here) ys.push(y);
    prev = here;
  }
  return ys;
}

// O piso de destino precisa cobrir o piso de onde se sai (pode ser maior).
export function covers(dest, origin) {
  for (const c of origin.cells) if (!dest.keys.has(cellKey(c.x, c.z))) return false;
  return true;
}

export const floorId = (dimId, floor) => `f:${dimId}:${floor.anchor.x},${floor.y},${floor.anchor.z}`;

// Pisos da coluna na direção pedida, do mais perto ao mais longe (dir > 0 sobe).
export function floorsToward(ys, currentY, dir) {
  if (dir > 0) return ys.filter((y) => y > currentY);
  return ys.filter((y) => y < currentY).reverse();
}
