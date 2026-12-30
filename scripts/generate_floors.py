#!/usr/bin/env python3
"""Generate proper walkable floors for all new levels using HauntedForest tiles (36-68)"""

import json, os

WALKABLE_TILE_RANGE = range(36, 70)

def create_floor_data(width_tiles=72):
    array_size = width_tiles * 12
    data = [None] * (array_size // 2) + [WALKABLE_TILE_RANGE[i % len(WALKABLE_TILE_RANGE)] for i in range(array_size // 2)]
    return data

levels = ["city_roofs", "city_part2", "slug_1", "demonrealm_map", "space_bridge"]

for name in levels:
    tmj_path = f'assets/tilemaps/{name}.tmj'
    
    try:
        with open(tmj_path, 'r') as f:
            tmj = json.load(f)
    except FileNotFoundError:
        print(f"Creating new TMJ: {name}")
        tmj = {"name": name, "tilewidth": 32, "tileheight": 32, "tilesets": [], "layers": []}
    
    floor_data = create_floor_data()
    
    # Add or replace visible gameplay floor layer
    existing_floors = [l for l in tmj['layers'] if 'gameplay' in l.get('name', '').lower() or '_floor' in l.get('name', '')]
    
    if existing_floors:
        # Remove old empty floor layers, add new one
        tmj['layers'] = [l for l in tmj['layers'] if 'gameplay' not in l.get('name', '').lower() and '_floor' not in l.get('name', '')]
        tmj['layers'].append({
            "name": f"{name}_floor",
            "type": "tilelayer",
            "visible": True,
            "opacity": 1.0,
            "data": floor_data
        })
    else:
        tmj['layers'].append({
            "name": f"{name}_floor", 
            "type": "tilelayer",
            "visible": True,
            "opacity": 1.0,
            "data": floor_data
        })
    
    # Only create collisions if it doesn't already exist
    has_collisions = any(l.get('name') == 'collisions' for l in tmj['layers'])
    if not has_collisions:
        tmj['layers'].append({
            "name": "collisions",
            "type": "tilelayer",
            "visible": False,
            "opacity": 1.0,
            "data": [None] * len(floor_data) + [36] * (720 - len(floor_data))
        })
    
    with open(tmj_path, 'w') as f:
        json.dump(tmj, f, indent=2)
    
    print(f"✅ Updated {name}.tmj")

print("\nDone! All levels now have walkable floors using HauntedForest tiles 36-68")
