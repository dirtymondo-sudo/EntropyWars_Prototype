/* THE SIGN LOOKS, the tables (2026-12-25, mondo on the hospital's door signs: "really not a fan of these gneric signs with generic font,
   everything looks the same"). Every sign of a room gets a typeface, a material and a frame of its own; the materials are drawn by
   three-renderer.js THE SIGN LOOKS (enamel, wood, plaque, box, bulbs, felt, chalk, paper, ward, led, crt | raised, leaf, paint).

   A bake tool keeps writing plain words (`sign('BILLING', ...)`) and calls, last of all:
       require('./docs/interiors/sign-looks.js').dress(parts, LOOKS.<room>)
   A row: 'THE WORDS ON THE PART': [look, typeface, ink, board, { to, mark, small, w, h, dy, glow }]
     to    the words shown instead (' · ' = a new line, '~' before a line = a small line)      small  the small lines' typeface
     mark  a pictogram (three-renderer.js HQ_CHAIN_MARKS)     w, h, dy  a new size in metres, and how far the foot moves     glow  0..1
   A part whose words have no row keeps its old look and is printed, so a new sign never goes out in the generic one unseen. */
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const LIT = { box: 0.75, bulbs: 0.7, led: 0.9, crt: 0.85, raised: 0.5, leaf: 0.35 };                       // how much a look shines by itself
const FRAME = { wood: ['urban:WoodGeneric2a', 0.07], box: ['urban:MetalGeneric1a', 0.05], plaque: ['urban:MetalGeneric1a', 0.03], bulbs: ['urban:MetalGenericPainted1a', 0.08], felt: ['urban:WoodGeneric1a', 0.09], chalk: ['urban:WoodGeneric1a', 0.09], ward: ['urban:MetalGeneric1a', 0.025], led: ['urban:MetalGeneric2a', 0.06] };
const CRT = bg => ['crt', 'way', '#f0f4e8', bg, {}];

const LOOKS = {
    hospital: {
        'FLOOR 1': ['ward', 'fira', '#ffffff', '#b8302a', { to: 'Floor 1', mark: 'heart' }], 'EMERGENCY': ['box', 'hwy', '#ffffff', '#c4231c', { h: 0.46 }],
        'FLOOR 2': ['ward', 'fira', '#ffffff', '#1f5f8a', { to: 'Floor 2', mark: 'knife' }], 'SURGERY': ['plaque', 'federo', '#1c2024', '#b4bac0', {}],
        'FLOOR 3': ['ward', 'fira', '#ffffff', '#2a7a5a', { to: 'Floor 3', mark: 'bed' }], 'WARDS': ['enamel', 'fira', '#f4f0e2', '#2a6a50', {}],
        'FLOOR 4': ['enamel', 'fell', '#e8dfc4', '#23262c', {}], 'THE NIGHT WARD': ['enamel', 'fell', '#23262c', '#d8cfb2', {}],
        'TRIAGE': ['ward', 'fira', '#ffffff', '#c8302a', { to: 'Triage', mark: 'heart' }], 'RESUS': ['ward', 'fira', '#ffffff', '#8a1a1a', { to: 'Resus', mark: 'cross' }], 'WAITING': ['ward', 'fira', '#ffffff', '#2a5a9a', { to: 'Waiting', mark: 'clock' }],
        'BILLING': ['plaque', 'playfair', '#241404', '#dcb458', {}], 'BILLING · OUT OF NETWORK': ['plaque', 'playfair', '#241404', '#dcb458', { to: 'BILLING · ~OUT OF NETWORK', small: 'cinzel', w: 3.6, h: 0.72, dy: -0.1 }],
        'SUPPLY': ['enamel', 'bigsten', '#20242a', '#9aa09a', {}], 'STAFF': ['paper', 'marker', '#23408a', '#f2ecdc', {}],
        'IMAGING · REMOVE ALL METAL': ['enamel', 'bigsten', '#1a1608', '#e8b81e', { to: 'IMAGING · ~REMOVE ALL METAL', mark: 'ray', w: 3.0, h: 0.75, dy: -0.15 }],
        'THEATRE 1': ['box', 'hwy', '#fff2ea', '#a81a16', {}], 'THEATRE 2': ['box', 'hwy', '#fff2ea', '#a81a16', {}], 'SCRUB': ['ward', 'fira', '#ffffff', '#1f8a94', { to: 'Scrub', mark: 'drops' }], 'RECOVERY': ['ward', 'fira', '#ffffff', '#3a8a4a', { to: 'Recovery', mark: 'bed' }],
        'COSMETIC': ['plaque', 'paris', '#5a2838', '#e0a89a', {}], 'BEFORE': ['paper', 'elite', '#3a3230', '#e6dfce', { dy: 0.12 }], 'AFTER': ['leaf', 'playball', '#e8a4b4', '#5a2838', { h: 0.3, dy: 0.08 }],
        'COSMETIC SURGERY · NO WAITING': ['raised', 'ital', '#f0c4b8', '#8a4a58', { to: 'COSMETIC SURGERY · ~no waiting', small: 'paris', w: 4.6, h: 0.8, dy: -0.15 }],
        'PHARMACY': [['box', 'capra', '#ffffff', '#1f9a5a', { mark: 'cross', at: 6 }], ['ward', 'fira', '#ffffff', '#1f9a5a', { to: 'Pharmacy', mark: 'pill' }]],
        'WARD A': ['ward', 'fira', '#ffffff', '#4a5aa8', { to: 'Ward A', mark: 'bed' }], 'WARD B': ['ward', 'fira', '#ffffff', '#c87a1e', { to: 'Ward B', mark: 'bed' }],
        'DAY ROOM': ['wood', 'oleo', '#fff0c8', '#4a8a94', {}], 'TEACHING': ['chalk', 'sketch', '#f0efe4', '#26382e', {}]
    },
    tower: {
        'SECURITY': ['enamel', 'blackops', '#17181c', '#e8b41e', {}], 'PRESS + FAN MAIL': ['paper', 'abril', '#1c1a18', '#ece4d0', {}], 'COSTUME DEPARTMENT': ['wood', 'oleo', '#ffe9c0', '#8a2a4a', {}], 'TRAINING FLOOR': ['wood', 'grad', '#f4e6c0', '#1f3a7a', {}],
        'THE LAB': ['box', 'micro', '#0a3a4a', '#a8ecf4', {}], 'MONITOR ROOM': ['led', 'mono', '#58e8a0', '#07100c', {}], 'PENTHOUSE': ['plaque', 'limelight', '#2a1c08', '#d0a84a', {}], 'THE ROOF': ['enamel', 'bigsten', '#f4efe0', '#a8381e', {}],
        'SUPERHERO TOWER · VISITORS SIGN IN HERE': ['raised', 'limelight', '#f0c650', '#4a3010', { to: 'SUPERHERO TOWER · ~VISITORS SIGN IN HERE', small: 'poiret', w: 8.6, h: 1.15, dy: -0.22 }],
        'THE SUPERHERO TOWER': ['raised', 'anton', '#f4f4f0', '#8a1a20', {}], 'PRESS BRIEFING': ['raised', 'abril', '#f2c83a', '#4a3808', {}], 'FAN MAIL': ['wood', 'lobster', '#fff2d8', '#b83a3a', { h: 0.7, w: 3.0, dy: -0.08 }],
        'TRAIN HARD · SAVE EVERYONE': ['paint', 'grad', '#fff6e0', '#b8242e', { to: 'TRAIN HARD, SAVE EVERYONE', h: 0.8 }], 'CITY WATCH': ['led', 'mono', '#5ae0ff', '#060c12', { h: 0.36 }]
    },
    mall: {
        'THE ARCADE': [['bulbs', 'bungee', '#ffe14a', '#3a1a6a', { w: 6.0, h: 0.86, dy: -0.12, at: 11.36 }], CRT('#3a1c5a')],
        'DEPARTMENT STORE': [['raised', 'ital', '#f4e2b0', '#5a3a1a', { to: 'BLOOMINGDOOM’S', w: 7.6, h: 0.9, dy: -0.12, at: 14.39 }], ['raised', 'ital', '#f4e2b0', '#5a3a1a', { to: 'BLOOMINGDOOM’S' }]],
        'DOORS R US': ['raised', 'titan', '#ffd23a', '#8a3a10', { mark: 'door' }], 'KEYS & KEYS': ['plaque', 'ultra', '#2a1a06', '#c8a04a', { mark: 'key', w: 4.6 }], 'TAPE WORLD': ['box', 'racing', '#ff5ac0', '#1c1450', {}], 'RECORDS': ['raised', 'shrik', '#fff0d0', '#7a2a10', {}],
        'PHONES': ['box', 'audio', '#0c4a30', '#c8f4d0', {}], 'PRETZELS': ['wood', 'lobster', '#ffe2a0', '#7a3a18', { w: 4.6 }], 'THE GOO SHOP': ['raised', 'goo', '#8aff4a', '#1a4a1a', { h: 1.2, dy: -0.12 }], 'NOTHING HAPPENED': ['raised', 'poiret', '#f4f4f4', '#5a5e66', {}],
        'SHOES': ['raised', 'faster', '#ff4a3a', '#3a0c0c', {}], 'GLASSES IN AN HOUR': ['box', 'gravitas', '#14264a', '#f0efe4', { mark: 'eye' }],
        'HOT PRETZELS  1.50   ·   COLD PRETZELS  1.50   ·   YESTERDAY  1.75': ['felt', 'way', '#f4f0e4', '#1c1a1e', { to: 'HOT PRETZELS   1.50 · COLD PRETZELS   1.50 · YESTERDAY   1.75', w: 2.9, h: 1.1, dy: -0.4 }],
        'GOO BY THE POUND': ['paint', 'knewave', '#c8ff8a', '', { h: 0.6 }], 'NOTHING': ['raised', 'poiret', '#6a7078', '#2a2e34', {}], 'E': ['enamel', 'elite', '#1c2330', '#f4f2ea', {}], 'F P': null, 'T O Z': null, 'SORRY': null,
        'THE LIMITED FORM': ['leaf', 'cdeco', '#e0b050', '#2a1a08', {}], 'FORM 365 EXPRESS': ['box', 'anton', '#ffffff', '#c8281e', {}], 'OCCAM’S': ['raised', 'federo', '#e4e8ec', '#3a4450', {}], 'FORMS · ALL YEAR': ['paper', 'elite', '#2a2622', '#ece4d0', { to: 'FORMS, ALL YEAR', w: 3.6 }], 'ONE OF EACH': ['felt', 'way', '#f4f0e4', '#23262e', {}],
        'CUBE STOP': ['raised', 'plaster', '#ffe14a', '#1a1a20', {}], 'SALT & LAMP': ['raised', 'capra', '#ffb48a', '#6a2a1a', {}], 'HAZARD PAY LOANS': ['enamel', 'bigsten', '#17150e', '#e8b81e', {}],
        'OFFICE': ['plaque', 'federo', '#1c2024', '#b4bac0', {}], 'SECURITY': ['box', 'blackops', '#ffffff', '#1c2a4a', {}], 'DANGER IS COLLATERAL': ['leaf', 'playball', '#e8c860', '#1a1408', {}],
        'THE CANAL': [CRT('#0c4a60'), ['enamel', 'federo', '#f4f2e6', '#1f7a78', { at: 6 }]], 'THE GOO': CRT('#1c5030'), 'NO SIGNAL': CRT('#30343c'), 'XII · III · VI · IX': null,
        'NEW RELEASES': ['bulbs', 'lobster', '#ffe25a', '#a01c5a', { h: 0.62, dy: -0.1 }], 'HORROR': ['paint', 'knewave', '#ff4038', '', { h: 0.6 }], 'SCI-FI': ['led', 'mono', '#50f0ff', '#081420', { h: 0.46 }], 'RETURNED BY NOBODY': ['paper', 'marker', '#2a1c5a', '#f4d8ee', {}],
        'THE PIER  →': ['wood', 'lobster', '#fff4d8', '#2a8a9a', { to: 'The Pier  →' }], '← THE PLAZA': ['box', 'righteous', '#ffffff', '#e8604a', {}], 'STAFF ONLY': ['paper', 'marker', '#b82a20', '#f2ecdc', {}], 'THE FOOD COURT': ['bulbs', 'lobster', '#fff0c0', '#b8342a', { h: 0.8, dy: -0.12 }],
        'HIGH SCORES': ['led', 'mono', '#ffd83a', '#100c04', {}], 'LADIES · GENTLEMEN · EVERYONE ELSE': ['leaf', 'cdeco', '#e8c878', '#2a1a10', { to: 'LADIES, GENTLEMEN, EVERYONE ELSE' }], 'FITTING ROOMS': ['leaf', 'paris', '#f0c8b0', '#4a2a28', { h: 0.6, dy: -0.06 }],
        'PIZZA': ['raised', 'oleo', '#ff5a3a', '#f4ead0', {}], 'NOODLES': ['wood', 'dela', '#ffe8c0', '#a82a20', {}], 'BURGERS': ['box', 'bungee', '#c8281e', '#ffd040', {}], 'DONUTS': ['raised', 'titan', '#ff8ac8', '#6a3418', {}], 'COFFEE': ['chalk', 'capra', '#fff4dc', '#3a2c24', { glow: 0.45 }]
    }
};
['1', '2', '3', '4', '5', '6', '7'].forEach(n => { LOOKS.tower['FLOOR ' + n] = [['plaque', 'anton', '#1c222e', '#aab4c0', { mark: 'star', at: 4.8 }], CRT('#4a3418')]; });
LOOKS.tower.ROOF = [['plaque', 'anton', '#1c222e', '#aab4c0', { mark: 'star', at: 4.8 }], CRT('#0c4a60')];
['LIFT', 'STAIRS', 'LOBBY', 'NO SIGNAL', 'PLAZA', 'HERO PLAZA', 'HIGHWAY', 'BANK', 'NEW HAVEN', 'THE HILLS', 'THE MALL', 'MIDTOWN', 'THE SHORE', 'LONG PIER', 'INDUSTRIAL', 'CITY HALL', 'CHINATOWN'].forEach(w => { LOOKS.tower[w] = CRT(null); });

function dress(parts, table) {
    const add = [], missed = {};
    parts.forEach(P => {
        if (!P || P.s !== 'quad' || typeof P.key !== 'string' || !/^txt:/.test(P.key)) return;
        const face = (P.ry || 0) * Math.PI / 180; P.ry = (360 - (P.ry || 0)) % 360;   // the tools mean 90 = facing +x; the renderer turns a part the other way, so every sign on a side wall looked into its wall (found 2026-12-25)
        const q = P.key.slice(4).split('|'), asp = parseFloat(q[3]) || 1; let R = table[q[0]];
        if (R === undefined) { missed[q[0]] = 1; return; } if (R === null) return;
        if (Array.isArray(R[0])) R = R.find(x => x[4].at && Math.abs(x[4].at - asp) < 0.02) || R.find(x => !x[4].at);   // the same words on two boards: `at` = the first one's width / height
        const [look, font, fg, bg, o] = R, w = o.w || P.size[0], h = o.h || P.size[1];
        P.size = [w, h]; P.p = [P.p[0], r2(P.p[1] + (o.dy || 0)), P.p[2]];
        P.key = 'txt:' + [o.to || q[0], fg, bg == null ? q[2] : bg, r2(w / h), '', font, o.mark || '', look, o.small || ''].join('|').replace(/\|+$/, '');
        P.kind = /^(enamel|paper|raised|leaf|paint)$/.test(look) ? 'over' : 'wall'; delete P.gain;
        const gl = o.glow != null ? o.glow : LIT[look]; if (gl) P.glow = gl; else delete P.glow;
        const F = FRAME[look]; if (F) { const e = F[1] / 2; add.push({ s: 'box', p: [r3(P.p[0] - Math.sin(face) * 0.035), r2(P.p[1] - e), r3(P.p[2] - Math.cos(face) * 0.035)], size: [r2(w + 2 * e), r2(h + 2 * e), 0.06], ry: P.ry || 0, key: F[0], gain: 1.7, uv: 1 }); }
    });
    add.forEach(p => parts.push(p));
    if (Object.keys(missed).length) console.log('SIGNS WITH NO LOOK (docs/interiors/sign-looks.js): ' + Object.keys(missed).join(', '));
}
module.exports = { dress, LOOKS };
