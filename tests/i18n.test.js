import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MSG } from "../packs/elevador_bp/scripts/lib/config.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEXTS = path.join(ROOT, "packs/elevador_rp/texts");

function parseLang(file) {
  const map = new Map();
  for (const line of fs.readFileSync(path.join(TEXTS, file), "utf8").split(/\r?\n/)) {
    if (!line.trim() || line.startsWith("##")) continue;
    const i = line.indexOf("=");
    map.set(line.slice(0, i), line.slice(i + 1));
  }
  return map;
}
const pt = parseLang("pt_BR.lang");
const en = parseLang("en_US.lang");
const keys = [
  ...Object.values(MSG), "tile.elev:painel.name", "tile.elev:piso.name",
  ...["item", "titulo", "recebido", "aviso", "fechar"].map((b) => `elev.guia.${b}`),
];
const count = (s) => (s.match(/%s/g) ?? []).length;

test("toda chave de MSG existe nas duas línguas", () => {
  for (const k of keys) {
    assert.ok(pt.has(k), `pt_BR sem ${k}`);
    assert.ok(en.has(k), `en_US sem ${k}`);
  }
});

test("pt_BR e en_US têm o mesmo conjunto de chaves", () => {
  assert.deepEqual([...pt.keys()].sort(), [...en.keys()].sort());
});

test("o número de %s é igual nas duas línguas", () => {
  for (const k of pt.keys()) assert.equal(count(pt.get(k)), count(en.get(k)), k);
});

test("languages.json é exatamente [pt_BR, en_US]", () => {
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(TEXTS, "languages.json"), "utf8")), ["pt_BR", "en_US"]);
});
