import json, numpy as np
P = [
 {"part": "s_skull_i1", "bone": "Head",      "mode": "box", "c": [0.0, 1.745, -0.012], "size": [0, 0.215, 0], "uniform": True, "ref": 1},
 {"part": "s_mandible", "bone": "headfront", "mode": "box", "c": [0.0, 1.6375, 0.04], "size": [0.12, 0, 0], "drop": 0.1, "uniform": True, "ref": 0},
 {"part": "s_cervical", "bone": "neck",      "mode": "seg", "a": [0, 1.672, -0.04], "b": [0, 1.47, -0.095], "uniform": True},
 {"part": "s_thoracic", "bone": "Spine01",   "mode": "seg", "a": [0, 1.48, -0.105], "b": [0, 1.205, -0.10], "uniform": True},
 {"part": "s_sternum",  "bone": "Spine01",   "mode": "seg", "a": [0, 1.445, 0.066], "b": [0, 1.25, 0.082], "uniform": True},
 {"part": "s_lumbar",   "bone": "Spine02",   "mode": "seg", "a": [0, 1.215, -0.09], "b": [0, 1.06, -0.075], "uniform": True},
 {"part": "s_pelvis2",  "bone": "Hips",      "mode": "box", "c": [0.0, 1.03, -0.055], "size": [0.26, 0.19, 0.15]},
 {"part": "s_clavicle", "bone": "LeftShoulder", "pair": True, "mode": "seg", "pre": [["z", 90]], "a": [0.185, 1.478, -0.045], "b": [0.018, 1.44, 0.062], "len": 1.04, "uniform": True},
 {"part": "s_humerus",  "bone": "LeftArm",   "pair": True, "mode": "seg", "a": "LeftArm", "b": "LeftForeArm", "len": 1.1, "uniform": True},
 {"part": "s_forearm_mi",  "bone": "LeftForeArm", "pair": True, "mode": "seg", "a": "LeftForeArm", "b": "LeftHand", "len": 1.05, "uniform": True},
 {"part": "s_hand_mi",     "bone": "LeftHand",  "pair": True, "mode": "seg", "a": [0.504, 0.786, -0.021], "b": [0.442, 0.981, -0.035], "len": 1.0, "uniform": True, "front": [-1, 0, 0.2]},
 {"part": "s_femur",    "bone": "LeftUpLeg", "pair": True, "mode": "seg", "a": [0.075, 0.98, -0.053], "b": "LeftLeg", "len": 1.04, "uniform": True},
 {"part": "s_shin",     "bone": "LeftLeg",   "pair": True, "mode": "seg", "a": "LeftLeg", "b": "LeftFoot", "len": 1.05, "uniform": True},
 {"part": "s_foot",     "bone": "LeftFoot",  "pair": True, "mode": "box", "c": [0.135, 0.064, -0.015], "size": [0, 0, 0.26], "uniform": True, "ref": 2},
]
# THE RIBS: ten whole rib models a side, each its own place round the cage (all ride the shoulder bone, the half that opens)
import sys
u = np.array([-0.45, -0.89, 0]); u /= np.linalg.norm(u); c = np.array([0.89, -0.45, 0]); c /= np.linalg.norm(c)
Mod = np.stack([u, c, np.cross(u, c)], 1); Wd = np.stack([[1, 0, 0], [0, 0, -1], [0, 1, 0]], 1)
RIB_M = (Wd @ np.linalg.inv(Mod)).tolist()
for i in range(10):
    t = i / 9.0
    y = 1.435 - t * 0.215                      # top rib to the floating ribs
    half = 0.115 + 0.08 * np.sin(np.pi * min(1, 0.25 + t * 0.85))   # the barrel: narrow at the top, widest low
    depth = 0.13 + 0.07 * np.sin(np.pi * min(1, 0.2 + t * 0.7))
    fl = t > 0.8   # the floating ribs: short, no front end
    P.append({"part": "s_rib", "bone": "LeftShoulder", "pair": True, "mode": "box", "c": [half / 2 + 0.01, y, -0.065 if fl else -0.02],
              "size": [half, 0.014, 0.12 if fl else 0.2], "pre_m": RIB_M, "rot": [["y", 12], ["x", -22]], "ends_x": 0.03 if fl else 0.02, "gain": 1.2})
json.dump({"parts": P}, open(__file__.rsplit('/', 1)[0] + '/layout_skeleton.json', 'w'), indent=1)
