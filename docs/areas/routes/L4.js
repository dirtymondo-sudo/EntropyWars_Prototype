/* L4 THE TRAIL WEST TO CAME A LOT: its scenes (2026-12-28, wood-kit.js; squares: 36 x 12, the path runs west to east along rows 5 and 6). Blue and violet. */
'use strict';
module.exports = {
    dress(ctx) { const K = require('./wood-kit.js')(ctx); K.bushes();
        const R = K.caps(25, 9, ['blue', 'violet'], 1); K.grove(R.sx, R.sy, ['cherry_3', 'cherry_2'], 4, 10, 7); K.lanterns(R, 6);   // the fairy ring, just before the Fairy Forest
        K.parlour(10, 9, 'violet');
        [[6, 3, 'blue', 5], [15, 2, 'violet', 0], [28, 3, 'blue', 170]].forEach(q => K.drift(q[0], q[1], { mix: q[2], n: 78, len: 16, wid: 4, a: q[3] }));
        K.verges({ mix: ['blue', 'violet'], gap: 11, off: 1 });
    },
};
