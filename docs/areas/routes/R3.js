/* R3 THE PILGRIM WAY: its scenes (2026-12-28, wood-kit.js; squares: 36 x 48, the path runs up column 22 and out west at row 5). Violet and gold. */
'use strict';
module.exports = {
    dress(ctx) { const K = require('./wood-kit.js')(ctx); K.bushes();
        const G = K.grotto(28, 23, ['violet', 'pink']); K.grove(G.sx, G.sy, ['cherry_2', 'cherry', 'cherry_2'], 6, 10.5, 7);   // the shrine you see from both ends of the long straight
        const A = K.giant(30, 42, ['violet', 'blue']); K.grove(A.sx, A.sy, ['cherry', 'cherry_2'], 4, 11, 6.5);
        K.stones(16, 11, 'violet'); K.caps(6, 21, 'blue');
        K.lanterns(G, 7);
        [[18, 44, 'violet', 80], [25, 34, 'violet', 95], [18, 26, 'gold', 85], [25, 12, 'gold', 60], [14, 1, 'violet', 10], [30, 38, 'pink', 40]].forEach(q => K.drift(q[0], q[1], { mix: q[2], n: 78, len: 17, wid: 4.5, a: q[3] }));
        K.verges({ mix: ['violet', 'gold', 'pink'], gap: 12, off: 1 });
    },
};
