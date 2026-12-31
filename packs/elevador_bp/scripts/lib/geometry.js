// Geometria pura do Painel (sem @minecraft/server).
const FRONT = Object.freeze({
  north: Object.freeze({ x: 0, z: -1 }),
  south: Object.freeze({ x: 0, z: 1 }),
  east: Object.freeze({ x: 1, z: 0 }),
  west: Object.freeze({ x: -1, z: 0 }),
});

export function frontVector(facing) {
  const f = FRONT[facing];
  return f ? { x: f.x, z: f.z } : { x: 0, z: 0 };
}

export function isFrontFace(face, facing) {
  return String(face).toLowerCase() === facing;
}

export function faceZone(faceLocation, blockLocation) {
  let ly = faceLocation.y;
  if (ly > 1.0001 || ly < -0.0001) ly -= blockLocation.y;
  return zoneFromHeight(ly);
}

// Quem viaja chega no mesmo X e Z, só mudando a altura.
export function shiftY(loc, dy) {
  return { x: loc.x, y: loc.y + dy, z: loc.z };
}

// Células (x, y, z) que uma entidade ocupa da altura dos pés até a da cabeça (2 blocos).
export function bodyCells(loc) {
  const x = Math.floor(loc.x);
  const z = Math.floor(loc.z);
  const y = Math.floor(loc.y);
  return [{ x, y, z }, { x, y: y + 1, z }];
}

// Altura (0..1) onde a mira do jogador cruza a face da frente do Painel, ou undefined se não cruza.
// Não depende do faceLocation do evento (que já chegou em referências diferentes).
export function aimHeightOnFront(head, dir, block, facing) {
  const f = FRONT[facing];
  if (!f) return undefined;
  let t;
  let across;
  if (f.x !== 0) {
    if (Math.abs(dir.x) < 1e-6) return undefined;
    const plane = block.x + (f.x > 0 ? 1 : 0);
    t = (plane - head.x) / dir.x;
    across = head.z + t * dir.z - block.z;
  } else {
    if (Math.abs(dir.z) < 1e-6) return undefined;
    const plane = block.z + (f.z > 0 ? 1 : 0);
    t = (plane - head.z) / dir.z;
    across = head.x + t * dir.x - block.x;
  }
  if (!(t > 0) || t > 8) return undefined;
  const ly = head.y + t * dir.y - block.y;
  const eps = 0.02;
  if (across < -eps || across > 1 + eps || ly < -eps || ly > 1 + eps) return undefined;
  return Math.min(1, Math.max(0, ly));
}

export function zoneFromHeight(ly) {
  if (ly >= 11 / 16) return "menu";
  if (ly >= 5.5 / 16) return "up";
  return "down";
}
