"""The middle of the ship: the core, the rings that hold it, and what ties the hulls to them."""

from kit import *

# The plane of a wheel seen from the side of the ship: X stays forward, Y goes up.
UPRIGHT = turn('X', 90)
# Turns the X axis of a lathe to local Z, or to starboard.
TO_Z = turn('Y', -90)
TO_Y = turn('Z', 90)

# Port is the other side of starboard.
SIDES = ((1, IDENTITY), (-1, scale(1, -1, 1)))


def build_core(parent):
    gyro = place('gyro', None, parent, turn('X', -90))

    a = Part(11)
    a.gear(96, 1.325, 1.285, 1.225, 0.15, 'brass', chamfer=0.008)
    a.lathe([(-0.09, 1.08), (-0.09, 1.12), (-0.07, 1.14), (0.07, 1.14), (0.09, 1.12), (0.09, 1.08)], 'steel', TO_Z, 96, True)
    for k in range(24):
        spoke = turn('Z', 15 * k)
        a.box((0.11, 0.035, 0.09), 'brass', spoke @ move(1.183, 0, 0), 0.008, 1)
        for s in (0, 180):
            a.bolts(1, 0, 0.014, 'steel', turn('X', s) @ spoke @ move(1.255, 0, 0.074) @ turn('Z', 7.5))
    for s in (0, 180):
        pin = turn('Z', s)
        a.box((0.1, 0.22, 0.24), 'frame', pin @ move(1.11, 0, 0), 0.02)
        a.rod(0.05, 0.1, 'steel', pin @ move(1.1, 0, 0) @ turn('Z', 180), 16)
        a.rod(0.075, 0.03, 'flame', pin @ move(1.095, 0, 0.12) @ TO_Z, 20)
    ring_a = a.build('ring_a', gyro, explode=(0, 0, -1.7))

    b = Part(12)
    b.lathe(
        [(-0.11, 0.9), (-0.11, 0.985), (-0.085, 1.01), (0.085, 1.01), (0.11, 0.985), (0.11, 0.9), (0.08, 0.885), (-0.08, 0.885)],
        'steel',
        TO_Z,
        96,
        True,
    )
    for k in range(60):
        spoke = turn('Z', 6 * k)
        major = k % 5 == 0
        for s in (0, 180):
            b.chip((0.06 if major else 0.034, 0.012, 0.004), 'flame' if k == 0 else 'recess', turn('X', s) @ spoke @ move(0.945, 0, 0.11))
    for s in (90, 270):
        pin = turn('Z', s)
        b.box((0.09, 0.2, 0.17), 'frame', pin @ move(0.92, 0, 0), 0.02)
        b.rod(0.045, 0.09, 'brass', pin @ move(0.91, 0, 0) @ turn('Z', 180), 16)
    for s in (0, 180):
        b.rod(0.06, 0.05, 'brass', turn('Z', s) @ move(0.995, 0, 0), 20)
    ring_b = b.build('ring_b', ring_a, explode=(0, 0, 0.8))

    c = Part(13)
    c.lathe(
        [(-0.07, 0.73), (-0.09, 0.75), (-0.09, 0.8), (-0.07, 0.82), (0.07, 0.82), (0.09, 0.8), (0.09, 0.75), (0.07, 0.73)],
        'brass',
        TO_Z,
        80,
        True,
    )
    for k in range(18):
        for s in (0, 180):
            c.rod(0.017, 0.004, 'recess', turn('X', s) @ turn('Z', 20 * k + 10) @ move(0.775, 0, 0.09) @ TO_Z, 10, 0.001)
    for s in (90, 270):
        c.rod(0.05, 0.06, 'steel', turn('Z', s) @ move(0.8, 0, 0), 20)
    for s in (1, -1):
        c.link((0.73 * s, 0, 0), (0.6 * s, 0, 0), 0.03, 'steel', 12)
    ring_c = c.build('ring_c', ring_b, explode=(0, 0, 0.9))

    cage = Part(14)
    ico = bmesh.new()
    bmesh.ops.create_icosphere(ico, subdivisions=2, radius=0.59)
    for edge in ico.edges:
        cage.link(edge.verts[0].co, edge.verts[1].co, 0.0105, 'brass', 5)
    for vert in ico.verts:
        cage.ball(0.027 if len(vert.link_edges) == 5 else 0.018, 'steel', move(*vert.co), 8, 5)
    ico.free()
    cage.build('core_cage', ring_c)

    core = Part(15)
    core.ball(0.45, 'core', IDENTITY, 48, 24)
    core.build('core', ring_c)


def housing(part, side):
    """One half of the ring that holds the core. side puts it to starboard or to port."""
    half = side @ TO_Y
    part.lathe(
        [(0.012, 1.72), (0.33, 1.72), (0.45, 1.62), (0.5, 1.56), (0.5, 1.5), (0.35, 1.385), (0.33, 1.36), (0.14, 1.36), (0.14, 1.55), (0.012, 1.55)],
        ['hull', 'hull', 'plate', 'hull', 'frame', 'steel', 'frame', 'recess', 'recess', 'recess'],
        half,
        108,
        True,
    )
    # A ring of light on the inner edge, and the graduations of a bezel.
    part.lathe([(0.345, 1.36), (0.33, 1.368), (0.345, 1.378), (0.36, 1.368)], 'glow', half, 108, True)
    slope = math.degrees(math.atan2(0.115, 0.15))
    for k in range(72):
        spoke = half @ turn('X', 5 * k)
        major = k % 6 == 0
        # The bezel slopes from (0.35, 1.385) to (0.5, 1.5); marks lie on it.
        mark = spoke @ move(0.426, 0, 1.4425) @ turn('Y', -slope) @ turn('X', 180)
        part.chip((0.1 if major else 0.055, 0.02 if major else 0.01, 0.004), 'sun' if major else 'plate', mark)
    for k in range(12):
        spoke = half @ turn('X', 30 * k + 15)
        part.box((0.2, 0.2, 0.26), 'plate', spoke @ move(0.42, 0, 1.64), 0.03)
        part.box((0.06, 0.12, 0.14), 'frame', spoke @ move(0.53, 0, 1.62), 0.015)
        for t in (-0.075, 0.075):
            part.rod(0.02, 0.02, 'steel', spoke @ move(0.518, t, 1.69), 6, 0.004)
        part.box((0.3, 0.09, 0.05), 'frame', spoke @ move(0.18, 0, 1.725), 0.012)
        # Seams and boxes on the outer band.
        seam = half @ turn('X', 30 * k)
        part.chip((0.3, 0.012, 0.004), 'recess', seam @ move(0.17, 0, 1.718))
        part.box((0.19, 0.3, 0.02), 'plate' if k % 3 else 'blue', seam @ move(0.17, 0.2, 1.71), 0.008)
        part.box((0.1, 0.1, 0.03), 'frame', seam @ move(0.2, -0.17, 1.715), 0.01)
        part.chip((0.014, 0.3, 0.004), 'recess', seam @ move(0.503, 0, 1.53) @ turn('Y', 90))
    # Injectors aimed at the core.
    for k in range(4):
        angle, lift = math.radians(45 + 90 * k), math.radians(20)
        out = Vector((math.cos(angle) * math.cos(lift), math.sin(lift), math.sin(angle) * math.cos(lift)))
        gun = side @ aim(out * 1.56, (0, 0, 0), (0, 1, 0))
        part.box((0.16, 0.24, 0.2), 'frame', gun, 0.03)
        part.rod(0.075, 0.2, 'steel', gun @ move(0.06, 0, 0), 20)
        for c in range(4):
            part.lathe([(-0.012, 0.075), (-0.012, 0.098), (0.012, 0.098), (0.012, 0.075)], 'copper', gun @ move(0.115 + 0.036 * c, 0, 0), 20, True)
        part.rod(0.06, 0.12, 'brass', gun @ move(0.25, 0, 0), 20, 0.006, 0.02)
        part.ball(0.022, 'glow', gun @ move(0.37, 0, 0), 10, 6)


def build_ring(parent):
    for name, (sign, side) in zip(('housing_starboard', 'housing_port'), SIDES):
        part = Part(21)
        housing(part, side)
        part.build(name, parent, explode=(0, sign * 2.7, 0))

    drive = Part(22)
    drive.lathe([(-0.13, 1.5), (-0.13, 1.53), (0.13, 1.53), (0.13, 1.5)], 'frame', TO_Y, 96, True)
    for k in range(4):
        spoke = turn('Y', 90 * k)
        drive.rod(0.035, 0.3, 'steel', spoke @ move(0, -0.15, 1.425) @ TO_Y, 14)
        for s in (-1, 1):
            drive.box((0.16, 0.035, 0.18), 'plate', spoke @ move(0, s * 0.115, 1.45), 0.01)
    drive.build('drive', parent, explode=(0, 1.3, 0))
    for k in range(4):
        pinion = Part(23)
        pinion.gear(9, 0.118, 0.078, 0.036, 0.13, 'steel', chamfer=0.006)
        pinion.build(f'pinion_{k + 1}', parent, turn('Y', 90 * k) @ move(0, 0, 1.425) @ turn('X', -90) @ turn('Z', 6), explode=(0, 1.3, 0))


ARCH = 1.92


def arch(front, rear):
    """The path of a spine: an arc over the ring that eases into the height of each hull."""
    a = math.radians(50)
    x0, z0, slope = ARCH * math.cos(a), ARCH * math.sin(a), -math.cos(a) / math.sin(a)
    span = 2.14 - x0

    def side(height):
        points = []
        for k in range(1, 8):
            t = k / 7
            z = (
                z0 * (1 + 2 * t) * (1 - t) ** 2
                + slope * span * t * (1 - t) ** 2
                + height * t * t * (3 - 2 * t)
            )
            points.append((x0 + span * t, z))
        return points

    top = [(ARCH * math.cos(math.radians(d)), ARCH * math.sin(math.radians(d))) for d in range(130, 49, -5)]
    path = [(-x, z) for x, z in side(rear)[::-1]] + top + side(front)
    return [Vector((x, 0, z)) for x, z in path]


def beam(part, up, front, rear):
    """A spine that arches over the ring and ties the two hulls together."""
    flip = IDENTITY if up > 0 else turn('X', 180)
    path = arch(front, rear)
    n = len(path) - 1

    def frame_at(i):
        return axes(path[i], path[min(n, i + 1)] - path[max(0, i - 1)], (0, 0, 1))

    def sweep(section, first, last, mat, tint=1.0, inset=0.0):
        rows = []
        for i in range(first, last + 1):
            shift = inset if i == first else -inset if i == last else 0
            rows.append([frame_at(i) @ Vector((shift, y, z)) for y, z in section])
        part.grid(rows, mat, flip, closed=True, tint=tint)
        order = tuple(range(len(section)))
        part.mesh(rows[0], [order], mat, flip, tint)
        part.mesh(rows[-1], [order[::-1]], mat, flip, tint)

    girder = [(-0.2, 0.05), (-0.16, 0.08), (0.16, 0.08), (0.2, 0.05), (0.2, -0.06), (0.16, -0.09), (-0.16, -0.09), (-0.2, -0.06)]
    sweep(girder, 0, n, 'frame')
    # Overlapping plates, like the back of an armadillo.
    marks = [0, 4, 7, 10, 13, 17, 20, 23, 26, n]
    for k, (a, b) in enumerate(zip(marks, marks[1:])):
        wide = 0.3
        plate = [(-wide, 0.03), (-wide, 0.075), (-wide + 0.09, 0.135), (wide - 0.09, 0.135), (wide, 0.075), (wide, 0.03)]
        sweep(plate, a, b, 'plate' if k in (0, 4, 8) else 'hull', part.rng.uniform(0.92, 1.04), 0.012)
        middle = (a + b) // 2
        part.box((0.1, 0.16, 0.03), 'frame', flip @ frame_at(middle) @ move(0, 0, 0.14), 0.008)
    for s in (-1, 1):
        strip = [(s * 0.215, 0.012), (s * 0.215, -0.012), (s * 0.196, -0.012), (s * 0.196, 0.012)]
        sweep(strip[::s], 3, n - 3, 'glow')
        rail = [frame_at(i) @ Vector((0, s * 0.235, -0.055)) for i in range(2, n - 1)]
        part.tube(rail, 0.018, 'copper' if s > 0 else 'steel', flip, 8)
    for a in (-32, 0, 32):
        spoke = flip @ turn('Y', a)
        part.box((0.1, 0.36, 0.12), 'steel', spoke @ move(0, 0, 1.78), 0.02)


def build_beams(parent):
    top, bottom = Part(31), Part(32)
    beam(top, 1, 1.1, 1.13)
    beam(bottom, -1, 0.97, 1.13)
    top.build('beam_top', parent, explode=(0, 0, 1.15))
    bottom.build('beam_bottom', parent, explode=(0, 0, -1.15))


def yoke(part, m):
    """The block between the ring and a hull. Drawn forward of the ring."""
    bow = [(1.745 * math.cos(math.radians(a)), 1.745 * math.sin(math.radians(a))) for a in range(-34, 35, 4)]
    part.slab(bow + [(2.0, 0.8), (2.0, -0.8)], 0.5, 'frame', m @ UPRIGHT, 0.02)
    part.lathe([(1.8, 0.0), (1.8, 0.7), (1.86, 0.76), (2.04, 0.76), (2.08, 0.72), (2.08, 0.0)], ['frame', 'steel', 'frame', 'steel', 'frame'], m, 64)
    for k in range(16):
        rib = m @ turn('X', 22.5 * k + 11.25)
        part.box((0.2, 0.06, 0.09), 'plate' if k % 4 else 'steel', rib @ move(1.95, 0, 0.78), 0.012)
    for s in (-1, 1):
        side = m @ scale(1, s, 1)
        part.greebles(0.3, 1.1, side @ axes((1.5, 0.25, 0.55), (1, 0, 0), (0, 1, 0)), 0.15, 0.1)
        for z in (-0.5, 0.5):
            part.tube([(1.6, 0.4, z), (1.8, 0.62, z), (2.0, 0.66, z * 0.9), (2.16, 0.66, z * 0.9)], 0.032, 'copper' if z > 0 else 'steel', side, 10, 0.08)
    for z in (-1, 1):
        part.tube([(1.62, 0.12, z * 0.92), (1.9, 0.12, z * 0.86), (2.16, 0.12, z * 0.86)], 0.04, 'steel', m, 10, 0.08)
        part.tube([(1.62, -0.12, z * 0.92), (1.9, -0.12, z * 0.86), (2.16, -0.12, z * 0.86)], 0.04, 'copper', m, 10, 0.08)


def dock(part, m, mat='steel'):
    """A docking ring on the YZ plane, facing +X."""
    part.lathe([(0, 0.5), (0, 0.68), (0.05, 0.68), (0.07, 0.65), (0.07, 0.53), (0.05, 0.5)], mat, m, 64, True)
    part.lathe([(0.0, 0.36), (0.02, 0.36), (0.02, 0.0)], 'recess', m, 48)
    part.lathe([(0.02, 0.44), (0.02, 0.47), (0.035, 0.47), (0.035, 0.44)], 'glow', m, 48, True)
    part.bolts(24, 0.59, 0.016, 'brass', m @ move(0.07) @ turn('Y', 90))
    for k in range(3):
        petal = m @ turn('X', 120 * k)
        part.slab([(-0.16, 0), (0.16, 0), (0.08, 0.13), (-0.08, 0.13)], 0.03, 'steel', petal @ axes((0.05, 0, 0.46), (0, 1, 0), (0.94, 0, 0.34)), 0.008)


def build_neck(parent):
    part = Part(41)
    yoke(part, IDENTITY)
    dock(part, move(2.08))
    part.build('neck', parent, explode=(1.15, 0, 0))
