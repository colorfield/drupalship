"""The parts that a need of the project adds to the ship.

A piece arrives from `dock`, an offset, and unfolds from `fold`, angles in
degrees. `order` staggers the pieces of one need.
"""

from heart import ARCH, SIDES, TO_Z
from hulls import SKIN, SLOPE, HEAD_START, head_top
from kit import *


def circle(radius, n=32):
    return [(radius * math.cos(TAU * k / n), radius * math.sin(TAU * k / n)) for k in range(n)]


def build_antennas(parent):
    """Several languages: two dishes that talk to different worlds."""
    group = place('need_languages', None, parent, explode=(0, 0, 1.75))
    base = Part(101)
    top = ARCH + 0.13
    base.box((1.0, 0.34, 0.1), 'frame', move(0, 0, top + 0.03), 0.03)
    base.box((0.5, 0.42, 0.14), 'plate', move(0, 0, top + 0.06), 0.03)
    base.greebles(0.4, 0.3, move(-0.2, -0.15, top + 0.13), 0.1, 0.08)
    ends = []
    for s in (1, -1):
        foot, end = Vector((0.36 * s, 0, top + 0.06)), Vector((0.86 * s, -0.12 * s, top + 0.72))
        ends.append(end)
        base.link(foot, end, 0.045, 'steel', 12)
        base.link(foot + Vector((-0.2 * s, 0.12, 0)), foot.lerp(end, 0.72), 0.02, 'frame', 8)
        base.link(foot + Vector((-0.2 * s, -0.12, 0)), foot.lerp(end, 0.72), 0.02, 'frame', 8)
        base.lathe([(-0.05, 0.07), (-0.05, 0.1), (0.05, 0.1), (0.05, 0.07)], 'copper', aim(foot, end) @ move(0.12), 16, True)
        base.ball(0.075, 'frame', move(*end), 16, 10)
    base.build('antenna_masts', group, dock=(0, 0, 2.4), order=0)

    for k, (end, look, colour) in enumerate(zip(ends, ((0.75, -0.55, 0.5), (-0.6, -0.5, 0.75)), ('flame', 'blue'))):
        dish = Part(102 + k)
        bowl = [(0.12 + 0.2 * (r / 0.5) ** 2, r) for r in (0.0, 0.1, 0.2, 0.3, 0.4, 0.5)]
        back = [(x - 0.025, r) for x, r in bowl]
        dish.lathe(back + [(bowl[-1][0] + 0.012, 0.512)] + bowl[::-1], ['plate'] * 5 + ['frame', 'frame'] + ['hull'] * 5, segments=48)
        for r in (0.2, 0.36):
            x = 0.12 + 0.2 * (r / 0.5) ** 2
            dish.lathe([(x + 0.001, r - 0.006), (x + 0.007, r), (x + 0.004, r + 0.006)], colour, segments=48)
        for a in range(12):
            rib = [(x - 0.035, 0, r) for x, r in bowl[1:]]
            dish.tube(rib, 0.011, 'frame', turn('X', 30 * a), 5)
        for a in range(3):
            foot = turn('X', 120 * a) @ Vector((0.29, 0, 0.42))
            dish.link(foot, (0.56, 0, 0), 0.011, 'steel', 6)
        dish.rod(0.05, 0.12, colour, move(0.5), 16, 0.012, 0.03)
        dish.ball(0.024, 'lamp_flame' if colour == 'flame' else 'glow', move(0.63), 10, 6)
        dish.rod(0.09, 0.14, 'frame', move(-0.02), 20)
        dish.box((0.12, 0.2, 0.1), 'plate', move(0.0, 0, -0.1), 0.02)
        dish.build(f'antenna_dish_{k + 1}', group, axes(end, look, (0, 0, 1)), dock=(0, 0, 3.2), fold=(0, -100, 0), order=1 + k)


def build_signals(parent):
    """Review before publishing: a saddle over the head, with three lamps on each side."""
    group = place('need_review', None, parent, explode=(-0.15, 0, 2.2))
    hull = Hull(head_top, SKIN, HEAD_START, 6.6, 0.06)
    middle = len(SKIN) // 2
    saddle = Part(111)
    x0, x1 = 2.62, 2.98

    def ring(x, lift, first=1, last=9):
        points = []
        for facet in range(first, last + 1):
            for t in (0.02, 0.5, 0.98):
                f = hull.frame(x, facet, t, lift)
                points.append(f.translation.copy())
        return points

    outer, inner = 0.1, 0.03
    rows = [ring(x0, inner), ring(x0 + 0.02, outer - 0.02), ring(x0 + 0.05, outer), ring(x1 - 0.05, outer), ring(x1 - 0.02, outer - 0.02), ring(x1, inner)]
    saddle.grid(rows, ['frame', 'frame', 'plate', 'frame', 'frame'])
    for column, flip in ((0, False), (-1, True)):
        loop = [row[column] for row in rows]
        saddle.mesh(loop, [tuple(range(6))[::-1] if flip else tuple(range(6))], 'frame')
    for x in (x0 + 0.1, x1 - 0.1):
        band = [ring(x - 0.012, outer + 0.004), ring(x + 0.012, outer + 0.004)]
        saddle.grid(band, 'sun')
    saddle.greebles(0.22, 0.3, hull.frame(2.8, middle, 0.5, outer) @ move(-0.11, -0.15), 0.1, 0.07)
    saddle.build('signals_saddle', group, dock=(0, 0, 2.2), order=0)

    for name, (sign, side) in zip(('signals_starboard', 'signals_port'), SIDES):
        panel = Part(112)
        spot = side @ hull.frame(2.92, middle + SLOPE, 0.52, 0.06)
        pill = [(0.32 * math.copysign(1, math.cos(a)) + 0.15 * math.cos(a), 0.15 * math.sin(a)) for a in (TAU * (k + 0.5) / 28 for k in range(28))]
        panel.slab(pill, 0.12, 'frame', spot @ move(0, 0, 0.02), 0.02)
        panel.slab([(x * 0.94, y * 0.82) for x, y in pill], 0.06, 'recess', spot @ move(0, 0, 0.07), 0.01)
        for k, lamp in enumerate(('lamp_flame', 'lamp_sun', 'lamp_green')):
            # From stern to bow, the way a text goes: draft, review, published.
            eye = spot @ move((k - 1) * 0.27, 0, 0.09)
            panel.lathe([(0.0, 0.088), (0.0, 0.112), (0.05, 0.112), (0.05, 0.088)], 'steel', eye @ TO_Z, 28, True)
            panel.lathe([(0.0, 0.088), (0.03, 0.075), (0.045, 0.04), (0.05, 0.0)], lamp, eye @ TO_Z, 28)
            panel.lathe([(0.04, 0.112), (0.1, 0.112), (0.1, 0.103), (0.04, 0.103)], 'frame', eye @ turn('Z', -90) @ TO_Z, 28, True, (-80, 80))
        panel.build(name, group, dock=(0, sign * 1.8, 0.6), order=1)


def build_arms(parent):
    """Exchange data with other systems: two arms, each holding a satellite."""
    group = place('need_integrations', None, parent)
    shoulder, elbow, wrist = Vector((-1.86, 0.62, 0.42)), Vector((-1.95, 1.72, 1.02)), Vector((-2.55, 2.42, 1.86))
    for name, (sign, side) in zip(('starboard', 'port'), SIDES):
        flip = lambda v: side @ v

        upper = Part(121)
        a, b = Vector((0, 0, 0)), flip(elbow) - flip(shoulder)
        upper.ball(0.15, 'frame', IDENTITY, 20, 12)
        upper.lathe([(-0.09, 0.1), (-0.09, 0.17), (0.09, 0.17), (0.09, 0.1)], 'flame', turn('Z', 90), 28, True)
        upper.box(((b - a).length - 0.2, 0.13, 0.15), 'hull', aim(a, b) @ move((b - a).length / 2), 0.03)
        upper.box(((b - a).length - 0.5, 0.15, 0.07), 'plate', aim(a, b) @ move((b - a).length / 2), 0.015)
        for k in (-1, 1):
            upper.tube([a.lerp(b, 0.14), a.lerp(b, 0.3) + Vector((k * 0.12, 0, 0.06)), a.lerp(b, 0.7) + Vector((k * 0.12, 0, 0.06)), a.lerp(b, 0.86)], 0.016, 'copper' if k > 0 else 'steel', sides=6, bend=0.1)
        first = upper.build(f'arm_upper_{name}', group, flip(shoulder), explode=(-0.3, sign * 0.9, 0.5), dock=(0, 0, 0), fold=(sign * -70, 0, sign * 20), order=0)

        fore = Part(122)
        c = flip(wrist) - flip(elbow)
        fore.lathe([(-0.1, 0.0), (-0.1, 0.13), (0.1, 0.13), (0.1, 0.0)], ['steel', 'flame', 'steel'], turn('Z', 90), 28)
        fore.lathe([(-0.13, 0.05), (-0.13, 0.08), (0.13, 0.08), (0.13, 0.05)], 'frame', turn('Z', 90), 20, True)
        reach = aim((0, 0, 0), c)
        fore.box((c.length - 0.34, 0.1, 0.12), 'hull', reach @ move(c.length / 2 - 0.03), 0.025)
        fore.rod(0.035, c.length - 0.5, 'steel', reach @ move(0.2, 0, 0.1), 12)
        fore.lathe([(0, 0.05), (0, 0.15), (0.05, 0.17), (0.09, 0.15), (0.09, 0.05)], 'steel', reach @ move(c.length - 0.13), 28, True)
        fore.lathe([(0.092, 0.08), (0.092, 0.1), (0.1, 0.1), (0.1, 0.08)], 'glow', reach @ move(c.length - 0.13), 28, True)
        second = fore.build(f'arm_fore_{name}', first, b, fold=(sign * 130, 0, 0), order=1)

        sat = Part(123)
        sat.box((0.52, 0.34, 0.34), 'brass', IDENTITY, 0.03)
        sat.box((0.34, 0.36, 0.2), 'frame', IDENTITY, 0.015)
        sat.box((0.56, 0.2, 0.24), 'hull', IDENTITY, 0.02)
        sat.rod(0.12, 0.08, 'steel', turn('Z', -90 * sign) @ move(0.16) , 24)
        for k in (-1, 1):
            boom = move(k * 0.28) @ (IDENTITY if k > 0 else turn('Z', 180))
            sat.rod(0.018, 0.2, 'steel', boom, 8)
            for panel in range(2):
                spot = boom @ move(0.42 + panel * 0.56, 0, 0) @ turn('X', 24 * k)
                sat.box((0.53, 0.44, 0.022), 'frame', spot, 0.006)
                for u in range(4):
                    for v in range(3):
                        sat.chip((0.112, 0.128, 0.004), 'solar', spot @ move((u - 1.5) * 0.126, (v - 1) * 0.142, 0.011))
                        sat.chip((0.112, 0.128, 0.004), 'solar', spot @ turn('X', 180) @ move((u - 1.5) * 0.126, (v - 1) * 0.142, 0.011))
        sat.lathe([(0.0, 0.0), (0.03, 0.07), (0.09, 0.13), (0.094, 0.125), (0.04, 0.06), (0.015, 0.0)], ['plate', 'plate', 'plate', 'hull', 'hull'], move(0.1, 0, 0.18) @ TO_Z, 24)
        sat.rod(0.01, 0.16, 'steel', move(0.1, 0, 0.18) @ TO_Z, 6, 0.002)
        sat.rod(0.008, 0.34, 'steel', move(-0.14, 0, 0.16) @ turn('Y', -80), 6, 0.002, 0.003)
        sat.ball(0.02, 'lamp_flame', move(-0.2, 0, 0.5), 8, 5)
        sat.build(f'satellite_{name}', second, move(*(c + c.normalized() * 0.22)) @ turn('Z', sign * -8), explode=(0, sign * 0.5, 0.6), dock=(-1.4, sign * 2.6, 1.8), fold=(0, 40, sign * 60), order=2)


def build_cargo(parent):
    """Online sales: six containers under the keel."""
    group = place('need_shop', None, parent, explode=(0, 0, -1.65))
    rack = Part(131)
    z = -2.2
    for y in (-0.34, 0.34):
        rack.box((2.9, 0.07, 0.07), 'steel', move(0, y, z), 0.015)
    for x in (-1.32, -0.44, 0.44, 1.32):
        rack.box((0.08, 1.06, 0.06), 'frame', move(x, 0, z - 0.03), 0.012)
    for x in (-1.05, 0, 1.05):
        high = -math.sqrt((ARCH + 0.1) ** 2 - x * x)
        for y in (-0.2, 0.2):
            rack.link((x, y * 0.7, high), (x * 1.08, y * 1.6, z + 0.02), 0.03, 'steel', 8)
        rack.box((0.16, 0.36, 0.07), 'frame', move(x, 0, high) @ turn('Y', math.degrees(math.asin(-x / (ARCH + 0.1)))), 0.015)
    rack.box((0.3, 0.3, 0.1), 'plate', move(0, 0, z), 0.02)
    rack.build('cargo_rack', group, dock=(0, 0, -1.6), order=0)

    colours = ('sun', 'flame', 'blue', 'blue', 'sun', 'flame')
    for k, colour in enumerate(colours):
        column, sign = k % 3, 1 if k < 3 else -1
        crate = Part(132 + k)
        a, b, c = 0.84, 0.52, 0.5
        crate.box((a, b, c), colour, IDENTITY, 0.012, 1)
        for s in (0, 180):
            face = turn('Z', s)
            for r in range(9):
                crate.box((0.034, 0.02, c - 0.12), colour, face @ move((r - 4) * 0.082, b / 2, 0), 0.006, 0.94)
            for r in (-1, 1):
                crate.box((0.02, 0.03, c - 0.1), 'steel', face @ move(a / 2, r * 0.09, 0), 0.005)
                crate.box((0.02, b / 2 - 0.05, c - 0.08), colour, face @ move(a / 2 - 0.004, r * b / 4, 0), 0.006, 0.9)
        for r in range(8):
            crate.box((0.04, b - 0.1, 0.02), colour, move((r - 3.5) * 0.09, 0, -c / 2), 0.006, 0.94)
        for x in (-1, 1):
            for y in (-1, 1):
                for t in (-1, 1):
                    crate.box((0.07, 0.07, 0.07), 'frame', move(x * (a / 2 - 0.02), y * (b / 2 - 0.02), t * (c / 2 - 0.02)), 0.01)
        crate.box((0.2, 0.012, 0.1), 'hull', move(0.2, sign * (b / 2 + 0.012), 0.12), 0.003, 1)
        crate.build(
            f'crate_{k + 1}',
            group,
            ((column - 1) * 0.9, sign * 0.29, z - 0.32),
            explode=((column - 1) * 0.35, sign * 0.5, -0.4),
            dock=((column - 1) * 0.8 - 1.2, sign * 1.6, -2.4),
            fold=(sign * 30, 20, 40),
            order=1 + k * 0.6,
        )


def build_companion():
    """Help from AI: a small round robot that keeps an eye on the ship. Looks along +X."""
    robot = place('companion', None)
    shell = Part(141)
    r = 0.34
    ball = [(-r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in range(0, 151, 6)]
    # Panels of a sphere: bands of the lathe, with grooves between them.
    for first, last, mat in ((0, 7, 'sun'), (7, 13, 'sun'), (13, 18, 'hull'), (18, 22, 'sun')):
        band = ball[first : last + 1]
        inner = [(x * 0.965, y * 0.965) for x, y in (band[0], band[-1])]
        if band[0][1] < 1e-6:
            shell.lathe(band + [inner[1]], mat, segments=48)
        else:
            shell.lathe([inner[0]] + band + [inner[1]], mat, segments=48)
    shell.ball(r * 0.955, 'recess', IDENTITY, 40, 20)
    for s in (1, -1):
        ear = turn('Z', 90 * s)
        shell.rod(0.13, 0.05, 'frame', ear @ move(r - 0.03), 28)
        shell.rod(0.095, 0.075, 'flame', ear @ move(r - 0.03), 28)
        shell.rod(0.05, 0.085, 'steel', ear @ move(r - 0.03), 20)
    shell.rod(0.05, 0.04, 'frame', move(-0.05, 0, r - 0.015) @ TO_Z, 20)
    shell.rod(0.012, 0.2, 'steel', move(-0.05, 0, r) @ TO_Z, 10, 0.002, 0.007)
    shell.ball(0.035, 'lamp_flame', move(-0.05, 0, r + 0.21), 14, 9)
    for k in range(3):
        jet = turn('Z', 120 * k + 60) @ turn('Y', 62) @ move(r - 0.02)
        shell.lathe([(0, 0.03), (0, 0.045), (0.07, 0.06), (0.07, 0.05), (0.01, 0.02), (0.01, 0.0)], ['frame', 'steel', 'steel', 'recess', 'glow'], jet, 18)
    shell.build('companion_body', robot)

    face = Part(142)
    face.lathe([(0.2, 0.262), (0.235, 0.272), (0.265, 0.25), (0.28, 0.235)], ['steel', 'steel', 'frame'], segments=48)
    face.lathe([(math.sqrt(0.345 ** 2 - q * q) - 0.012, q) for q in (0.235, 0.2, 0.15, 0.1, 0.05, 0.0)], 'visor', segments=40)
    face.build('companion_face', robot)
    for s, name in ((1, 'left'), (-1, 'right')):
        eye = Part(143)
        y = 0.085
        eye.slab([(0.036 * math.cos(TAU * k / 20), 0.056 * math.sin(TAU * k / 20)) for k in range(20)], 0.012, 'core', axes((0, 0, 0), (0, 1, 0), (1, 0, 0)), 0.003)
        eye.build(f'companion_eye_{name}', robot, move(math.sqrt(0.345 ** 2 - y * y) + 0.0, s * y, 0.01) @ turn('Z', s * 14))
