#!/usr/bin/env python3
"""bake-house-garage.py — THE CONSPIRACY THEORIST'S GARAGE (2026-12-01, mondo: "I like the conspiracy theorist having a garage"; his OK on the
plan, thread "Build the Conspiracy Theorist's garage": "yes replace the homosapien").

    python3 -I bake-house-garage.py <ebd_house_city_house_open.glb> <out ebd_house_city_house_garage.glb>      (numpy only)

The House pack's city house (catalogue `city_house`) already has a one-car garage on its front: the pack leaves the opening in the wall
and shuts it with one box, the material `Garage_Door` (x -6.15..-2.64, y 0.06..3.07, z 6.17..6.31, model metres). This writes the same
house with that door ROLLED UP: the front door's box is squeezed into its top 0.32 m (y 2.75..3.07: the house stands 0.55 m sunk,
`hover`, so the way in under it is 2.2 m over the floor). Every other vertex, every UV and every picture stays byte for byte; the back
wall's second garage door (z -5.8) is not touched. Catalogue `city_house_garage`, data.js HQ_WALK_IN_PROPS `city_house_garage`.
Notes: docs/notes/areas-complexes.md "THE CONSPIRACY THEORIST'S GARAGE"."""
import sys, json, struct
import numpy as np

SRC, OUT = sys.argv[-2], sys.argv[-1]
b = bytearray(open(SRC, 'rb').read())
jl = struct.unpack_from('<I', b, 12)[0]
J = json.loads(b[20:20 + jl].decode('utf8'))
BIN0 = 20 + jl + 8
Y0, Y1, TOP = 0.062, 3.068, 2.75
done = 0
for m in J['meshes']:
    for p in m['primitives']:
        if J['materials'][p['material']].get('name') != 'Garage_Door':
            continue
        a = J['accessors'][p['attributes']['POSITION']]; v = J['bufferViews'][a['bufferView']]
        off = BIN0 + v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 12)
        for i in range(a['count']):
            x, y, z = struct.unpack_from('<3f', b, off + i * st)
            if z > 6.0:   # the front door only
                struct.pack_into('<3f', b, off + i * st, x, TOP + (y - Y0) * (Y1 - TOP) / (Y1 - Y0), z); done += 1
        P = np.array([struct.unpack_from('<3f', b, off + i * st) for i in range(a['count'])])
        a['min'] = [float(t) for t in P.min(0)]; a['max'] = [float(t) for t in P.max(0)]
if done != 24:
    raise SystemExit('expected the 24 vertices of the front garage door, moved %d' % done)
js = json.dumps(J, separators=(',', ':')).encode('utf8'); js += b' ' * ((4 - len(js) % 4) % 4)
rest = bytes(b[20 + jl:])
out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest
open(OUT, 'wb').write(out)
print('rolled up: %d vertices; %s (%d bytes)' % (done, OUT, len(out)))
