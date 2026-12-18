#!/usr/bin/env python3
"""Оригинальные круглые PNG-иконки предметов (128px) в public/items/<id>.png.

Не использует официальные ресурсы. Силуэт читается на ~40px:
тёмная металлическая рамка, объём, цвет по kind.
"""
from __future__ import annotations

import math
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "items")
S = 512
C = S // 2

PAL = {
    "Урон": dict(a=(92, 22, 16), b=(168, 48, 22), rim=(255, 168, 72), g=(255, 232, 204), ac=(255, 96, 48)),
    "Магия": dict(a=(26, 12, 64), b=(86, 42, 168), rim=(188, 168, 255), g=(236, 228, 255), ac=(120, 196, 255)),
    "Защита": dict(a=(10, 42, 26), b=(28, 104, 58), rim=(214, 176, 72), g=(236, 220, 156), ac=(130, 214, 140)),
    "Сапоги": dict(a=(6, 36, 48), b=(14, 112, 122), rim=(130, 236, 224), g=(214, 255, 248), ac=(72, 210, 200)),
    "Роум": dict(a=(64, 36, 6), b=(156, 108, 16), rim=(255, 210, 80), g=(255, 236, 176), ac=(255, 176, 40)),
    "Поддержка": dict(a=(58, 26, 8), b=(148, 78, 22), rim=(255, 190, 100), g=(255, 228, 186), ac=(255, 150, 64)),
}


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def disc(img, cx, cy, r, inner, outer):
    overlay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = overlay.load()
    x0, x1 = max(0, int(cx - r) - 1), min(S, int(cx + r) + 2)
    y0, y1 = max(0, int(cy - r) - 1), min(S, int(cy + r) + 2)
    for y in range(y0, y1):
        dy = y - cy
        for x in range(x0, x1):
            d = math.hypot(x - cx, dy)
            if d <= r:
                t = (d / r) ** 0.9
                # light from upper-left
                lit = max(0.0, min(1.0, 0.55 + 0.55 * ((cx - x) + (cy - y) * 0.7) / (r * 1.6)))
                c = lerp(inner, outer, t)
                c = lerp(c, (255, 255, 255), lit * 0.18 * (1 - t))
                px[x, y] = (*c, 255)
    img.alpha_composite(overlay)


def ring(img, r, w, color, alpha=255):
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([C - r, C - r, C + r, C + r], outline=(*color, alpha), width=w)
    img.alpha_composite(layer)


def base(pal):
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([8, 8, S - 8, S - 8], fill=(12, 10, 8, 255))
    disc(img, C, C + 6, 236, pal["b"], pal["a"])
    ring(img, 242, 18, (28, 22, 16), 255)
    ring(img, 228, 10, pal["rim"], 230)
    ring(img, 214, 4, (255, 255, 255), 70)
    shine = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shine)
    sd.pieslice([36, 18, 476, 300], 200, 340, fill=(255, 255, 255, 42))
    img.alpha_composite(shine)
    # bottom shade
    shade = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    sd.pieslice([28, 180, 484, 500], 20, 160, fill=(0, 0, 0, 70))
    img.alpha_composite(shade)
    return img


def glyph_layer(draw_fn, pal):
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    draw_fn(d, pal)
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    # black silhouette offset
    alpha = layer.split()[-1]
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sh.paste((0, 0, 0, 160), mask=alpha)
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    canvas.alpha_composite(sh, (0, 10))
    canvas.alpha_composite(layer)
    return canvas


def paste_glyph(img, g):
    img.alpha_composite(g)
    return img


# ---------- primitives ----------
def rr(d, box, r, fill):
    d.rounded_rectangle(box, radius=r, fill=fill)


def boot(d, pal, *, tall=True, wing=False, star=False, plate=False, spikes=False, rune=False):
    g, ac, dark = pal["g"], pal["rim"], pal["a"]
    top = 168 if tall else 250
    rr(d, [168, 340, 400, 410], 24, g)
    rr(d, [188, top, 318, 360], 26, g)
    d.polygon([(310, 310), (420, 330), (400, 395), (310, 370)], fill=g)
    rr(d, [180, top - 6, 326, top + 34], 10, dark)
    rr(d, [196, top + 6, 310, top + 26], 6, ac)
    if plate:
        rr(d, [200, top + 48, 306, top + 140], 12, dark)
        d.ellipse([228, top + 70, 278, top + 120], outline=ac, width=8)
    if spikes:
        d.polygon([(196, top), (214, top - 48), (236, top)], fill=ac)
        d.polygon([(250, top), (274, top - 58), (298, top)], fill=ac)
        d.polygon([(304, top), (324, top - 40), (340, top)], fill=ac)
    if wing:
        d.polygon([(180, 240), (60, 160), (96, 250), (70, 330), (180, 300)], fill=ac)
        d.polygon([(180, 250), (100, 210), (120, 270), (100, 310), (180, 290)], fill=g)
    if star:
        star_at(d, 256, 168, 52, ac)
    if rune:
        d.ellipse([196, 220, 310, 334], outline=ac, width=12)
        d.line([(256, 236), (256, 318)], fill=ac, width=8)
        d.line([(214, 276), (298, 276)], fill=ac, width=8)


def star_at(d, x, y, r, fill):
    pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rad = r if i % 2 == 0 else r * 0.42
        pts.append((x + rad * math.cos(ang), y + rad * math.sin(ang)))
    d.polygon(pts, fill=fill)


def shield(d, pal, mark="boss"):
    g, ac = pal["g"], pal["ac"]
    d.polygon([(256, 90), (400, 150), (380, 280), (256, 420), (132, 280), (112, 150)], fill=g)
    d.polygon([(256, 130), (360, 176), (346, 276), (256, 380), (166, 276), (152, 176)], fill=ac)
    if mark == "boss":
        d.ellipse([220, 210, 292, 282], fill=g)
    elif mark == "chev":
        d.polygon([(256, 180), (330, 250), (300, 250), (256, 210), (212, 250), (182, 250)], fill=g)


def cuirass(d, pal, style="cross"):
    g, ac, dark = pal["g"], pal["rim"], pal["a"]
    if style == "block":
        rr(d, [130, 140, 382, 400], 28, g)
        rr(d, [168, 180, 344, 360], 16, dark)
        for x, y in ((196, 210), (316, 210), (196, 320), (316, 320)):
            d.ellipse([x - 16, y - 16, x + 16, y + 16], fill=ac)
        return
    d.polygon([(120, 170), (200, 120), (312, 120), (392, 170), (360, 220), (340, 400), (172, 400), (152, 220)], fill=g)
    d.polygon([(210, 175), (302, 175), (286, 350), (226, 350)], fill=dark)
    if style == "cross":
        rr(d, [240, 200, 272, 330], 6, ac)
        rr(d, [210, 230, 302, 258], 6, ac)
    elif style == "moon":
        d.ellipse([190, 200, 330, 340], fill=ac)
        d.ellipse([220, 210, 340, 330], fill=dark)


def helm(d, pal, horns=False):
    g, ac = pal["g"], pal["ac"]
    d.pieslice([160, 120, 352, 360], 180, 360, fill=g)
    rr(d, [150, 250, 362, 320], 16, g)
    rr(d, [210, 175, 302, 300], 8, ac)
    if horns:
        d.polygon([(160, 180), (70, 80), (120, 90), (190, 200)], fill=g)
        d.polygon([(352, 180), (442, 80), (392, 90), (322, 200)], fill=g)


def axe(d, pal, double=True, jagged=False, drip=False):
    g, ac = pal["g"], pal["ac"]
    rr(d, [236, 120, 276, 410], 12, g)
    if jagged:
        d.polygon([(276, 140), (400, 150), (340, 190), (410, 230), (330, 250), (276, 230)], fill=ac)
    else:
        d.polygon([(276, 140), (400, 175), (360, 230), (276, 250)], fill=ac)
    if double:
        d.polygon([(236, 140), (112, 175), (152, 230), (236, 250)], fill=ac)
    if drip:
        d.polygon([(360, 220), (348, 280), (372, 250)], fill=pal["ac"])


def sword(d, pal, angle=0, wide=False):
    g = pal["g"]
    layer_pts = []
    # draw unrotated then we handle angle via polygon math
    blade_w = 28 if not wide else 40
    # vertical sword centered
    pts_blade = [(256 - blade_w, 250), (256, 90), (256 + blade_w, 250)]
    pts_guard = [(160, 250), (352, 250), (340, 280), (172, 280)]
    grip = [(236, 280), (276, 280), (268, 390), (244, 390)]
    pom = [(228, 388), (284, 388), (270, 420), (242, 420)]

    def rot(pts):
        a = math.radians(angle)
        out = []
        for x, y in pts:
            dx, dy = x - 256, y - 256
            out.append((256 + dx * math.cos(a) - dy * math.sin(a), 256 + dx * math.sin(a) + dy * math.cos(a)))
        return out

    d.polygon(rot(pts_blade), fill=g)
    d.polygon(rot(pts_guard), fill=pal["ac"])
    d.polygon(rot(grip), fill=g)
    d.polygon(rot(pom), fill=pal["ac"])


def crossed(d, pal):
    sword(d, pal, angle=-28, wide=False)
    # second blade as thinner polygon
    g = pal["g"]
    a = math.radians(28)
    def rot(pts):
        out = []
        for x, y in pts:
            dx, dy = x - 256, y - 256
            out.append((256 + dx * math.cos(a) - dy * math.sin(a), 256 + dx * math.sin(a) + dy * math.cos(a)))
        return out
    d.polygon(rot([(244, 250), (256, 100), (268, 250)]), fill=g)


def claws(d, pal, n=3):
    g = pal["g"]
    for i in range(n):
        x = 150 + i * 80
        d.polygon([(x, 360), (x + 24, 140 - i * 10), (x + 58, 360)], fill=g)
        d.ellipse([x + 4, 120 - i * 10, x + 46, 170 - i * 10], fill=pal["ac"])


def halo_egg(d, pal):
    g, ac = pal["g"], pal["rim"]
    d.ellipse([150, 70, 362, 180], outline=ac, width=16)
    d.ellipse([176, 175, 336, 400], fill=g)
    d.polygon([(176, 260), (70, 200), (100, 300), (176, 300)], fill=ac)
    d.polygon([(336, 260), (442, 200), (412, 300), (336, 300)], fill=ac)
    d.ellipse([220, 230, 292, 310], outline=ac, width=8)


def scythe2(d, pal):
    g, ac = pal["g"], pal["ac"]
    rr(d, [300, 160, 334, 420], 10, g)
    d.arc([70, 60, 360, 300], 200, 20, fill=ac, width=36)
    d.polygon([(150, 120), (210, 100), (190, 160)], fill=ac)


def halberd(d, pal):
    g, ac = pal["g"], pal["ac"]
    rr(d, [240, 150, 272, 430], 8, g)
    d.polygon([(256, 70), (330, 180), (256, 160), (182, 180)], fill=ac)
    d.polygon([(272, 190), (380, 230), (272, 250)], fill=g)


def bolt(d, pal):
    g, ac = pal["g"], pal["rim"]
    d.polygon([(300, 60), (180, 250), (250, 250), (190, 450), (380, 210), (290, 210), (360, 60)], fill=g)
    d.polygon([(280, 120), (210, 240), (250, 240), (220, 360), (320, 220), (270, 220)], fill=ac)


def katana(d, pal):
    g, ac = pal["g"], pal["ac"]
    d.polygon([(180, 360), (300, 100), (332, 112), (220, 380)], fill=g)
    d.polygon([(168, 360), (230, 372), (210, 410), (150, 390)], fill=ac)


def wind(d, pal, leaf=False):
    g, ac = pal["g"], pal["ac"]
    d.arc([80, 120, 420, 230], 200, 20, fill=g, width=22)
    d.arc([100, 210, 430, 320], 200, 10, fill=ac, width=22)
    d.arc([120, 300, 400, 400], 190, 10, fill=g, width=18)
    if leaf:
        d.polygon([(250, 150), (310, 210), (250, 250), (210, 200)], fill=ac)


def flame(d, pal):
    g, ac = pal["g"], pal["ac"]
    d.polygon([(256, 70), (340, 200), (310, 200), (360, 310), (256, 430), (152, 310), (200, 200), (172, 200)], fill=g)
    d.polygon([(256, 180), (300, 280), (256, 360), (212, 280)], fill=ac)


def maw(d, pal):
    g, ac = pal["g"], pal["ac"]
    d.ellipse([110, 150, 402, 390], fill=g)
    d.polygon([(140, 250), (180, 200), (220, 250), (256, 190), (292, 250), (332, 200), (372, 250),
               (340, 310), (292, 280), (256, 330), (220, 280), (172, 310)], fill=ac)


def belt(d, pal):
    g, ac = pal["g"], pal["ac"]
    rr(d, [70, 200, 442, 310], 40, g)
    rr(d, [200, 175, 312, 340], 18, ac)
    # bolt
    d.polygon([(270, 190), (230, 260), (258, 260), (236, 325), (300, 240), (268, 240)], fill=g)


def crystal(d, pal, tall=True):
    g, ac = pal["g"], pal["ac"]
    if tall:
        d.polygon([(256, 70), (360, 200), (300, 430), (212, 430), (152, 200)], fill=g)
        d.polygon([(256, 70), (300, 200), (256, 430), (230, 200)], fill=ac)
    else:
        d.polygon([(256, 120), (360, 250), (256, 400), (152, 250)], fill=g)
        d.polygon([(256, 120), (300, 250), (256, 400)], fill=ac)


def wand(d, pal, tip="orb"):
    g, ac = pal["g"], pal["ac"]
    d.polygon([(230, 420), (270, 400), (330, 140), (290, 150)], fill=g)
    if tip == "orb":
        d.ellipse([250, 70, 360, 180], fill=ac)
        d.ellipse([280, 100, 330, 150], fill=g)
    elif tip == "flame":
        d.polygon([(300, 60), (350, 140), (300, 130), (270, 170), (250, 110)], fill=ac)
    elif tip == "ice":
        star_at(d, 310, 120, 58, ac)
    elif tip == "cap":
        d.polygon([(270, 160), (340, 160), (305, 70)], fill=ac)


def clock(d, pal):
    g, ac = pal["g"], pal["ac"]
    d.ellipse([100, 100, 412, 412], outline=g, width=28)
    d.ellipse([150, 150, 362, 362], fill=ac)
    d.line([(256, 256), (256, 170)], fill=g, width=16)
    d.line([(256, 256), (330, 290)], fill=g, width=14)
    d.ellipse([236, 236, 276, 276], fill=g)


def eye(d, pal):
    g, ac = pal["g"], pal["ac"]
    d.polygon([(60, 256), (160, 160), (352, 160), (452, 256), (352, 352), (160, 352)], fill=g)
    d.ellipse([180, 180, 332, 332], fill=ac)
    d.ellipse([220, 220, 292, 292], fill=g)


def wings(d, pal, bat=False):
    g, ac = pal["g"], pal["ac"]
    if bat:
        d.polygon([(256, 300), (80, 140), (140, 180), (100, 250), (170, 230), (200, 320)], fill=g)
        d.polygon([(256, 300), (432, 140), (372, 180), (412, 250), (342, 230), (312, 320)], fill=ac)
    else:
        d.polygon([(256, 340), (70, 180), (150, 160), (180, 230), (230, 180), (256, 250)], fill=g)
        d.polygon([(256, 340), (442, 180), (362, 160), (332, 230), (282, 180), (256, 250)], fill=ac)
    d.ellipse([230, 250, 282, 360], fill=g)


def flask(d, pal):
    g, ac = pal["g"], pal["ac"]
    rr(d, [210, 90, 302, 170], 12, g)
    d.polygon([(220, 160), (292, 160), (380, 250), (360, 400), (152, 400), (132, 250)], fill=g)
    d.polygon([(190, 280), (322, 280), (340, 380), (172, 380)], fill=ac)


def hourglass(d, pal):
    g, ac = pal["g"], pal["ac"]
    rr(d, [130, 90, 382, 130], 10, g)
    rr(d, [130, 380, 382, 420], 10, g)
    d.polygon([(160, 130), (352, 130), (280, 256), (352, 380), (160, 380), (232, 256)], fill=ac)
    d.polygon([(200, 300), (312, 370), (200, 370)], fill=g)


def talisman(d, pal):
    g, ac, dark = pal["g"], pal["rim"], pal["a"]
    rr(d, [140, 110, 372, 400], 28, g)
    rr(d, [175, 150, 337, 360], 16, dark)
    star_at(d, 256, 255, 70, ac)


def ice_hex(d, pal):
    g, ac = pal["g"], pal["ac"]
    r = 150
    pts = []
    for i in range(6):
        a = math.radians(-90 + i * 60)
        pts.append((256 + r * math.cos(a), 256 + r * math.sin(a)))
    d.polygon(pts, fill=g)
    r2 = 70
    pts2 = []
    for i in range(6):
        a = math.radians(-90 + i * 60)
        pts2.append((256 + r2 * math.cos(a), 256 + r2 * math.sin(a)))
    d.polygon(pts2, fill=ac)
    d.line([(256, 110), (256, 400)], fill=ac, width=10)
    d.line([(130, 190), (382, 322)], fill=ac, width=10)
    d.line([(130, 322), (382, 190)], fill=ac, width=10)


def ring_sword(d, pal):
    g, ac = pal["g"], pal["ac"]
    d.ellipse([150, 150, 362, 362], outline=ac, width=22)
    sword(d, pal, angle=0)


def cutlass(d, pal):
    g, ac = pal["g"], pal["rim"]
    d.arc([90, 70, 450, 460], 210, 350, fill=g, width=48)
    rr(d, [130, 300, 210, 420], 16, ac)
    d.ellipse([118, 292, 168, 342], fill=g)


def necklace(d, pal):
    g, ac = pal["g"], pal["rim"]
    d.arc([110, 70, 402, 320], 200, 340, fill=g, width=22)
    d.polygon([(256, 220), (340, 300), (256, 420), (172, 300)], fill=ac)
    d.polygon([(256, 268), (304, 316), (256, 376), (208, 316)], fill=g)


def glaive(d, pal):
    g, ac = pal["g"], pal["rim"]
    rr(d, [236, 190, 274, 440], 10, g)
    d.polygon([(250, 70), (400, 200), (290, 240), (250, 170)], fill=ac)
    d.polygon([(250, 210), (100, 270), (240, 290)], fill=g)
    g, ac = pal["g"], pal["rim"]
    d.arc([90, 70, 450, 460], 210, 350, fill=g, width=48)
    rr(d, [130, 300, 210, 420], 16, ac)
    d.ellipse([118, 292, 168, 342], fill=g)


def feather_claw(d, pal):
    # hunter strike: claw + short blade
    claws(d, pal, n=2)
    d.polygon([(300, 360), (360, 120), (400, 140), (340, 380)], fill=pal["ac"])


def spear_sea(d, pal):
    halberd(d, pal)


ITEMS = {
    "warrior-boots": ("Сапоги", lambda d, p: boot(d, p, plate=True)),
    "tough-boots": ("Сапоги", lambda d, p: boot(d, p, spikes=True)),
    "magic-shoes": ("Сапоги", lambda d, p: boot(d, p, tall=False, star=True)),
    "arcane-boots": ("Сапоги", lambda d, p: boot(d, p, rune=True)),
    "swift-boots": ("Сапоги", lambda d, p: boot(d, p, wing=True)),
    "flask": ("Роум", flask),
    "antique": ("Защита", lambda d, p: cuirass(d, p, style="cross")),
    "athena": ("Защита", lambda d, p: shield(d, p, mark="chev")),
    "dominance": ("Защита", ice_hex),
    "oracle": ("Защита", eye),
    "immortality": ("Защита", halo_egg),
    "thunder": ("Защита", belt),
    "cursed": ("Защита", lambda d, p: helm(d, p, horns=True)),
    "brute": ("Защита", lambda d, p: cuirass(d, p, style="block")),
    "queens": ("Защита", lambda d, p: wings(d, p, bat=False)),
    "twilight": ("Защита", lambda d, p: cuirass(d, p, style="moon")),
    "war-axe": ("Урон", lambda d, p: axe(d, p, double=True)),
    "hunter": ("Урон", feather_claw),
    "bod": ("Урон", lambda d, p: sword(d, p, angle=-20, wide=True)),
    "endless": ("Урон", ring_sword),
    "malefic": ("Урон", maw),
    "bloodlust": ("Урон", lambda d, p: axe(d, p, double=False, drip=True)),
    "hepta": ("Урон", cutlass),
    "sea": ("Урон", spear_sea),
    "haas": ("Урон", lambda d, p: claws(d, p, n=3)),
    "fury": ("Урон", lambda d, p: axe(d, p, double=False, jagged=True)),
    "scarlet": ("Урон", crossed),
    "windtalker": ("Урон", lambda d, p: wind(d, p, leaf=False)),
    "dhs": ("Урон", katana),
    "corrosion": ("Урон", scythe2),
    "won": ("Урон", lambda d, p: wind(d, p, leaf=True)),
    "enchanted": ("Магия", talisman),
    "clock": ("Магия", clock),
    "lt": ("Магия", bolt),
    "holy": ("Магия", lambda d, p: crystal(d, p, tall=True)),
    "glaive": ("Магия", glaive),
    "genius": ("Магия", lambda d, p: wand(d, p, tip="orb")),
    "glowing": ("Магия", lambda d, p: wand(d, p, tip="flame")),
    "icequeen": ("Магия", lambda d, p: wand(d, p, tip="ice")),
    "wings": ("Магия", lambda d, p: wings(d, p, bat=True)),
    "winter": ("Магия", lambda d, p: wand(d, p, tip="cap")),
    "fleeting": ("Поддержка", hourglass),
    "durance": ("Поддержка", necklace),
}


def render(kind, fn):
    pal = PAL[kind]
    img = base(pal)
    g = glyph_layer(fn, pal)
    img.alpha_composite(g)
    # inner vignette ring
    ring(img, 206, 6, (0, 0, 0), 80)
    small = img.resize((128, 128), Image.Resampling.LANCZOS)
    return small


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet = Image.new("RGBA", (8 * 140, 6 * 160), (18, 16, 20, 255))
    dr = ImageDraw.Draw(sheet)
    for i, (iid, (kind, fn)) in enumerate(ITEMS.items()):
        im = render(kind, fn)
        path = os.path.join(OUT, f"{iid}.png")
        im.save(path, "PNG")
        x, y = (i % 8) * 140 + 6, (i // 8) * 160 + 6
        sheet.paste(im, (x, y), im)
        dr.text((x, y + 130), iid[:14], fill=(220, 220, 220, 255))
    sheet.convert("RGB").save(os.path.join(ROOT, "artifacts", "item-icons-sheet.png"))
    print("png", len(ITEMS))


if __name__ == "__main__":
    main()
