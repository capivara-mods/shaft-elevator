#!/usr/bin/env python3
"""Gera as texturas 16x16 dos blocos e os pack_icon.png (stdlib apenas)."""
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLOCKS = os.path.join(ROOT, "packs/elevador_rp/textures/blocks")
ITEMS = os.path.join(ROOT, "packs/elevador_rp/textures/items")

MAP = [
    "kkkkkkkkkkkkkkkk", "kiiiiiiiiiiiiiik", "kissssssssssssik", "kisllllllllllsik",
    "kissssssssssssik", "kiiiiiiiiiiiiiik", "kiiiiiiggiiiiiik", "kiiiiiggggiiiiik",
    "kiiiiggggggiiiik", "kiiiggggggggiiik", "kiiiiiiiiiiiiiik", "kiiirrrrrrrriiik",
    "kiiiirrrrrriiiik", "kiiiiirrrriiiiik", "kiiiiiirriiiiiik", "kkkkkkkkkkkkkkkk",
]
PCOL = {"k": "#3A3F45", "i": "#B9BFC5", "j": "#A6ACB2", "s": "#1F2A2E",
        "l": "#59D98E", "g": "#3FB45A", "r": "#D2483A"}


def rgb(h):
    return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)


def px(x, y):
    c = MAP[y][x]
    if c == "i" and (x * 7 + y * 3) % 5 == 0:
        c = "j"
    return rgb(PCOL[c])


def px_lado(x, y):
    if x in (0, 15) or y in (0, 15):
        return rgb(PCOL["k"])
    return rgb(PCOL["j"] if (x * 7 + y * 3) % 5 == 0 else PCOL["i"])


def px_piso(x, y):
    if x < 2 or x > 13 or y < 2 or y > 13:
        return rgb("#E5B523" if ((x + y) >> 1) % 2 else "#26282B")
    if (x % 4 == 1 and y % 4 == 1) or (x % 4 == 3 and y % 4 == 3):
        return rgb("#D3D8DC")
    if ((x - 1) % 4 == 1 and (y - 1) % 4 == 1) or ((x - 1) % 4 == 3 and (y - 1) % 4 == 3):
        return rgb("#7F858B")
    return rgb("#A3A9AF")


def px_piso_lado(x, y):
    if y < 2:
        return rgb("#E5B523")
    return rgb("#A3A9AF")


# Livro: c=capa, d=borda escura, p=páginas, g=seta verde, r=seta vermelha, .=transparente
BOOK = [
    "................", "..dddddddddddd..", ".dccccccccccccd.", ".dcccccggcccppd.",
    ".dccccggggccppd.", ".dcccggggggcppd.", ".dccccccccccppd.", ".dccccccccccppd.",
    ".dcccrrrrrrcppd.", ".dccccrrrrccppd.", ".dcccccrrcccppd.", ".dccccccccccppd.",
    ".dccccccccccppd.", "..dddddddddddd..", "................", "................",
]
BCOL = {"c": "#7a4a26", "d": "#4a2a14", "p": "#efe6cf", "g": "#3FB45A", "r": "#D2483A"}


def px_book(x, y):
    c = BOOK[y][x]
    return rgb(BCOL[c]) if c in BCOL else (0, 0, 0, 0)


def png(path, w, h, fn):
    raw = b"".join(b"\x00" + b"".join(bytes(fn(x, y)) for x in range(w)) for y in range(h))

    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

    data = (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9))
            + chunk(b"IEND", b""))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(data)


def main():
    png(os.path.join(BLOCKS, "elev_painel_frente.png"), 16, 16, px)
    png(os.path.join(BLOCKS, "elev_painel_lado.png"), 16, 16, px_lado)
    png(os.path.join(BLOCKS, "elev_piso_topo.png"), 16, 16, px_piso)
    png(os.path.join(BLOCKS, "elev_piso_lado.png"), 16, 16, px_piso_lado)
    png(os.path.join(ITEMS, "elev_manual.png"), 16, 16, px_book)
    for pack in ("elevador_bp", "elevador_rp"):
        png(os.path.join(ROOT, "packs", pack, "pack_icon.png"), 128, 128,
            lambda x, y: px(x // 8, y // 8))


if __name__ == "__main__":
    main()
