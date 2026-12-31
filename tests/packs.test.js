import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACKS = path.join(ROOT, "packs");

function walk(dir, ext) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, ext));
    else if (p.endsWith(ext)) out.push(p);
  }
  return out;
}
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const bp = () => readJson(path.join(PACKS, "elevador_bp/manifest.json"));
const rp = () => readJson(path.join(PACKS, "elevador_rp/manifest.json"));

test("todo JSON dos packs é válido", () => {
  const files = walk(PACKS, ".json");
  assert.ok(files.length >= 2);
  for (const f of files) assert.doesNotThrow(() => JSON.parse(fs.readFileSync(f, "utf8")), f);
});

test("uuids únicos", () => {
  const ids = [bp(), rp()].flatMap((m) => [m.header.uuid, ...m.modules.map((x) => x.uuid)]);
  assert.equal(ids.length, 5);
  assert.equal(new Set(ids).size, 5);
});

test("BP depende do RP na versão certa", () => {
  const b = bp();
  const r = rp();
  assert.ok(
    b.dependencies.some(
      (d) => d.uuid === r.header.uuid && JSON.stringify(d.version) === JSON.stringify(r.header.version),
    ),
  );
  assert.ok(b.dependencies.some((d) => d.module_name === "@minecraft/server" && d.version === "2.11.0"));
  assert.ok(b.dependencies.some((d) => d.module_name === "@minecraft/server-ui" && d.version === "2.0.0"));
});

test("módulo de script aponta para scripts/main.js", () => {
  const mod = bp().modules.find((m) => m.type === "script");
  assert.ok(mod);
  assert.equal(mod.entry, "scripts/main.js");
  assert.ok(fs.existsSync(path.join(PACKS, "elevador_bp", mod.entry)));
});

test("sem APIs proibidas", () => {
  const files = walk(path.join(PACKS, "elevador_bp/scripts"), ".js");
  assert.ok(files.length > 0);
  for (const f of files) {
    const src = fs.readFileSync(f, "utf8");
    assert.ok(!src.includes("runInterval"), f);
    assert.ok(!src.includes("watchdogTerminate"), f);
    assert.ok(!/while\s*\(\s*true\s*\)/.test(src), f);
  }
});

// ---- Task 5: blocos, receitas, texturas ----
const BP = path.join(PACKS, "elevador_bp");
const RP = path.join(PACKS, "elevador_rp");
const blockFile = (n) => readJson(path.join(BP, "blocks", `${n}.json`));

function usedTextureKeys() {
  const keys = new Set();
  for (const n of ["painel", "piso"]) {
    const mi = blockFile(n)["minecraft:block"].components["minecraft:material_instances"];
    for (const v of Object.values(mi)) if (v && v.texture) keys.add(v.texture);
  }
  return keys;
}

test("toda textura usada em material_instances existe em terrain_texture.json e o PNG existe", () => {
  const tt = readJson(path.join(RP, "textures/terrain_texture.json"));
  assert.equal(tt.resource_pack_name, "elevador");
  assert.equal(tt.texture_name, "atlas.terrain");
  const keys = usedTextureKeys();
  for (const k of ["elev_painel_frente", "elev_painel_lado", "elev_piso_topo", "elev_piso_lado"]) {
    assert.ok(keys.has(k), `chave ${k} não usada`);
  }
  for (const k of keys) {
    const entry = tt.texture_data[k];
    assert.ok(entry, `terrain_texture.json sem ${k}`);
    assert.ok(fs.existsSync(path.join(RP, `${entry.textures}.png`)), `PNG ausente: ${entry.textures}`);
  }
});

test("PNGs de bloco são 16×16", () => {
  const dir = path.join(RP, "textures/blocks");
  const files = walk(dir, ".png");
  assert.ok(files.length >= 4);
  for (const f of files) {
    const b = fs.readFileSync(f);
    assert.equal(b.subarray(1, 4).toString("latin1"), "PNG");
    assert.equal(b.readUInt32BE(16), 16, f);
    assert.equal(b.readUInt32BE(20), 16, f);
  }
});

test("receitas", () => {
  const p = readJson(path.join(BP, "recipes/painel.json"))["minecraft:recipe_shaped"];
  assert.deepEqual(p.tags, ["crafting_table"]);
  assert.equal(p.description.identifier, "elev:painel");
  assert.deepEqual(p.pattern, ["FRF", "FPF", "FRF"]);
  assert.deepEqual(p.key, {
    F: { item: "minecraft:iron_ingot" },
    R: { item: "minecraft:redstone" },
    P: { item: "minecraft:ender_pearl" },
  });
  assert.equal(p.result.item, "elev:painel");
  assert.equal(p.result.count, 2, "um par de Painéis por receita");
  assert.ok(JSON.stringify(p.unlock).includes("minecraft:ender_pearl"));

  const s = readJson(path.join(BP, "recipes/piso.json"))["minecraft:recipe_shaped"];
  assert.deepEqual(s.tags, ["crafting_table"]);
  assert.equal(s.description.identifier, "elev:piso");
  assert.deepEqual(s.pattern, ["PCP", "FFF"]);
  assert.deepEqual(s.key, {
    P: { item: "minecraft:stone_pressure_plate" },
    C: { item: "minecraft:coal" },
    F: { item: "minecraft:iron_ingot" },
  });
  assert.equal(s.result.item, "elev:piso");
  assert.equal(s.result.count, 6);
  assert.ok(JSON.stringify(s.unlock).includes("minecraft:iron_ingot"));
});

test("o Painel declara o componente elev:painel e o trait de direção cardinal", () => {
  const b = blockFile("painel")["minecraft:block"];
  assert.ok("elev:painel" in b.components);
  const t = b.description.traits["minecraft:placement_direction"];
  assert.deepEqual(t.enabled_states, ["minecraft:cardinal_direction"]);
  assert.equal(b.description.identifier, "elev:painel");
  assert.equal(b.permutations.length, 5);
});

test("o Painel dá sinal de redstone só com elev:sinal ligado", () => {
  const f = blockFile("painel");
  assert.ok(f.format_version >= "1.21.120", "redstone_producer sem experimento pede 1.21.120+");
  const b = f["minecraft:block"];
  assert.deepEqual(b.description.states["elev:sinal"], [false, true]);
  assert.equal(b.components["minecraft:redstone_producer"].power, 0);
  const on = b.permutations.find((p) => p.condition === "q.block_state('elev:sinal')");
  assert.ok(on);
  assert.equal(on.components["minecraft:redstone_producer"].power, 15);
  assert.equal(blockFile("piso")["minecraft:block"].description.identifier, "elev:piso");
});

// ---- Task 6: sons ----
test("sound_definitions.json define elev.motor e elev.ding", () => {
  const sd = readJson(path.join(RP, "sounds/sound_definitions.json"));
  assert.equal(sd.format_version, "1.20.20");
  for (const k of ["motor", "ding"]) {
    const d = sd.sound_definitions[`elev.${k}`];
    assert.ok(d, `falta elev.${k}`);
    assert.equal(d.category, "block");
    assert.deepEqual(d.sounds.map((s) => s.name), [`sounds/elev/${k}`]);
  }
});

test("oggs de som existem, começam com OggS e são mono", () => {
  for (const k of ["motor", "ding"]) {
    const b = fs.readFileSync(path.join(RP, `sounds/elev/${k}.ogg`));
    assert.equal(b.subarray(0, 4).toString("latin1"), "OggS", k);
    const i = b.subarray(0, 100).indexOf(Buffer.from("\x01vorbis", "latin1"));
    assert.ok(i >= 0, `${k}: sem cabeçalho vorbis`);
    assert.equal(b[i + 11], 1, `${k}: não é mono`);
  }
});

// ---- Guia (o item continua elev:manual para o manual que já está com o jogador virar o guia) ----
test("item elev:manual", () => {
  const it = readJson(path.join(BP, "items/manual.json"));
  assert.equal(it.format_version, "1.21.90");
  const d = it["minecraft:item"];
  assert.equal(d.description.identifier, "elev:manual");
  assert.equal(d.description.menu_category.category, "items");
  const c = d.components;
  assert.ok("elev:manual" in c);
  assert.equal(c["minecraft:icon"], "elev_manual");
  assert.equal(c["minecraft:max_stack_size"], 1);
  assert.equal(c["minecraft:display_name"].value, "elev.guia.item");
  assert.ok(c["minecraft:use_modifiers"]);
});

test("textura do item manual registrada e PNG 16x16", () => {
  const it = readJson(path.join(RP, "textures/item_texture.json"));
  assert.equal(it.resource_pack_name, "elevador");
  assert.equal(it.texture_name, "atlas.items");
  const e = it.texture_data.elev_manual;
  assert.ok(e);
  const b = fs.readFileSync(path.join(RP, `${e.textures}.png`));
  assert.equal(b.readUInt32BE(16), 16);
  assert.equal(b.readUInt32BE(20), 16);
});

test("versão do RP é 1.3.1 e o BP aponta para ela", () => {
  assert.deepEqual(rp().header.version, [1, 3, 1]);
  assert.deepEqual(rp().modules[0].version, [1, 3, 1]);
  assert.deepEqual(bp().dependencies.find((d) => d.uuid === rp().header.uuid).version, [1, 3, 1]);
  assert.deepEqual(bp().header.version, [1, 3, 1]);
});
