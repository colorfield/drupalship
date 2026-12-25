"""The sea of clouds under the ship, as two bands that repeat from side to side.

    Blender --background --factory-startup --python assets/ship/clouds.py -- [far|near] [width] [samples]

Each picture holds three grey ones, from top to bottom: the light of the sun,
the light of the sky, and the cloud itself. The page gives them their colours,
by day and by night.
"""

import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
import openvdb as vdb
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
PERIOD = 24.0
# The light that counts as white.
SUN, SKY = 1.15, 1.0

BANDS = {
    # rows of (distance, height of the base, size of the clouds, how many in a period)
    'far': {
        'rows': [(15, 0.8, 0.55, 13), (11.5, 0.6, 0.75, 11), (8, 0.3, 0.95, 8), (4.5, -0.1, 1.15, 7)],
        'voxel': 0.05,
        'height': 6.0,
        'middle': 2.6,
        'seed': 4,
    },
    'near': {
        'rows': [(7, 1.0, 1.3, 5), (3.2, 0.0, 1.75, 4), (0, -1.4, 2.2, 3)],
        'voxel': 0.07,
        'height': 7.5,
        'middle': 1.1,
        'seed': 11,
    },
}


def puffs(rows, rng):
    """Balls piled up like cauliflowers: wide at the base, small at the top."""
    balls = []
    for y, base, size, count in rows:
        for k in range(count):
            x = (k + rng.uniform(-0.4, 0.4)) * PERIOD / count
            tall = size * rng.choice((0.3, 0.5, 0.8, 1.6))
            wide = size * rng.uniform(1.3, 2.1)
            for _ in range(26):
                up = rng.random() ** 1.4
                out = wide * (1 - up * 0.75) * math.sqrt(rng.random())
                angle = rng.uniform(0, math.tau)
                radius = size * rng.uniform(0.4, 0.75) * (1 - up * 0.45)
                balls.append((x + out * math.cos(angle), y + out * math.sin(angle) * 0.6, base + up * tall, radius))
        for k in range(count * 5):
            balls.append((k * PERIOD / (count * 5), y + rng.uniform(-0.8, 0.8), base - size * 0.75, size * rng.uniform(0.7, 1.0)))
    return balls


def folds(x, y, z, scale, seed):
    """Gradient noise, folded at zero: round tops and sharp creases. Repeats after a period along X."""
    around = round(PERIOD * scale)
    scale = around / PERIOD
    rng = np.random.default_rng(seed)
    slopes = rng.normal(size=(4096, 3)).astype(np.float32)
    slopes /= np.linalg.norm(slopes, axis=1, keepdims=True)
    px, py, pz = x * scale, y * scale, z * scale
    ix, iy, iz = np.floor(px).astype(np.int32), np.floor(py).astype(np.int32), np.floor(pz).astype(np.int32)
    fx, fy, fz = px - ix, py - iy, pz - iz
    ease = lambda t: t * t * t * (t * (t * 6 - 15) + 10)
    ux, uy, uz = ease(fx), ease(fy), ease(fz)
    total = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                key = ((ix + dx) % around) * 73856093 ^ (iy + dy + 512) * 19349663 ^ (iz + dz + 512) * 83492791
                slope = slopes[np.abs(key) % 4096]
                value = slope[..., 0] * (fx - dx) + slope[..., 1] * (fy - dy) + slope[..., 2] * (fz - dz)
                total = total + value * (ux if dx else 1 - ux) * (uy if dy else 1 - uy) * (uz if dz else 1 - uz)
    return np.abs(total) * 1.6


def density(band):
    """How thick the cloud is, on a grid that covers one period."""
    voxel = band['voxel']
    rng = random.Random(band['seed'])
    balls = band['balls'](rng) if 'balls' in band else puffs(band['rows'], rng)
    low = np.array([0, min(b[1] - b[3] for b in balls) - 0.6, min(b[2] for b in balls) - 0.4])
    high = np.array([PERIOD, max(b[1] + b[3] for b in balls) + 0.6, max(b[2] + b[3] for b in balls) + 0.8])
    count = np.round((high - low) / voxel).astype(int)
    axes = [((np.arange(n) + 0.5) * voxel + low[i]).astype(np.float32) for i, n in enumerate(count)]
    depth = np.full(count, -0.6, np.float32)
    for bx, by, bz, r in balls:
        reach = r + 0.6
        near = [np.abs(axes[1] - by) < reach, np.abs(axes[2] - bz) < reach]
        # The distance along X goes around the period.
        away = (axes[0] - bx + PERIOD / 2) % PERIOD - PERIOD / 2
        close = np.abs(away) < reach
        ys, zs = axes[1][near[0]] - by, axes[2][near[1]] - bz
        distance = np.sqrt(away[close][:, None, None] ** 2 + ys[None, :, None] ** 2 + zs[None, None, :] ** 2)
        window = np.ix_(close, near[0], near[1])
        old = depth[window]
        new = r - distance
        # A soft union, so that the balls melt into each other.
        blend = np.clip(0.5 + (old - new) / 0.5, 0, 1)
        depth[window] = new * (1 - blend) + old * blend + 0.25 * blend * (1 - blend)
    size = band.get('size') or band['rows'][-1][2]
    x, y, z = np.meshgrid(*axes, indexing='ij', sparse=False)
    for scale, amount, seed in ((0.7, 0.6, 1), (1.5, 0.32, 2), (3.2, 0.15, 3), (6.6, 0.07, 4)):
        depth += (folds(x, y, z, scale / size * 1.4, seed) - 0.42) * amount * size * 0.75
    return np.clip(depth / 0.3, 0, 1), low


def cloud(band):
    grid = vdb.FloatGrid()
    values, low = density(band)
    grid.copyFromArray(values, tolerance=0.001)
    grid.transform = vdb.createLinearTransform(voxelSize=band['voxel'])
    grid.name = 'density'
    path = Path(bpy.app.tempdir) / 'cloud.vdb'
    vdb.write(str(path), grids=[grid])
    data = bpy.data.volumes.new('cloud')
    data.filepath = str(path)
    data.materials.append(vapour(band.get('thick', 16)))
    for shift in (-1, 0, 1):
        copy = bpy.data.objects.new('cloud', data)
        copy.location = Vector(low) + Vector(((shift - 0.5) * PERIOD, 0, 0))
        bpy.context.scene.collection.objects.link(copy)


def vapour(thick):
    material = bpy.data.materials.new('vapour')
    tree = material.node_tree
    tree.nodes.clear()
    volume = tree.nodes.new('ShaderNodeVolumePrincipled')
    volume.inputs['Color'].default_value = (0.985, 0.985, 0.985, 1)
    volume.inputs['Anisotropy'].default_value = 0.4
    volume.inputs['Density'].default_value = thick
    out = tree.nodes.new('ShaderNodeOutputMaterial')
    tree.links.new(volume.outputs[0], out.inputs['Volume'])
    return material


def render(name, width, samples):
    band = BANDS[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    cloud(band)

    lens = bpy.data.cameras.new('camera')
    lens.type = 'ORTHO'
    lens.ortho_scale = PERIOD
    lens.clip_end = 200
    camera = bpy.data.objects.new('camera', lens)
    # Seen from a little above.
    tilt = math.radians(band.get('tilt', 9))
    camera.location = (0, -40, 40 * math.tan(tilt) + band['middle'])
    camera.rotation_euler = (math.radians(90) - tilt, 0, 0)
    scene.collection.objects.link(camera)
    scene.camera = camera

    lamp = bpy.data.lights.new('sun', 'SUN')
    lamp.energy = 7
    lamp.angle = math.radians(2)
    # The sun only shines in red and the sky in green: one render keeps them apart.
    lamp.color = (1, 0, 0)
    sun = bpy.data.objects.new('sun', lamp)
    sun.rotation_euler = Vector((0.75, 0.25, -0.85)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(sun)
    # Behind the clouds the camera sees blue: what is left of it tells how thick they are.
    world = bpy.data.worlds.new('sky')
    nodes, link = world.node_tree.nodes, world.node_tree.links.new
    path = nodes.new('ShaderNodeLightPath')
    mix = nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (0, 1, 0, 1)
    mix.inputs['B'].default_value = (0, 0, 1, 1)
    link(path.outputs['Is Camera Ray'], mix.inputs['Factor'])
    link(mix.outputs['Result'], nodes['Background'].inputs['Color'])
    scene.world = world

    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = True
    cycles = scene.cycles
    cycles.device = 'GPU'
    cycles.samples = samples
    cycles.use_denoising = True
    cycles.denoiser = 'OPENIMAGEDENOISE'
    cycles.denoising_input_passes = 'RGB'
    cycles.volume_bounces = 10
    cycles.max_bounces = 12
    cycles.volume_step_rate = 1.5
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = 0.02
    scene.render.resolution_x = width
    scene.render.resolution_y = round(width * band['height'] / PERIOD)
    scene.render.resolution_percentage = 100
    out = Path(bpy.app.tempdir) / f'clouds-{name}.exr'
    scene.render.image_settings.file_format = 'OPEN_EXR'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(out)
    bpy.ops.render.render(write_still=True)
    return out


def pack(render, target, quality=82):
    """Stacks the three channels in one grey picture. Square roots keep the shadows clean."""
    image = bpy.data.images.load(str(render))
    width, height = image.size
    pixels = np.empty(width * height * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(height, width, 4)
    red, green, blue, _ = np.moveaxis(pixels, 2, 0)
    alpha = np.clip((1 - blue - 0.01) / 0.98, 0, 1)
    print('PEAKS sun %.2f sky %.2f' % (np.percentile(red, 99.5), np.percentile(green, 99.5)))
    stack = np.vstack([alpha, np.sqrt(np.clip(green / SKY, 0, 1)), np.sqrt(np.clip(red / SUN, 0, 1))])
    sheet = bpy.data.images.new('sheet', width, height * 3)
    sheet.colorspace_settings.name = 'Non-Color'
    out = np.ones((height * 3, width, 4), np.float32)
    out[..., :3] = stack[..., None]
    sheet.pixels.foreach_set(out.ravel())
    sheet.file_format = 'WEBP'
    sheet.save(filepath=str(target), quality=quality)
    print('SAVED', target, target.stat().st_size)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
    names = [args[0]] if args else list(BANDS)
    target = Path(args[3]) if len(args) > 3 else ROOT / 'public/ship'
    for name in names:
        path = render(name, int(args[1]) if len(args) > 1 else 2048, int(args[2]) if len(args) > 2 else 96)
        pack(path, target / f'clouds-{name}.webp')
