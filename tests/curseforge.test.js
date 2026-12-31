import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BP = path.join(ROOT, "packs/elevador_bp");
const RP = path.join(ROOT, "packs/elevador_rp");
const json = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const lang = (p) => Object.fromEntries(fs.readFileSync(p, "utf8").split(/\r?\n/)
  .filter((l) => l.includes("=") && !l.startsWith("#"))
  .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));

const VERSAO = [1, 3, 1];

test("Shaft Elevator 1.3.1: mesmos UUIDs do servidor, nome por idioma, direitos reservados", () => {
  const bp = json(path.join(BP, "manifest.json")), rp = json(path.join(RP, "manifest.json"));
  assert.equal(bp.header.uuid, "1ab6b5f7-52d9-4e3e-bf1a-d7b70d924da4", "uuid do BP publicado");
  assert.equal(rp.header.uuid, "24675780-b5a4-4212-996a-cab50ac6cf39", "uuid do RP publicado");
  for (const m of [bp, rp]) {
    assert.deepEqual(m.header.version, VERSAO);
    assert.equal(m.header.name, "pack.name");
    assert.equal(m.header.description, "pack.description");
    assert.deepEqual(m.metadata.authors, ["Adriano Rodrigues"]);
    assert.equal(m.metadata.license, "All Rights Reserved");
  }
  assert.deepEqual(bp.dependencies.find((d) => d.uuid === rp.header.uuid).version, VERSAO, "BP puxa o RP junto");
});

test("os dois packs têm textos pt_BR e en_US com o nome do pack", () => {
  for (const pack of [BP, RP]) {
    assert.deepEqual(json(path.join(pack, "texts/languages.json")), ["pt_BR", "en_US"], pack);
    const pt = lang(path.join(pack, "texts/pt_BR.lang")), en = lang(path.join(pack, "texts/en_US.lang"));
    assert.deepEqual(Object.keys(en).sort(), Object.keys(pt).sort(), pack);
    assert.equal(en["pack.name"], "Shaft Elevator");
    assert.equal(pt["pack.name"], "Elevador de Poço");
    assert.ok(en["pack.description"] && pt["pack.description"], pack);
  }
});

test("o inglês não ficou com texto em português", () => {
  for (const pack of [BP, RP]) {
    for (const [k, v] of Object.entries(lang(path.join(pack, "texts/en_US.lang")))) {
      assert.ok(!/[ãõçáéíóúâêô]/i.test(v), `${k}=${v}`);
    }
  }
});

test("LICENSE (todos os direitos reservados) na raiz e dentro dos dois packs", () => {
  const raiz = fs.readFileSync(path.join(ROOT, "LICENSE"), "utf8");
  assert.match(raiz, /^Shaft Elevator — Minecraft Bedrock add-on$/m);
  assert.match(raiz, /Copyright \(c\) 2026 Adriano Rodrigues\. All rights reserved\./);
  assert.match(raiz, /Todos os direitos reservados/);
  for (const pack of [BP, RP]) assert.equal(fs.readFileSync(path.join(pack, "LICENSE.txt"), "utf8"), raiz, pack);
});

test("descrição do comando /elev:manual em inglês e português (não há garantia de que o jogo traduza uma chave ali)", () => {
  const src = fs.readFileSync(path.join(BP, "scripts/main.js"), "utf8");
  assert.match(src, /description: "Get the Elevator Guide \/ Recebe o Guia do Elevador"/);
});
