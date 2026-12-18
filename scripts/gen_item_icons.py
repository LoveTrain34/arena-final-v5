#!/usr/bin/env python3
"""Рисует оригинальные SVG-иконки предметов в public/items/<id>.svg (круглые значки в стиле игры)."""
import colorsys, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "items")
os.makedirs(OUT, exist_ok=True)

def hsl(h, s, l):
    r, g, b = colorsys.hls_to_rgb(h / 360, l, s)
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))

G = {  # глифы 96x96, рисуются светлым цветом fg поверх тёмного круга
 "boot": '<path d="M34 24h20v26l14 8c5 2 8 5 8 10v4H28V24z"/><rect x="30" y="22" width="26" height="6" rx="3" opacity=".6"/>',
 "helm": '<path d="M24 56V44c0-14 10-22 24-22s24 8 24 22v12z"/><rect x="22" y="56" width="52" height="8" rx="3"/><rect x="43" y="30" width="10" height="26" fill="#0008"/>',
 "shield": '<path d="M48 20l24 8v20c0 14-10 24-24 30-14-6-24-16-24-30V28z"/><path d="M48 30v40M34 46h28" stroke="#0007" stroke-width="5" fill="none"/>',
 "armor": '<path d="M30 24l10 6h16l10-6 10 12-8 8v26H28V44l-8-8z"/><path d="M48 32v34" stroke="#0007" stroke-width="4"/>',
 "sword": '<path d="M62 18l10 10-30 30-10-10z"/><rect x="26" y="54" width="22" height="7" rx="2" transform="rotate(45 37 57)"/><rect x="22" y="62" width="9" height="16" rx="3" transform="rotate(45 26 70)"/>',
 "axe": '<rect x="45" y="22" width="7" height="56" rx="3"/><path d="M52 24c18-4 26 8 22 20-6-8-14-8-22-6z"/><path d="M45 24c-18-4-26 8-22 20 6-8 14-8 22-6z" opacity=".75"/>',
 "claw": '<path d="M28 74C26 52 34 32 48 20c-2 18 0 32 10 54z"/><path d="M46 76c0-18 8-34 22-44-1 16 1 30 6 44z" opacity=".8"/>',
 "wind": '<path d="M20 36h38a9 9 0 1 0-9-9M20 50h50a9 9 0 1 1-9 9M20 64h28" stroke-width="6" stroke-linecap="round" fill="none"/>',
 "scythe": '<rect x="44" y="26" width="6" height="54" rx="3"/><path d="M47 26c22-8 32 6 30 22-6-10-16-14-30-12z"/>',
 "wand": '<rect x="45" y="38" width="7" height="42" rx="3" transform="rotate(20 48 60)"/><path d="M48 14l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1z"/>',
 "crystal": '<path d="M48 16l22 22-22 42L26 38z"/><path d="M26 38h44M48 16v64" stroke="#0006" stroke-width="3" fill="none"/>',
 "wings": '<path d="M48 70C30 66 18 52 14 30c12 4 20 10 24 18 2-10 4-18 10-26z"/><path d="M48 70c18-4 30-18 34-40-12 4-20 10-24 18-2-10-4-18-10-26z" opacity=".8"/>',
 "clock": '<circle cx="48" cy="48" r="26" fill="none" stroke-width="7"/><path d="M48 32v17l11 8" stroke-width="6" stroke-linecap="round" fill="none"/>',
 "neck": '<path d="M24 24c0 28 10 36 24 36s24-8 24-36" fill="none" stroke-width="6"/><path d="M48 56l11 12-11 14-11-14z"/>',
 "flask": '<path d="M40 20h16v16l14 30c2 6-1 12-8 12H34c-7 0-10-6-8-12l14-30z"/><rect x="38" y="16" width="20" height="7" rx="3" opacity=".7"/>',
 "ice": '<path d="M48 16v64M20 32l56 32M76 32L20 64" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="48" cy="48" r="9"/>',
 "bolt": '<path d="M56 14L30 52h16l-6 30 28-42H52z"/>',
 "hourglass": '<path d="M28 18h40v6c0 12-10 18-14 24 4 6 14 12 14 24v6H28v-6c0-12 10-18 14-24-4-6-14-12-14-24z"/>',
 "eye": '<path d="M12 48c10-16 22-24 36-24s26 8 36 24c-10 16-22 24-36 24S22 64 12 48z"/><circle cx="48" cy="48" r="10" fill="#0009"/>',
 "belt": '<rect x="14" y="38" width="68" height="20" rx="6"/><rect x="38" y="32" width="20" height="32" rx="5" fill="#0008"/><rect x="43" y="40" width="10" height="16" rx="2"/>',
 "spear": '<rect x="46" y="34" width="5" height="48" rx="2"/><path d="M48 12l14 26H34z"/><path d="M34 40h28" stroke-width="5"/>',
 "flame": '<path d="M48 14c4 14 20 22 20 40a20 20 0 0 1-40 0c0-8 4-12 8-16 0 8 4 10 8 10-4-16 0-26 4-34z"/>',
}
# id -> (глиф, оттенок)
M = {
 "warrior-boots":("boot",8),"tough-boots":("boot",210),"magic-shoes":("boot",275),"arcane-boots":("boot",290),"swift-boots":("boot",150),
 "flask":("flask",170),"antique":("armor",205),"athena":("shield",190),"dominance":("ice",195),"oracle":("eye",160),
 "immortality":("shield",45),"thunder":("belt",50),"cursed":("helm",285),"brute":("armor",8),"queens":("wings",330),
 "twilight":("armor",260),"war-axe":("axe",25),"hunter":("claw",20),"bod":("sword",350),"endless":("sword",30),
 "malefic":("flame",285),"bloodlust":("axe",355),"hepta":("sword",200),"sea":("spear",210),"haas":("claw",340),
 "fury":("axe",15),"scarlet":("spear",345),"windtalker":("wind",165),"dhs":("sword",270),"corrosion":("scythe",120),
 "won":("wind",130),"enchanted":("neck",300),"clock":("clock",255),"lt":("bolt",50),"holy":("crystal",315),
 "glaive":("sword",285),"genius":("wand",265),"glowing":("wand",25),"icequeen":("ice",205),"wings":("wings",350),
 "winter":("wand",195),"fleeting":("hourglass",190),"durance":("neck",175),
}
for iid,(glyph,hue) in M.items():
    c1,c2,c3 = hsl(hue,.75,.16), hsl(hue,.8,.34), hsl(hue,.9,.62)
    fg = hsl(hue,.85,.88)
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img">
<defs><radialGradient id="b" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="{c2}"/><stop offset="1" stop-color="{c1}"/></radialGradient>
<radialGradient id="g" cx="50%" cy="50%" r="50%"><stop offset=".72" stop-color="{c3}" stop-opacity="0"/><stop offset="1" stop-color="{c3}" stop-opacity=".9"/></radialGradient></defs>
<circle cx="48" cy="48" r="45" fill="url(#b)" stroke="{c3}" stroke-width="3"/>
<circle cx="48" cy="48" r="45" fill="url(#g)"/>
<g fill="{fg}" stroke="{fg}" stroke-width="0" style="filter:drop-shadow(0 2px 2px #000a)">{G[glyph]}</g>
<ellipse cx="38" cy="24" rx="18" ry="8" fill="#fff" opacity=".12"/></svg>'''
    # глифы со stroke рисуются тем же цветом
    svg=svg.replace('stroke-width="0"','stroke-width="0"')
    open(os.path.join(OUT,iid+".svg"),"w",encoding="utf-8").write(svg)
cat=json.loads(open(os.path.join(ROOT,"src/data/catalog.gen.ts"),encoding="utf-8").read().split("\n")[1].split("= ",1)[1].rstrip(";"))
missing=[i["id"] for i in cat["items"] if i["id"] not in M]
print("иконок:",len(M),"нет для:",missing)
