<div align="center">

<img src="docs/images/logo.png" width="128" alt="Logo of Shaft Elevator">

# Shaft Elevator

**A real elevator for Minecraft Bedrock: build a cabin on every floor, tap the Panel and ride with the whole group.**

[![CurseForge](https://img.shields.io/badge/CurseForge-download-F16436)](https://www.curseforge.com/minecraft-bedrock/addons/shaft-elevator)
[![Minecraft Bedrock](https://img.shields.io/badge/Minecraft%20Bedrock-26.50%2B-3C8527)](#requirements)
[![Languages](https://img.shields.io/badge/Languages-EN%20|%20PT--BR-E0A800)](#in-game-guide)
[![License](https://img.shields.io/badge/License-All%20rights%20reserved-lightgrey)](LICENSE)

**English** · [Português](README.pt-BR.md)

<img src="docs/images/cover.webp" alt="Shaft Elevator cover: a cabin with a yellow and black floor and the Panel on the wall" width="100%">

</div>

## Download

**[Get it on CurseForge](https://www.curseforge.com/minecraft-bedrock/addons/shaft-elevator)**, open the `.mcaddon` file and Minecraft imports both packs. Then turn on the behavior pack and the resource pack in your world settings.

### Requirements

- Minecraft Bedrock 26.50 or newer.
- No cheats, commands or experimental toggles.
- Works in single-player worlds and on dedicated servers.

## What it does

- **Any distance, any number of floors.** Stack cabins in the same column: a mine at Y -40, a base at Y 64 and a sky lab at Y 180 are one elevator.
- **Any shape.** A cabin floor has 1 to 64 Elevator Floor blocks, a Panel on the wall and 3 blocks of free height.
- **Up, down or straight to a floor.** Arrows for the next floor, and a menu to pick any floor or give it a name.
- **Brings everyone.** Up to 12 at once: players, mounts, pets, animals, boats, minecarts and dropped items.
- **Safe.** It checks the destination first, so nobody lands inside a block or in lava.
- **Redstone.** The Panel gives a signal for 3 seconds on arrival.
- **Light on servers.** Nothing runs while nobody is using it.

<table>
  <tr>
    <td width="50%"><img src="docs/images/build.webp" alt="How to build a cabin"></td>
    <td width="50%"><img src="docs/images/panel.webp" alt="The Elevator Panel with its arrows and display"></td>
  </tr>
  <tr>
    <td align="center"><sub>Build a cabin</sub></td>
    <td align="center"><sub>The Panel</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/floor-menu.webp" alt="The floor menu"></td>
    <td width="50%"><img src="docs/images/many-floors.webp" alt="Several cabins in one column"></td>
  </tr>
  <tr>
    <td align="center"><sub>Pick a floor or name it</sub></td>
    <td align="center"><sub>As many floors as you want</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/everyone.webp" alt="Players and animals riding together"></td>
    <td width="50%"><img src="docs/images/redstone.webp" alt="The Panel powering redstone on arrival"></td>
  </tr>
  <tr>
    <td align="center"><sub>Up to 12 at once</sub></td>
    <td align="center"><sub>Redstone on arrival</sub></td>
  </tr>
</table>

## Recipes

<img src="docs/images/recipes.webp" alt="Crafting table recipes for the Panel and the Floor" width="100%">

- **Elevator Panel** (×2): 6 iron ingots, 2 redstone and 1 ender pearl.
- **Elevator Floor** (×6): 2 stone pressure plates, 1 coal and 3 iron ingots.

## In-game guide

<img src="docs/images/guide.webp" alt="The guide book open, with tabs on the left and a page with pictures" width="100%">

Every player gets a guide book on the first join, in English or Brazilian Portuguese, following the language of the game. Lost it? Craft another one: a book + an Elevator Floor, or `/elev:manual`.

## Development

You need Node 22 or newer. The scripts that draw textures use Python 3 with Pillow.

```sh
npm test                  # no dependencies to install
bash tools/build.sh       # tests, then packs into dist/
```

The build makes `dist/shaft-elevator-<version>.mcaddon`, to import in Minecraft, and `dist/shaft-elevator-server.tgz`, with the two folders for a dedicated server.

### Redrawing the assets

```sh
python3 tools/make_textures.py   # block, item and pack textures
python3 tools/make_sounds.py     # sounds; needs oggenc (vorbis-tools)
```

### How it is made

- **Behavior pack** (`packs/elevador_bp`): the two blocks and the trip, with the Script API. The rules (cabin shape, who rides, safe landing) are plain functions in `scripts/lib`, covered by the tests.
- **Resource pack** (`packs/elevador_rp`): textures, sounds, texts and the guide.
- The guide window (`ui/server_form.json`) is shared by our four add-ons, so they open the right guide when installed together. Change it in all four or in none.
- Code comments are in Portuguese. Every text the player sees comes from the `.lang` files, in both languages.

## License

© 2026 Adriano Rodrigues. [All rights reserved](LICENSE): do not re-upload, or reuse the code, art or sounds, without written permission.

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
