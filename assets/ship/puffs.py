"""Eight clouds on their own, on a sheet of four by two, for the film to fly through.

    blender --background --factory-startup --python assets/ship/puffs.py -- [target]

Made as the sea of clouds of the site, with the same three grey pictures (see clouds.py).
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import clouds  # noqa: E402

CELL = clouds.PERIOD / 4


def puffs(rng):
    """Balls in the middle of each cell, wide and flat, small towards the ends."""
    # The first one is empty: it only leaves some room under the lowest cloud.
    balls = [(0, 0, -0.9, -0.3)]
    for row in range(2):
        for column in range(4):
            x, z = (column + 0.5) * CELL, (row + 0.5) * CELL
            wide, tall = rng.uniform(1.75, 2.05), rng.uniform(0.75, 1.25)
            for _ in range(46):
                along = rng.uniform(-1, 1)
                lift = math.sqrt(1 - along * along)
                radius = rng.uniform(0.3, 0.85) * (0.45 + 0.55 * lift)
                deep = rng.uniform(-0.7, 0.7) * lift
                balls.append((x + along * wide, deep, z + rng.uniform(-0.55, 1) * tall * lift - 0.3, radius))
    return balls


clouds.BANDS['puffs'] = {
    'balls': puffs,
    'size': 0.95,
    'voxel': 0.05,
    'height': 12.0,
    'middle': 6.0,
    'tilt': 0,
    # The camera goes through them: thinner than the sea.
    'thick': 3.4,
    'seed': 5,
}

args = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
target = Path(args[0]) if args else clouds.ROOT / 'src/ship/film/puffs.webp'
clouds.pack(clouds.render('puffs', 2048, 80), target, quality=86)
