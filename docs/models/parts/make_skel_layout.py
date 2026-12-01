import json, numpy as np
P = [
 {"part": "s_cranium",  "bone": "Head",      "mode": "box", "c": [0.0, 1.745, -0.012], "size": [0, 0.215, 0], "uniform": True, "ref": 1},
 {"part": "s_mandible", "bone": "headfront", "mode": "box", "c": [0.0, 1.635, 0.03], "size": [0.112, 0, 0], "uniform": True, "ref": 0},
 {"part": "s_cervical", "bone": "neck",      "mode": "seg", "a": [0, 1.62, -0.07], "b": [0, 1.475, -0.075], "uniform": True},
 {"part": "s_thoracic", "bone": "Spine01",   "mode": "seg", "a": [0, 1.48, -0.105], "b": [0, 1.205, -0.10], "uniform": True},
 {"part": "s_sternum",  "bone": "Spine01",   "mode": "seg", "a": [0, 1.43, 0.072], "b": [0, 1.255, 0.082], "uniform": True},
 {"part": "s_lumbar",   "bone": "Spine02",   "mode": "seg", "a": [0, 1.215, -0.09], "b": [0, 1.06, -0.075], "uniform": True},
 {"part": "s_pelvis2",  "bone": "Hips",      "mode": "box", "c": [0.0, 1.03, -0.055], "size": [0.26, 0.19, 0.15]},
 {"part": "s_clavicle", "bone": "LeftShoulder", "pair": True, "mode": "box", "c": [0.095, 1.468, 0.0], "size": [0.15, 0, 0], "uniform": True, "ref": 0, "rot": [["y", 15]]},
 {"part": "s_humerus",  "bone": "LeftArm",   "pair": True, "mode": "seg", "a": "LeftArm", "b": "LeftForeArm", "len": 1.1, "uniform": True},
 {"part": "s_forearm",  "bone": "LeftForeArm", "pair": True, "mode": "seg", "a": "LeftForeArm", "b": "LeftHand", "len": 1.05, "uniform": True},
 {"part": "s_hand",     "bone": "LeftHand",  "pair": True, "mode": "seg", "a": [0.507, 0.78, -0.02], "b": "LeftHand", "len": 1.0, "uniform": True, "front": [-1, 0, 0.2]},
 {"part": "s_femur",    "bone": "LeftUpLeg", "pair": True, "mode": "seg", "a": "LeftUpLeg", "b": "LeftLeg", "len": 1.08, "uniform": True},
 {"part": "s_shin",     "bone": "LeftLeg",   "pair": True, "mode": "seg", "a": "LeftLeg", "b": "LeftFoot", "len": 1.05, "uniform": True},
 {"part": "s_foot",     "bone": "LeftFoot",  "pair": True, "mode": "box", "c": [0.14, 0.045, 0.01], "size": [0, 0, 0.26], "uniform": True, "ref": 2},
]
# THE RIBS: ten whole rib models a side, each its own place round the cage (all ride the shoulder bone, the half that opens)
import sys
u = np.array([-0.45, -0.89, 0]); u /= np.linalg.norm(u); c = np.array([0.89, -0.45, 0]); c /= np.linalg.norm(c)
Mod = np.stack([u, c, np.cross(u, c)], 1); Wd = np.stack([[1, 0, 0], [0, 0, -1], [0, 1, 0]], 1)
RIB_M = (Wd @ np.linalg.inv(Mod)).tolist()
for i in range(10):
    t = i / 9.0
    y = 1.435 - t * 0.215                      # top rib to the floating ribs
    half = 0.07 + 0.065 * np.sin(np.pi * min(1, 0.25 + t * 0.85))   # the barrel: narrow at the top, widest low
    depth = 0.13 + 0.07 * np.sin(np.pi * min(1, 0.2 + t * 0.7))
    fl = t > 0.8   # the floating ribs: short, no front end
    P.append({"part": "s_rib", "bone": "LeftShoulder", "pair": True, "mode": "box", "c": [half / 2 + 0.01, y, -0.065 if fl else -0.02],
              "size": [half, 0.025, 0.12 if fl else 0.2], "pre_m": RIB_M, "rot": [["x", -22]]})
json.dump({"parts": P}, open(__file__.rsplit('/', 1)[0] + '/layout_skeleton.json', 'w'), indent=1)
