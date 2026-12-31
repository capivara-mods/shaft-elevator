import { NAME_MAX, MSG } from "./config.js";

export function sanitizeName(raw) {
  if (typeof raw !== "string") return undefined;
  const s = Array.from(raw.replace(/§.?/gs, "").replace(/\s+/g, " ").trim()).slice(0, NAME_MAX).join("").trim();
  return s === "" ? undefined : s;
}

export const nameKey = (dimId, loc) => `elev:nome:${dimId}:${loc.x},${loc.y},${loc.z}`;

export function floorLabel(name, y) {
  return name ? { text: name } : { translate: MSG.ANDAR_Y, with: [String(y)] };
}
