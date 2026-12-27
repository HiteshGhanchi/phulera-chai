"""Sculpts everything on the tapri and bakes its surfaces. All made here, no outside models.

  blender -b -P design/tapri.py -- src/assets/cart.glb "" cart,counter,awning
  blender -b -P design/tapri.py -- src/assets/things.glb "" cup,pot,stove,tray,sugar,leaves,spoon,milk,water,bucket,cashbox,note,coin,jar

Arguments: output file, a preview picture (or ""), and which parts to make.

x is right, y is away from the seller, z is up. One unit is one square of the town."""
import json
import math
import os
import random
import struct
import sys

import bpy
from mathutils import Vector, noise

args = sys.argv[sys.argv.index("--") + 1:]
OUT, SHOT, ONLY = os.path.abspath(args[0]), args[1] if len(args) > 1 else "", args[2].split(",") if len(args) > 2 else None
random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
TAU = 2 * math.pi


class Nodes:
    def __init__(s, tree): s.t = tree
    def add(s, kind, *inputs, **props):
        n = s.t.nodes.new("ShaderNode" + kind)
        for k, v in props.items(): setattr(n, k, v)
        for i, v in enumerate(inputs): s.put(n, i, v)
        return n
    def put(s, n, i, v):
        if v is None: return
        if isinstance(v, bpy.types.Node): v = v.outputs[0]
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, n.inputs[i])
        else: n.inputs[i].default_value = v
    def math(s, op, *a): return s.add("Math", *a, operation=op).outputs[0]
    def ramp(s, x, *stops):
        n = s.add("ValToRGB", x); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position, q.color = p, (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        return n.outputs[0]
    def mix(s, f, a, b, how="MIX"):
        a, b = ((*q, 1) if isinstance(q, tuple) and len(q) == 3 else q for q in (a, b)); n = s.add("MixRGB", f, a, b); n.blend_type = how; return n.outputs[0]
    def noise(s, scale, detail=8, rough=.6, stretch=(1, 1, 1)):
        n = s.add("TexNoise", s.add("Mapping", s.at, None, None, stretch)); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough; return n.outputs[0]
    def cells(s, scale, feature="F1"):
        n = s.add("TexVoronoi", s.at, feature=feature); n.inputs["Scale"].default_value = scale; return n
    def bump(s, b, *layers):
        """Each layer is a height and how deep it goes."""
        last = None
        for h, depth in layers:
            n = s.add("Bump"); n.inputs["Strength"].default_value = 1; n.inputs["Distance"].default_value = depth; s.put(n, "Height", h); s.put(n, "Normal", last); last = n
        s.put(b, "Normal", last)
    def edges(s, reach=.012):
        """1 on sharp outer edges, where things rub."""
        n = s.add("AmbientOcclusion"); n.inside = True; n.samples = 3; n.inputs["Distance"].default_value = reach; return s.math("SUBTRACT", 1., n.outputs["AO"])
    def corners(s, reach=.05):
        """1 in corners, where dirt collects."""
        n = s.add("AmbientOcclusion"); n.samples = 3; n.inputs["Distance"].default_value = reach; return s.math("SUBTRACT", 1., n.outputs["AO"])


def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = Nodes(m.node_tree); n.at = n.add("TexCoord").outputs["Object"]; n.xyz = n.add("SeparateXYZ", n.at).outputs
    return m, n, m.node_tree.nodes["Principled BSDF"]


def metal(name, light, dark, rough=.3, hammer=0., soot=None, metallic=1., dirt=.7):
    """Used metal: scratches, dull patches, hammer marks, and soot up to a height."""
    m, n, b = material(name); patch, line = n.noise(9, 10), n.noise(40, 6, .7, (1, 1, 12)); c = n.mix(n.ramp(patch, (.35, 0.), (.65, 1.)), light, dark)
    c = n.mix(n.math("MULTIPLY", n.ramp(n.corners(), (.25, 0.), (.75, 1.)), dirt), c, tuple(q * .28 for q in dark)); r = n.math("ADD", rough, n.math("MULTIPLY", n.math("SUBTRACT", patch, .4), .5)); k = metallic
    c = n.mix(n.math("MULTIPLY", n.ramp(n.edges(), (.35, 0.), (.7, 1.)), .5), c, tuple(min(1, q * 1.3) for q in light))
    if soot:
        z0, z1 = soot; s = n.ramp(n.math("ADD", n.math("DIVIDE", n.math("SUBTRACT", n.xyz[2], z0), z1 - z0), n.math("MULTIPLY", n.math("SUBTRACT", n.noise(14, 9), .5), 1.4)), (.25, 1.), (.85, 0.))
        c = n.mix(s, c, (.012, .01, .01)); r = n.math("ADD", r, n.math("MULTIPLY", s, .45)); k = n.math("SUBTRACT", metallic, n.math("MULTIPLY", s, .85 * metallic))
    n.put(b, "Base Color", c); n.put(b, "Roughness", r); n.put(b, "Metallic", k); dots = n.cells(hammer or 30).outputs["Distance"]
    n.bump(b, (dots, .006 if hammer else .0001), (line, .0008), (patch, .002)); return m


def painted(name, colors, under, chips=.5, gloss=.45, under_metal=0., scale=5., grain=(1, 1, 1), streak=0.):
    """Paint over something else. It has peeled, and you can see how thick it was."""
    m, n, b = material(name); big, small = n.noise(scale, 12, .68), n.noise(scale * 5, 6)
    where = n.math("ADD", n.math("ADD", big, n.math("MULTIPLY", n.edges(.014), .28)), n.math("MULTIPLY", n.math("SUBTRACT", small, .5), .12)); peel = n.ramp(where, (chips - .004, 0.), (chips + .004, 1.))
    paint = n.mix(n.ramp(n.noise(scale * .6, 5), (.35, 0.), (.65, 1.)), *colors); fibre = n.noise(scale * 4, 9, .65, grain)
    sun = n.ramp(n.noise(scale * 1.4, 9, .7), (.45, (1.,) * 3), (.7, (.72,) * 3)); paint = n.mix(1., paint, sun, "MULTIPLY"); below = n.mix(n.ramp(fibre, (.3, 0.), (.7, 1.)), *under)
    lip = n.ramp(where, (chips - .045, 0.), (chips - .006, 1.), (chips + .002, 0.)); paint = n.mix(n.math("MULTIPLY", lip, .35), paint, (.95, .9, .8)); c = n.mix(peel, paint, below)
    dirt = n.math("MULTIPLY", n.ramp(n.corners(.08), (.2, 0.), (.8, 1.)), .75); c = n.mix(dirt, c, (.05, .032, .022))
    if streak: c = n.mix(n.math("MULTIPLY", n.ramp(n.noise(11, 7, .6, (1, 1, .06)), (.5, 0.), (.75, 1.)), streak), c, (.10, .05, .03))
    n.put(b, "Base Color", c); n.put(b, "Roughness", n.math("ADD", gloss, n.math("ADD", n.math("MULTIPLY", peel, .3), n.math("MULTIPLY", n.math("SUBTRACT", small, .5), .3)))); n.put(b, "Metallic", n.math("MULTIPLY", peel, under_metal))
    n.bump(b, (fibre, .004), (n.math("SUBTRACT", 1., peel), .006), (small, .0015)); return m


def wood(name, light, dark, along=(.06, 1, 1), rough=.62, rings=True):
    """Boards darkened by years of spilled tea."""
    m, n, b = material(name); fibre, wave = n.noise(26, 11, .7, along), n.noise(3.2, 5, .5, along); line = n.math("FRACT", n.math("MULTIPLY", wave, 11.)); c = n.mix(n.ramp(n.math("ADD", n.math("MULTIPLY", fibre, .7), n.math("MULTIPLY", line, .3)), (.25, 0.), (.75, 1.)), dark, light)
    stain = n.ramp(n.noise(3.4, 12, .66), (.42, (1.,) * 3), (.52, (.8,) * 3), (.55, (.52,) * 3), (.6, (.72,) * 3)); c = n.mix(1., c, stain, "MULTIPLY")
    if rings:  # where wet cups stood
        v = n.cells(5.5); d = v.outputs["Distance"]; ring = n.ramp(d, (.24, 0.), (.262, 1.), (.285, .35), (.30, 0.)); lucky = n.math("GREATER_THAN", n.add("SeparateXYZ", v.outputs["Color"]).outputs[0], .55); c = n.mix(n.math("MULTIPLY", n.math("MULTIPLY", ring, lucky), n.ramp(n.noise(12, 5), (.35, .15), (.6, .75))), c, (.07, .03, .012))
    c = n.mix(n.math("MULTIPLY", n.ramp(n.corners(.03), (.2, 0.), (.7, 1.)), .85), c, (.02, .012, .008)); c = n.mix(n.math("MULTIPLY", n.ramp(n.edges(.012), (.3, 0.), (.7, 1.)), .5), c, tuple(q * 1.5 for q in light))
    n.put(b, "Base Color", c); n.put(b, "Roughness", n.math("SUBTRACT", rough + .1, n.math("MULTIPLY", n.ramp(n.noise(4, 9), (.45, 0.), (.6, 1.)), .25))); n.bump(b, (fibre, .005), (line, .0015)); return m


def clay(name, light, dark):
    m, n, b = material(name); fine, spots = n.noise(60, 6), n.cells(75).outputs["Distance"]; c = n.mix(n.ramp(n.noise(11, 9), (.3, 0.), (.7, 1.)), light, dark); c = n.mix(n.ramp(spots, (.1, .55), (.2, 0.)), c, tuple(q * .5 for q in dark))
    c = n.mix(n.math("MULTIPLY", n.ramp(n.noise(16, 10, .6, (1, 1, .3)), (.55, 0.), (.7, 1.)), .5), c, (.12, .045, .02)); c = n.mix(n.math("MULTIPLY", n.ramp(n.edges(.006), (.3, 0.), (.7, 1.)), .4), c, tuple(min(1, q * 1.4) for q in light))
    n.put(b, "Base Color", c); b.inputs["Roughness"].default_value = .82; n.bump(b, (fine, .0014), (spots, .0009)); return m


def grains(name, light, dark, size, shine):
    m, n, b = material(name); v = n.cells(size); n.put(b, "Base Color", n.mix(n.add("SeparateXYZ", v.outputs["Color"]).outputs[1], light, dark)); b.inputs["Roughness"].default_value = shine; n.bump(b, (v.outputs["Distance"], .006)); return m


def cloth(name):
    """Striped awning: faded, stained, with a loose weave."""
    m, n, b = material(name); s = n.ramp(n.math("FRACT", n.math("MULTIPLY", n.math("ADD", n.xyz[0], 5.), 3.03)), (.49, 0.), (.51, 1.)); c = n.mix(s, (.62, .035, .03), (.86, .74, .52)); c = n.mix(1., c, n.ramp(n.noise(2.4, 12, .7), (.4, (1.,) * 3), (.56, (.78,) * 3), (.6, (.5,) * 3), (.68, (.8,) * 3)), "MULTIPLY")
    a, d = (n.math("SINE", n.math("MULTIPLY", n.xyz[i], 700.)) for i in (0, 1)); n.put(b, "Base Color", n.mix(n.ramp(n.noise(1.5, 6), (.45, 0.), (.75, .35)), c, (.8, .62, .5))); b.inputs["Roughness"].default_value = .95; n.bump(b, (n.math("ADD", a, d), .0006), (n.noise(6, 8), .02)); return m


# ---- shapes ----------------------------------------------------------------------------------------------
class Part:
    """Collects shapes into one model."""
    def __init__(s, name): s.name, s.v, s.f, s.m, s.mats, s.sharp = name, [], [], [], [], []
    def add(s, vf, m, bend=None, flat=False):
        v, f = vf; k = len(s.v); s.v += [bend(Vector(p)) if bend else Vector(p) for p in v]; s.f += [tuple(i + k for i in q) for q in f]
        if m not in s.mats: s.mats.append(m)
        s.m += [s.mats.index(m)] * len(f); s.sharp += [flat] * len(f); return s
    def build(s):
        d = bpy.data.meshes.new(s.name); d.from_pydata(s.v, [], s.f)
        for m in s.mats: d.materials.append(m)
        d.polygons.foreach_set("material_index", s.m); d.polygons.foreach_set("use_smooth", [not q for q in s.sharp]); d.update(); d.validate()
        o = bpy.data.objects.new(s.name, d); S.collection.objects.link(o); return o


def lathe(profile, seg=48, at=(0, 0, 0)):
    """Turns a line of (radius, height) round, like clay on a wheel."""
    v, f, n = [], [], len(profile)
    for r, z in profile: v += [(at[0] + r * math.cos(TAU * i / seg), at[1] + r * math.sin(TAU * i / seg), at[2] + z) for i in range(seg)]
    for j in range(n - 1): f += [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for i in range(seg)]
    return v, f


def curve(points, n=8):
    p = [Vector(q) for q in points]; p = [p[0] * 2 - p[1], *p, p[-1] * 2 - p[-2]]; out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]; out += [.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for t in (k / n for k in range(n))]
    return out + [p[-2]]


def tube(path, radius, seg=10, squash=1., up=(0, 0, 1)):
    path = [Vector(p) for p in path]; v, f, N, up = [], [], len(path), Vector(up)
    for i, p in enumerate(path):
        t = (path[min(i + 1, N - 1)] - path[max(i - 1, 0)]).normalized(); a = up - t * up.dot(t); a = (a if a.length > .01 else t.orthogonal()).normalized(); b = t.cross(a); r = radius(i / (N - 1)) if callable(radius) else radius
        v += [p + a * math.cos(w) * r * squash + b * math.sin(w) * r for w in (TAU * k / seg for k in range(seg))]
    for i in range(N - 1): f += [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for k in range(seg)]
    return v, f + [tuple(reversed(range(seg))), tuple(range((N - 1) * seg, N * seg))]


def ring(r, thick, z, seg=40, at=(0, 0)):
    p = [Vector((at[0] + r * math.cos(TAU * i / seg), at[1] + r * math.sin(TAU * i / seg), z)) for i in range(seg)]; v, f, k = [], [], 8
    for i, q in enumerate(p):
        o = (q - Vector((at[0], at[1], z))).normalized(); v += [q + o * math.cos(w) * thick + Vector((0, 0, math.sin(w) * thick)) for w in (TAU * j / k for j in range(k))]
    return v, [(i * k + j, ((i + 1) % seg) * k + j, ((i + 1) % seg) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(seg) for j in range(k)]


def block(x, y, z, w, d, h, c=.006, turn=0., n=1, sag=0.):
    """A box with softened edges. x, y in the middle, z at the bottom. n cuts it along its length, so it can bend."""
    xs = [-w / 2, *(-w / 2 + c + (w - 2 * c) * i / n for i in range(n + 1)), w / 2]; v, f = [], []; ring_ = lambda a, e: [(-a, -e), (a, -e), (a, e), (-a, e)]
    for i, px in enumerate(xs):
        s = c if i in (0, len(xs) - 1) else 0
        for py, pz in ((-d / 2 + c + s, -h / 2 + s), (d / 2 - c - s, -h / 2 + s), (d / 2 - s, -h / 2 + c + s), (d / 2 - s, h / 2 - c - s), (d / 2 - c - s, h / 2 - s), (-d / 2 + c + s, h / 2 - s), (-d / 2 + s, h / 2 - c - s), (-d / 2 + s, -h / 2 + c + s)):
            a, e = px * math.cos(turn) - py * math.sin(turn), px * math.sin(turn) + py * math.cos(turn); v.append((x + a, y + e, z + h / 2 + pz - sag * (1 - (2 * px / w) ** 2)))
    for i in range(len(xs) - 1): f += [(i * 8 + j, i * 8 + (j + 1) % 8, (i + 1) * 8 + (j + 1) % 8, (i + 1) * 8 + j) for j in range(8)]
    k = (len(xs) - 1) * 8; return v, f + [tuple(reversed(range(8))), tuple(range(k, k + 8))]


def post(x, y, z, w, d, h, c=.006):
    v, f = block(0, 0, -d / 2, h, w, d, c); return [(x + p[1], y + p[2], z + h / 2 + p[0]) for p in v], f


def dents(*list_):
    """Pushes the surface in, or out, at some spots: (where, how wide, which way)."""
    def go(p):
        for at, r, push in list_: p = p + Vector(push) * math.exp(-((p - Vector(at)).length / r) ** 2 * 2)
        return p
    return go
def wobble(k, scale): return lambda p: p + Vector((noise.noise(p * scale), noise.noise(p * scale + Vector((7, 0, 0))), 0)) * k
def then(*fs):
    def go(p):
        for f in fs: p = f(p)
        return p
    return go


STEEL, SHADE = (.68, .69, .70), (.36, .37, .39)
models = {}
def part(size):
    def go(fn):
        if not ONLY or fn.__name__ in ONLY: p = Part(fn.__name__); fn(p); models[fn.__name__] = (p.build(), size)
        return fn
    return go


@part(1024)
def cup(p):
    """Kulhad: thrown on a wheel, so it has finger ridges and is never quite round."""
    m = clay("clay", (.62, .235, .095), (.40, .125, .05)); H = .125; out = []
    for i in range(27): t = i / 26; out.append((.041 + .021 * t ** .8 + .0017 * math.sin(t * 34) * (1 - t * .4) + (.003 if .84 < t < .93 else 0), H * t))
    prof = [(0, .001), (.036, 0), *out[0:], (.0605, H + .003), (.0575, H + .0028), *[(r - .0065 - .0012 * math.sin(i), z) for i, (r, z) in reversed(list(enumerate(out))[2::2])], (.030, .0115), (0, .0105)]
    p.add(lathe(prof, 44), m, then(wobble(.0035, 14), lambda q: q + Vector((0, 0, .0022 * math.sin(math.atan2(q.y, q.x) * 2 + 1) * (q.z / H) ** 4))))


@part(1024)
def pot(p):
    """Aluminium, black below, knocked about for years."""
    m = metal("aluminium", (.72, .70, .67), (.42, .39, .35), .34, 0., (.0, .13)); inside = metal("inside", (.42, .27, .16), (.20, .11, .06), .5); R, H = .185, .17
    out = [(0, 0), (.09, .0), (.15, .003), (.172, .014), (.181, .032), *[(R + .002 * math.sin(i), .032 + (H - .032) * i / 9) for i in range(1, 9)], (R, H - .008), (R + .013, H - .002), (R + .016, H + .004), (R + .012, H + .009), (R + .002, H + .007)]
    knock = dents(((.17, -.09, .09), .06, (-.022, .012, 0)), ((-.15, -.12, .06), .05, (.016, .014, 0)), ((-.05, .19, .1), .07, (0, -.018, 0)), ((.05, -.185, .12), .035, (0, .012, 0)), ((0, 0, 0), .09, (0, 0, .004)))
    lip = lambda q: q + Vector((-1, 0, -.15)) * .034 * math.exp(-((q - Vector((-R - .01, 0, H))).length / .042) ** 2)  # pouring lip on the left
    go = then(knock, lip, wobble(.003, 9)); p.add(lathe(out, 72), m, go); p.add(lathe([(R + .002, H + .007), *[(R - .007, H - .004 - (H - .03) * i / 8) for i in range(9)], (.165, .012), (.09, .008), (0, .008)], 72), inside, go)
    grip = metal("grip", (.10, .075, .06), (.04, .03, .028), .55, metallic=.2); path = curve([(R + .0, 0, H - .035), (R + .05, 0, H - .012), (R + .13, 0, H + .012), (R + .27, 0, H + .02)], 7); p.add(tube(path, lambda t: .013 if t < .35 else .011, 12, .62), m)
    p.add(tube(path[9:], lambda t: .021 + .003 * math.sin(t * 5 + .5), 12, .72), grip)
    for a in (-.02, .02): p.add(lathe([(0, .006), (.007, .004), (.009, 0)], 10, (0, 0, 0)), m, lambda q, a=a: Vector((R + .002 + q.z, a * 1.1 + q.x, H - .035 + q.y)))


@part(1024)
def stove(p):
    iron = painted("enamel", ((.03, .10, .13), (.05, .16, .19)), ((.07, .05, .045), (.22, .09, .04)), .60, .3, .4, 9.); cast = metal("cast", (.16, .15, .15), (.07, .062, .06), .6, 0., None, .8); brass = metal("brass", (.78, .50, .19), (.42, .23, .07), .32)
    p.add(block(0, 0, .02, .46, .40, .075, .014), iron, dents(((-.2, -.2, .06), .07, (.012, .012, 0)))); [p.add(lathe([(0, 0), (.022, 0), (.018, .024), (0, .024)], 12, (x, y, 0)), cast) for x in (-.19, .19) for y in (-.16, .16)]
    p.add(lathe([(.16, .095), (.155, .101), (.115, .099), (.10, .092), (.06, .092)], 40), cast); p.add(lathe([(.062, .09), (.064, .112), (.056, .12), (.044, .122), (.036, .116), (.03, .122), (0, .124)], 40), brass)
    for i in range(18): a = i / 18 * TAU; p.add(block(.0605 * math.cos(a), .0605 * math.sin(a), .104, .01, .006, .01, .001, a), cast)
    for i in range(4):
        a = i / 4 * TAU + .4; c, s = math.cos(a), math.sin(a); p.add(tube(curve([(.172 * c, .172 * s, .09), (.172 * c, .172 * s, .135), (.15 * c, .15 * s, .15), (.075 * c, .075 * s, .15)], 5), .0095, 8), cast)
    p.add(ring(.172, .008, .1, 44), cast); knob = lambda q: Vector((q.x + .0, -.2 - q.z, .058 + q.y)); p.add(lathe([(0, .04), (.02, .038), (.028, .03), (.03, .01), (.036, .004), (.037, 0)], 24), brass, knob); p.add(block(0, 0, .03, .012, .05, .02, .003), brass, knob)


@part(1024)
def tray(p):
    m = metal("steel", STEEL, (.52, .53, .55), .22, 34., dirt=.35); W, D, N = .30, .195, 30; v, f = [], []; rows = [(-.03, .004), (-.02, .004), (-.008, .005), (.0, .012), (.008, .024), (.014, .031), (.021, .032), (.024, .028), (.022, .024)]
    def edge(k):  # a rounded rectangle, walked round
        a = k / 96 * TAU; c, s = math.cos(a), math.sin(a); q = (abs(c) ** 5 + abs(s) ** 5) ** (-1 / 5); return c * q, s * q
    for off, z in rows: v += [(e[0] * (W + off), e[1] * (D + off), z) for e in (edge(k) for k in range(96))]
    for g in range(1, 7): v += [(e[0] * (W - .03) * (1 - g / 7), e[1] * (D - .03) * (1 - g / 7), .004) for e in (edge(k) for k in range(96))]
    order = [*range(8 + 6, 8, -1), *range(9)]
    for a, b in zip(order, order[1:]): f += [(a * 96 + k, b * 96 + k, b * 96 + (k + 1) % 96, a * 96 + (k + 1) % 96) for k in range(96)]
    f.append(tuple(14 * 96 + k for k in range(96))); p.add((v, f), m, dents(((.3, .15, .02), .06, (-.012, -.008, -.004))))


def tin(p, m, heap, R, H, top):
    """An open tin with something heaped in it."""
    go = then(dents(((R * .7, -R * .7, H * .5), .045, (-.012, .012, 0)), ((-R, 0, H * .3), .04, (.008, 0, 0))), wobble(.0025, 11)); p.add(lathe([(0, 0), (R - .006, 0), (R, .006), (R, .02), (R + .004, .026), (R, .032), *[(R, .032 + (H - .07) * i / 6) for i in range(1, 7)], (R + .004, H - .03), (R, H - .024), (R, H - .005), (R + .004, H), (R, H + .004), (R - .005, H), (R - .005, top)], 48), m, go)
    v, f = lathe([(R - .004, 0), *[((R - .004) * (1 - i / 13), 0) for i in range(1, 13)], (.0001, 0)], 48); p.add((v, f), heap, lambda q: Vector((q.x, q.y, top + .032 * (1 - (q.xy.length / R) ** 2) + .012 * noise.noise(q * 26) + .005 * noise.noise(q * 70) - .024 * math.exp(-((q.x - .02) ** 2 + (q.y + .03) ** 2) / .0009))))


@part(512)
def sugar(p): tin(p, painted("blue enamel", ((.05, .19, .42), (.03, .13, .33)), ((.10, .05, .04), (.03, .02, .02)), .80, .18, .3, 7.), grains("sugar grains", (.97, .96, .93), (.74, .72, .68), 330., .28), .092, .135, .105)


@part(512)
def leaves(p): tin(p, painted("red tin", ((.55, .035, .025), (.68, .12, .02)), ((.45, .44, .42), (.20, .10, .06)), .74, .36, .8, 7.), grains("tea", (.085, .035, .016), (.018, .008, .005), 170., .7), .08, .16, .125)


@part(256)
def spoon(p):
    m = metal("spoon steel", STEEL, SHADE, .2); path = curve([(.0, 0, .035), (.012, 0, .04), (.05, 0, .075), (.11, 0, .15), (.14, 0, .205)], 6); p.add(tube(path, lambda t: .0045 + .005 * max(0, t - .4), 8, .45, (-.8, 0, .6)), m)
    v, f = [], []
    for i in range(9):
        for j in range(20): r, a = i / 8, TAU * j / 20; v.append((-.028 + math.cos(a) * r * .034, math.sin(a) * r * .024, .035 - .016 * (1 - r * r)))
    for i in range(8): f += [(i * 20 + j, (i + 1) * 20 + j, (i + 1) * 20 + (j + 1) % 20, i * 20 + (j + 1) % 20) for j in range(20)]
    p.add((v, f), m); p.add(([(x, y, z - .003) for x, y, z in v], [q[::-1] for q in f]), m)


@part(512)
def milk(p):
    m = metal("milk can", (.76, .76, .75), (.46, .46, .47), .36, 22.); R = .088; go = then(dents(((.08, -.05, .1), .05, (-.016, .008, 0)), ((-.07, -.06, .15), .04, (.009, .008, 0))), wobble(.002, 8))
    p.add(lathe([(0, 0), (R - .004, 0), (R + .003, .006), (R, .014), *[(R, .014 + .155 * i / 6) for i in range(1, 7)], (R - .006, .187), (.066, .205), (.058, .215), (.058, .24), (.066, .246), (.067, .252), (.061, .252), (.053, .243), (.052, .21)], 48), m, go)
    white = grains("milk", (.93, .90, .83), (.88, .85, .78), 8., .15); p.add(lathe([(.054, .222), (.03, .2225), (0, .2225)], 32), white, go)
    for s in (-1, 1): p.add(lathe([(0, .012), (.009, .01), (.012, 0)], 12), m, lambda q, s=s: Vector((s * (.064 + q.z), q.x * s, .208 + q.y)))
    p.add(tube(curve([(-.075, 0, .208), (-.088, .02, .25), (-.045, .058, .285), (.045, .058, .285), (.088, .02, .25), (.075, 0, .208)], 6), .0055, 8), m)


@part(512)
def water(p):
    """A copper lota."""
    m = metal("copper", (.80, .34, .17), (.36, .12, .06), .24, 34.); R = .1; prof = [(0, .004), (.05, 0), (.054, .008), (.05, .015)]
    prof += [(.05 + .05 * math.sin(math.pi * t / 10 * .98) ** .7 + (.004 if t > 6 else 0) * (t - 6), .015 + .135 * t / 10) for t in range(1, 10)] + [(.066, .16), (.06, .168), (.061, .18), (.078, .197), (.081, .201), (.077, .203), (.058, .184), (.055, .165)]
    go = then(dents(((-.07, -.08, .07), .05, (.012, .013, 0))), wobble(.002, 9)); p.add(lathe(prof, 48), m, go); w, n, b = material("water"); b.inputs["Base Color"].default_value = (.10, .15, .16, 1); b.inputs["Roughness"].default_value = .03; p.add(lathe([(.062, .186), (0, .186)], 32), w, go)


@part(512)
def bucket(p):
    m = painted("bucket", ((.72, .10, .06), (.60, .06, .05)), ((.55, .55, .55), (.24, .12, .07)), .76, .4, .7, 8.); go = dents(((.09, -.09, .1), .05, (-.012, .012, 0))); p.add(lathe([(0, .004), (.082, .004), (.086, 0), *[(.086 + .034 * i / 7, .2 * i / 7) for i in range(1, 8)], (.127, .203), (.124, .209), (.116, .203), (.083, .012), (0, .010)], 44), m, go)
    p.add(tube(curve([(-.12, 0, .19), (-.115, -.06, .175), (0, -.135, .15), (.115, -.06, .175), (.12, 0, .19)], 6), .0045, 8), metal("wire", STEEL, SHADE, .4))


@part(1024)
def cashbox(p):
    m = wood("box wood", (.30, .115, .042), (.10, .034, .014), (.08, 1, 1), .5, False); brass = metal("box brass", (.80, .52, .20), (.40, .22, .07), .34); W, D, H, T = .56, .40, .12, .022
    p.add(block(0, 0, 0, W, D, .016, .003, 0, 6), m)
    for y in (-1, 1): p.add(block(0, y * (D - T) / 2, .004, W, T, H, .004, 0, 6), m)
    for x in (-1, 1): p.add(block(x * (W - T) / 2, 0, .004, D - T * 1.2, T, H - .002, .004, math.pi / 2, 4), m)
    p.add(block(.03, 0, .012, D - 2 * T, .012, H - .045, .003, math.pi / 2, 4), m)
    for x in (-1, 1):
        for y in (-1, 1):
            p.add(post(x * (W / 2 - .018), y * (D / 2 + .001), .006, .04, .005, H, .0015), brass); p.add(block(x * (W / 2 + .001), y * (D / 2 - .018), .006, .005, .04, H, .0015), brass)
            for z in (.03, .1): p.add(lathe([(0, .004), (.004, .003), (.006, 0)], 8), brass, lambda q, x=x, y=y, z=z: Vector((x * (W / 2 - .018) - y * q.x, y * (D / 2 + .003 + q.z), z + q.y)))


@part(1024)
def counter(p):
    """The top: five old boards, a steel edge on the customer's side."""
    m = wood("boards", (.36, .19, .085), (.13, .058, .026), (.05, 1, 1)); W = 2.02
    for i in range(5): p.add(block(random.uniform(-.006, .006), -.38 + i * .178, .80 + random.uniform(-.003, .002), W + random.uniform(-.02, .02), .172, .045, .006, random.uniform(-.003, .003), 12, random.uniform(0, .004)), m)
    p.add(block(0, .43, .815, W + .03, .028, .05, .005, 0, 16), metal("edge", STEEL, SHADE, .3), dents(((.4, .43, .84), .05, (0, -.01, -.008)), ((-.6, .43, .84), .04, (0, -.006, -.01))))


@part(1024)
def cart(p):
    teal = painted("teal paint", ((.022, .27, .30), (.015, .19, .235)), ((.40, .22, .11), (.17, .085, .04)), .545, .5, 0., 4.2, (1, 1, .08), .5); yellow = painted("yellow paint", ((.80, .42, .035), (.70, .30, .03)), ((.35, .19, .1), (.14, .07, .035)), .55, .5, 0., 5., (1, 1, .08), .4)
    iron, rust = metal("frame", (.24, .20, .18), (.15, .075, .04), .55, 0., None, .6), wood("spokes", (.26, .12, .05), (.09, .04, .018), (1, 1, 1), .7, False)
    for i in range(13): p.add(post(-.93 + i * .155, .36, .30, .150, .024, .50, .004), teal); p.add(post(-.93 + i * .155, -.36, .30, .150, .024, .50, .004), teal)
    for i in range(5):
        for x in (-1, 1): p.add(post(x * .99, -.30 + i * .15, .30, .024, .145, .50, .004), teal)
    for y in (-.385, .385):
        for z in (.30, .755): p.add(block(0, y, z, 2.04, .03, .05, .005, 0, 6), yellow)
    p.add(block(0, 0, .29, 1.98, .72, .02, .003), rust)
    for x in (-1, 1):
        for y in (-.4, .4): p.add(post(x * .985, y, .28, .042, .042, 1.78 if y > 0 else 1.92, .005), yellow)
        p.add(tube([(x * .985, -.42, 2.19), (x * .985, .43, 2.05)], .017, 8), iron)
    for y, z in ((-.41, 2.19), (.41, 2.05)): p.add(tube([(-1.03, y, z), (1.03, y, z)], .017, 8), iron)
    for x in (-.62, .62):
        for y in (-.47, .47):
            t = lambda q, x=x, y=y: Vector((x - q.x, y + q.z, .285 + q.y)); p.add(ring(.262, .021, 0, 40), rust, t); p.add(ring(.281, .009, 0, 40), iron, t); p.add(lathe([(0, .04), (.028, .038), (.04, .02), (.04, -.02), (.028, -.038), (0, -.04)], 16), iron, t)
            for i in range(10): a = i / 10 * TAU; p.add(tube([(.03 * math.cos(a), .03 * math.sin(a), 0), (.25 * math.cos(a), .25 * math.sin(a), 0)], .0095, 6), rust, t)
        p.add(tube([(x, -.47, .285), (x, .47, .285)], .016, 8), iron)


@part(1024)
def awning(p):
    m = cloth("awning"); v, f, NX, NY = [], [], 72, 14
    for j in range(NY + 1):
        for i in range(NX + 1):
            x, t = -1.12 + 2.24 * i / NX, j / NY
            if t < .8: u = t / .8; y, z = -.5 + u * 1.02, 2.225 - .155 * u - .035 * math.sin(math.pi * u) * abs(math.sin((x + 1) * math.pi / 2 * 2)) ** .6
            else: u = (t - .8) / .2; y, z = .52 + .02 * u + .012 * math.sin(x * 13), 2.07 - (.115 + .035 * abs(math.sin(x * 3.03 * math.pi))) * u  # the front hangs down in scallops
            v.append((x, y, z + .012 * noise.noise(Vector((x * 3, y * 3, 1)))))
    for j in range(NY): f += [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for i in range(NX)]
    p.add((v, f), m)


# ---- paper and small change: painted by the game, folded here ----------------------------------------------
def plain(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; return m


def crumple(o, seed):
    """Folds paper along sharp ridges, tighter in the middle, and keeps the flat shape too."""
    o.shape_key_add(name="flat"); k = o.shape_key_add(name="crumple"); at = Vector((seed * 9.7, seed * 3.1, 0))
    for i, q in enumerate(o.data.vertices):
        p = q.co.copy(); ridge = lambda s, o_: 1 - 2 * abs(noise.noise(Vector((p.x * s, p.y * s, o_)) + at)) * 1.6; h = ridge(9, 0) * .5 + ridge(19, 5) * .3 + ridge(37, 9) * .16; x = p.x * .52 + .035 * noise.noise(Vector((p.x * 14, p.y * 14, 20)) + at); y = p.y * .78 + .03 * noise.noise(Vector((p.x * 14, p.y * 14, 40)) + at)
        roll = p.x * 9 + seed; k.data[i].co = Vector((x + .012 * math.cos(roll * 2), y + .012 * math.sin(roll * 1.7), .024 + .05 * h + .018 * math.sin(roll)))


paper = plain("note")
for n_ in range(3):
    if ONLY and "note" not in ONLY: break
    NX, NY, W, D = 26, 13, .19, .088; p = Part(f"note{n_}"); v = [(W * (i / NX - .5), D * (j / NY - .5), .002 + .003 * math.sin(i * .5 + n_) * math.sin(j * .3)) for j in range(NY + 1) for i in range(NX + 1)]
    p.add((v, [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NY) for i in range(NX)]), paper, None, True); o = p.build(); uv = o.data.uv_layers.new()
    for l in o.data.loops: q = v[l.vertex_index]; uv.data[l.index].uv = (q[0] / W + .5, q[1] / D + .5)
    crumple(o, n_ + 1); models[p.name] = (o, 0)
if not ONLY or "coin" in ONLY:
    p = Part("coin"); prof = [(0, 0), (.021, 0), (.0235, .0012), (.0235, .0042), (.021, .0052), (.0195, .0044), (0, .0044)]; p.add(lathe(prof, 28), plain("coin")); o = p.build(); uv = o.data.uv_layers.new(); models["coin"] = (o, 0)
    for l in o.data.loops: q = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (q.x / .047 + .5, q.y / .047 + .5)
if not ONLY or "jar" in ONLY: p = Part("jar"); p.add(lathe([(0, .004), (.05, 0), (.062, .008), (.064, .03), (.064, .13), (.055, .15), (.046, .158), (.046, .172), (.049, .175)], 32), plain("glass")); models["jar"] = (p.build(), 0)

# ---- bake: colour, bumps, and how rough and metallic each spot is --------------------------------------------
S.render.engine = "CYCLES"; pref = bpy.context.preferences.addons["cycles"].preferences; HOW = os.environ.get("BAKE", "CUDA")
if HOW != "CPU": pref.compute_device_type = HOW; pref.get_devices()
for x in pref.devices: x.use = x.type == HOW
S.cycles.device = "CPU" if HOW == "CPU" else "GPU"; S.cycles.use_denoising = False; S.render.bake.margin = 6


def bake(o, size, kind):
    img = bpy.data.images.new(f"{o.name}_{kind}", size, size, alpha=False, float_buffer=False); img.colorspace_settings.name = "sRGB" if kind == "color" else "Non-Color"; undo = []
    for m in o.data.materials:
        t = m.node_tree; n = Nodes(t); b = t.nodes["Principled BSDF"]; out = next(q for q in t.nodes if q.type == "OUTPUT_MATERIAL"); ti = n.add("TexImage"); ti.image = img; t.nodes.active = ti; undo.append((t, b, out))
        if kind == "normal": continue
        get = lambda k: b.inputs[k].links[0].from_socket if b.inputs[k].links else (b.inputs[k].default_value if isinstance(b.inputs[k].default_value, float) else tuple(b.inputs[k].default_value))
        ao = n.add("AmbientOcclusion"); ao.samples = 4; ao.inputs["Distance"].default_value = .12; e = n.add("Emission")
        n.put(e, "Color", n.mix(.35, get("Base Color"), ao.outputs["Color"], "MULTIPLY") if kind == "color" else n.add("CombineRGB", ao.outputs["AO"], get("Roughness"), get("Metallic"))); t.links.new(e.outputs[0], out.inputs[0])
    S.cycles.samples = 4 if kind == "normal" else 20; bpy.ops.object.bake(type="NORMAL" if kind == "normal" else "EMIT")
    for t, b, out in undo: t.links.new(b.outputs[0], out.inputs[0])
    img.pack(); return img


baked = {}
for name, (o, size) in models.items():
    if not size: continue
    for q, _ in models.values(): q.hide_render = q is not o  # they all stand on the same spot, and would shade each other
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.006); bpy.ops.object.mode_set(mode="OBJECT")
    color, bumps, orm = bake(o, size, "color"), bake(o, size if name in ("cup", "pot", "stove") else size // 2, "normal"), bake(o, size // 2, "orm"); baked[name] = color, bumps, orm; m = bpy.data.materials.new(name); m.use_nodes = True; n = Nodes(m.node_tree); b = m.node_tree.nodes["Principled BSDF"]
    def tex(i): t = n.add("TexImage"); t.image = i; return t.outputs[0]
    n.put(b, "Base Color", tex(color)); q = n.add("SeparateColor", tex(orm)); n.put(b, "Roughness", q.outputs[1]); n.put(b, "Metallic", q.outputs[2]); n.put(b, "Normal", n.add("NormalMap", None, tex(bumps))); m.use_backface_culling = name not in ("awning", "tray")
    o.data.materials.clear(); o.data.materials.append(m); print("BAKED", name, len(o.data.polygons))
    o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))


temp = []
def write_glb(path):
    """Writes the models as one small .glb: 16-bit texture positions, 8-bit normals, WebP pictures."""
    blob, views, acc, g = bytearray(), [], [], dict(asset=dict(version="2.0"), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987)],
        extensionsUsed=["EXT_texture_webp", "KHR_mesh_quantization"], extensionsRequired=["EXT_texture_webp", "KHR_mesh_quantization"])
    def view(data, **more):
        while len(blob) % 4: blob.append(0)
        views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(data), **more)); blob.extend(data); return len(views) - 1
    def accessor(data, count, kind, width, stride=0, **more): acc.append(dict(bufferView=view(data, **(dict(byteStride=stride) if stride else {})), componentType=kind, count=count, type=width, **more)); return len(acc) - 1
    box = lambda a: dict(min=[min(q[i] for q in a) for i in range(3)], max=[max(q[i] for q in a) for i in range(3)])
    def picture(img, quality):
        f = f"{path}.{img.name}.webp"; img.filepath_raw = f; img.file_format = "WEBP"; img.save(quality=quality)
        with open(f, "rb") as h: data = h.read()
        temp.append(f); g["images"].append(dict(bufferView=view(data), mimeType="image/webp", name=img.name)); g["textures"].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(g["images"]) - 1)))); return dict(index=len(g["textures"]) - 1)
    for name, (o, size) in models.items():
        d = o.data; d.calc_loop_triangles(); normals = d.corner_normals; uv = d.uv_layers.active; seen, order, index = {}, [], []; r = lambda a, k: tuple(round(x * k) for x in a)
        for t in d.loop_triangles:
            for l in t.loops:
                vi = d.loops[l].vertex_index; n = normals[l].vector; w = uv.data[l].uv if uv else (0, 0); k = (vi, r((n.x, n.z, -n.y), 127), r((min(1, max(0, w[0])), 1 - min(1, max(0, w[1]))), 65535))
                if k not in seen: seen[k] = len(order); order.append(k)
                index.append(seen[k])
        key = d.shape_keys.key_blocks["crumple"].data if d.shape_keys else None; turn = lambda c: (c.x, c.z, -c.y); at = [turn(d.vertices[k[0]].co) for k in order]; f3 = lambda a: b"".join(struct.pack("<3f", *q) for q in a)
        prim = dict(attributes=dict(POSITION=accessor(f3(at), len(at), 5126, "VEC3", **box(at)), NORMAL=accessor(b"".join(struct.pack("<3bx", *k[1]) for k in order), len(at), 5120, "VEC3", 4, normalized=True), TEXCOORD_0=accessor(b"".join(struct.pack("<2H", *k[2]) for k in order), len(at), 5123, "VEC2", normalized=True)), indices=accessor(struct.pack(f"<{len(index)}H", *index), len(index), 5123, "SCALAR"))
        if key: move = [tuple(b - a for a, b in zip(p_, turn(key[k[0]].co))) for p_, k in zip(at, order)]; prim["targets"] = [dict(POSITION=accessor(f3(move), len(move), 5126, "VEC3", **box(move)))]
        if size:
            color, bumps, orm = baked[name]; q = picture(orm, 74); prim["material"] = len(g["materials"])
            g["materials"].append(dict(name=name, doubleSided=name in ("awning", "tray"), pbrMetallicRoughness=dict(baseColorTexture=picture(color, 76), metallicRoughnessTexture=q), occlusionTexture=q, normalTexture=picture(bumps, 74)))
        g["nodes"].append(dict(name=name, mesh=len(g["meshes"]))); g["scenes"][0]["nodes"].append(len(g["nodes"]) - 1); g["meshes"].append(dict(name=name, primitives=[prim])); print("WROTE", name, len(index) // 3, "triangles")
    while len(blob) % 4: blob.append(0)
    g |= dict(buffers=[dict(byteLength=len(blob))], bufferViews=views, accessors=acc); text = json.dumps(g, separators=(",", ":")).encode(); text += b" " * (-len(text) % 4)
    with open(path, "wb") as h: h.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    print("SIZE", os.path.getsize(path) // 1024, "KB")


write_glb(OUT)

# ---- a quick picture from the seller's eyes ------------------------------------------------------------------
if SHOT:
    for q, _ in models.values(): q.hide_render = False
    T = .846; spots = dict(cup=[(-.86, .22, T), (-.72, .26, T), (-.70, -.10, T + .006), (-.56, -.06, T + .006), (-.86, .22, T + .09)], pot=[(-.06, -.02, T + .15)], stove=[(-.06, -.02, T)], tray=[(-.62, -.12, T)], sugar=[(.31, -.2, T)], spoon=[(.33, -.22, T + .1)], leaves=[(-.42, .3, T)], milk=[(.22, .28, T)], water=[(.42, .24, T)], bucket=[(-1.2, -.3, T)], cashbox=[(.70, -.12, T)], note0=[(.6, -.1, T + .03), (.1, -.36, T)], note1=[(.8, -.05, T + .03)], note2=[(.85, -.2, T + .03)], coin=[(.24, -.38, T)], jar=[(.72, .3, T)])
    for name, (o, _) in models.items():
        for i, at in enumerate(spots.get(name, [])):
            c = o if i == 0 else o.copy()
            if i: S.collection.objects.link(c)
            c.location = at; c.rotation_euler[2] = 0 if name in ("tray", "stove", "cashbox") else i * 1.3 + (-.5 if name == "pot" else 0)
            if c.data.shape_keys: c.data.shape_keys.key_blocks["crumple"].value = 0 if name == "note0" else 1
    S.world = bpy.data.worlds.new("w"); S.world.use_nodes = True; S.world.node_tree.nodes["Background"].inputs[0].default_value = (.55, .62, .75, 1); S.world.node_tree.nodes["Background"].inputs[1].default_value = .7
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 3.5; l.angle = .05; l.color = (1, .82, .6); o = bpy.data.objects.new("sun", l); S.collection.objects.link(o); o.rotation_euler = (.9, .35, .3)
    c = bpy.data.cameras.new("c"); c.lens = 26; o = bpy.data.objects.new("c", c); S.collection.objects.link(o); o.location = (0, -1.0, 1.62); o.rotation_euler = (Vector((0, .35, .92)) - o.location).to_track_quat("-Z", "Y").to_euler(); S.camera = o
    S.cycles.samples = 48; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 1400, 800; S.view_settings.view_transform = "AgX"; S.render.filepath = SHOT; bpy.ops.render.render(write_still=True)
for f in temp: os.remove(f)
