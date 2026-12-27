"""Builds the town, checks every place can be reached, and draws town-map.png and town.json.
Run: python3 design/draw_map.py"""

import json
import random
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
W, H, T = 44, 30, 32  # tiles across, tiles down, pixels per tile in the picture
GRASS, ROAD, WATER, BRIDGE, WALL, TREE, DOOR = ".", "=", "~", "#", "B", "T", "D"

# id, name, chapter it matters in, x, y, width, height, roof, wall
PLACES = [
    (1, "Hostel", "rooms inside", 2, 3, 6, 5, "#8c5a3c", "#e9d3a7"),
    (2, "Polytechnic and canteen", "rooms inside", 13, 3, 8, 5, "#a3262a", "#f0dfb8"),
    (3, "Sitara Sweets", "snacks", 2, 10, 6, 4, "#2b4c7e", "#eee6d2"),
    (4, "Pyare Pets", "pets", 13, 10, 4, 4, "#2f6b4f", "#dfe6cf"),
    (5, "Bazaar", "trays, chai, things for home", 18, 10, 5, 4, "#e8a317", "#f3e0b0"),
    (6, "Home and Baba's cycle shop", "your bed, and rides", 2, 20, 7, 5, "#b5532a", "#f1d9ae"),
    (7, "Bus stand", "map and travel", 13, 22, 6, 4, "#5b6770", "#d9dcd6"),
    (8, "Nirmaan Works", "rooms inside", 27, 3, 6, 6, "#4a5d7a", "#e3e6e8"),
    (9, "Pillai uncle's house", "rooms inside", 37, 4, 6, 5, "#7a3b69", "#f0dccb"),
    (10, "Rocky Fashion", "clothes", 28, 10, 5, 4, "#d9480f", "#ffe8cc"),
    (11, "Ice cream booth", "always sold out", 37, 11, 3, 3, "#1f6f78", "#e4f1f1"),
    (12, "Government hospital", "rooms inside", 37, 18, 6, 6, "#c9d6df", "#ffffff"),
]
ROADS = [  # x, y, width, height
    (1, 14, 42, 2), (10, 4, 2, 23), (34, 4, 2, 22),
    (4, 8, 7, 1), (11, 8, 7, 1), (5, 25, 6, 1), (11, 26, 6, 1),
    (30, 9, 5, 1), (35, 9, 6, 1), (35, 24, 6, 1), (12, 19, 5, 1),
]
CANAL = (24, 0, 2, 30)
BRIDGE_AT = [(24, 14), (25, 14), (24, 15), (25, 15)]
BANYAN = (17, 18)
POND = (28, 20, 4, 4)


def build():
    grid = [[GRASS] * W for _ in range(H)]

    def fill(x, y, w, h, tile):
        for j in range(y, y + h):
            for i in range(x, x + w):
                grid[j][i] = tile

    fill(*CANAL, WATER)
    fill(*POND, WATER)
    for road in ROADS:
        fill(*road, ROAD)
    for x, y in BRIDGE_AT:
        grid[y][x] = BRIDGE
    doors = {}
    for pid, _, _, x, y, w, h, _, _ in PLACES:
        for j in range(y, y + h):
            for i in range(x, x + w):
                assert grid[j][i] == GRASS, f"place {pid} covers {grid[j][i]} at {i},{j}"
        fill(x, y, w, h, WALL)
        door = (x + w // 2, y + h - 1)
        grid[door[1]][door[0]] = DOOR
        doors[pid] = door
    bx, by = BANYAN
    fill(bx, by, 3, 3, TREE)
    rng = random.Random(7)
    for _ in range(150):
        i, j = rng.randrange(W), rng.randrange(H)
        near = [grid[b][a] for a in range(max(0, i - 1), min(W, i + 2)) for b in range(max(0, j - 1), min(H, j + 2))]
        if grid[j][i] == GRASS and not set(near) & {ROAD, DOOR, WATER, WALL}:
            grid[j][i] = TREE
    grid[17][14] = GRASS  # keeps the view from the tapri clear
    return grid, doors


def reach(grid, start, bridge_open):
    ok = {GRASS, ROAD, DOOR} | ({BRIDGE} if bridge_open else set())
    dist, todo = {start: 0}, deque([start])
    while todo:
        x, y = todo.popleft()
        for i, j in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= i < W and 0 <= j < H and (i, j) not in dist and grid[j][i] in ok:
                dist[(i, j)] = dist[(x, y)] + 1
                todo.append((i, j))
    return dist


def check(grid, doors):
    old = reach(grid, doors[1], False)
    full = reach(grid, doors[1], True)
    west = {p[0] for p in PLACES if p[3] < CANAL[0]}
    assert all((d in old) == (pid in west) for pid, d in doors.items()), "bridge gate is leaking"
    assert all(d in full for d in doors.values()), "a place can't be reached"
    from_room = reach(grid, doors[9], True)
    print("steps from hostel:", {pid: full[d] for pid, d in doors.items()})
    print("steps from room:  ", {pid: from_room[d] for pid, d in doors.items()})


def font(size, bold=True):
    for path in (f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf", "arialbd.ttf" if bold else "arial.ttf"):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default(size)


def shade(color, k):
    c = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    return tuple(max(0, min(255, int(v * k))) for v in c)


def tree(d, x, y, s=T):
    d.ellipse((x + 3, y + s - 9, x + s - 3, y + s - 1), fill="#5f8a45")
    d.rectangle((x + s * .42, y + s * .6, x + s * .6, y + s - 4), fill="#6b4a2f")
    d.ellipse((x + 2, y + 1, x + s - 2, y + s * .74), fill="#2f6b3c")
    d.ellipse((x + 6, y + 3, x + s * .62, y + s * .46), fill="#4b8f4e")


def person(d, x, y, shirt, hair="#2a1d17"):
    d.ellipse((x + 6, y + 25, x + 26, y + 31), fill="#00000030")
    d.rectangle((x + 11, y + 22, x + 15, y + 29), fill="#33415c")
    d.rectangle((x + 17, y + 22, x + 21, y + 29), fill="#33415c")
    d.rectangle((x + 9, y + 13, x + 23, y + 23), fill=shirt)
    d.rectangle((x + 10, y + 4, x + 22, y + 14), fill="#b57b4f")
    d.rectangle((x + 9, y + 2, x + 23, y + 7), fill=hair)
    d.rectangle((x + 13, y + 9, x + 14, y + 11), fill="#1d1410")
    d.rectangle((x + 18, y + 9, x + 19, y + 11), fill="#1d1410")


def scene(grid, doors, labels=True):
    img = Image.new("RGB", (W * T, H * T), "#8fbf6a")
    d = ImageDraw.Draw(img, "RGBA")
    rng = random.Random(3)
    for y in range(H):
        for x in range(W):
            px, py, t = x * T, y * T, grid[y][x]
            if t in (ROAD, BRIDGE, DOOR):
                d.rectangle((px, py, px + T, py + T), fill="#d9bd8b" if t != BRIDGE else "#a87445")
                for _ in range(3):
                    a, b = rng.randrange(T - 3), rng.randrange(T - 3)
                    d.rectangle((px + a, py + b, px + a + 2, py + b + 2), fill="#c6a873" if t != BRIDGE else "#8a5c33")
                if t == BRIDGE:
                    for k in range(0, T, 8):
                        d.line((px + k, py, px + k, py + T), fill="#7d522d", width=1)
            elif t == WATER:
                d.rectangle((px, py, px + T, py + T), fill="#4f9fb8")
                a = rng.randrange(4, 14)
                d.line((px + a, py + a, px + a + 10, py + a), fill="#8fd0de", width=2)
            else:
                for _ in range(4):
                    a, b = rng.randrange(T - 4), rng.randrange(T - 5)
                    d.line((px + a, py + b + 4, px + a + 2, py + b), fill="#79ab57", width=1)
    for pid, _, _, x, y, w, h, roof, wall in PLACES:
        a, b, c, e = x * T, y * T, (x + w) * T, (y + h) * T
        cut = b + int((e - b) * .5)
        d.rectangle((a + 6, b + 8, c + 7, e + 5), fill="#00000038")
        d.rectangle((a + 3, cut, c - 3, e), fill=wall, outline=shade(wall, .6), width=2)
        d.rectangle((a, b + 4, c, cut + 6), fill=roof, outline=shade(roof, .55), width=2)
        for k in range(b + 14, cut + 4, 10):
            d.line((a + 2, k, c - 2, k), fill=shade(roof, .82), width=2)
        dx, dy = doors[pid]
        for wx in range(x, x + w):
            if wx != dx and (wx - x) % 2 == (0 if w % 2 else 1):
                d.rectangle((wx * T + 8, cut + 16, wx * T + 24, cut + 32), fill="#8ec5d6", outline=shade(wall, .5), width=2)
        d.rectangle((dx * T + 6, e - 34, dx * T + 26, e), fill="#5a3a22", outline="#2f1d10", width=2)
        d.ellipse((dx * T + 20, e - 18, dx * T + 23, e - 15), fill="#e8a317")
        if pid in (5, 10):
            for k, sx in enumerate(range(a, c, 16)):
                d.rectangle((sx, cut + 6, min(sx + 16, c), cut + 16), fill="#a3262a" if k % 2 else "#fff4dc")
        if pid == 12:
            mx, my = (a + c) // 2, b + 34
            d.rectangle((mx - 5, my - 16, mx + 5, my + 16), fill="#c92a2a")
            d.rectangle((mx - 16, my - 5, mx + 16, my + 5), fill="#c92a2a")
    bx, by = BANYAN
    for y in range(H):
        for x in range(W):
            if grid[y][x] == TREE and not (bx <= x < bx + 3 and by <= y < by + 3):
                tree(d, x * T, y * T)
    tree(d, bx * T, by * T, T * 3)
    for x, y, c in ((5, 14, "#e8a317"), (4, 15, "#2b4c7e"), (6, 15, "#2f6b4f"), (19, 14, "#a3262a"), (21, 15, "#5b6770"),
                    (30, 14, "#d9480f"), (16, 19, "#f4f1e6"), (6, 25, "#7a5c3e"), (34, 19, "#1f6f78"), (15, 26, "#b5532a")):
        person(d, x * T, y * T, c)
    if labels:
        for pid, _, _, x, y, w, *_ in PLACES:
            cx, cy = (x + w / 2) * T, y * T - 4
            d.ellipse((cx - 19, cy - 19, cx + 19, cy + 19), fill="#a3262a", outline="#fff4dc", width=3)
            d.text((cx, cy), str(pid), font=font(19), fill="#fff4dc", anchor="mm")
        cx, cy = 25 * T, 17 * T + 14
        d.rounded_rectangle((cx - 108, cy - 34, cx + 108, cy + 8), 6, fill="#fff4dc", outline="#7d522d", width=3)
        d.text((cx, cy - 13), "Bridge", font=font(14), fill="#3b2a1a", anchor="mm")
        d.text(((bx + 1.5) * T, (by + 3) * T + 12), "Masterji", font=font(15), fill="#20351f", anchor="mm")
    return img


def poster(town):
    pad, side = 34, 470
    img = Image.new("RGB", (town.width + side + pad * 3, town.height + pad * 2 + 70), "#f4e9cf")
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, img.width, 74), fill="#a3262a")
    d.text((pad, 37), "PHULERA", font=font(34), fill="#fff4dc", anchor="lm")
    d.text((img.width - pad, 37), "Phulera Chai: town map", font=font(18, False), fill="#fff4dc", anchor="rm")
    img.paste(town, (pad, 70 + pad))
    d.rectangle((pad - 3, 67 + pad, pad + town.width + 2, 72 + pad + town.height), outline="#3b2a1a", width=3)
    x, y = town.width + pad * 2, 70 + pad
    for title, west in (("West of the canal", True), ("East of the canal", False)):
        d.text((x, y), title, font=font(21), fill="#a3262a")
        y += 42
        for pid, name, when, px, *_ in PLACES:
            if (px < CANAL[0]) != west:
                continue
            d.ellipse((x, y, x + 34, y + 34), fill="#a3262a")
            d.text((x + 17, y + 17), str(pid), font=font(16), fill="#fff4dc", anchor="mm")
            d.text((x + 48, y - 1), name, font=font(17), fill="#2b1d12")
            d.text((x + 48, y + 20), when, font=font(14, False), fill="#6b5236")
            y += 55
        y += 22
    d.text((x, y), "Walk with arrow keys or the on-screen pad.", font=font(14, False), fill="#6b5236")
    d.text((x, y + 22), "One square is one step.", font=font(14, False), fill="#6b5236")
    return img


if __name__ == "__main__":
    grid, doors = build()
    check(grid, doors)
    names = {p[0]: p[1] for p in PLACES}
    (HERE / "town.json").write_text(json.dumps({
        "width": W, "height": H,
        "tiles": {".": "grass", "=": "road", "~": "water", "#": "bridge", "B": "wall", "T": "tree", "D": "door"},
        "rows": ["".join(r) for r in grid],
        "places": [{"id": i, "name": names[i], "door": list(doors[i])} for i in names],
    }, indent=1))
    town = scene(grid, doors)
    poster(town).save(HERE / "town-map.png")
    print("saved", poster(town).size)
