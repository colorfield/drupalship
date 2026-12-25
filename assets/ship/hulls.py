"""The head, the stern and the engines."""

from heart import SIDES, dock, yoke
from kit import *


def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


class Tube(Hull):
    """A round hull. radius(x) gives its size; the seam is underneath."""

    def __init__(self, radius, start, end, facets=9, cells=4, step=0.08):
        super().__init__(None, [cells] * facets, start, end, step, 0)
        self.radius, self.facets = radius, facets

    def point(self, x, facet, t):
        a = math.radians(360 * (facet + t) / self.facets - 180)
        r = self.radius(x)
        return Vector((x, r * math.sin(a), r * math.cos(a)))


def mirrored(half):
    """A whole cross-section from its starboard half, listed from the middle out."""
    return [(-y, z) for y, z in half[::-1]] + half


# ---------------------------------------------------------------- the head

HEAD_START, HEAD_END = 2.2, 6.6
VISOR = (4.98, 5.24)
# Edge, side, slope, flat, step and ridge: a facet of one cell is a dark trim.
SKIN = [1, 2, 8, 2, 1, 6, 1, 2, 8, 2, 1]
RIDGE, STEP, FLAT, SLOPE, SIDE = 0, 1, 2, 3, 4

head_width = curve([(2.1, 1.06), (2.7, 1.26), (3.4, 1.42), (4.2, 1.33), (5.0, 1.05), (5.8, 0.66), (6.4, 0.34), (6.7, 0.2)])
head_base = curve([(2.1, 1.0), (3.0, 0.97), (4.0, 0.8), (5.0, 0.55), (5.8, 0.33), (6.7, 0.1)])
head_depth = curve([(2.1, 1.0), (3.0, 0.92), (4.0, 0.7), (5.0, 0.47), (6.0, 0.25), (6.7, 0.12)])
belt = curve([(2.1, 0.115), (5.0, 0.1), (6.7, 0.03)])
ridge = curve([(2.1, 0.25), (4.9, 0.15), (5.4, 0.1), (6.7, 0.03)])


def head_height(x):
    return head_base(x) + 0.17 * (1 - smooth(*VISOR, x))


def head_top(x):
    w, h, b, r = head_width(x), head_height(x), belt(x), ridge(x)
    lift = 0.06 * (1 - smooth(4.6, 4.95, x))
    return mirrored([(r, h + lift), (r + 0.025 * lift / 0.06 + 0.004, h), (w * 0.4, h - 0.012), (w * 0.975, b + (h - b) * 0.26), (w, b), (w - 0.07, b)])


def head_bottom(x):
    w, d, b, r = head_width(x), head_depth(x), belt(x), ridge(x) * 1.1
    lift = 0.07 * (1 - smooth(5.0, 5.5, x))
    return mirrored([(-r, -d - lift), (-r - 0.04 * lift / 0.07 - 0.004, -d), (-w * 0.44, -d + 0.01), (-w * 0.94, -b - (d - b) * 0.32), (-w, -b), (-w + 0.07, -b)])


def deck_section(up):
    def section(x):
        w = head_width(x) * 0.87
        h = (head_height(x) if up > 0 else head_depth(x)) * 0.8
        loop = mirrored([(w * 0.34, up * h), (w * 0.86, up * h * 0.42), (w, up * 0.12), (w, 0)])
        return loop if up > 0 else loop[::-1]

    return section


def write(part, hull, text, font, facet, start, width, middle_t, height, mat):
    """Text on both sides of a hull, reading from stern to bow to port and from bow to stern to starboard."""
    middle = len(hull.cells) // 2
    for s in (1, -1):

        def project(u, v, s=s):
            x = start - width * u if s > 0 else start - width * (1 - u)
            wide = (hull.point(x, middle + facet, 1) - hull.point(x, middle + facet, 0)).length
            t = middle_t + (0.5 - v) * height / wide
            spot = hull.frame(x, middle + s * facet, t if s > 0 else 1 - t)
            return spot.translation + spot.col[2].to_3d() * 0.036

        lettering(part, text, 1, font, project, mat)


def build_head(parent, font):
    top = Hull(head_top, SKIN, HEAD_START, HEAD_END, 0.06)
    middle = len(SKIN) // 2

    def top_style(x, side, t):
        # side counts from the edge: 1 is the side, 2 the slope, 3 the flat, 5 the ridge.
        if VISOR[0] - 0.03 < x < VISOR[1] + 0.02:
            return ('visor', -0.014) if side >= 2 else ('frame', 0.01)
        if side == 1:
            return ('plate', 0.008)
        if side == 5 and x < 4.6:
            return ('tiles', 0.008) if 2.9 < x < 3.6 or 4.1 < x else ('hull', 0.012)
        if 4.5 < x < VISOR[0]:
            return ('hull', 0.034)
        if side == 2 and x < 3.3:
            return ('hull', 0.034)

    skin = Part(51)
    frames = [HEAD_START, 2.75, 3.3, 3.95, 4.55, VISOR[0] - 0.02, VISOR[1] + 0.01, 5.85, HEAD_END]
    top.skin(skin, frames, top_style, (0.3, 1.2), seed=8, grids={VISOR[0] - 0.02: 2})
    top.liner(skin)
    for s in (1, -1):
        side = scale(1, s, 1)
        spot = lambda x, facet, t, lift=0.0: side @ top.frame(x, middle + facet, t, lift)
        skin.vent(0.3, 0.17, spot(2.48, SLOPE, 0.3, 0.04), 7)
        skin.thruster(spot(5.62, SLOPE, 0.55, 0.012), 0.05)
        skin.hatch(0.07, spot(3.62, SLOPE, 0.86, 0.018))
        skin.rod(0.008, 0.3, 'steel', spot(4.1, FLAT, 0.5) @ turn('Y', -70), 6, 0.002, 0.003)
        for k in range(3):
            skin.chip((0.05, 0.12, 0.006), 'flame', spot(6.02 + 0.09 * k, SLOPE, 0.5, 0.012))
    top.windows(skin, SLOPE, 0.12, 3.42, 4.42, 0.07, lift=0.026)
    top.windows(skin, SLOPE, 0.2, 3.42, 4.42, 0.07, lift=0.026)
    top.windows(skin, SIDE, 0.5, 2.4, 5.6, 0.085, (0.03, 0.02), 0.55, 0.012)
    skin.greebles(0.5, 0.36, top.frame(2.52, middle, 0.5, 0.012) @ move(-0.25, -0.18), 0.11, 0.05)
    write(skin, top, 'DRUPALSHIP', font, SLOPE, 4.93, 1.36, 0.56, 0.2, 'blue')
    skin.build('head_top', parent, explode=(0, 0, 1.45))

    bottom = Hull(head_bottom, SKIN, HEAD_START, HEAD_END, 0.06)

    def bottom_style(x, side, t):
        if side == 1:
            return ('plate', 0.008)
        if side == 5 and x < 5:
            return ('tiles', 0.008) if 3.2 < x < 4.3 else ('hull', 0.012)

    keel = Part(52)
    bottom.skin(keel, [HEAD_START, 2.9, 3.6, 4.4, 5.2, 5.9, HEAD_END], bottom_style, (0.35, 1.3), seed=5)
    bottom.liner(keel)
    for s in (1, -1):
        side = scale(1, s, 1)
        keel.thruster(side @ bottom.frame(5.6, middle - SLOPE, 0.5, 0.012), 0.05)
        keel.vent(0.4, 0.2, side @ bottom.frame(3.2, middle - SLOPE, 0.5, 0.018), 8)
        keel.hatch(0.075, side @ bottom.frame(4.1, middle - SLOPE, 0.4, 0.018))
    keel.greebles(0.6, 0.4, bottom.frame(2.6, middle, 0.5, 0.012) @ move(-0.3, -0.2), 0.12, 0.06)
    keel.build('head_bottom', parent, explode=(0, 0, -1.4))

    build_deck(parent)
    build_nose(parent)

    for name, (sign, side) in zip(('fin_starboard', 'fin_port'), SIDES):
        fin = Part(55)
        root = side @ move(2.95, 1.36, 0.0)
        fin.slab([(-0.7, -0.2), (0.75, -0.16), (0.42, 0.14), (-0.42, 0.86), (-0.82, 0.86), (-0.74, 0.2)], 0.07, 'hull', root, 0.02)
        fin.slab([(-0.62, 0.06), (0.3, 0.06), (-0.4, 0.68), (-0.7, 0.68)], 0.09, 'plate', root, 0.012)
        fin.box((0.36, 0.05, 0.1), 'frame', root @ move(-0.62, 0.87, 0), 0.02)
        fin.box((0.2, 0.02, 0.05), 'flame', root @ move(-0.62, 0.9, 0), 0.006)
        fin.ball(0.028, 'lamp_green' if sign > 0 else 'lamp_red', root @ move(-0.43, 0.88, 0), 10, 6)
        fin.build(name, parent, explode=(0, sign * 1.0, 0))


def build_deck(parent):
    """What the shells of the head protect: decks, machinery and light."""
    deck = Part(53)
    cells = [1, 2, 6, 6, 6, 2, 1]
    for up in (1, -1):
        inner = Hull(deck_section(up), cells, HEAD_START + 0.04, HEAD_END - 0.1, 0.1, 0.0)

        def deck_style(x, side, t):
            return ('recess', 0.006) if side == 0 else (deck.rng.choices(('frame', 'recess', 'plate'), (7, 3, 1))[0], 0.014)

        inner.skin(deck, [HEAD_START + 0.04, 2.8, 3.4, 4.0, 4.6, 5.2, 5.8, HEAD_END - 0.1], deck_style, (0.3, 0.8), seed=3)
        for facet in (1,):
            for t in (0.2, 0.42, 0.64):
                inner.windows(deck, facet, t, 2.45, 5.3, 0.105, (0.062, 0.03), 0.72, 0.016)
        for x in steps(2.6, 5.4, 0.7):
            deck.greebles(0.5, 0.4, inner.frame(x, 3, 0.5, 0.01) @ move(-0.25, -0.2), 0.12, 0.1, light=True)
        for s in (1, -1):
            pipe = [inner.frame(x, 3, 0.5 + s * 0.42, 0.03).translation for x in steps(2.3, 5.9, 0.3)]
            deck.tube(pipe, 0.022, 'copper' if up * s > 0 else 'steel', sides=6)
    # Three rows of lit windows, seen through the gap between the two shells.
    for s in (-1, 1):
        for row in (-0.05, 0, 0.05):
            lit = 0.8
            for x in steps(2.36, 6.1, 0.058):
                if deck.rng.random() < 0.12:
                    lit = deck.rng.choice((0.1, 0.5, 0.9, 0.95))
                if deck.rng.random() > lit:
                    continue
                turned = math.degrees(math.atan2(head_width(x + 0.05) - head_width(x - 0.05), 0.1)) * 0.87
                wall = move(x, s * head_width(x) * 0.87, row) @ turn('Z', s * turned) @ turn('X', -90 * s)
                deck.chip((0.034, 0.016, 0.012), 'window', wall)
    deck.lathe([(2.16, 0.0), (2.16, 0.78), (2.24, 0.78), (2.24, 0.0)], 'frame', segments=48)
    dock(deck, move(2.24) @ turn('Z', 180))
    deck.build('head_deck', parent)


def build_nose(parent):
    nose = Part(54)
    w, h, d = head_width(HEAD_END), head_height(HEAD_END), head_depth(HEAD_END)
    outline = [(-w, 0.02), (-w * 0.4, h), (w * 0.4, h), (w, 0.02), (w, -0.02), (w * 0.45, -d), (-w * 0.45, -d), (-w, -0.02)]
    rows = [
        [(HEAD_END + x, y * k, z * k) for y, z in outline]
        for x, k in ((-0.12, 0.9), (0.02, 0.9), (0.025, 1.0), (0.085, 0.94), (0.09, 0.84), (0.2, 0.66), (0.3, 0.34))
    ]
    nose.grid(rows, ['recess', 'flame', 'flame', 'recess', 'frame', 'frame'], closed=True)
    nose.mesh(rows[-1], [tuple(range(8))[::-1]], 'steel')
    nose.rod(0.012, 0.46, 'steel', move(HEAD_END + 0.26, 0.03, 0.0), 8, 0.003, 0.003)
    nose.rod(0.009, 0.3, 'steel', move(HEAD_END + 0.26, -0.035, -0.02), 8, 0.003, 0.003)
    nose.ball(0.022, 'glow', move(HEAD_END + 0.31, -0.01, 0.025), 12, 8)
    nose.build('nose', parent, explode=(1.1, 0, 0))


# ---------------------------------------------------------------- the engines


def engine_parts():
    """Four meshes shared by every engine, drawn along +X from the mount."""
    turbine = Part(61)
    turbine.rod(0.13, 0.26, 'steel', move(0.06), 24, 0.02, 0.07)
    turbine.lathe([(0.1, 0.44), (0.1, 0.47), (0.2, 0.47), (0.2, 0.44)], 'brass', segments=64, looped=True)
    for k in range(28):
        blade = [(0.1, -0.03, 0.11), (0.19, 0.02, 0.11), (0.21, 0.05, 0.45), (0.09, -0.05, 0.45)]
        back = [(x, y + 0.012, z) for x, y, z in blade]
        turbine.mesh(blade + back, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (3, 2, 6, 7), (0, 3, 7, 4)], 'steel', turn('X', 360 * k / 28))

    coils = Part(62)
    coils.lathe([(0.24, 0.0), (0.24, 0.3), (0.3, 0.36), (0.86, 0.32), (0.92, 0.26), (0.92, 0.0)], ['frame', 'steel', 'steel', 'steel', 'frame'], segments=48)
    for k in range(6):
        x = 0.34 + 0.09 * k
        coils.lathe([(x - 0.028, 0.34), (x - 0.028, 0.425), (x - 0.014, 0.44), (x + 0.014, 0.44), (x + 0.028, 0.425), (x + 0.028, 0.34)], 'copper', segments=48, looped=True)
    for k in range(8):
        spoke = turn('X', 45 * k)
        coils.rod(0.017, 0.7, 'steel', spoke @ move(0.22, 0, 0.475), 8)
        coils.box((0.06, 0.05, 0.05), 'flame' if k % 4 == 0 else 'frame', spoke @ move(0.24, 0, 0.47), 0.01)
        coils.box((0.06, 0.05, 0.05), 'frame', spoke @ move(0.9, 0, 0.47), 0.01)

    cowl = Part(63)
    for k in range(6):
        cowl.lathe(
            [(0.02, 0.5), (0.02, 0.53), (0.1, 0.585), (0.52, 0.6), (0.86, 0.575), (0.93, 0.54), (0.93, 0.5)],
            'hull' if k % 3 else 'plate',
            segments=72,
            looped=True,
            arc=(60 * k + 2.2, 60 * k + 57.8),
            tint=cowl.rng.uniform(0.92, 1.04),
        )
        rib = turn('X', 60 * k + 30)
        cowl.box((0.5, 0.12, 0.03), 'frame', rib @ move(0.45, 0, 0.6), 0.01)
        cowl.box((0.34, 0.05, 0.03), 'recess', rib @ move(0.45, 0, 0.615), 0.006)
        cowl.box((0.06, 0.2, 0.02), 'blue', rib @ move(0.8, 0, 0.585) @ turn('Y', 6), 0.005)
    cowl.lathe([(-0.02, 0.47), (-0.02, 0.56), (0.02, 0.58), (0.04, 0.56), (0.04, 0.47)], 'frame', segments=64, looped=True)
    cowl.lathe([(0.3, 0.602), (0.3, 0.612), (0.33, 0.612), (0.33, 0.602)], 'flame', segments=72, looped=True)

    nozzle = Part(64)
    nozzle.lathe(
        [(0.92, 0.3), (0.92, 0.47), (0.97, 0.5), (1.02, 0.47), (1.08, 0.46), (1.5, 0.575), (1.53, 0.57), (1.53, 0.55), (1.1, 0.42), (1.06, 0.38)],
        ['frame', 'steel', 'steel', 'frame', 'steel', 'steel', 'steel', 'recess', 'recess', 'recess'],
        segments=80,
        looped=True,
    )
    for k in range(20):
        petal = turn('X', 18 * k) @ axes((1.08, 0, 0.485), (1, 0, 0.255), (-0.25, 0, 1))
        nozzle.slab([(0, -0.055), (0.45, -0.075), (0.47, 0), (0.45, 0.075), (0, 0.055)], 0.03, 'frame' if k % 2 else 'plate', petal, 0.008)
    nozzle.lathe([(1.07, 0.375), (1.07, 0.0)], 'glow', segments=48)
    for r in (0.14, 0.26):
        nozzle.lathe([(1.06, r - 0.018), (1.06, r + 0.018), (1.12, r + 0.012), (1.12, r - 0.012)], 'frame', segments=48, looped=True)
    for k in range(6):
        nozzle.box((0.05, 0.022, 0.36), 'frame', turn('X', 60 * k) @ move(1.09, 0, 0.2), 0.004)

    return {'turbine': turbine.mesh_of('turbine'), 'coils': coils.mesh_of('coils'), 'cowl': cowl.mesh_of('cowl'), 'nozzle': nozzle.mesh_of('nozzle')}


def engine(meshes, parent, name, at, size=1.0, explode=(0, 0, 0), spread=1.0):
    base = place(name, None, parent, at @ turn('Z', 180) @ scale(size), explode=explode)
    for part, away in (('turbine', 0.35), ('coils', 1.05), ('cowl', 2.0), ('nozzle', 2.85)):
        place(f'{name}_{part}', meshes[part], base, explode=(away * spread, 0, 0))


# ---------------------------------------------------------------- the stern

AFT_START, AFT_END = -4.55, -2.2
aft_width = curve([(-4.7, 1.24), (-4.1, 1.42), (-3.3, 1.42), (-2.7, 1.26), (-2.1, 1.06)])
aft_height = curve([(-4.7, 0.98), (-4.0, 1.12), (-3.0, 1.17), (-2.1, 1.15)])


def aft_shell(up):
    def section(x):
        w, h = aft_width(x), aft_height(x)
        lift = 0.1 * smooth(-4.6, -4.2, x)
        loop = mirrored([(0.25, up * (h + lift)), (0.254 + 0.4 * lift, up * h), (w * 0.44, up * (h - 0.01)), (w * 0.95, up * h * 0.5), (w * 0.97, up * h * 0.38), (w * 0.9, up * h * 0.38)])
        return loop if up > 0 else loop[::-1]

    return section


def build_stern(parent, engines, font):
    aft = place('aft', None, parent, explode=(-2.1, 0, 0))
    middle = len(SKIN) // 2

    for name, up, seed in (('aft_top', 1, 4), ('aft_bottom', -1, 9)):

        def style(x, side, t):
            if side == 1:
                return ('plate', 0.008)
            if side == 5:
                return ('tiles', 0.008) if x < -3.4 else ('hull', 0.012)
            if side == 2 and x < -3.6:
                return ('hull', 0.034)

        shell = Hull(aft_shell(up), SKIN, AFT_START, AFT_END, 0.06)
        skin = Part(71 + up)
        shell.skin(skin, [AFT_START, -4.0, -3.4, -2.8, AFT_END], style, (0.3, 1.2), seed=seed)
        shell.liner(skin)
        for s in (1, -1):
            side = scale(1, s, 1)
            skin.vent(0.42, 0.24, side @ shell.frame(-2.6, middle + up * SLOPE, 0.45, 0.018), 8)
            skin.thruster(side @ shell.frame(-4.3, middle + up * SLOPE, 0.5 + up * 0.2, 0.036), 0.055)
        shell.windows(skin, SLOPE, 0.16, -3.35, -2.5, 0.07, lit=0.6)
        skin.greebles(0.62, 0.36, shell.frame(-2.75, middle, 0.5, 0.012) @ move(-0.31, -0.18), 0.12, 0.06)
        if up > 0:
            write(skin, shell, 'D 2001', font, SLOPE, -2.84, 0.5, 0.83, 0.12, 'frame')
            for s in (1, -1):
                fin = scale(1, s, 1) @ move(-3.95, 0.86, 0.9) @ turn('X', 58)
                skin.slab([(-0.5, -0.14), (0.72, -0.14), (0.24, 0.42), (-0.5, 1.2), (-0.9, 1.2), (-0.66, 0.3)], 0.06, 'hull', fin, 0.018)
                skin.slab([(-0.42, 0.06), (0.42, 0.06), (0.1, 0.42), (-0.52, 1.04), (-0.74, 1.04)], 0.078, 'plate', fin, 0.01)
                skin.box((0.36, 0.05, 0.09), 'frame', fin @ move(-0.7, 1.21, 0), 0.015)
                skin.box((0.2, 0.02, 0.05), 'flame', fin @ move(-0.7, 1.24, 0), 0.006)
                skin.ball(0.024, 'lamp_red' if s < 0 else 'lamp_green', fin @ move(-0.9, 1.21, 0), 10, 6)
        skin.build(name, aft, explode=(0, 0, up * 1.35))

    frame = Part(73)
    yoke(frame, turn('Z', 180))
    for x in (-2.32, -2.95, -3.7, -4.42):
        w, h = aft_width(x) * 0.84, aft_height(x) * 0.84
        outline = [(-w, -h * 0.4), (-w * 0.42, -h), (w * 0.42, -h), (w, -h * 0.4), (w, h * 0.4), (w * 0.42, h), (-w * 0.42, h), (-w, h * 0.4)]
        frame.slab(outline, 0.07, 'frame', axes((x, 0, 0), (0, 1, 0), (1, 0, 0)), 0.02)
        for s in (-1, 1):
            frame.box((0.09, 0.09, h * 0.9), 'plate', move(x, s * w * 1.02, 0), 0.02)
            frame.bolts(8, 0.42, 0.02, 'steel', move(x + 0.035 * -s, 0, 0) @ turn('Y', -90 * s))
    for s in (-1, 1):
        for z in (-0.62, 0.62):
            frame.rod(0.05, 2.2, 'steel', move(-4.45, s * 0.62, z), 14)
        for z in (-0.42, 0.42):
            frame.tube([(-4.4, s * 0.98, z), (-3.4, s * 1.12, z), (-2.7, s * 0.98, z), (-2.2, s * 0.6, z)], 0.03, 'copper' if z > 0 else 'steel', bend=0.2)
    frame.box((2.0, 0.6, 0.6), 'recess', move(-3.4), 0.05)
    for a in range(4):
        frame.greebles(1.9, 0.5, turn('X', 90 * a) @ move(-4.35, -0.25, 0.3), 0.18, 0.12, light=True)
    frame.build('aft_frame', aft)

    for name, (sign, side) in zip(('tank_starboard', 'tank_port'), SIDES):
        tank = Part(74)
        spot = side @ move(-4.28, 0.92, 0)
        tank.lathe([(0, 0.0), (0.02, 0.12), (0.09, 0.22), (0.2, 0.285), (0.3, 0.3), (1.35, 0.3), (1.45, 0.285), (1.56, 0.22), (1.63, 0.12), (1.65, 0)], 'hull', spot, 40)
        for x in (0.36, 0.72, 1.24):
            tank.lathe([(x, 0.3), (x, 0.318), (x + 0.05, 0.318), (x + 0.05, 0.3)], 'frame', spot, 40, True)
        tank.lathe([(0.86, 0.3), (0.86, 0.304), (1.08, 0.304), (1.08, 0.3)], 'flame', spot, 40, True)
        tank.rod(0.05, 0.12, 'steel', spot @ move(1.6), 14)
        tank.tube([(1.68, 0, 0), (1.85, 0, 0), (1.95, -0.2, 0), (2.05, -0.4, 0)], 0.03, 'copper', spot, 10, 0.08)
        tank.build(name, aft, explode=(0, sign * 1.15, 0))
        engine(engines, aft, 'engine_starboard' if sign > 0 else 'engine_port', move(-4.5, sign * 0.66, 0), explode=(-0.5, sign * 0.3, 0))


def build_small_stern(parent, engines):
    """The stern of the smallest ship: one engine, right behind the ring."""
    small = place('aft_small', None, parent, explode=(-2.1, 0, 0))
    radius = curve([(-3.3, 0.68), (-3.0, 0.78), (-2.6, 0.86), (-2.1, 0.8)])
    body = Tube(radius, -3.25, -2.12, 9, 4, 0.07)
    part = Part(81)
    yoke(part, turn('Z', 180))
    body.skin(part, [-3.25, -2.7, -2.12], lambda x, side, t: ('plate', 0.01) if side % 4 == 1 else None, (0.3, 0.7), seed=2)
    part.lathe([(-3.25, 0.0), (-3.25, 0.685)], 'recess', segments=48)
    part.lathe([(-2.12, 0.8), (-2.12, 0.0)], 'frame', segments=48)
    for k in range(3):
        fin = turn('X', 120 * k) @ move(-2.75, 0, 0.84) @ UPRIGHT_FIN
        part.slab([(-0.5, -0.1), (0.5, -0.1), (0.2, 0.2), (-0.35, 0.62), (-0.72, 0.62), (-0.56, 0.2)], 0.06, 'hull', fin, 0.016)
        part.slab([(-0.44, 0.06), (0.2, 0.06), (-0.36, 0.5), (-0.6, 0.5)], 0.078, 'plate', fin, 0.01)
        part.box((0.32, 0.04, 0.09), 'flame', fin @ move(-0.52, 0.63, 0), 0.012)
        part.greebles(0.34, 0.24, turn('X', 120 * k + 60) @ move(-2.85, -0.12, 0.83), 0.1, 0.06)
    part.build('aft_small_body', small)
    engine(engines, small, 'engine_small', move(-3.2), 1.12, explode=(-0.5, 0, 0))


UPRIGHT_FIN = turn('X', 90)


def build_pods(parent, engines):
    """The two outboard engines of the largest ship."""
    radius = curve([(-4.6, 0.46), (-3.8, 0.52), (-2.8, 0.5), (-2.2, 0.4), (-1.9, 0.27)])
    for name, (sign, side) in zip(('pod_starboard', 'pod_port'), SIDES):
        pod = place(name, None, parent, explode=(-1.6, sign * 1.7, -0.9))
        at = Vector((0, 3.05, -0.42))

        wing = Part(91)
        rows = []
        for t in steps(0, 1, 0.125):
            back, front = -4.35 - 0.2 * t, -2.75 - 0.75 * t
            chord, thick = front - back, 0.24 - 0.09 * t
            y, z = 1.1 + 1.55 * t, -0.02 - 0.36 * t
            ring = [(0, 0), (0.12, 0.5), (0.34, 0.5), (0.56, 0.5), (0.76, 0.42), (1, 0), (0.76, -0.42), (0.56, -0.5), (0.34, -0.5), (0.12, -0.5)]
            rows.append([(back + chord * u, y, z + thick * v) for u, v in ring])
        faces = wing.grid(rows[::-1], 'hull', side, closed=True)
        for first, last in ((0, 3), (3, 6), (6, 8)):
            for columns, mat in (((1, 2), 'hull'), ((3,), 'plate'), ((8, 7), 'hull'), ((6,), 'plate')):
                Hull.panel(wing, [faces[i][j] for i in range(first, last) for j in columns], mat, 0.012, wing.rng.uniform(0.92, 1.04), 0.006)
        for t in (0.25, 0.75):
            wing.box((0.5, 0.06, 0.06), 'flame', side @ move(-4.42 - 0.2 * t, 1.1 + 1.55 * t, -0.02 - 0.36 * t), 0.015)
        wing.build(f'{name}_wing', pod)

        body = Tube(radius, -4.55, -1.9, 9, 4, 0.075)
        shell = Part(92)
        body.skin(shell, [-4.55, -3.9, -3.2, -2.5, -1.9], lambda x, s, t: ('plate', 0.01) if s % 4 == 0 else ('hull', 0.03) if -3.9 < x < -3.2 else None, (0.25, 0.8), seed=6)
        shell.lathe([(-1.9, 0.27), (-1.86, 0.27), (-1.8, 0.24), (-1.8, 0.2), (-1.95, 0.16), (-1.95, 0.0)], ['flame', 'flame', 'flame', 'recess', 'recess'], segments=40)
        shell.rod(0.07, 0.22, 'steel', move(-1.96), 20, 0.02, 0.02)
        shell.lathe([(-4.55, 0.0), (-4.55, 0.46)], 'recess', segments=40)
        for a in (0, 180):
            fin = turn('X', a) @ move(-3.75, 0, 0.5) @ UPRIGHT_FIN
            shell.slab([(-0.5, -0.06), (0.5, -0.06), (-0.1, 0.34), (-0.56, 0.34)], 0.05, 'hull', fin, 0.014)
            shell.box((0.3, 0.03, 0.075), 'flame', fin @ move(-0.36, 0.35, 0), 0.01)
        shell.greebles(0.6, 0.22, turn('X', -90) @ move(-3.5, -0.11, 0.5), 0.12, 0.07)
        shell.build(f'{name}_shell', pod, move(*(side @ at)), explode=(0.9, 0, 0))
        engine(engines, pod, f'{name}_engine', move(*(side @ at)) @ move(-4.5), 0.84, explode=(-0.6, 0, 0), spread=0.95)
