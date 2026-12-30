#!/usr/bin/env python3
"""Rebuild the 5 placeholder levels as real Tiled maps cloned from dark_forest.tmj.

The game reads:
  - tile layers rendered with the 7 HauntedForest tilesets (auto-matched by texture key)
  - object layers for physics platforms: "Collisions" (also "collisions" / "ground_collisions")
  - object layer "player_spawn_point" for spawn position
  - object layer "goal" for level completion
  - enemy spawn object layers ("ground_enemies", etc.) for level-specific enemy waves
"""
import copy
import json
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMJ_DIR = os.path.join(BASE, "assets", "tilemaps")

with open(os.path.join(TMJ_DIR, "dark_forest.tmj")) as f:
    base = json.load(f)

# Floor top in unscaled map pixels (from dark_forest Collisions object: y=182.2)
FLOOR_TOP_Y = 182

LEVELS = ["city_roofs", "city_part2", "slug_1", "demonrealm_map", "space_bridge"]
CITY_LEVELS = {"city_roofs", "city_part2"}

def make_spawn_layer(level_name):
    return {
        "name": "player_spawn_point",
        "type": "objectgroup",
        "visible": True,
        "opacity": 1,
        "x": 0,
        "y": 0,
        "draworder": "topdown",
        "objects": [
            {
                "id": 9001,
                "name": "player_spawn",
                "type": "",
                "x": 60,
                "y": FLOOR_TOP_Y - 60,
                "width": 32,
                "height": 48,
                "rotation": 0,
                "visible": True,
                "opacity": 1,
            }
        ],
    }


def make_enemy_layer(level_name):
    """Ground enemy spawn points spread across the map, standing height above floor."""
    xs = [700, 1400, 2100, 2800, 3500, 4200, 4900, 5600, 6300]
    objs = []
    for i, x in enumerate(xs):
        objs.append(
            {
                "id": 9100 + i,
                "name": f"enemy_{i}",
                "type": "demon" if level_name == "demonrealm_map" else ("alien" if level_name == "space_bridge" else "walker"),
                "x": x,
                "y": FLOOR_TOP_Y - 54,
                "width": 32,
                "height": 48,
                "rotation": 0,
                "visible": True,
                "opacity": 1,
            }
        )
    return {
        "name": "ground_enemies",
        "type": "objectgroup",
        "visible": True,
        "opacity": 1,
        "x": 0,
        "y": 0,
        "draworder": "topdown",
        "objects": objs,
    }


for level in LEVELS:
    d = copy.deepcopy(base)
    d["name"] = level

    # Remove any previously authored spawn/enemy layers so we control them here
    d["layers"] = [
        l for l in d["layers"] if l.get("name") not in ("player_spawn_point", "ground_enemies")
    ]
    d["layers"].append(make_spawn_layer(level))
    d["layers"].append(make_enemy_layer(level))

    out = os.path.join(TMJ_DIR, f"{level}.tmj")
    with open(out, "w") as f:
        json.dump(d, f, separators=(",", ":"))

    print(f"✅ {level}.tmj  tilesets={len(d['tilesets'])} layers={[l['name'] for l in d['layers']]}")

print("\nDone. All 5 maps are real Tiled maps cloned from dark_forest.")
