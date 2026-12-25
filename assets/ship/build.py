"""Builds the ship, saves drupalship.blend and exports the model of the home page.

    blender --background --factory-startup --python assets/ship/build.py

Everything docks around the core, held by three rings that turn like the
movement of a watch. Objects carry what the page needs to know as custom
properties: `explode`, where a part goes in the exploded view, and for the
parts that a need adds, how they arrive (see modules.py).
"""

import gzip
import pathlib
import subprocess
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from kit import *  # noqa: E402,F403
import heart  # noqa: E402
import hulls  # noqa: E402
import modules  # noqa: E402


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    font = bpy.data.fonts.load(str(HERE / 'gabarito-800.ttf'))
    ship = place('ship', None)
    body, head = place('body', None, ship), place('head', None, ship, explode=(2.5, 0, 0))
    heart.build_core(body)
    heart.build_ring(body)
    heart.build_beams(body)
    heart.build_neck(body)
    hulls.build_head(head, font)
    engines = hulls.engine_parts()
    hulls.build_stern(body, engines, font)
    hulls.build_small_stern(body, engines)
    hulls.build_pods(bpy.data.objects['aft'], engines)
    modules.build_antennas(body)
    modules.build_signals(head)
    modules.build_arms(body)
    modules.build_cargo(body)
    modules.build_companion()


def bake_occlusion(samples=48):
    """Darkens what little light reaches, vertex by vertex, so that parts sit on each other."""
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.world = bpy.data.worlds.new('occlusion')
    scene.world.light_settings.distance = 1.4
    everything = [o for o in bpy.data.objects if o.type == 'MESH']
    below = lambda name: {o for o in bpy.data.objects[name].children_recursive if o.type == 'MESH'}
    light = {bpy.data.objects['core']}
    small, robot, pods = below('aft_small'), below('companion'), below('pod_port') | below('pod_starboard')
    added = set().union(*(below(f'need_{need}') for need in ('languages', 'review', 'integrations', 'shop')))
    ship = set(everything) - small - robot - added - pods - light
    # Each pass bakes some parts in the company of others.
    passes = [(ship, ship), (pods, ship | pods), (added, ship | added), (small, ship - below('aft') | small), (robot, robot)]
    done = set()
    for targets, company in passes:
        for thing in everything:
            thing.hide_render = thing not in company
        batch = []
        for thing in sorted(targets, key=lambda o: o.name):
            if thing.data in done:
                continue
            done.add(thing.data)
            batch.append(thing)
            thing.data.color_attributes.active_color = thing.data.color_attributes.new('Occlusion', 'FLOAT_COLOR', 'POINT')
        bpy.ops.object.select_all(action='DESELECT')
        for thing in batch:
            thing.select_set(True)
        bpy.context.view_layer.objects.active = batch[0]
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    for thing in everything:
        thing.hide_render = False
    for mesh in done:
        shade, dark = mesh.color_attributes['Color'], mesh.color_attributes['Occlusion']
        for loop, corner in zip(mesh.loops, shade.data):
            level = corner.color[0] * (0.12 + 0.88 * dark.data[loop.vertex_index].color[0])
            corner.color = (level, level, level, 1)
        mesh.color_attributes.remove(dark)
        mesh.color_attributes.active_color = mesh.color_attributes['Color']
    scene.world = None
    scene.render.engine = 'BLENDER_EEVEE'


def export(path):
    """The model of the home page: exported whole, compressed by gltfpack, which keeps nodes and pivots, then by gzip."""
    with tempfile.TemporaryDirectory() as folder:
        raw, packed = pathlib.Path(folder) / 'raw.glb', pathlib.Path(folder) / 'packed.glb'
        bpy.ops.export_scene.gltf(
            filepath=str(raw),
            export_format='GLB',
            export_apply=True,
            export_extras=True,
            export_animations=False,
            export_texcoords=False,
            export_vertex_color='NAME',
            export_vertex_color_name='Color',
            export_all_vertex_colors=False,
        )
        subprocess.run(
            ['npx', '--yes', 'gltfpack@1.3.0', '-i', str(raw), '-o', str(packed), '-cc', '-kn', '-ke', '-km'],
            check=True,
        )
        path.parent.mkdir(exist_ok=True)
        # Vercel does not compress models. No date inside: the same model gives the same file.
        path.write_bytes(gzip.compress(packed.read_bytes(), 9, mtime=0))
    print('exported', path, path.stat().st_size)


def report():
    total = 0
    for thing in bpy.data.objects:
        if thing.type == 'MESH':
            count = sum(len(p.vertices) - 2 for p in thing.data.polygons)
            total += count
            print(f'{thing.name:26} {count:7}')
    unique = sum(sum(len(p.vertices) - 2 for p in mesh.polygons) for mesh in bpy.data.meshes)
    print('triangles', total, 'stored', unique)


if __name__ == '__main__':
    build()
    report()
    bake_occlusion()
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'drupalship.blend'), compress=True)
    export(HERE.parent.parent / 'public' / 'ship' / 'drupalship.glb.gz')
