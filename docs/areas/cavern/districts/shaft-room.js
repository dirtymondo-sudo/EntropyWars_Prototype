/* THE SOUTH SHAFT, THE ROOM DESIGN (2026-12-01, thread "Build the Antarctic hole"; one thread a file). Read by `node bake-ug.js shaft`.
   THE ROOM IS THE PLAN: docs/plans/world-polish/plans/ug-south-shaft.js, 2 x 2 plots, a square well 28 m across and 112 m deep under Antarctica's
   South Hole (mondo 12-01, the connected underground, layout A: "In antarctica this is what their base and equipment would be set up around").
   THE WAY DOWN, three ways (the brief: "ledges, scaffold stairs and the lift, no flight over 16 levels"):
     THE LIFT        a miner's cage on two guide ropes, from the head ledge's lip straight down to the foot and back (a `bridge` mover, look 'cage'
                     (three-renderer.js THE MAIL): stand in it at either end and it carries you; 40 s a ride, 8 s at each end).
     THE LEDGES      four ledges spiral down the walls, 16 levels apart (the head 64, east 48, south 32, west 16), a rail along every lip.
     THE STAIRS      a steel stair (the fire escape's ladder and landing) inside a scaffold tower at each corner, one flight of 16 levels each.
   THE HEAD (64)  the cage from the Station comes in through the north rock (link hollow_byrd); the headframe over the lift, the winch's motor,
                  cable reels, crates, ice on the ledge (the cold comes down from the hole).
   THE FOOT (0)   the well's floor: black rock with glowing seams, steam, the lift's buffers, the miners' stores; the adit west to Hollow Earth's
                  Inner Sun (link south_shaft). Admiral Byrd's lost things in a corner (the old room's story).
   The well is open to the sky (the hole). */
'use strict';
const r2 = v => Math.round(v * 100) / 100;
const STEEL = 'gunmetal', DECK = 'wood_planks', ROPE = 0x8a7a5a, YEL = 0xd8a020;
/* the lift: its line (x at the line between squares 11 and 12, z from the head ledge's lip south), the rise, the ride */
const LIFT = { x: 12, zSq: 8, w: 3.2, len: 3.3, travel: 40, dwell: 8 };
/* a parts sheet (the Station's own shapes: box p = the bottom's middle) */
function sheet() {
    const P = [], add = (o, key, tint, x) => { if (key) o.key = key; if (tint != null) o.tint = tint; if (x) Object.assign(o, x); P.push(o); return o; };
    return { P,
        box: (x, y, z, w, h, d, key, tint, o) => add({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)] }, key, tint, o),
        cyl: (x, y, z, r, h, key, tint, o) => add({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r, h }, key, tint, o),
        sign: (words, x, y, z, w, h, fg, bg, font, o) => { P.push(Object.assign({ s: 'quad', p: [r2(x), r2(y), r2(z)], size: [w, h], key: 'txt:' + words + '|' + fg + '|' + bg + '|' + r2(w / h) + '||' + font, uv: 'fit', kind: 'wall' }, o || {})); } };
}
module.exports = {
    room: {
        world: { hub: 'cavern', layer: 'under', wx: 2, wy: 49 },   // THE ONE WORLD: right under the South Hole (Antarctica's plots 2..3, 3..4)
        label: 'THE SOUTH SHAFT',
        sub: 'THE HEAD · THE LEDGES · THE LIFT · THE FOOT · DOWN TO HOLLOW EARTH',
        parti: 'A square well 112 metres deep under the hole at the bottom of the world: a cage on two ropes goes straight down the middle, four ledges and four scaffold stairs spiral down the walls, and at the foot the rock is warm and a short tunnel goes west toward a light that is not daylight.',
        /* THE DUG CAVE (12-24, mondo "Yes, build all of it": only new rock and light here; notes areas-complexes.md "THE DUG CAVES"): the well's walls by height, black rock at the foot, iron rock, ice at the head */
        cave: { sky: true, ownFloor: true, bands: [[17, 'basaltcold'], [37, 'wave'], [56, 'crystal'], [84, 'iron'], [999, 'icewall']] },
        roof: false, look: 'mountain', fogColor: '0x8c98a8',
        ladderLook: 'fireescape',
        spawn: [10, 7], spawnFace: 180,
        mood: { light: 0xdce8f4, ambient: 0.42, hero: false },
        tex: { floor: 'hz_stone_06', wall: 'hz_stone_08', dado: 'hz_stone_08', trim: 'hz_stone_08', ceiling: 'hz_stone_01', cliff: 'hz_stone_08', path: 'hz_stone_06', genWall: 'hz_stone_08' },
        /* the paint: 1 ice (the head) · 2 plank decking (the ledges) · 3 stone · 4 black rock (the foot) */
        pal: ['ice_1', 'wood_planks', 'hz_stone_06', 'obsidian'],
        plotNames: { '0,0': 'The Head', '1,0': 'The East Ledge', '1,1': 'The South Ledge', '0,1': 'The Foot' },
        lines: [
            '“How far down?” “A hundred and twelve metres.” “And then?” “And then it gets warm.”',
            '“Who checks the ropes?” “The ropes check themselves.” “That is not a sentence I like.”',
            '“The admiral came this way.” “He flew.” “He flew down a hole?” “He was an admiral.”',
        ],
    },
    doors: {
        0: { link: 'hollow_byrd', end: 'a' },    // THE HEAD: the cage from the Station (the South Hole's north lip)
        1: { link: 'south_shaft', end: 'b' },    // THE FOOT: the adit west to Hollow Earth's Inner Sun
    },
    theme(ctx, x, y) { const lv = ctx.lv(x, y); return lv >= 64 ? 'icewall' : lv > 0 ? 'iron' : 'basaltcold'; },
    paint(ctx, x, y) {
        const lv = ctx.lv(x, y);
        if (lv >= 64) return 1;
        if (lv > 0) return 2;
        return 4;
    },
    suns(ctx) {
        const at = (x, y, dy, color, intensity, dist, decay) => ({ x: r2(ctx.gx(x)), y: r2(ctx.h(x, y) + dy), z: r2(ctx.gz(y)), color, intensity, dist, decay });
        return [
            at(12, 12, 3, 0xff8a40, 1.6, 60, 1.2),     // THE FOOT's glow: the warm seams, the steam lit from under
            at(12, 7, 6, 0xeaf2ff, 1.1, 46, 1.3),      // THE HEAD's floodlight
            at(17, 11, 5, 0xffe0b0, 0.7, 36, 1.4),     // the east ledge's work lamp
            at(8, 17, 5, 0xffe0b0, 0.7, 36, 1.4),      // the south-west corner's work lamp
        ];
    },
    air(ctx) {   // steam off the warm rock at the foot, rising up the well
        return [{ x0: ctx.gx(8), z0: ctx.gz(8), x1: ctx.gx(16), z1: ctx.gz(16), kind: 'steam', color: 0xe8f0f6, n: 160, speed: 1 }];
    },
    dress(ctx) {
        const { gx, gz, gcx, gcz } = ctx, H = (x, y) => ctx.h(x, y), Y = lv => r2(lv * ctx.LEVEL);
        const DEC = (key, x, y, o) => { if (ctx.open(x, y)) ctx.dec(key, x, y, o); }, PUT = (key, x, y, o) => { if (ctx.free(x, y)) ctx.P(key, x, y, o); };
        let nArch = 0;
        const arch = (id, x, z, fn, rot) => { const a = sheet(); fn(a); ctx.feat({ k: 'arch', id: 'ug:shaft:' + id, x: r2(x), z: r2(z), rot: rot || 0, y: 0, parts: a.P }); nArch++; };   // `y: 0`: the parts' heights are the room's own

        /* ── THE LIFT: the cage (a mover, three-renderer.js look 'cage'), its two guide ropes, the headframe over the hole, the buffers at the foot ── */
        const lx = gx(LIFT.x), lz0 = r2(gz(LIFT.zSq) + 0.05), lz1 = r2(lz0 + LIFT.len), lzc = r2((lz0 + lz1) / 2), TOP = Y(64);
        ctx.feat({ k: 'bridge', id: 'ug:shaft:cage', w: LIFT.w, y: 0.05, thick: 0.3, plain: true, rails: false, hide: true,   // (`y` over the ground under it: the foot)
            mover: { to: [0, TOP, 0], travel: LIFT.travel, dwell: LIFT.dwell, phase: 0, look: 'cage' }, x0: lx, z0: lz0, x1: lx, z1: lz1 });
        for (const sq of [[11, 8], [12, 8]]) ctx.taken.add(sq + '');
        arch('lift', lx, lzc, a => {
            /* the guide ropes, foot to headframe; the counter-rope down the middle */
            for (const s of [-1, 1]) a.box(s * (LIFT.w / 2 + 0.22), 0, 0, 0.06, TOP + 7.4, 0.06, STEEL, 0x2a2c30);
            a.box(0, 2.9, 0, 0.05, TOP + 4.5, 0.05, STEEL, 0x2a2c30);
            /* THE HEADFRAME: two steel legs on the head ledge, a beam out over the hole, the sheave's housing, a red lamp */
            const hz = -LIFT.len / 2 - 1.2;   // the legs stand on the ledge, north of the lip
            for (const s of [-1, 1]) { a.box(s * 2.4, TOP, hz, 0.36, 7.6, 0.36, STEEL, 0x3a4048); a.box(s * 2.4, TOP, hz + 1.6, 0.22, 7.3, 0.22, STEEL, 0x3a4048); }
            a.box(0, TOP + 7.4, -0.4, 5.2, 0.4, 3.4, STEEL, 0x3a4048); a.box(0, TOP + 7.8, 0, 1.2, 1.3, 1.2, STEEL, 0x2a2c30); a.box(0, TOP + 9.1, 0, 0.3, 0.3, 0.3, null, 0xff3020, { glow: 1 });
            a.box(0, TOP + 7.5, hz, 5.4, 0.3, 0.3, 'urban:MetalCorrugated1a', YEL);
            /* the gate at the lip: two yellow posts, a sign */
            for (const s of [-1, 1]) a.box(s * (LIFT.w / 2 + 0.5), TOP, -LIFT.len / 2 - 0.25, 0.18, 2.6, 0.18, null, YEL);
            a.box(0, TOP + 2.5, -LIFT.len / 2 - 0.25, LIFT.w + 1.2, 0.2, 0.2, null, YEL);
            a.sign('SOUTH SHAFT · LIFT 1 · 112 M', 0, TOP + 2.75, -LIFT.len / 2 - 0.3, 3.8, 0.5, '#f4f0e6', '#23262b', 'stencil', { ry: 180 });
            a.sign('STAND IN THE CAGE · IT GOES BY ITSELF', 0, TOP + 1.9, -LIFT.len / 2 - 0.3, 3.4, 0.3, '#23262b', '#e8b020', 'stencil', { ry: 180 });
            /* THE FOOT: the buffers the cage lands on (two yellow springs at its sides), the pit's frame */
            for (const s of [-1, 1]) { a.box(s * (LIFT.w / 2 + 0.25), 0, -1, 0.5, 0.9, 0.5, null, YEL); a.box(s * (LIFT.w / 2 + 0.25), 0, 1, 0.5, 0.9, 0.5, null, YEL); }
            a.sign('LIFT 1 · UP TO THE STATION', 0, 3.4, LIFT.len / 2 + 0.25, 2.8, 0.4, '#f4f0e6', '#23262b', 'stencil');
        });

        /* ── THE RAILS along every lip (posts every ~1.75 m, two steel rails), open where a stair or the cage meets the lip ── */
        const rail = (id, x0, z0, x1, z1, y) => arch('rail:' + id, (x0 + x1) / 2, (z0 + z1) / 2, a => {
            const L = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 1.75));
            for (let i = 0; i <= n; i++) { const t = -L / 2 + L * i / n; a.box(alongX ? t : 0, y, alongX ? 0 : t, 0.09, 1.1, 0.09, STEEL, 0x3a4048); }
            for (const h of [0.55, 1.05]) a.box(0, y + h, 0, alongX ? L : 0.07, 0.07, alongX ? 0.07 : L, null, YEL);
            a.box(0, y, 0, alongX ? L : 0.12, 0.12, alongX ? 0.12 : L, null, 0x23262b); });
        const IN = 0.18;   // a rail stands just in from the lip
        rail('head-w', gx(8), r2(gz(8) - IN), r2(lx - LIFT.w / 2 - 0.5), r2(gz(8) - IN), Y(64));
        rail('head-e', r2(lx + LIFT.w / 2 + 0.5), r2(gz(8) - IN), gx(16), r2(gz(8) - IN), Y(64));
        rail('head-ne', r2(gx(16) - IN), gz(7), r2(gx(16) - IN), gz(8), Y(64));
        rail('east', r2(gx(16) + IN), gz(8), r2(gx(16) + IN), gz(16), Y(48));
        rail('east-s', gx(16), r2(gz(16) - IN), gx(17), r2(gz(16) - IN), Y(48));
        rail('south', gx(8), r2(gz(16) + IN), gx(16), r2(gz(16) + IN), Y(32));
        rail('south-w', r2(gx(8) + IN), gz(16), r2(gx(8) + IN), gz(17), Y(32));
        rail('west-n', r2(gx(8) - IN), gz(12), r2(gx(8) - IN), gz(13), Y(16));
        rail('west', r2(gx(8) - IN), gz(14), r2(gx(8) - IN), gz(16), Y(16));

        /* ── THE SCAFFOLD STAIRS: a scaffold tower round each stair (four steel standards, a ledger every 2 m on its three open faces, a board at its head) ── */
        ctx.LADDERS.forEach((ld, i) => { const { hi, lo } = ld, dx = hi[0] - lo[0], dy = hi[1] - lo[1];
            const lineX = dx ? gx(Math.max(hi[0], lo[0])) : gcx(lo[0]), lineZ = dy ? gz(Math.max(hi[1], lo[1])) : gcz(lo[1]);
            const cx = r2(lineX - dx * 0.9), cz = r2(lineZ - dy * 0.9), y0 = H(lo[0], lo[1]), y1 = H(hi[0], hi[1]), tall = r2(y1 - y0 + 1.1), wA = 1.9, wD = 1.6;
            arch('scaffold' + i, cx, cz, a => {
                const along = dx ? [0, 1] : [1, 0], out = [-dx, -dy];   // along the face; out from it
                const at = (u, v) => [r2(along[0] * u + out[0] * v), r2(along[1] * u + out[1] * v)];
                for (const u of [-wA / 2, wA / 2]) for (const v of [-wD / 2, wD / 2]) { const [px, pz] = at(u, v); a.cyl(px, y0, pz, 0.05, tall, STEEL, 0x8a9098); }
                for (let h = 2; h < tall; h += 2) for (const v of [-wD / 2, wD / 2]) { const [px, pz] = at(0, v); a.box(px, y0 + h, pz, dx ? 0.06 : wA, 0.06, dx ? wA : 0.06, STEEL, 0x8a9098); }
                for (let h = 2; h < tall; h += 4) for (const u of [-wA / 2, wA / 2]) { const [px, pz] = at(u, 0); a.box(px, y0 + h + 1, pz, dx ? wD : 0.06, 0.06, dx ? 0.06 : wD, STEEL, 0x8a9098); }
                for (let h = 6; h < tall - 1; h += 8) { const [px, pz] = at(0, 0); a.box(px, y0 + h, pz, dx ? wD : wA, 0.05, dx ? wA : wD, DECK, 0xb89868); }   // a rest board every 8 m
            });
        });

        /* ── THE HEAD (64): the winch's motor, cable reels, crates, a floodlight, ice ── */
        PUT('generator', 14, 6, { face: 180 }); DEC('cable_drum', 13, 7); DEC('cable_drum', 15, 7); DEC('psx_supply_crate_1', 6, 6); DEC('psx_supply_crate_1_2', 6, 7);
        PUT('psx_wooden_crate_2', 7, 7); DEC('psx_jerrycan_1', 10, 6); DEC('meshy_rope', 9, 7); DEC('icicles', 6, 6); DEC('warning_tape', 13, 6);
        /* ── THE LEDGES: stores, lamps, tools left where the work stopped ── */
        DEC('cable_drum', 17, 9); DEC('psx_metal_barrel_mp_1', 16, 12); DEC('hw_shovel', 17, 13); DEC('ship_lantern', 17, 11, { noLight: true });
        DEC('psx_supply_crate_1_3', 12, 17); DEC('meshy_rope', 14, 16); DEC('ship_lantern', 9, 16, { noLight: true }); DEC('psx_jerrycan_1_1', 16, 17);
        DEC('backpack', 6, 15); DEC('ship_lantern', 6, 14, { noLight: true }); DEC('psx_metal_barrel_mp_2', 6, 16);
        /* ── THE FOOT (0): the glowing seams, the miners' stores, the admiral's things, the adit's sign ── */
        /* (the floor's own lava-cracked black sheet is the glow; drawn seams over it read as planks on screen, 12-01) */
        DEC('psx_supply_crate_1_4', 14, 15); PUT('psx_wooden_crate_3', 15, 15); DEC('psx_metal_barrel_mp_3', 15, 14); DEC('con_fuel_barrel_02', 14, 14);
        DEC('cable_drum', 9, 14); DEC('hw_shovel', 10, 15); DEC('psx_flashlight_1', 13, 15);
        /* Admiral Byrd's things (the old Hollow Earth room's story): a sleeping bag, his pack, a page of his log */
        DEC('sleeping_bag', 15, 9); DEC('paper_sheet', 15, 10); DEC('backpack', 14, 9);
        PUT('signpost', 9, 9, { face: 90 });
        ctx.squares(11, 8, 15, 15).filter(([x, y]) => y > 9 && ctx.rnd() < 0.18).forEach(([x, y]) => DEC('meshy_crystal_shards', x, y, { h: 0.6 }));
        DEC('chimney_smoke', 13, 11); DEC('chimney_smoke', 10, 13);
        /* THE CRYSTAL SEAM (12-28): the third stratum from the foot glows; crystals grow out of the wall all the way round it, over the ladders' heads */
        [[9, 8, 0, -1, 44, 0], [14, 8, 0, -1, 49, 1], [15, 10, 1, 0, 43, 2], [15, 14, 1, 0, 48, 0], [10, 15, 0, 1, 45, 1], [14, 15, 0, 1, 42, 3], [8, 10, -1, 0, 48, 2], [8, 14, -1, 0, 44, 1]].forEach(([x, y, dx, dz, h, c]) =>
            ctx.extras.push({ t: 'shards', x: gcx(x), y: h, z: gcz(y), dir: [dx, dz], n: 13, h: 4.6, c }));
        return nArch;
    },
    people(ctx) {
        ctx.npc('men in black', 9, 7, 180, '“Hold the rail. Do not hold the rope. The rope is busy.”');
        ctx.npc('nordic', 11, 13, 270, '“You came down the hole. Most people come up it.”');
    },
};
