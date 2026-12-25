/* THE INTERNET'S LETTERING (2026-12-25, mondo: "i dont like the font used in the internet for all of those signs, too generic and samey
   looking"). Every sign's typeface is given here, last thing in bake-internet.js: by what the sign says first, then by the piece it is on.
   The Internet is many people's pages, so no two districts share a face and every account on the Feed has its own. The ids are
   three-renderer.js HQ_SIGN_FONTS (families already linked in index.html). A sign's words, size and colour are never changed here. */
'use strict';
/* the sign's own words -> its face */
const SAYS = {
    /* the Feed: one face an account */
    '@MAIN_CHARACTER': 'limelight', 'POV: YOU OPENED THE APP FOR ONE MINUTE': 'limelight', '@DAILY_DOSE': 'bowlby', "YOU WON'T BELIEVE NUMBER 7": 'bowlby',
    '@USER_48213': 'vt', 'THIS IS FINE': 'rock', '@HOT_TAKES': 'butcher', 'UNPOPULAR OPINION: WATER IS WET': 'eater', '@GLOW_UP': 'dafoe', 'GET READY WITH ME': 'dafoe',
    '@PERSISTENT': 'caveat', 'DAY 412 OF ASKING': 'marker', '@SUSPENSE': 'monoton', 'WAIT FOR IT...': 'monoton', '@NEWS_NOW': 'playfair', 'BREAKING: NOTHING HAPPENED': 'playfair',
    '@STORYTIME': 'macondo', 'STORYTIME (NOT CLICKBAIT)': 'macondo', '@TESTED_IT': 'stencil', "I TRIED IT SO YOU DON'T HAVE TO": 'stencil', '@REPLY_GUY': 'rubikmono', RATIO: 'rubikmono',
    '@SLEEP_AID': 'yellow', '10 HOURS OF RAIN SOUNDS': 'yellow', 'LIKE     REPLY     SHARE': 'oxan', 'FOR YOU': 'abril', 'IT KNOWS WHAT YOU WANT': 'dafoe', 'KEEP SCROLLING': 'dela',
    TRENDING: 'dela', 'GOING VIRAL': 'butcher', '9,999,999 VIEWS': 'press', '15 MINUTES LEFT': 'press', 'LINK IN BIO': 'pacifico', 'UNBOXING · PART 37': 'stencil',
    /* the comments: every hand its own */
    FIRST: 'press', 'WHO IS HERE IN 2026?': 'caveat', 'SOURCE?': 'elite', 'THIS.': 'abril', 'L + RATIO': 'rubikmono', 'NOBODY:': 'marker', 'TOUCH GRASS': 'rye', BOT: 'major', "I'M NOT READING ALL THAT": 'rock', 'EDIT: THANKS FOR THE LIKES': 'pacifico',
    /* the Highway: road neon */
    INFORMATION: 'monoton', HIGHWAY: 'monoton', 'THE SLOW LANE': 'yellow', 'MINIMUM SPEED 1 KB/S': 'hwy', 'DIAL-UP': 'orbit', 'EEEEE-KRRRRSHHH-BONG-BONG': 'glitch', 'BUFFERING... 99%': 'tiny', 'YOUR SPEED: 0.3 MB/S': 'audio', 'THAT IS SLOW': 'yellow',
    'THE LAST MILE': 'sancreek', 'IT IS ALWAYS THE LAST MILE': 'rye', 'BANDWIDTH: 14 M': 'hwy', PAYWALL: 'ewert', 'SUBSCRIBE TO KEEP WALKING': 'playfair', 'YOU HAVE 3 FREE STEPS LEFT THIS MONTH': 'playfair',
    'PRESS ANY KEY': 'press', DESKTOP: 'jersey', WWW: 'monoton', 'WORLD WIDE WEB': 'sync', 'THE CLOUD': 'dafoe', "IT IS SOMEBODY ELSE'S COMPUTER": 'major', 'STEP INSIDE THE SERVER': 'major',
    /* the Inbox: paper */
    '@': 'abril', '4,096 UNREAD': 'elite', SEND: 'pacifico', OUTBOX: 'elite', 'SENT. PROBABLY.': 'caveat', 'SPAM (99+)': 'fasc', 'NEXT MAIL: SOON': 'elite', 'SORTED BY: NOBODY': 'caveat',
    /* the Stream */
    'VIRTUAL REALITY': 'audio', 'PUT ME ON': 'audio', LIVE: 'bowlby', 'CHOOSE YOUR AVATAR': 'russo', 'YOU CAN CHANGE IT LATER (YOU WILL NOT)': 'caveat', '3 WATCHING': 'oxan', 'GOOD LIGHTING IS EVERYTHING': 'dafoe', 'WAITING FOR PLAYERS 1/64': 'press', 'CHAT ROOM': 'righteous', 'WELCOME BACK': 'yellow',
    POG: 'rubikmono', 'HI CHAT': 'pacifico', LOL: 'press', '???': 'glitch', 'CLIP IT': 'marker', 'SO TRUE': 'abril', MODS: 'metal', GG: 'jersey', 'NOTICE ME': 'caveat',
    /* the Forums */
    'THE FRONT PAGE': 'frak', 'FLAME WAR · DAY 3,041': 'metal', 'NOBODY REMEMBERS WHAT STARTED IT': 'newrock', 'HELP DESK': 'righteous', 'HAVE YOU TRIED TURNING IT OFF AND ON AGAIN': 'elite', 'TICKET #000001 · OPEN': 'vt', 'THE RULES': 'jac', MODERATORS: 'jac', BAN: 'rubikmono',
    'PINNED: READ BEFORE POSTING': 'press', 'RE: RE: RE: RE: HELP': 'rock', 'NEWBIE QUESTION (PLS BE NICE)': 'caveat', 'IS THIS A BUG?': 'eater', '[SOLVED] NEVER MIND, FIXED IT': 'vt', '[LOCKED] THIS GOT OUT OF HAND': 'stencil', BUMP: 'rubikmono', 'WHAT ARE YOU LISTENING TO RIGHT NOW': 'fasc', 'POST YOUR SETUP': 'orbit', 'UNPOPULAR OPINIONS THREAD': 'marker', 'MEGATHREAD: EVERYTHING': 'ewert', 'DOES ANYBODY STILL USE THIS': 'elite', 'SEARCH BUTTON IS RIGHT THERE': 'hwy', TIL: 'abril', 'WHO ELSE IS STILL UP': 'yellow',
    /* the ads: each from another shop */
    'BUY NOW': 'fasc', 'YOU MAY ALSO LIKE': 'dafoe', 'LIMITED TIME ONLY': 'rye', '50% OFF EVERYTHING': 'alfa', 'SKIP AD IN 5': 'oxan', 'AS SEEN ON A SCREEN': 'limelight', 'ONE WEIRD TRICK': 'macondo', 'FREE*': 'bungee', 'ACT NOW': 'sancreek', 'THIS AD KNOWS YOU': 'monoton', SPONSORED: 'caveat',
    'AD BLOCKER: 0 BLOCKED': 'stencil', 'ADD TO CART': 'righteous', 'ITEMS IN CART: 412': 'silk', 'WE VALUE YOUR PRIVACY': 'playfair', '(THAT IS WHY WE SELL IT)': 'caveat', 'ACCEPT ALL': 'bowlby', 'manage 1,204 options': 'caveat',
    'NUMBER 7 WILL SHOCK YOU': 'metal', 'DOCTORS HATE THIS TILE': 'elite', "YOU WON'T BELIEVE WHAT HAPPENS NEXT": 'abril', 'THEN THIS HAPPENED': 'marker', 'THE ANSWER MAY SURPRISE YOU': 'limelight', 'QUARANTINE · DO NOT OPEN': 'butcher',
    /* the Dark Web */
    'YOU ARE LEAVING THE INDEXED WEB': 'newrock', 'ACCESS GRANTED': 'glitch', '404': 'nosifer', 'PAGE NOT FOUND': 'elite', 'THE REAL ONE': 'frak', 'NO REFUNDS': 'metal', 'NO QUESTIONS': 'pirata', 'CASH ONLY': 'newrock', 'FRESH LEAKS': 'nosifer', 'USED PASSWORDS': 'glitch', 'YOU HAVE REACHED THE BOTTOM': 'nosifer', 'THERE IS NOTHING DOWN HERE': 'pirata',
    /* the Motherboard: the smallest type there is */
    'ON / OFF': 'orbit', 'DO NOT TOUCH (TOUCH)': 'marker', '100%': 'tiny', 'IT IS ONLY A BROWSER TAB': 'elite', 'MEMORY: FULL': 'tiny', 'BINARY FALLS': 'bytes', 'IT REMEMBERS THE TIME. BADLY.': 'elite',
};
/* the piece a sign is on -> [its big words, its small words] when the words are not named above */
const ON = [[/^(pop|popair|skypop|captcha|virus|spam|inbox)/, ['silk', 'pixel']], [/^(frontpage|rules)/, ['jac', 'elite']], [/^chatroom/, ['pixel', 'vt']], [/^archive/, ['fell', 'elite']], [/^search|^login|^bin/, ['kode', 'kode']],
    [/^keys/, ['rubikmono', 'press']], [/^(switches|cpu|ram|falls|battery)/, ['tiny', 'tiny']], [/^desktop/, ['jersey', 'jersey']], [/^server/, ['major', 'stmono']], [/^(headset|holo|vr|ring|select|lobby|chatcol)/, ['audio', 'oxan']], [/^code/, ['vt', 'vt']]];
const WILD = ['glitch', 'monoton', 'press', 'abril', 'jac', 'ewert', 'nosifer', 'tiny', 'dafoe', 'major', 'frak', 'rubikmono', 'fasc', 'orbit', 'bytes', 'elite'];   // the sky's letters: anything
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
exports.dress = function (arches) { const miss = new Set(), used = {};
    arches.forEach(row => { const id = String(row.id || '').replace(/^net:/, ''); (row.parts || []).forEach(p => { if (!/^txt:/.test(p.key || '')) return; const k = p.key.split('|'), w = k[0].slice(4), big = k[5] === 'archivo' || k[5] === 'bangers' || k[5] === 'stencil';
        let f = null; if (/^glyphs/.test(id)) f = WILD[hash(w + id.slice(0, 9)) % WILD.length]; else f = SAYS[w]; if (!f) { const on = ON.find(o => o[0].test(id)); if (on) f = on[1][big ? 0 : 1]; } if (!f) { miss.add(id + ' "' + w + '"'); f = big ? 'righteous' : 'elite'; }
        if (!k[2] && /^#(7fffd0|ffffff|40e0ff|ff5fb0|b070ff|30ff70|ffe040|ffe23a|d0fff0|9ad8ff)$/i.test(k[1])) k[1] = ['#1238c8', '#e01038', '#ff6a00', '#0a7a30', '#7a1ec8', '#0a86d8'][hash(w) % 6];   // letters in the open: strong word-processor colours, read against a bright sky
        k[5] = f; used[f] = (used[f] || 0) + 1; p.key = k.join('|'); }); });
    return { faces: Object.keys(used).length, unnamed: [...miss] }; };
