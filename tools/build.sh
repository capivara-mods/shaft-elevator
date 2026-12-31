#!/usr/bin/env bash
# Gera dist/shaft-elevator-<versão>.mcaddon (CurseForge e importar no Bedrock)
# e dist/shaft-elevator-server.tgz (pastas elevador_bp/elevador_rp para o servidor).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

npm test >/dev/null
VER=$(python3 -c "import json;print('.'.join(map(str,json.load(open('packs/elevador_bp/manifest.json'))['header']['version'])))")

rm -rf dist
mkdir -p "dist/mcaddon/Shaft Elevator BP" "dist/mcaddon/Shaft Elevator RP" dist/server
cp -R packs/elevador_bp/. "dist/mcaddon/Shaft Elevator BP/"
cp -R packs/elevador_rp/. "dist/mcaddon/Shaft Elevator RP/"
cp -R packs/elevador_bp packs/elevador_rp dist/server/
find dist -name '._*' -delete
find dist -name '.DS_Store' -delete

(
  cd dist/mcaddon
  COPYFILE_DISABLE=1 zip -X -r "../shaft-elevator-$VER.mcaddon" "Shaft Elevator BP" "Shaft Elevator RP" >/dev/null
)
(
  cd dist/server
  COPYFILE_DISABLE=1 tar --no-xattrs -czf ../shaft-elevator-server.tgz elevador_bp elevador_rp
)
rm -rf dist/mcaddon dist/server

echo "Pacotes em dist/:"
ls -1 dist/
