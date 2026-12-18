#!/usr/bin/env python3
"""Build hero portraits, spell/emblem icons, catalog.gen.ts and one-file guide."""
from __future__ import annotations

import base64
import json
import os
import re
from pathlib import Path

from roster_data import ROWS

ROOT = Path("/workspace")
HERO_DIR = ROOT / "public" / "heroes"
SPELL_DIR = ROOT / "public" / "spells"
EMBLEM_DIR = ROOT / "public" / "emblems"

ROLE_BG = {
    "tank": ("#102433", "#3e6f93"),
    "fighter": ("#2a140e", "#a85a32"),
    "assassin": ("#2a101c", "#8d3d5c"),
    "mage": ("#1a1233", "#5c4cae"),
    "marksman": ("#2a1c0c", "#b8883a"),
    "support": ("#0e2420", "#3d8f78"),
}
SKIN = ["#f3d0b4", "#e4b48f", "#c68642", "#8d5524", "#f7e3cc", "#d7a07c"]
HAIR = ["#1a1422", "#3a2416", "#6b3a20", "#c6a15a", "#d9d4cc", "#efe8dc", "#6e243c", "#1d3557", "#2c5e45", "#8a6a3b", "#3d245c", "#b24a28"]
EYE = ["#241810", "#1d4e89", "#2f6b4a", "#8a2e2e", "#c9a227", "#5b3a8c"]
ROLE_ORDER = ["tank", "fighter", "assassin", "mage", "marksman", "support"]

KIND = {
    "gloo": "slime", "belerick": "tree", "johnson": "mech", "jawhead": "mech",
    "xborg": "mech", "minotaur": "beast", "thamuz": "beast", "hylos": "beast",
    "barats": "beast", "chip": "beast", "diggie": "round", "nana": "small",
}
TRAIT = {
    "dori": (1, 2, 2, 1, 4), "eudora": (0, 1, 5, 0, 1), "argus": (0, 5, 0, 3, 3),
    "sun": (2, 5, 2, 8, 2), "saber": (1, 5, 0, 0, 1), "nolan": (0, 5, 7, 0, 1),
    "estes": (0, 1, 5, 0, 1), "floryn": (0, 8, 8, 9, 2), "rafaela": (0, 1, 5, 0, 1),
    "carmilla": (0, 8, 6, 0, 3), "masha": (1, 6, 2, 0, 2), "marcel": (1, 0, 0, 2, 1),
    "alice": (0, 1, 6, 0, 3), "karina": (0, 1, 0, 0, 1), "fanny": (0, 3, 2, 0, 1),
    "lancelot": (0, 5, 4, 0, 1), "gusion": (1, 5, 11, 0, 2), "hayabusa": (1, 5, 0, 7, 1),
    "chou": (1, 0, 0, 8, 1), "ruby": (0, 6, 6, 0, 3), "franco": (2, 0, 2, 6, 2),
    "tigreal": (1, 7, 4, 4, 1), "layla": (0, 3, 2, 0, 1), "miya": (0, 1, 5, 9, 2),
    "nana": (0, 3, 9, 4, 2), "gord": (4, 7, 4, 6, 1), "johnson": (2, 7, 4, 0, 5),
    "diggie": (5, 0, 4, 0, 2), "hanabi": (0, 1, 6, 9, 3), "wanwan": (1, 3, 0, 0, 2),
    "ling": (0, 5, 0, 8, 1), "dyrroth": (1, 5, 6, 3, 3), "yu zhong": (1, 1, 0, 0, 1),
    "lunox": (0, 1, 10, 0, 4), "harith": (1, 5, 11, 4, 2), "vale": (0, 1, 7, 0, 1),
    "pharsa": (0, 1, 5, 0, 4), "selena": (0, 1, 10, 0, 4), "angela": (0, 3, 9, 0, 1),
    "kagura": (0, 6, 0, 9, 1), "change": (0, 6, 5, 0, 1), "odette": (0, 8, 5, 0, 1),
    "aurora": (0, 1, 5, 0, 1), "vexana": (0, 1, 0, 0, 4), "cecilion": (0, 1, 0, 0, 1),
    "xavier": (1, 0, 7, 1, 1), "novaria": (0, 1, 4, 0, 1), "zhuxin": (0, 6, 6, 0, 3),
    "zetian": (0, 6, 0, 4, 1), "kalea": (1, 3, 2, 0, 2), "sora": (0, 5, 8, 0, 1),
    "hirara": (0, 3, 0, 0, 1), "obsidia": (0, 1, 0, 0, 4), "paquito": (1, 0, 0, 8, 2),
    "yin": (1, 5, 0, 2, 3), "julian": (0, 5, 2, 0, 1), "arlott": (1, 0, 3, 0, 2),
    "lukas": (2, 5, 2, 3, 3), "cici": (0, 3, 2, 8, 2), "joy": (0, 3, 6, 0, 2),
    "fredrinn": (2, 0, 2, 6, 2), "aamon": (0, 1, 5, 0, 4), "valentina": (0, 8, 6, 0, 4),
    "edith": (0, 6, 4, 1, 1), "melissa": (0, 3, 9, 0, 2), "beatrix": (1, 6, 2, 4, 2),
    "brody": (1, 0, 0, 7, 1), "granger": (1, 0, 2, 4, 1), "claude": (1, 5, 2, 0, 2),
    "kimmy": (0, 3, 9, 1, 2), "natan": (1, 5, 7, 1, 1), "moskov": (0, 5, 4, 0, 1),
    "lesley": (0, 6, 3, 4, 2), "irithel": (1, 3, 2, 0, 2), "bruno": (1, 0, 0, 4, 2),
    "clint": (2, 0, 2, 4, 2), "hanzo": (0, 5, 0, 2, 4), "helcurt": (3, 5, 0, 0, 5),
    "natalia": (0, 1, 0, 0, 1), "faramis": (1, 7, 4, 0, 4), "baxia": (2, 7, 2, 0, 2),
    "uranus": (1, 7, 8, 0, 5), "akai": (2, 0, 0, 0, 2), "khufra": (2, 7, 2, 4, 2),
    "atlas": (1, 7, 4, 0, 1), "hylos": (2, 0, 2, 3, 2), "grock": (2, 7, 3, 0, 2),
    "lolita": (0, 6, 3, 4, 2), "mathilda": (0, 1, 5, 0, 1), "chip": (5, 0, 2, 0, 2),
    "esmeralda": (0, 1, 8, 4, 2), "silvanna": (0, 1, 5, 4, 1), "guinevere": (0, 8, 6, 0, 4),
    "benedetta": (0, 5, 0, 0, 1), "paquito": (1, 0, 0, 8, 2),
}


def traits(hid: str):
    if hid in TRAIT:
        skin, hair, hc, acc, eye = TRAIT[hid]
    else:
        n = sum((i + 1) * ord(c) for i, c in enumerate(hid))
        skin, hair, hc, acc, eye = n % 6, (n // 3) % 10, (n // 7) % 12, (n // 11) % 10, (n // 5) % 6
    return {"kind": KIND.get(hid, "human"), "skin": skin, "hair": hair, "hc": hc, "acc": acc, "eye": eye}


def _hair(style: int, color: str) -> str:
    paths = {
        0: f'<path d="M78 118c-6-28 8-52 50-54 40-2 58 24 52 52-8-16-22-24-50-22-30 2-44 10-52 24z" fill="{color}"/>',
        1: f'<path d="M70 130c0-48 18-78 58-80s62 28 62 78c-8 20-18 70-28 92-6-28-14-40-34-40s-28 14-34 42c-10-24-24-72-24-92z" fill="{color}"/>',
        2: f'<path d="M84 120c2-36 20-58 48-58 34 0 52 28 46 64-20-8-36-6-52 4-8-20-22-30-42-10z" fill="{color}"/><ellipse cx="168" cy="150" rx="22" ry="16" fill="{color}"/>',
        3: f'<path d="M86 124c4-40 22-60 42-60s40 22 44 58c-16-12-28-10-42-2-14-8-28-10-44 4z" fill="{color}"/><ellipse cx="78" cy="168" rx="16" ry="28" fill="{color}"/><ellipse cx="184" cy="168" rx="16" ry="28" fill="{color}"/>',
        4: f'<path d="M64 150c8-70 28-96 64-96s58 28 66 96c-6-8-40-20-66-18-28-2-56 8-64 18z" fill="{color}"/>',
        5: f'<path d="M80 130 L98 70 L112 118 L128 62 L146 116 L164 74 L176 128 C168 100 150 96 128 100 C106 96 90 104 80 130Z" fill="{color}"/>',
        6: f'<path d="M76 140c6-46 22-70 52-70s48 24 54 70c-10-18-28-26-52-26s-42 8-54 26z" fill="{color}"/>',
        7: f'<path d="M70 146h116c-4-36-24-58-58-58s-54 22-58 58z" fill="#3a342c" stroke="#e0b15a" stroke-width="3"/>',
        8: f'<path d="M74 128c8-40 28-64 54-64 28 0 50 22 56 60-6 8-4 40 6 78-16-20-28-18-40-6-8 16-20 20-32 8-10 14-28 16-40-4-4-28 0-52-4-72z" fill="{color}"/>',
        9: f'<path d="M88 126c4-34 20-52 40-52 22 0 38 18 40 50-14-16-26-18-40-8-12-12-26-12-40 10z" fill="{color}"/><circle cx="128" cy="78" r="16" fill="{color}"/>',
    }
    return paths[style % 10]


def _acc(kind: int, hair: str) -> str:
    if kind % 10 == 1:
        return '<circle cx="112" cy="126" r="10" fill="none" stroke="#e0b15a" stroke-width="3"/><circle cx="146" cy="126" r="10" fill="none" stroke="#e0b15a" stroke-width="3"/><path d="M122 126h14" stroke="#e0b15a" stroke-width="3"/>'
    if kind % 10 == 2:
        return '<path d="M96 140h64c-4 18-16 28-32 28s-28-10-32-28z" fill="#1a1422" opacity=".85"/>'
    if kind % 10 == 3:
        return f'<path d="M96 108 L88 72 L112 100" fill="{hair}"/><path d="M160 108 L172 70 L148 100" fill="{hair}"/>'
    if kind % 10 == 4:
        return '<path d="M104 96h48l-6 16h-36z" fill="#e0b15a"/><path d="M118 84h8l-4 12zM140 84h8l-4 12z" fill="#e0b15a"/>'
    if kind % 10 == 6:
        return '<path d="M108 146c6 16 32 16 40 0-8 10-30 10-40 0z" fill="#3a2416"/>'
    if kind % 10 == 7:
        return '<path d="M118 118h8v16h-8z" fill="#1a1422"/>'
    if kind % 10 == 8:
        return '<path d="M90 112h76" stroke="#c43b4e" stroke-width="6" stroke-linecap="round"/>'
    if kind % 10 == 9:
        return '<circle cx="168" cy="108" r="7" fill="#d4526a"/>'
    return ""


def _mark(role: str) -> str:
    marks = {
        "marksman": '<path d="M40 40c28 8 36 28 28 48" fill="none" stroke="#f6f0e4" stroke-width="3" opacity=".7"/><path d="M36 36l10 4-6 8z" fill="#f6f0e4"/>',
        "mage": '<circle cx="44" cy="48" r="8" fill="#f6f0e4" opacity=".8"/><path d="M44 28v8M44 60v8M24 48h8M56 48h8" stroke="#f6f0e4" stroke-width="2"/>',
        "assassin": '<path d="M36 28l8 36-8 6 4-20z" fill="#f6f0e4"/>',
        "fighter": '<path d="M34 24h8l2 40h-12z" fill="#f6f0e4"/><path d="M28 28h20" stroke="#e0b15a" stroke-width="3"/>',
        "tank": '<path d="M30 36h28l-4 28c-4 8-16 8-20 0z" fill="#f6f0e4" opacity=".85"/>',
        "support": '<path d="M44 30v28M30 44h28" stroke="#f6f0e4" stroke-width="4" stroke-linecap="round"/>',
    }
    return marks[role]


def portrait_svg(hid: str, role: str) -> str:
    t = traits(hid)
    gid = re.sub(r"[^a-z0-9]", "", hid)
    c1, c2 = ROLE_BG[role]
    skin = SKIN[t["skin"] % 6]
    hair = HAIR[t["hc"] % 12]
    eye = EYE[t["eye"] % 6]
    kind = t["kind"]
    if kind == "slime":
        body = f'''<ellipse cx="128" cy="168" rx="78" ry="62" fill="#7dcaa5"/>
        <ellipse cx="108" cy="156" rx="10" ry="14" fill="#10241c"/>
        <ellipse cx="150" cy="156" rx="10" ry="14" fill="#10241c"/>
        <ellipse cx="112" cy="152" rx="3" ry="4" fill="#f6f0e4"/>
        <path d="M112 176c8 8 24 8 32 0" stroke="#10241c" stroke-width="3" fill="none"/>
        <ellipse cx="168" cy="196" rx="18" ry="12" fill="#5cbfa0"/>'''
    elif kind == "tree":
        body = f'''<path d="M78 230c8-70 20-90 50-90s42 20 50 90z" fill="#5a3a22"/>
        <circle cx="128" cy="132" r="46" fill="#6b4a2a"/>
        <path d="M70 120c10-50 40-70 58-40 16-34 52-8 46 36-20-10-40-6-58 8-16-16-34-18-46-4z" fill="#2f6b4a"/>
        <circle cx="112" cy="128" r="5" fill="#d4e07a"/><circle cx="146" cy="128" r="5" fill="#d4e07a"/>'''
    elif kind == "mech":
        body = f'''<path d="M62 210c8-40 24-52 66-52s58 12 66 52z" fill="#2a3140"/>
        <rect x="86" y="86" width="84" height="72" rx="16" fill="#3d4658" stroke="#e0b15a" stroke-width="3"/>
        <rect x="100" y="108" width="56" height="16" rx="6" fill="#7ec8ff"/>
        <path d="M96 78h64l-8 12H104z" fill="#e0b15a"/>'''
    elif kind == "beast":
        body = f'''<path d="M70 214c6-36 22-48 58-48s52 12 58 48z" fill="#6b3a20"/>
        <ellipse cx="128" cy="126" rx="48" ry="42" fill="{skin}"/>
        <path d="M86 108 L74 62 L112 100" fill="{hair}"/><path d="M170 108 L184 60 L146 98" fill="{hair}"/>
        <ellipse cx="128" cy="140" rx="16" ry="12" fill="#c68642"/>
        <circle cx="110" cy="122" r="5" fill="{eye}"/><circle cx="146" cy="122" r="5" fill="{eye}"/>'''
    elif kind == "round":
        body = f'''<ellipse cx="128" cy="150" rx="62" ry="70" fill="#f4efe4" stroke="#e0b15a" stroke-width="3"/>
        <circle cx="108" cy="140" r="8" fill="#241810"/><circle cx="148" cy="140" r="8" fill="#241810"/>
        <path d="M112 166c8 10 28 10 36 0" stroke="#c47a3a" stroke-width="3" fill="none"/>
        <path d="M96 100c8-24 48-24 64 0" fill="#e0b15a"/>'''
    else:
        scale = 0.86 if kind == "small" else 1
        body = f'''<g transform="translate(128 132) scale({scale}) translate(-128 -132)">
        {_hair(t["hair"], hair)}
        <path d="M58 250c10-52 28-70 70-70s60 18 70 70z" fill="#1b1730"/>
        <path d="M108 168h40l6 28h-52z" fill="{skin}"/>
        <ellipse cx="128" cy="124" rx="40" ry="46" fill="{skin}"/>
        <path d="M92 108c6-18 18-28 36-28s30 10 36 28c-10-8-22-12-36-12s-26 4-36 12z" fill="{hair}"/>
        <circle cx="114" cy="124" r="4.5" fill="{eye}"/><circle cx="144" cy="124" r="4.5" fill="{eye}"/>
        <circle cx="115.5" cy="122.5" r="1.4" fill="#f6f0e4"/>
        <path d="M116 146c6 6 18 6 24 0" stroke="#8a4b3a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        {_acc(t["acc"], hair)}
        </g>'''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img">
<defs>
<linearGradient id="{gid}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c2}"/><stop offset="1" stop-color="{c1}"/></linearGradient>
<radialGradient id="{gid}vg" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
</defs>
<rect width="256" height="256" fill="url(#{gid}bg)"/>
<circle cx="40" cy="36" r="2" fill="#f6f0e4" opacity=".5"/><circle cx="210" cy="48" r="1.5" fill="#e0b15a" opacity=".8"/><circle cx="188" cy="24" r="1.4" fill="#f6f0e4" opacity=".45"/>
{body}
{_mark(role)}
<rect width="256" height="256" fill="url(#{gid}vg)"/>
<rect x="8" y="8" width="240" height="240" fill="none" stroke="#e0b15a" stroke-width="3" opacity=".85"/>
<rect x="14" y="14" width="228" height="228" fill="none" stroke="#e0b15a" stroke-width="1" opacity=".45"/>
</svg>'''


SPELLS = [
    ("flicker", "Вспышка", "Flicker", "120 с", "Короткий рывок в выбранную точку, даже сквозь тонкие стены. Главный спелл, чтобы уйти от ульты или добрать позицию."),
    ("flameshot", "Флеймшот", "Flameshot", "75 с", "Огненный снаряд: урон и отбрасывание. Маги добивают им под башней и сбивают рывки. Базовый спелл Дори."),
    ("petrify", "Оцепенение", "Petrify", "90 с", "Конус перед героем оглушает всех, кто попал под вспышку. Удобно танкам и бойцам без своего стана."),
    ("execute", "Казнь", "Execute", "60 с", "Удар по одной цели. Чем меньше у неё здоровья, тем больнее. Спелл дуэлянтов на опыте."),
    ("purify", "Очищение", "Purify", "90 с", "Снимает контроль и на секунду даёт иммунитет к нему. Берут против Сабера, Франко и тяжёлого CC."),
    ("aegis", "Эгида", "Aegis", "75 с", "Щит себе или союзнику. Роумы спасают им керри в окне, когда своего щита уже нет."),
    ("inspire", "Воодушевление", "Inspire", "60 с", "Всплеск скорости атаки и урона автоатак. Классика стрелков, которые выигрывают обмен на линии."),
    ("sprint", "Спринт", "Sprint", "90 с", "Ускорение, которое игнорирует замедление. Помогает догнать или выйти из зоны ульты."),
    ("vengeance", "Месть", "Vengeance", "75 с", "Снижает входящий урон и отражает часть обратно. Танки включают в пике вражеского урона."),
    ("revitalize", "Восстановление", "Revitalize", "90 с", "Лечит вас и союзников вокруг. Имеет смысл в связке с хилом, а не вместо антихила у врага."),
    ("retribution", "Кара", "Retribution", "35 с", "Урон по лесным целям. В патче 2.2.38 переработаны урон, награда с крипов и благословение. Без Кары лес почти не фармится."),
]

EMBLEMS = [
    ("tank", "Танк", "Запас здоровья и устойчивость. Берут роумы и опытные бойцы, которые входят первыми."),
    ("fighter", "Боец", "Вампиризм, живучесть и урон в затяжной дуэли. Основная эмблема опыта."),
    ("assassin", "Убийца", "Пробитие и скорость добивания. Лес и герои, которые живут одним заходом."),
    ("mage", "Маг", "Магическая сила и пробитие. Дори, Эудора и почти вся середина."),
    ("marksman", "Стрелок", "Скорость атаки и физическое пробитие. Золотая линия."),
    ("support", "Поддержка", "Сокращение перезарядки и хил. Роум, который держит керри живым."),
]

TALENTS = [
    ("concussive", "tank", "Контузящий взрыв", "Урон по области после контроля. Силён на героях со станом и таунтом."),
    ("tenacity", "tank", "Стойкость", "Дополнительная живучесть, когда по вам фокусят."),
    ("festival-of-blood", "fighter", "Праздник крови", "Вампиризм от урона. Сан, Маша, Аргус."),
    ("quantum-charge", "fighter", "Квантовый заряд", "Ускорение после умения. Заходы и побег."),
    ("killing-spree", "assassin", "Серия убийств", "Ускорение перезарядки после убийства. Лесные ассасины."),
    ("rupture", "assassin", "Разрыв", "Пробитие брони в коротком окне."),
    ("lethal-ignition", "mage", "Смертельное воспламенение", "Взрыв по цели после серии умений. Основной талант Дори и бёрст-магов."),
    ("impure-rage", "mage", "Нечистая ярость", "Дополнительный магический удар с руки. Постоянный урон на линии."),
    ("weakness-finder", "marksman", "Искатель слабости", "Замедление с автоатак. Держит цель в зоне стрелка."),
    ("weapon-master", "marksman", "Мастер оружия", "Физическое пробитие против танков."),
    ("pull-together", "support", "Соберись", "Быстрее возвращает боевой спелл. Роумы на Вспышке и Очищении."),
    ("focusing-mark", "support", "Метка фокуса", "Союзники наносят больше урона отмеченной цели."),
]

ITEMS = [
    ("warrior-boots", "Воинские сапоги", "Warrior Boots", "Сапоги"),
    ("tough-boots", "Тяжёлые сапоги", "Tough Boots", "Сапоги"),
    ("magic-shoes", "Магические ботинки", "Magic Shoes", "Сапоги"),
    ("arcane-boots", "Сапоги тайны", "Arcane Boots", "Сапоги"),
    ("swift-boots", "Быстрые сапоги", "Swift Boots", "Сапоги"),
    ("flask", "Фляга оазиса", "Flask of the Oasis", "Роум"),
    ("antique", "Старинная кираса", "Antique Cuirass", "Защита"),
    ("athena", "Щит Афины", "Athena's Shield", "Защита"),
    ("dominance", "Ледяное господство", "Dominance Ice", "Защита"),
    ("oracle", "Оракул", "Oracle", "Защита"),
    ("immortality", "Бессмертие", "Immortality", "Защита"),
    ("thunder", "Громовой пояс", "Thunder Belt", "Защита"),
    ("cursed", "Проклятый шлем", "Cursed Helmet", "Защита"),
    ("brute", "Нагрудник грубой силы", "Brute Force Breastplate", "Защита"),
    ("queens", "Крылья королевы", "Queen's Wings", "Защита"),
    ("twilight", "Сумеречная броня", "Twilight Armor", "Защита"),
    ("war-axe", "Боевой топор", "War Axe", "Урон"),
    ("hunter", "Удар охотника", "Hunter Strike", "Урон"),
    ("bod", "Клинок отчаяния", "Blade of Despair", "Урон"),
    ("endless", "Бесконечная битва", "Endless Battle", "Урон"),
    ("malefic", "Пагубный рёв", "Malefic Roar", "Урон"),
    ("bloodlust", "Топор жажды крови", "Bloodlust Axe", "Урон"),
    ("hepta", "Клинок семи морей", "Blade of the Heptaseas", "Урон"),
    ("sea", "Морской алебард", "Sea Halberd", "Урон"),
    ("haas", "Когти Хааса", "Haas's Claws", "Урон"),
    ("fury", "Ярость берсерка", "Berserker's Fury", "Урон"),
    ("scarlet", "Алый фантом", "Scarlet Phantom", "Урон"),
    ("windtalker", "Говорящий с ветром", "Windtalker", "Урон"),
    ("dhs", "Меч охотника на демонов", "Demon Hunter Sword", "Урон"),
    ("corrosion", "Коррозионная коса", "Corrosion Scythe", "Урон"),
    ("won", "Ветер природы", "Wind of Nature", "Урон"),
    ("enchanted", "Зачарованный талисман", "Enchanted Talisman", "Магия"),
    ("clock", "Часы судьбы", "Clock of Destiny", "Магия"),
    ("lt", "Жезл молний", "Lightning Truncheon", "Магия"),
    ("holy", "Святой кристалл", "Holy Crystal", "Магия"),
    ("glaive", "Божественная глефа", "Divine Glaive", "Магия"),
    ("genius", "Жезл гения", "Genius Wand", "Магия"),
    ("glowing", "Светящийся жезл", "Glowing Wand", "Магия"),
    ("icequeen", "Жезл ледяной королевы", "Ice Queen Wand", "Магия"),
    ("wings", "Кровавые крылья", "Blood Wings", "Магия"),
    ("winter", "Зимний жезл", "Winter Truncheon", "Магия"),
    ("fleeting", "Ускользающее время", "Fleeting Time", "Поддержка"),
    ("durance", "Ожерелье стойкости", "Necklace of Durance", "Поддержка"),
    ("nod", "Ожерелье стойкости", "Necklace of Durance", "Поддержка"),
]

# nod is duplicate of durance - I'll drop nod from list below if I added both. I'll filter unique later.

DEFAULTS = {
    "fighter": dict(emblem="fighter", talent="festival-of-blood", spell="flicker",
                    items=["warrior-boots", "war-axe", "hunter", "bod", "queens", "immortality"], sit="sea",
                    strong="Хрупкие герои без кдауна и контроля."),
    "assassin": dict(emblem="assassin", talent="killing-spree", spell="retribution",
                     items=["swift-boots", "hunter", "bod", "endless", "malefic", "immortality"], sit="hepta",
                     strong="Одинокие керри и линии без обзора."),
    "mage": dict(emblem="mage", talent="lethal-ignition", spell="flameshot",
                 items=["arcane-boots", "enchanted", "genius", "lt", "holy", "glaive"], sit="glowing",
                 strong="Медленные цели без очищения."),
    "marksman": dict(emblem="marksman", talent="weakness-finder", spell="inspire",
                     items=["swift-boots", "haas", "fury", "scarlet", "malefic", "windtalker"], sit="sea",
                     strong="Команды без танка и без захода в спину."),
    "tank": dict(emblem="tank", talent="concussive", spell="flicker",
                 items=["tough-boots", "flask", "antique", "athena", "dominance", "immortality"], sit="thunder",
                 strong="Автоатакующие стрелки и кучные драки."),
    "support": dict(emblem="support", talent="pull-together", spell="flicker",
                    items=["magic-shoes", "flask", "fleeting", "oracle", "durance", "immortality"], sit="glowing",
                    strong="Долгие драки, если у врага нет антихила."),
}
DEFAULT_VS = {
    "marksman": ["belerick", "natalia", "saber"],
    "assassin": ["khufra", "minsitthar", "baxia"],
    "mage": ["lancelot", "diggie", "lolita"],
    "tank": ["karrie", "dyrroth", "valir"],
    "support": ["natalia", "vale", "helcurt"],
    "fighter": ["phoveus", "karrie", "minsitthar"],
}

NOTES = [
    {"k": "new", "t": "Дори", "d": "Новый маг мида, Пастушка улыбок. Метка на цели, кольца разного размера, щит с отбрасыванием и оглушение большим кольцом."},
    {"k": "buff", "t": "Линия опыта", "d": "Осадные миньоны с 2-й по 5-ю минуту дают заметно больше опыта. Опыт больше не обязан проигрывать лесу по уровню."},
    {"k": "adjust", "t": "Кара и лес", "d": "Кара переработана: урон, награда с крипов и благословение. Штраф урона в чужом лесу длится до 5-й минуты, а не до 2-й."},
    {"k": "adjust", "t": "Черепаха", "d": "Бонусы щита черепахи собраны в один адаптивный урон. Награды за убийства пересчитаны."},
    {"k": "nerf", "t": "Нерф", "d": "Маша, Пакито, Нолан, Обсидия и Калеа. У Маши полоска здоровья больше не сбрасывает перезарядку, стан ульты короче."},
    {"k": "buff", "t": "Бафф", "d": "Руби, Аргус, Уран, Лукас, Алдос, Сильванна, Чжун, Эдит, Лапу-Лапу, Джо, Гвиневра, Эсмеральда, Теризла, Бенедетта, Ланселот, Мелисса, Ванван, Натан, Чоу, Минситтар."},
    {"k": "new", "t": "Сезон и режим", "d": "Сезон 43 Whimsical Tour открыт 16 декабря 2026. Режим Bang Bang — с 24 декабря: 5 на 5 без запрета ролей."},
]


def parse_opts(raw: str) -> dict:
    out = {}
    if not raw:
        return out
    for part in raw.split(";"):
        if "=" not in part:
            continue
        k, v = part.split("=", 1)
        out[k.strip()] = v.strip()
    return out


def build_heroes():
    seen = set()
    heroes = []
    for row in ROWS:
        hid, name, en, role, sub, lane, tier, tag, blurb, p, s1, s2, ult, opt_s = row
        if hid in seen:
            raise SystemExit(f"duplicate {hid}")
        seen.add(hid)
        opt = parse_opts(opt_s)
        base = DEFAULTS[role]
        items = [x for x in opt.get("items", "").split(",") if x] or list(base["items"])
        vs = [x for x in opt.get("vs", "").split(",") if x] or [x for x in DEFAULT_VS[role] if x != hid]
        art = f"/heroes/{hid}.png"  # арты героев лежат в public/heroes/<id>.png
        skill_names = opt.get("names", "Пассивка|Навык 1|Навык 2|Ульт").split("|")
        texts = [p, s1, s2, ult]
        heroes.append({
            "id": hid, "name": name, "en": en, "role": role, "sub": sub, "lane": lane,
            "tier": tier, "tag": tag, "art": art,
            "emblem": opt.get("emblem", base["emblem"]),
            "talent": opt.get("talent", base["talent"]),
            "spell": opt.get("spell", base["spell"]),
            "items": items[:6],
            "sit": opt.get("sit", base["sit"]),
            "counters": vs[:6],
            "strong": opt.get("strong", base["strong"]),
            "blurb": blurb,
            "note": opt.get("note", ""),
            "skills": [{"name": skill_names[i] if i < len(skill_names) else f"Навык {i}", "text": texts[i]} for i in range(4)],
        })
    if len(heroes) != 134:
        raise SystemExit(f"expected 134 heroes, got {len(heroes)}")
    if "dori" not in seen:
        raise SystemExit("missing dori")
    return heroes


def spell_svg(sid: str) -> str:
    glyphs = {
        "flicker": '<path d="M18 40h16l-6-8 14 0-16-18 4 10H18z" fill="#7ec8ff"/>',
        "flameshot": '<path d="M32 10c8 10 14 14 14 24a14 14 0 1 1-28 0c0-8 6-12 8-20 4 6 6 8 6-4z" fill="#e07a3d"/>',
        "petrify": '<rect x="18" y="18" width="28" height="28" rx="4" fill="#9aa3ad"/><circle cx="26" cy="28" r="2" fill="#1b1730"/><circle cx="38" cy="28" r="2" fill="#1b1730"/>',
        "execute": '<path d="M34 12l6 6-16 22H14z" fill="#d4526a"/><path d="M18 40h28" stroke="#f6f0e4" stroke-width="3"/>',
        "purify": '<circle cx="32" cy="32" r="10" fill="none" stroke="#f6f0e4" stroke-width="3"/><path d="M32 14v8M32 42v8M14 32h8M42 32h8" stroke="#7dcaa5" stroke-width="3"/>',
        "aegis": '<path d="M32 12l16 6v12c0 10-7 16-16 20-9-4-16-10-16-20V18z" fill="#e0b15a"/>',
        "inspire": '<path d="M32 44V18" stroke="#7dcaa5" stroke-width="4"/><path d="M22 28l10-12 10 12" fill="none" stroke="#7dcaa5" stroke-width="4"/>',
        "sprint": '<path d="M14 40c8-14 14-14 18-6 4 6 8 6 14-8" fill="none" stroke="#7ec8ff" stroke-width="4" stroke-linecap="round"/>',
        "vengeance": '<circle cx="32" cy="32" r="12" fill="none" stroke="#b07ad4" stroke-width="3"/><path d="M32 16l3 8-8 2zM48 32l-8 3-2-8zM32 48l-3-8 8-2zM16 32l8-3 2 8z" fill="#b07ad4"/>',
        "revitalize": '<path d="M32 46s-14-8-14-18a8 8 0 0 1 14-5 8 8 0 0 1 14 5c0 10-14 18-14 18z" fill="#d4526a"/>',
        "retribution": '<path d="M18 40c6-16 10-16 14-8 4-12 10-16 16-16-2 8 0 12 6 14-8 2-10 8-8 16-6-4-12-4-16 0-2-6-6-8-12-6z" fill="#5cbfa0"/>',
    }
    glyph = glyphs[sid]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="32" fill="#16131f"/>
<circle cx="32" cy="32" r="28" fill="none" stroke="#e0b15a" stroke-width="2"/>
{glyph}
</svg>'''


def emblem_svg(eid: str) -> str:
    colors = {
        "tank": "#6ea8d6", "fighter": "#e07a3d", "assassin": "#c45b7a",
        "mage": "#7c6bd6", "marksman": "#d4a24a", "support": "#5cbfa0",
    }
    icons = {
        "tank": '<path d="M32 14l14 6v10c0 10-6 16-14 20-8-4-14-10-14-20V20z" fill="#f6f0e4"/>',
        "fighter": '<path d="M30 12h6l2 28h-10z" fill="#f6f0e4"/>',
        "assassin": '<path d="M24 44 L32 14 L40 44 L32 36z" fill="#f6f0e4"/>',
        "mage": '<circle cx="32" cy="30" r="8" fill="#f6f0e4"/>',
        "marksman": '<path d="M16 40c12-2 20-10 28-22" fill="none" stroke="#f6f0e4" stroke-width="3"/><path d="M40 16l8 2-6 6z" fill="#f6f0e4"/>',
        "support": '<path d="M32 18v28M18 32h28" stroke="#f6f0e4" stroke-width="4" stroke-linecap="round"/>',
    }
    c = colors[eid]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<path d="M32 4l24 12v24L32 60 8 40V16z" fill="{c}"/>
<path d="M32 10l18 9v18L32 52 14 37V19z" fill="#16131f"/>
{icons[eid]}
</svg>'''


def catalog():
    items = []
    seen = set()
    for row in ITEMS:
        if row[0] in seen or row[0] == "nod":
            continue
        seen.add(row[0])
        items.append({"id": row[0], "name": row[1], "en": row[2], "kind": row[3]})
    return {
        "version": "2.2.38.12583",
        "season": "43 · Whimsical Tour",
        "released": "16 декабря 2026",
        "notes": NOTES,
        "items": items,
        "spells": [{"id": a, "name": b, "en": c, "cd": d, "text": e} for a, b, c, d, e in SPELLS],
        "emblems": [{"id": a, "name": b, "text": c} for a, b, c in EMBLEMS],
        "talents": [{"id": a, "emblem": b, "name": c, "text": d} for a, b, c, d in TALENTS],
        "heroes": build_heroes(),
    }


HTML = r"""<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>МЛББ Counter — один файл</title>
<style>
:root{--bg:#0c0a12;--surface:#16131f;--surface2:#211c2e;--fg:#f6f0e4;--muted:#b3a89a;--gold:#e0b15a;--line:#3a3148;--danger:#d4526a;--good:#7dcaa5}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 Manrope,system-ui,sans-serif}
h1,h2,h3{font-family:Georgia,serif;font-weight:700;line-height:1.1;margin:0}
button,select,input{font:inherit;color:inherit;background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
button{cursor:pointer}img,svg{display:block}
.wrap{max-width:1100px;margin:0 auto;padding:20px 16px 64px}
.top{display:flex;justify-content:space-between;gap:12px;align-items:end;border-bottom:1px solid var(--line);padding-bottom:14px}
.gold{color:var(--gold)}.muted{color:var(--muted)}.row{display:flex;flex-wrap:wrap;gap:8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px;margin-top:14px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px;text-align:left;width:100%}
.card img,.card svg{width:100%;height:auto;border-radius:10px;aspect-ratio:1}
.tag{font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--gold)}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;margin-top:16px}
.chips span{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:4px 8px;margin:2px}
#q{min-width:180px;flex:1}
.card{cursor:pointer;color:inherit}.card:hover,.card:focus-visible{border-color:var(--gold);outline:none}
.empty{margin-top:16px;padding:20px;border:1px solid var(--line);border-radius:14px;text-align:center;color:var(--muted)}
dialog#modal{width:min(920px,94vw);max-height:92vh;padding:18px;border:1px solid var(--line);border-radius:20px;background:var(--surface);color:var(--fg)}
dialog#modal::backdrop{background:rgba(0,0,0,.72);backdrop-filter:blur(3px)}
.mhead{display:flex;justify-content:flex-end;margin-bottom:8px}
.chip{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:999px;padding:3px 12px 3px 3px;margin:2px;background:var(--surface2)}
.chip img,.chip svg{width:30px;height:30px;border-radius:50%;object-fit:cover}
.slots{list-style:none;padding:0;margin:8px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:14px 10px}.slots li{font-size:.85rem;line-height:1.3}.slots img{display:block;width:60px;height:60px;margin-bottom:6px}.slots b{display:block}
.sec{background:var(--surface2);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-top:12px}
.detail{display:grid;grid-template-columns:180px 1fr;gap:16px}
@media(max-width:700px){.detail{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
  <div class="top">
    <div>
      <div class="tag">Mobile Legends · фанатский гид</div>
      <h1>МЛББ <span class="gold">Counter</span></h1>
      <p class="muted" id="ver"></p>
    </div>
  </div>
  <p class="muted">Один файл для просмотра ростера, сборок, эмблем и боевых спеллов. Учётная запись и свои сборки — в живом сайте, этот файл их не хранит.</p>
  <div class="row" style="margin-top:12px">
    <input id="q" type="search" autocomplete="off" aria-label="Поиск героя" placeholder="Имя героя: Дори, lancelot, Ксавье…"/>
    <select id="role"><option value="">Все роли</option></select>
    <select id="tier"><option value="">Все тиры</option><option>S+</option><option>S</option><option>A</option><option>B</option><option>C</option></select>
  </div>
  <p class="muted" id="count" role="status"></p>
  <div id="grid" class="grid"></div>
  <dialog id="modal" aria-label="Герой"><div class="mhead"><button id="mclose" aria-label="Закрыть">✕</button></div><div id="detail"></div></dialog>
  <h2 style="margin-top:28px">Боевые спеллы</h2>
  <div id="spells" class="grid"></div>
  <h2 style="margin-top:28px">Эмблемы</h2>
  <div id="emblems" class="grid"></div>
</div>
<script>
const DATA = __DATA__;
const $=s=>document.querySelector(s);
const roleName={tank:"Танк",fighter:"Боец",assassin:"Убийца",mage:"Маг",marksman:"Стрелок",support:"Поддержка"};
$("#ver").textContent=`Патч ${DATA.version} · Сезон ${DATA.season} · ${DATA.released}`;
for(const [id,name] of Object.entries(roleName)){const o=document.createElement("option");o.value=id;o.textContent=name;$("#role").appendChild(o)}
const itemName=id=>(DATA.items.find(x=>x.id===id)||{}).name||id;
const spellName=id=>{const s=DATA.spells.find(x=>x.id===id);return s?`${s.name} · ${s.en}`:id};
const embName=id=>(DATA.emblems.find(x=>x.id===id)||{}).name||id;
const talName=id=>(DATA.talents.find(x=>x.id===id)||{}).name||id;
function heroArt(h){return h.art.startsWith("data:")||h.art.endsWith(".svg")?`<img alt="" src="${h.art.startsWith("<")?"":h.art}"/>`:""; }
function cardArt(h){
  if(h.svg) return h.svg;
  return `<img alt="${h.name}" src="${h.art}"/>`;
}
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const laneName={gold:"Золотая",exp:"Опыт",mid:"Мид",jungle:"Лес",roam:"Роум"};
const laneLabel=l=>l.split("/").map(x=>laneName[x]||x).join(" · ");
const RU="йцукенгшщзхъфывапролджэячсмитьбю",EN="qwertyuiop[]asdfghjkl;'zxcvbnm,.";
const E2R=new Map([...EN].map((c,i)=>[c,RU[i]])),R2E=new Map([...RU].map((c,i)=>[c,EN[i]]));
const ALIAS={alice:["алиса"],bane:["бейн"],natalia:["наталия"],freya:["фрейя"],chou:["чу"],karrie:["кэрри","кери"],jawhead:["джавхед"],kaja:["кая"],thamuz:["туэмус","туемус"],badang:["бадан"],phoveus:["фовеус"],dyrroth:["дирот"],popol:["попол","пополь","попол и купа","kupa"],yuzhong:["юй чжун","юйчжун"],xavier:["ксавье"],beatrix:["битрикс"],hylos:["хилос"],change:["чан э","чанэ"],yisunshin:["ли сунсин","yi sun shin","сунсин"],xborg:["борг","иксборг"],lapulapu:["лапу","lapu"],luoyi:["луо и","луои"],suyou:["суйо"],cecilion:["цецилион"],helcurt:["хелкурт"],moskov:["московь"],rafaela:["рафаэлла"],guinevere:["гвинивер"]};
const norm=t=>t.toLowerCase().replace(/ё/g,"е").replace(/э/g,"е").replace(/й/g,"и").replace(/[ьъ'’`´]/g,"").replace(/[^a-zа-я0-9]/g,"");
const swap=t=>[...t.toLowerCase()].map(c=>E2R.get(c)||R2E.get(c)||c).join("");
DATA.heroes.forEach(h=>{h._k=[h.name,h.en,h.id,...(ALIAS[h.id]||[])].map(norm).filter(Boolean)});
function sc(h,q){let b=0;for(const k of h._k){if(k===q)return 4;if(k.startsWith(q))b=Math.max(b,3);else if(k.includes(q))b=Math.max(b,1)}return b}
function find(list,raw){
  const q=norm(raw);if(!q)return list;
  const run=n=>list.map((h,i)=>({h,i,s:sc(h,n)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s||a.i-b.i).map(x=>x.h);
  const d=run(q);if(d.length)return d;
  const w=norm(swap(raw));return w&&w!==q?run(w):[];
}
function draw(){
  const role=$("#role").value,tier=$("#tier").value;
  const base=DATA.heroes.filter(h=>(!role||h.role===role||h.sub===role)&&(!tier||h.tier===tier));
  const list=find(base,$("#q").value);
  $("#count").textContent=`Найдено: ${list.length}`;
  $("#grid").innerHTML=list.length?list.map(h=>`<button class="card" data-id="${h.id}">${cardArt(h)}<div class="tag">${h.tier}${h.tag?` · ${h.tag}`:""}</div><strong>${esc(h.name)}</strong><div class="muted">${roleName[h.role]}</div></button>`).join(""):`<div class="empty" style="grid-column:1/-1">Никого не нашлось. Проверь написание или сбрось фильтры.</div>`;
  $("#grid").querySelectorAll("button.card").forEach(b=>b.onclick=()=>openHero(b.dataset.id));
}
function openHero(id){
  const h=DATA.heroes.find(x=>x.id===id);if(!h)return;
  const counters=h.counters.map(c=>DATA.heroes.find(x=>x.id===c)).filter(Boolean).map(c=>`<button class="chip" data-id="${c.id}">${cardArt(c)}${esc(c.name)}</button>`).join("");
  $("#detail").innerHTML=`<div class="detail"><div>${cardArt(h)}</div><div>
    <div class="tag">${h.tier} · ${roleName[h.role]}${h.sub?" / "+roleName[h.sub]:""} · ${laneLabel(h.lane)}</div>
    <h2>${esc(h.name)} <span class="muted">${esc(h.en)}</span></h2>
    <p>${h.blurb}</p>
    ${h.note?`<p class="gold">${h.note}</p>`:""}</div></div>
    <div class="sec"><h3>Навыки</h3><ul>${h.skills.map(s=>`<li><strong class="gold">${s.name}.</strong> ${s.text}</li>`).join("")}</ul></div>
    <div class="sec"><h3>Сборка</h3><ul class="slots">${[...h.items.map((i,n)=>[i,"Слот "+(n+1)]),...(h.sit?[[h.sit,"Ситуативно"]]:[])].map(([i,l])=>{const it=DATA.items.find(x=>x.id===i)||{};return `<li><img src="${it.icon||""}" alt="" width="60" height="60"><b${l==="Ситуативно"?' class="gold"':""}>${l}</b><span class="muted">${esc(it.name||i)}<br>(${esc(it.en||"")})</span></li>`}).join("")}</ul></div>
    <div class="sec"><h3>Эмблема и спелл</h3><p><strong>${embName(h.emblem)}</strong>, талант ${talName(h.talent)}.</p><p><strong>${spellName(h.spell)}</strong></p></div>
    <div class="sec"><h3>Контрпики</h3><div>${counters||"—"}</div><p class="muted">Силён против: ${h.strong}</p></div>`;
  $("#detail").querySelectorAll(".chip").forEach(b=>b.onclick=()=>openHero(b.dataset.id));
  const m=$("#modal");if(!m.open)m.showModal();m.scrollTo(0,0);
}
$("#mclose").onclick=()=>$("#modal").close();
$("#modal").addEventListener("click",e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
$("#spells").innerHTML=DATA.spells.map(s=>`<article class="card">${s.svg||""}<div class="tag">${s.cd}</div><strong>${s.name}</strong><div class="muted">${s.en}</div><p>${s.text}</p></article>`).join("");
$("#emblems").innerHTML=DATA.emblems.map(e=>`<article class="card">${e.svg||""}<strong>${e.name}</strong><p class="muted">${e.text}</p><p>${DATA.talents.filter(t=>t.emblem===e.id).map(t=>t.name).join(" · ")}</p></article>`).join("");
$("#q").oninput=draw; $("#role").onchange=draw; $("#tier").onchange=draw; draw();
</script>
</body></html>
"""


def main():
    HERO_DIR.mkdir(parents=True, exist_ok=True)
    SPELL_DIR.mkdir(parents=True, exist_ok=True)
    EMBLEM_DIR.mkdir(parents=True, exist_ok=True)
    data = catalog()
    ids = {h["id"] for h in data["heroes"]}
    item_ids = {i["id"] for i in data["items"]}
    spell_ids = {s["id"] for s in data["spells"]}
    emb_ids = {e["id"] for e in data["emblems"]}
    tal_ids = {t["id"] for t in data["talents"]}
    for h in data["heroes"]:
        for c in h["counters"]:
            if c not in ids:
                raise SystemExit(f"{h['id']} counter missing {c}")
        for it in h["items"] + [h["sit"]]:
            if it not in item_ids:
                raise SystemExit(f"{h['id']} item missing {it}")
        if h["spell"] not in spell_ids or h["emblem"] not in emb_ids or h["talent"] not in tal_ids:
            raise SystemExit(f"{h['id']} bad loadout {h['spell']} {h['emblem']} {h['talent']}")
        if not (HERO_DIR / f"{h['id']}.png").exists():
            raise SystemExit(f"нет арта public/heroes/{h['id']}.png")
    for sid, *_ in SPELLS:
        (SPELL_DIR / f"{sid}.svg").write_text(spell_svg(sid), encoding="utf-8")
    for eid, *_ in EMBLEMS:
        (EMBLEM_DIR / f"{eid}.svg").write_text(emblem_svg(eid), encoding="utf-8")

    gen = ROOT / "src" / "data" / "catalog.gen.ts"
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    gen.write_text(
        'import type { Catalog } from "./types";\nexport const catalog: Catalog = '
        + payload
        + ";\n",
        encoding="utf-8",
    )

    # standalone file: inline svg + raster portraits
    stand = json.loads(payload)
    for h in stand["heroes"]:
        rel = h["art"].lstrip("/")
        p = ROOT / "public" / rel.split("/", 1)[-1] if False else ROOT / "public" / Path(h["art"].lstrip("/"))
        # art is /heroes/x
        p = ROOT / "public" / h["art"].lstrip("/")
        if p.suffix == ".svg":
            h["svg"] = p.read_text(encoding="utf-8").replace("<svg ", '<svg style="width:100%;height:auto;border-radius:10px" ', 1)
            h["art"] = ""
        else:
            mime = "image/jpeg" if p.suffix == ".jpg" else "image/png"
            b64 = base64.b64encode(p.read_bytes()).decode()
            h["art"] = f"data:{mime};base64,{b64}"
            h["svg"] = ""
    for it in stand["items"]:
        for ext, mime in ((".png", "image/png"), (".svg", "image/svg+xml")):
            f = ROOT / "public" / "items" / f"{it['id']}{ext}"
            if f.exists():
                it["icon"] = f"data:{mime};base64," + base64.b64encode(f.read_bytes()).decode()
                break
        else:
            it["icon"] = ""
    for s in stand["spells"]:
        raw = (SPELL_DIR / f"{s['id']}.svg").read_text(encoding="utf-8")
        s["svg"] = raw.replace("<svg ", '<svg style="width:72px;height:72px" ', 1)
    for e in stand["emblems"]:
        raw = (EMBLEM_DIR / f"{e['id']}.svg").read_text(encoding="utf-8")
        e["svg"] = raw.replace("<svg ", '<svg style="width:72px;height:72px" ', 1)
    html = HTML.replace("__DATA__", json.dumps(stand, ensure_ascii=False, separators=(",", ":")))
    (ROOT / "public" / "spravochnik.html").write_text(html, encoding="utf-8")
    print(f"heroes {len(data['heroes'])} html { (ROOT/'public'/'spravochnik.html').stat().st_size }")


if __name__ == "__main__":
    main()
