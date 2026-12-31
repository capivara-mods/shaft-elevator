import { PASS_TAG } from "./config.js";
import { covers } from "./cabin.js";

// Correspondência exata (evita "air" casar com "stairs", etc.).
const EXACT = new Set([
  "minecraft:air", "minecraft:cave_air", "minecraft:void_air",
  "minecraft:water", "minecraft:flowing_water",
  // Flores vanilla (lista exata: "flower" por substring casaria flower_pot, flowering_azalea...).
  ...["red_flower", "yellow_flower", "poppy", "dandelion", "blue_orchid", "allium", "azure_bluet",
    "red_tulip", "orange_tulip", "white_tulip", "pink_tulip", "oxeye_daisy", "cornflower",
    "lily_of_the_valley", "wither_rose", "torchflower", "pink_petals", "sunflower", "lilac",
    "rose_bush", "peony"].map(n => "minecraft:" + n),
  // Enfeites que não são sólidos.
  ...["chain", "iron_chain", "flower_pot", "frame", "glow_frame", "redstone_wire", "tripwire",
    "standing_banner", "wall_banner", "end_rod", "lightning_rod"].map(n => "minecraft:" + n),
]);
// Correspondência por substring no nome do bloco (sem namespace).
const PATTERNS = [
  "torch", "sign", "carpet", "snow_layer", "short_grass", "tall_grass", "fern",
  "button", "lever", "rail", "ladder", "vine",
];
// Pelo fim do nome: lanternas (menos as de bloco inteiro), correntes de cobre, placas de pressão,
// alçapões, velas, cabeças.
const SUFFIXES = ["lantern", "_chain", "pressure_plate", "trapdoor", "candle", "_skull", "_head"];
const SOLID_EXCEPTIONS = new Set(["sea_lantern", "jack_o_lantern", "chain_command_block"]);

// tags: as tags do bloco (só precisa para blocos de addon). Addon pode marcar um bloco com PASS_TAG.
export function isPassable(typeId, tags) {
  if (typeof typeId !== "string") return false;
  if (typeId.includes("lava")) return false;
  if (EXACT.has(typeId)) return true;
  if (Array.isArray(tags) && tags.includes(PASS_TAG)) return true;
  // Padrões por nome só valem para blocos vanilla; outros namespaces só passam com a tag.
  if (!typeId.startsWith("minecraft:")) return false;
  const name = typeId.slice("minecraft:".length);
  if (SOLID_EXCEPTIONS.has(name)) return false;
  return PATTERNS.some(p => name.includes(p)) || SUFFIXES.some(s => name.endsWith(s));
}

// Ordem de prioridade das mensagens: andar sumiu, piso menor/grande, lava, bloqueado.
// cabinTypes: tudo na cabine de destino em cima do piso de origem (para achar lava);
// bodyOk: cada célula onde alguém vai chegar está livre.
export function checkDestination({ dest, origin, hasPanel, cabinTypes, bodyOk }) {
  if (!dest || !hasPanel) return { ok: false, reason: "sumiu" };
  if (dest.tooBig || !covers(dest, origin)) return { ok: false, reason: "piso_destino" };
  if (cabinTypes.some(t => typeof t === "string" && t.includes("lava"))) return { ok: false, reason: "lava" };
  if (bodyOk.some(ok => !ok)) return { ok: false, reason: "bloqueado" };
  return { ok: true };
}
