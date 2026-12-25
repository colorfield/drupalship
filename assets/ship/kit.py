"""Modelling kit of the ship: every helper adds geometry to a Part.

Conventions: +X is forward, +Z is up, one unit is about ten metres. Grids are
wound so that rows going forward and columns going from port, over the top, to
starboard give normals that point out of the ship.
"""

import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

TAU = math.tau
IDENTITY = Matrix()

# name: (colour, metallic, roughness, emission strength)
MATERIALS = {
    'hull': ('#d9e0ea', 0.0, 0.42, 0),
    'plate': ('#a9b5c7', 0.15, 0.48, 0),
    'frame': ('#38445f', 0.45, 0.5, 0),
    'recess': ('#151d33', 0.4, 0.65, 0),
    'steel': ('#9aa5b8', 1.0, 0.3, 0),
    'brass': ('#e3ad55', 1.0, 0.27, 0),
    'copper': ('#cf7440', 1.0, 0.34, 0),
    'blue': ('#0f5cb0', 0.05, 0.45, 0),
    'flame': ('#ff7a2f', 0.0, 0.42, 0),
    'sun': ('#ffc93c', 0.0, 0.42, 0),
    'visor': ('#0b1526', 0.3, 0.07, 0),
    'window': ('#ffdf9e', 0.0, 0.5, 5),
    'glow': ('#6cc8ff', 0.0, 0.5, 9),
    'core': ('#8ed8ff', 0.0, 0.5, 7),
    'lamp_red': ('#ff3b2f', 0.0, 0.5, 7),
    'lamp_green': ('#4dff9a', 0.0, 0.5, 7),
    'lamp_sun': ('#ffc93c', 0.0, 0.5, 7),
    'lamp_flame': ('#ff7a2f', 0.0, 0.5, 7),
    'solar': ('#0d3f86', 0.35, 0.22, 0),
}
NAMES = list(MATERIALS)


def linear(hex_colour):
    channels = [int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]


def material(name):
    """The Blender material of that name, made on first use."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    colour, metallic, roughness, emission = MATERIALS[name]
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    nodes, links = result.node_tree.nodes, result.node_tree.links
    shader = nodes['Principled BSDF']
    rgba = (*linear(colour), 1)
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Roughness'].default_value = roughness
    if emission:
        shader.inputs['Base Color'].default_value = (0, 0, 0, 1)
        shader.inputs['Emission Color'].default_value = rgba
        shader.inputs['Emission Strength'].default_value = emission
    else:
        # Vertex colours carry the shade of each panel and the baked occlusion.
        shade = nodes.new('ShaderNodeVertexColor')
        shade.layer_name = 'Color'
        mix = nodes.new('ShaderNodeMix')
        mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1
        mix.inputs['A'].default_value = rgba
        links.new(shade.outputs['Color'], mix.inputs['B'])
        links.new(mix.outputs['Result'], shader.inputs['Base Color'])
    result.diffuse_color = rgba
    return result


# Transforms


def move(x=0.0, y=0.0, z=0.0):
    return Matrix.Translation((x, y, z))


def turn(axis, degrees):
    return Matrix.Rotation(math.radians(degrees), 4, axis)


def scale(x, y=None, z=None):
    return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))


def axes(origin, x, z):
    """A frame at origin whose X follows x and whose Z is as close to z as it can be."""
    x = Vector(x).normalized()
    y = Vector(z).cross(x).normalized()
    result = Matrix((x, y, x.cross(y))).transposed().to_4x4()
    result.translation = origin
    return result


def aim(origin, target, up=(0, 0, 1)):
    """A frame at origin whose X points at target."""
    x = Vector(target) - Vector(origin)
    if abs(x.normalized().dot(Vector(up))) > 0.99:
        up = (1, 0, 0)
    return axes(origin, x, up)


# Curves


def curve(points):
    """A monotone cubic through (x, value) points: smooth, and never overshoots."""
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    n = len(xs)
    slopes = [(ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) for i in range(n - 1)]
    tangents = [slopes[0]]
    for i in range(1, n - 1):
        a, b = slopes[i - 1], slopes[i]
        tangents.append(0 if a * b <= 0 else 2 * a * b / (a + b))
    tangents.append(slopes[-1])

    def value(x):
        if x <= xs[0]:
            return ys[0]
        if x >= xs[-1]:
            return ys[-1]
        i = next(k for k in range(n - 1) if x <= xs[k + 1])
        h = xs[i + 1] - xs[i]
        t = (x - xs[i]) / h
        return (
            ys[i] * (1 + 2 * t) * (1 - t) ** 2
            + tangents[i] * h * t * (1 - t) ** 2
            + ys[i + 1] * t * t * (3 - 2 * t)
            + tangents[i + 1] * h * t * t * (t - 1)
        )

    return value


def steps(start, end, size):
    """Values from start to end, about size apart."""
    n = max(1, round(abs(end - start) / size))
    return [start + (end - start) * i / n for i in range(n + 1)]


def rounded(points, radius, detail=5):
    """A polyline whose corners are replaced by arcs."""
    points = [Vector(p) for p in points]
    result = [points[0]]
    for a, b, c in zip(points, points[1:], points[2:]):
        cut = min(radius, (a - b).length * 0.49, (c - b).length * 0.49)
        start, end = b + (a - b).normalized() * cut, b + (c - b).normalized() * cut
        for k in range(detail + 1):
            t = k / detail
            result.append(start.lerp(b, t).lerp(b.lerp(end, t), t))
    result.append(points[-1])
    return result


class Part:
    """Geometry gathered in one bmesh, then turned into one object."""

    def __init__(self, seed=1):
        self.bm = bmesh.new()
        self.shade = self.bm.loops.layers.float_color.new('Color')
        self.rng = random.Random(seed)

    # Building blocks

    def paint(self, faces, mat=None, tint=None):
        for face in faces:
            if mat is not None:
                face.material_index = NAMES.index(mat)
            if tint is not None:
                for loop in face.loops:
                    loop[self.shade] = (tint, tint, tint, 1)

    def mesh(self, points, faces, mat, m=IDENTITY, tint=1.0):
        verts = [self.bm.verts.new(m @ Vector(p)) for p in points]
        made = []
        mirrored = m.determinant() < 0
        for face in faces:
            corners = [verts[i] for i in face]
            made.append(self.bm.faces.new(reversed(corners) if mirrored else corners))
        for face in made:
            face.smooth = True
        self.paint(made, mat, tint)
        return made

    def grid(self, rows, mat, m=IDENTITY, closed=False, looped=False, tint=1.0):
        """Quads between rows of points. closed joins the last column to the first, looped the last row."""
        width, height = len(rows[0]), len(rows)
        points = [p for row in rows for p in row]
        faces = []
        for i in range(height if looped else height - 1):
            for j in range(width if closed else width - 1):
                i2, j2 = (i + 1) % height, (j + 1) % width
                faces.append((i * width + j, i2 * width + j, i2 * width + j2, i * width + j2))
        made = self.mesh(points, faces, 'hull' if isinstance(mat, list) else mat, m, tint)
        columns = width if closed else width - 1
        if isinstance(mat, list):
            for i in range(len(made) // columns):
                self.paint(made[i * columns : (i + 1) * columns], mat[i % len(mat)])
        return [made[i : i + columns] for i in range(0, len(made), columns)]

    def lathe(self, profile, mat, m=IDENTITY, segments=48, looped=False, arc=None, tint=1.0, caps=()):
        """Revolves (x, radius) points around X. arc is (start, end) in degrees, from the top."""
        start, end = (0, 360) if arc is None else arc
        count = max(3, round(segments * (end - start) / 360))
        angles = [math.radians(start + (end - start) * k / count) for k in range(count + (arc is not None))]
        rows = [[(x, r * math.sin(a), r * math.cos(a)) for a in angles] for x, r in profile]
        if profile[0][1] and profile[-1][1]:
            made = self.grid(rows, mat, m, closed=arc is None, looped=looped, tint=tint)
        else:
            made = self.poles(profile, rows, mat, m, arc is None, tint)
        for end_index in caps:
            row = rows[end_index]
            faces = [tuple(range(len(row)))]
            if end_index == 0:
                faces = [tuple(reversed(faces[0]))]
            last = mat[end_index] if isinstance(mat, list) else mat
            self.mesh(row, [tuple(reversed(f)) for f in faces], last, m, tint)
        if arc is not None and looped:
            for column, flip in ((0, True), (-1, False)):
                loop = [row[column] for row in rows]
                order = tuple(range(len(loop)))
                self.mesh(loop, [tuple(reversed(order)) if flip else order], mat if isinstance(mat, str) else mat[0], m, tint)
        return made

    def poles(self, profile, rows, mat, m, closed, tint):
        """A revolved surface that ends in a single point where its radius is zero."""
        points, index = [], []
        for (_, r), row in zip(profile, rows):
            kept = row if r else row[:1]
            index.append([len(points) + (j if r else 0) for j in range(len(row))])
            points += kept
        width = len(rows[0])
        made = []
        for i in range(len(rows) - 1):
            faces = []
            for j in range(width if closed else width - 1):
                j2 = (j + 1) % width
                corners = [index[i][j], index[i + 1][j], index[i + 1][j2], index[i][j2]]
                faces.append(tuple(dict.fromkeys(corners)))
            made.append(faces)
        flat = self.mesh(points, [f for band in made for f in band], 'hull' if isinstance(mat, list) else mat, m, tint)
        size = len(made[0])
        bands = [flat[k : k + size] for k in range(0, len(flat), size)]
        if isinstance(mat, list):
            for k, band in enumerate(bands):
                self.paint(band, mat[k % len(mat)])
        return bands

    def box(self, size, mat, m=IDENTITY, chamfer=0.012, tint=None):
        """A chamfered box, centred."""
        a, b, c = (s / 2 for s in size)
        d = min(chamfer, a * 0.45, b * 0.45, c * 0.45)
        points, index = [], {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    for axis, p in enumerate(
                        ((a, b - d, c - d), (a - d, b, c - d), (a - d, b - d, c))
                    ):
                        index[sx, sy, sz, axis] = len(points)
                        points.append((p[0] * sx, p[1] * sy, p[2] * sz))
        faces = []
        for s in (-1, 1):
            ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)][:: s]
            faces.append([index[s, u, v, 0] for u, v in ring])
            faces.append([index[v, s, u, 1] for u, v in ring])
            faces.append([index[u, v, s, 2] for u, v in ring])
        for s in (-1, 1):
            for t in (-1, 1):
                flip = s * t < 0
                for quad in (
                    [index[s, t, -1, 0], index[s, t, -1, 1], index[s, t, 1, 1], index[s, t, 1, 0]],
                    [index[-1, s, t, 1], index[-1, s, t, 2], index[1, s, t, 2], index[1, s, t, 1]],
                    [index[t, -1, s, 2], index[t, -1, s, 0], index[t, 1, s, 0], index[t, 1, s, 2]],
                ):
                    faces.append(quad[::-1] if flip else quad)
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    tri = [index[sx, sy, sz, k] for k in range(3)]
                    faces.append(tri if sx * sy * sz > 0 else tri[::-1])
        return self.mesh(points, faces, mat, m, self.rng.uniform(0.9, 1.05) if tint is None else tint)

    def chip(self, size, mat, m=IDENTITY, tint=1.0):
        """A small box standing on the local XY plane: no chamfer and no underside."""
        a, b, c = size[0] / 2, size[1] / 2, size[2]
        points = [(x, y, z) for z in (0, c) for x, y in ((-a, -b), (a, -b), (a, b), (-a, b))]
        faces = [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        return self.mesh(points, faces, mat, m, tint)

    def rod(self, radius, length, mat, m=IDENTITY, sides=12, chamfer=0.01, end_radius=None, tint=1.0):
        """A closed cylinder or cone along X, from the origin."""
        tip = radius if end_radius is None else end_radius
        d = min(chamfer, radius * 0.4, length * 0.4)
        profile = [(0, 0), (0, radius - d), (d, radius), (length - d, tip), (length, tip - min(d, tip * 0.5)), (length, 0)]
        return self.lathe(profile, mat, m, sides, tint=tint)

    def link(self, a, b, radius, mat, sides=8):
        """A rod between two points."""
        return self.rod(radius, (Vector(b) - Vector(a)).length, mat, aim(a, b), sides, 0.003)

    def tube(self, points, radius, mat, m=IDENTITY, sides=8, bend=0.0, looped=False):
        """A pipe along a polyline, with optional rounded corners."""
        path = [Vector(p) for p in points]
        if bend:
            path = rounded(path, bend)
        n = len(path)
        rows, normal = [], None
        for i, p in enumerate(path):
            before = path[i - 1] if i or looped else p
            after = path[(i + 1) % n] if i < n - 1 or looped else p
            tangent = (after - before).normalized()
            if normal is None:
                normal = tangent.orthogonal().normalized()
            normal = (normal - tangent * normal.dot(tangent)).normalized()
            side = tangent.cross(normal)
            rows.append(
                [p + (normal * math.cos(a) - side * math.sin(a)) * radius for a in (TAU * k / sides for k in range(sides))]
            )
        made = self.grid(rows, mat, m, closed=True, looped=looped)
        if not looped:
            order = tuple(range(sides))
            self.mesh(rows[0], [order], mat, m)
            self.mesh(rows[-1], [order[::-1]], mat, m)
        return made

    def ball(self, radius, mat, m=IDENTITY, segments=24, rings=12, squash=1.0):
        profile = [
            (-radius * squash * math.cos(math.pi * k / rings), radius * math.sin(math.pi * k / rings))
            for k in range(rings + 1)
        ]
        return self.lathe(profile, mat, m, segments)

    def slab(self, outline, thickness, mat, m=IDENTITY, chamfer=0.012, tint=1.0, inner=None):
        """An outline in the local XY plane, extruded along Z and centred. inner is a hole with as many points."""
        n = len(outline)
        pts = [Vector((*p, 0)) for p in outline]
        area = sum(a.x * b.y - b.x * a.y for a, b in zip(pts, pts[1:] + pts[:1]))
        if area < 0:
            pts.reverse()
            inner = inner and inner[::-1]

        def shrunk(loop, d):
            result = []
            for i, p in enumerate(loop):
                a, b = (p - loop[i - 1]).normalized(), (loop[(i + 1) % n] - p).normalized()
                na, nb = Vector((-a.y, a.x, 0)), Vector((-b.y, b.x, 0))
                bis = na + nb
                result.append(p + bis * (d / max(0.4, 1 + na.dot(nb))))
            return result

        h = thickness / 2
        d = min(chamfer, h * 0.8)
        small = shrunk(pts, d)
        rows = [
            [(p.x, p.y, -h) for p in small],
            [(p.x, p.y, -h + d) for p in pts],
            [(p.x, p.y, h - d) for p in pts],
            [(p.x, p.y, h) for p in small],
        ]
        made = [f for row in self.grid([r[::-1] for r in rows], mat, m, closed=True, tint=tint) for f in row]
        if inner is None:
            order = tuple(range(n))
            made += self.mesh(rows[0], [order[::-1]], mat, m, tint)
            made += self.mesh(rows[-1], [order], mat, m, tint)
            return made
        hole = [Vector((*p, 0)) for p in inner]
        wide = shrunk(hole, -d)
        wall = [
            [(p.x, p.y, -h) for p in wide],
            [(p.x, p.y, -h + d) for p in hole],
            [(p.x, p.y, h - d) for p in hole],
            [(p.x, p.y, h) for p in wide],
        ]
        made += [f for row in self.grid(wall, mat, m, closed=True, tint=tint) for f in row]
        made += [f for row in self.grid([wall[-1], rows[-1]], mat, m, closed=True, tint=tint) for f in row]
        made += [f for row in self.grid([rows[0], wall[0]], mat, m, closed=True, tint=tint) for f in row]
        return made

    # Mechanical details

    def gear(self, teeth, tip, root, bore, width, mat, m=IDENTITY, chamfer=0.01):
        """A toothed ring in the local XY plane."""
        outline, hole = [], []
        for k in range(teeth):
            for offset, r in ((0.0, root), (0.2, root), (0.32, tip), (0.68, tip), (0.8, root)):
                a = TAU * (k + offset) / teeth
                outline.append((r * math.cos(a), r * math.sin(a)))
                hole.append((bore * math.cos(a), bore * math.sin(a)))
        return self.slab(outline, width, mat, m, chamfer, inner=hole)

    def bolts(self, count, radius, size, mat, m=IDENTITY, height=None, phase=0.0, arc=360):
        """Hexagonal heads on a circle of the local XY plane, pointing to +Z."""
        for k in range(count):
            a = math.radians(phase + arc * k / count)
            place = m @ move(radius * math.cos(a), radius * math.sin(a)) @ turn('Y', -90)
            self.rod(size, height or size, mat, place, 6, size * 0.25)

    def vent(self, length, width, m=IDENTITY, slats=6, mat='plate', depth=0.03):
        """A louvred opening in the local XY plane."""
        self.box((length, width, 0.012), 'recess', m, 0.004)
        for s in (-1, 1):
            self.box((length, 0.02, depth), mat, m @ move(0, s * width / 2, depth / 2), 0.005)
            self.box((0.02, width, depth), mat, m @ move(s * length / 2, 0, depth / 2), 0.005)
        for k in range(slats):
            x = length * ((k + 0.5) / slats - 0.5)
            self.box((length / slats * 0.62, width * 0.94, 0.008), mat, m @ move(x, 0, depth * 0.55) @ turn('Y', 28), 0.002)

    def hatch(self, size, m=IDENTITY, mat='plate'):
        n = 24
        ring = lambda r: [(r * math.cos(TAU * k / n), r * math.sin(TAU * k / n)) for k in range(n)]
        self.slab(ring(size), 0.03, 'frame', m, 0.008)
        self.slab(ring(size * 0.8), 0.05, mat, m, 0.01)
        self.box((size * 0.9, size * 0.12, 0.02), 'steel', m @ move(0, 0, 0.03), 0.005)
        self.bolts(8, size * 0.9, size * 0.06, 'steel', m @ move(0, 0, 0.012))

    def thruster(self, m=IDENTITY, size=0.07):
        """A block of four small nozzles, standing on the local XY plane."""
        self.box((size * 2.1, size * 2.1, size), 'frame', m @ move(0, 0, size / 2), size * 0.2)
        for angle in (0, 90, 180, 270):
            place = m @ turn('Z', angle) @ move(size * 0.8, 0, size * 0.55) @ turn('Y', -12)
            self.lathe(
                [(0, size * 0.18), (size * 0.75, size * 0.42), (size * 0.75, size * 0.34), (size * 0.1, size * 0.1)],
                ['steel', 'steel', 'recess'],
                place,
                10,
            )

    def greebles(self, length, width, m=IDENTITY, size=0.16, height=0.07, mats=('frame', 'recess', 'steel', 'plate'), fill=0.86, light=False):
        """Machinery on a rectangle of the local XY plane, from the corner (0, 0)."""
        rng = self.rng
        cells = [(0.0, 0.0, length, width)]
        while cells:
            x, y, w, h = cells.pop()
            if max(w, h) > size * rng.uniform(0.9, 1.9) and max(w, h) > size * 0.6:
                cut = rng.uniform(0.32, 0.68)
                if w >= h:
                    cells += [(x, y, w * cut, h), (x + w * cut, y, w * (1 - cut), h)]
                else:
                    cells += [(x, y, w, h * cut), (x, y + h * cut, w, h * (1 - cut))]
                continue
            if rng.random() > fill or min(w, h) < 0.02:
                continue
            place = m @ move(x + w / 2, y + h / 2)
            tall = height * rng.uniform(0.25, 1)
            mat = rng.choices(mats, (5, 3, 1.2, 1.6)[: len(mats)])[0]
            if light:
                self.chip((w * 0.88, h * 0.88, tall), mat, place, rng.uniform(0.85, 1.05))
                if rng.random() < 0.35:
                    self.chip((w * 0.45, h * 0.45, tall * 1.5), rng.choice(mats), place)
                continue
            kind = rng.random()
            gap = 0.88
            if kind < 0.62:
                self.box((w * gap, h * gap, tall), mat, place @ move(0, 0, tall / 2), 0.01)
                if rng.random() < 0.4:
                    top = tall * rng.uniform(0.3, 0.7)
                    self.box((w * 0.5, h * 0.5, top), rng.choice(mats), place @ move(0, 0, tall + top / 2), 0.008)
            elif kind < 0.78:
                n = max(2, round(max(w, h) / 0.035))
                for k in range(n):
                    t = (k + 0.5) / n - 0.5
                    if w >= h:
                        self.box((w * gap / n * 0.55, h * gap, tall * 0.8), mat, place @ move(t * w * gap, 0, tall * 0.4), 0.004)
                    else:
                        self.box((w * gap, h * gap / n * 0.55, tall * 0.8), mat, place @ move(0, t * h * gap, tall * 0.4), 0.004)
            elif kind < 0.9:
                r = min(w, h) * 0.38
                self.rod(r, tall * 1.2, mat, place @ turn('Y', -90), 14, 0.008)
                self.rod(r * 0.55, tall * 1.5, 'steel', place @ turn('Y', -90), 10, 0.006)
            else:
                r = min(w, h, 0.09) * 0.3
                along = w >= h
                for s in (-1, 1):
                    offset = s * r * 1.3
                    a = place @ (move(-w * gap / 2, offset, r * 1.2) if along else move(offset, -h * gap / 2, r * 1.2) @ turn('Z', 90))
                    self.rod(r, (w if along else h) * gap, 'copper' if rng.random() < 0.3 else 'steel', a, 8, 0.004)

    # Finishing

    def triangles(self):
        return sum(len(f.verts) - 2 for f in self.bm.faces)

    def mesh_of(self, name, sharp=52):
        """Ends the part and returns its mesh, with sharp edges where faces meet at a wide angle."""
        mesh = bpy.data.meshes.new(name)
        for edge in self.bm.edges:
            edge.smooth = len(edge.link_faces) == 2 and edge.calc_face_angle(0) < math.radians(sharp)
        used = sorted({face.material_index for face in self.bm.faces})
        for face in self.bm.faces:
            face.material_index = used.index(face.material_index)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for index in used:
            mesh.materials.append(material(NAMES[index]))
        mesh.color_attributes.active_color = mesh.color_attributes['Color']
        return mesh

    def build(self, name, parent=None, at=(0, 0, 0), **extras):
        """Makes the object. extras become custom properties, exported with the model."""
        return place(name, self.mesh_of(name), parent, at, **extras)


def place(name, mesh, parent=None, at=(0, 0, 0), **extras):
    """An object made of mesh, or an empty when mesh is None."""
    result = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(result)
    if mesh:
        normals = result.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
        normals.keep_sharp = True
    else:
        result.empty_display_size = 0.2
    if isinstance(at, Matrix):
        result.matrix_local = at
    else:
        result.location = at
    result.parent = parent
    for key, value in extras.items():
        result[key] = value
    return result


class Hull:
    """A skin lofted from cross-sections, covered with panels.

    section(x) gives the corners of the cross-section, from port to starboard.
    cells gives the number of cells between two corners; both read the same from
    either end, so the hull is symmetrical.
    """

    def __init__(self, section, cells, start, end, step=0.09, bulge=0.012):
        self.section, self.cells, self.bulge = section, cells, bulge
        self.start, self.end = start, end
        self.xs = steps(start, end, step)
        self.columns = sum(cells)

    def point(self, x, facet, t):
        """The point at a fraction t of a facet, slightly curved so that light runs along it."""
        corners = self.section(x)
        a, b = Vector((x, *corners[facet])), Vector((x, *corners[facet + 1]))
        edge = b - a
        out = Vector((0, -edge.z, edge.y))
        if out.length > 0:
            out.normalize()
        return a + edge * t + out * (self.bulge * 4 * t * (1 - t) * min(1, edge.length * 1.6))

    def row(self, x, inset=0.0):
        result = []
        for facet, n in enumerate(self.cells):
            for k in range(n + (facet == len(self.cells) - 1)):
                result.append(self.point(x, facet, k / n))
        return result

    def frame(self, x, facet, t, lift=0.0):
        """Where to stand on the skin: X runs forward, Z points out."""
        e = 0.01
        p = self.point(x, facet, t)
        along = self.point(x + e, facet, t) - self.point(x - e, facet, t)
        across = self.point(x, facet, min(1, t + e)) - self.point(x, facet, max(0, t - e))
        out = along.cross(across).normalized()
        return axes(p + out * lift, along, out)

    def index(self, x):
        return min(range(len(self.xs)), key=lambda i: abs(self.xs[i] - x))

    def columns_of(self, facet):
        first = sum(self.cells[:facet])
        return first, first + self.cells[facet]

    def layout(self, rng, frames, widths, grids):
        """Panels between the main frames, the same on both sides, as (i0, i1, j0, j1) rectangles.

        grids maps the start of a bay to the number of equal panels in each of its facets.
        """
        marks = [self.index(x) for x in frames]
        middle = len(self.cells) // 2
        rects = []
        for i0, i1 in zip(marks, marks[1:]):
            regular = next((n for x, n in (grids or {}).items() if self.index(x) == i0), None)
            for facet in range(middle, len(self.cells)):
                j0, j1 = self.columns_of(facet)
                if j1 - j0 == 1:
                    continue
                if regular:
                    cuts = [j0 + round((j1 - j0) * k / regular) for k in range(regular + 1)]
                    rects += [(i0, i1, a, b) for a, b in zip(cuts, cuts[1:]) if b > a]
                    continue
                stack = [(i0, i1, j0, j1)]
                while stack:
                    a, b, c, d = stack.pop()
                    corner = lambda i, j: self.row(self.xs[i])[j]
                    long = (corner(b, c) - corner(a, c)).length
                    wide = (corner(a, d) - corner(a, c)).length
                    limit = rng.uniform(*widths)
                    if long > limit and long >= wide * 0.8 and b - a >= 4:
                        cut = a + max(2, min(b - a - 2, round((b - a) * rng.choice((0.33, 0.5, 0.67)))))
                        stack += [(a, cut, c, d), (cut, b, c, d)]
                    elif wide > limit * 0.75 and d - c >= 4 and facet != middle:
                        cut = c + max(2, min(d - c - 2, round((d - c) * rng.choice((0.33, 0.5, 0.67)))))
                        stack += [(a, b, c, cut), (a, b, cut, d)]
                    else:
                        rects.append((a, b, c, d))
        mirrored = [
            (a, b, self.columns - d, self.columns - c)
            for a, b, c, d in rects
            if c >= self.columns_of(middle)[1]
        ]
        return rects, mirrored

    def skin(self, part, frames, style=None, widths=(0.35, 1.1), gap=0.0055, rise=0.011, seed=1, grids=None):
        """Adds the outer skin. style(x, facet, t) may return (material, rise) for a panel, where facet 0 is the edge."""
        rng = random.Random(seed)
        faces = part.grid([self.row(x) for x in self.xs], 'hull')
        for facet, n in enumerate(self.cells):
            if n == 1:
                j = self.columns_of(facet)[0]
                part.paint([band[j] for band in faces], 'frame', 1)
        right, left = self.layout(rng, frames, widths, grids)
        looks = {}
        for rects in (right, left):
            for n, (a, b, c, d) in enumerate(rects):
                x = (self.xs[a] + self.xs[b]) / 2
                key = (a, b, min(c, self.columns - d), max(d, self.columns - c))
                if key not in looks:
                    facet, seen = 0, 0
                    middle = (c + d) / 2
                    while seen + self.cells[facet] <= middle and facet < len(self.cells) - 1:
                        seen += self.cells[facet]
                        facet += 1
                    side = min(facet, len(self.cells) - 1 - facet)
                    t = (middle - seen) / self.cells[facet]
                    chosen = style and style(x, side, t)
                    if not chosen:
                        roll = rng.random()
                        chosen = ('plate', rise) if roll < 0.13 else ('hull', rise * 2.4) if roll < 0.27 else ('hull', rise)
                    looks[key] = (*chosen, rng.uniform(0.9, 1.04))
                mat, height, tint = looks[key]
                if mat == 'tiles':
                    for i in range(a, b, 2):
                        for j in range(c, d, 2):
                            tile = [faces[u][v] for u in range(i, min(b, i + 2)) for v in range(j, min(d, j + 2))]
                            self.panel(part, tile, 'plate', height, tint * (0.9 + 0.13 * ((i * 7 + min(j, self.columns - 1 - j) * 5) % 4) / 3), 0.004)
                    continue
                region = [faces[i][j] for i in range(a, b) for j in range(c, d)]
                self.panel(part, region, mat, height, tint, gap)
        return faces

    @staticmethod
    def panel(part, region, mat, height, tint, gap):
        """A gap around the panel, then a bevel up to its surface."""
        around = bmesh.ops.inset_region(
            part.bm, faces=region, thickness=gap, depth=0, use_even_offset=True, use_boundary=True
        )['faces']
        part.paint(around, 'recess', 1)
        edge = bmesh.ops.inset_region(
            part.bm, faces=region, thickness=abs(height) * 0.8, depth=height, use_even_offset=True, use_boundary=True
        )['faces']
        part.paint(edge, 'recess' if mat == 'visor' else mat, tint)
        part.paint(region, mat, tint)

    def windows(self, part, facet, t, start, end, pitch=0.075, size=(0.036, 0.016), lit=0.75, lift=0.012):
        """A row of small windows on both sides of the hull. facet counts from the starboard edge of the middle."""
        middle = len(self.cells) // 2
        for x in steps(start, end, pitch):
            on = part.rng.random() < lit
            for side in (1, -1):
                spot = self.frame(x, middle + side * facet, t if side > 0 else 1 - t, lift)
                part.chip((size[0], size[1], 0.004), 'window' if on else 'visor', spot)

    def liner(self, part, depth=0.07, ribs=0.45, mat='frame'):
        """The inside of the skin: a coarse wall, its rim, and ribs."""
        def inner(x, d):
            row = self.row(x)
            corners = [p for p in row]
            middle = Vector((x, 0, 0))
            result = []
            for j, p in enumerate(corners):
                a, b = corners[max(0, j - 1)], corners[min(len(corners) - 1, j + 1)]
                edge = b - a
                out = Vector((0, -edge.z, edge.y)).normalized()
                result.append(p - out * d)
            return result

        xs = steps(self.start, self.end, 0.3)
        rows = [inner(x, depth) for x in xs]
        part.grid([row[::-1] for row in rows], mat, tint=0.8)
        for x, row, flip in ((self.start, rows[0], False), (self.end, rows[-1], True)):
            pair = [self.row(x), row]
            part.grid(pair[::-1] if not flip else pair, 'recess')
        for column, flip in ((0, True), (-1, False)):
            outer = [self.row(x)[column] for x in xs]
            within = [row[column] for row in rows]
            strip = [[a, b] if flip else [b, a] for a, b in zip(outer, within)]
            part.grid(strip, 'recess')
        for x in steps(self.start + 0.12, self.end - 0.12, ribs):
            for a, b, d, e in zip(inner(x, depth), inner(x, depth)[1:], inner(x, depth + 0.06), inner(x, depth + 0.06)[1:]):
                half = Vector((0.022, 0, 0))
                part.mesh(
                    [a - half, b - half, e - half, d - half, a + half, b + half, e + half, d + half],
                    [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7)],
                    'plate',
                    tint=0.8,
                )


def lettering(part, text, size, font, project, mat, tint=1.0):
    """Text laid on a surface: project(u, v) gives the point for a position in the text."""
    curve_data = bpy.data.curves.new('lettering', 'FONT')
    curve_data.body, curve_data.size = text, size
    curve_data.font = font
    curve_data.resolution_u = 3
    curve_data.align_x = 'LEFT'
    holder = bpy.data.objects.new('lettering', curve_data)
    bpy.context.collection.objects.link(holder)
    bpy.context.view_layer.update()
    flat = holder.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    points = [v.co.copy() for v in flat.vertices]
    width = max(p.x for p in points)
    height = max(p.y for p in points)
    faces = [tuple(f.vertices) for f in flat.polygons]
    part.mesh([project(p.x / width, p.y / height) for p in points], faces, mat, tint=tint)
    bpy.data.objects.remove(holder)
    bpy.data.curves.remove(curve_data)
    return width, height
