# FINISHER TEXT AUDIT (2026-12-02, mondo: "show it, not say it")

Every finisher (data.js FINISHERS, 218 rows) plays one of 113 set pieces (battle.js _FIN_DIRECTORS). The text on screen came from two places:

1. **Screen captions** (c.insert, 599 of them). ALL OFF since this PR: battle.js _finKeepText. The one kept: the Sedan's (honda civic) NO WITNESSES. window.EW_FIN_TEXT = true brings every caption back (the before picture).
2. **Floating 3D words** in the set piece (three-vfx-effects.js _finTextSprite / _finTextTex, 99 in 66 set pieces). Each batch below replaces them with VFX that show the moment. A word printed on a real object the idea needs (a contract page, a sign) may stay; a floating label, counter or shout goes.

Also: the finisher name banner now leaves when the set piece starts (was over the whole execution). The cut-in name stays (the Entropy Strike chrome).

Per batch, per set piece: remove its 3D words; where a caption (listed, now off) carried a moment the set piece does not show, add a visual beat (VFX or a camera move) that shows it. Own side cyan-blue, the other side pink-orange (three-vfx-effects.js _finSideCol). Never hide the caster, the victim or the damage number. Never remove or rename a finisher, never change a rule. Proof: node playtest_finishers.js (RACE=<race> TIMES=..; FLAGS=EW_FIN_TEXT TAG=before for the old look).

# BATCH 1 (46 set pieces in two parts, 21 3D words), part 1 — DONE 12-02 (spells-vfx.md "SHOW IT, DON'T SAY IT", BATCH 1)

worldCleave · weighing · naughtyList · hitAndRun · kaijuStomp · segfault · openHouse · haymaker · bootHill · shrinkRay · keelhaul · thousandCuts · joust · theTrip · neuralyzer · mindOverMatter · dangerClose · excommunicated · abracadabra · theTower · feeFiFoFum · changeling · ackAckAck

## worldCleave  (battle.js:23344)
Races: king arthur
DOM captions (1):
- 23377: 'THE WORLD, IN TWO'  [stamp]

## weighing  (battle.js:23386)
Races: anubis, mummy*
DOM captions (2):
- 23405: '♥ ⚖ 𓆃'  [scripture]
- 23421: 'HEAVIER THAN A FEATHER'  [scripture]

## naughtyList  (battle.js:23431)
Races: santa clause, krampus*
DOM captions (2):
- 23451: '🎅 NAUGHTY: ' + _ccinEsc(unitDisplayName(c.target)).toUpperCase()  [stamp]
- 23464: 'HO HO HO'  [stamp]
3D text in _sigNaughtyList3D:
- 32487: _finTextTex('THE NAUGHTY LIST\n—\n' + name, { ink: '#6a1414', bg: '#f4e7c3', w: 512, h: 384, fontPx: 58 }), si
- 32502: _finTextTex('TO: ' + name, { ink: '#222', bg: '#fff8e0', w: 512, h: 256, fontPx: 70 }), side: THREE.DoubleSide

## hitAndRun  (battle.js:23473)
Races: honda civic, rider, mammoth, monster truck
DOM captions (2):
- 23495: '🚗 110 MPH'  [signal]
- 23507: 'NO WITNESSES'  [terminal]

## kaijuStomp  (battle.js:23515)
Races: kaiju
DOM captions (2):
- 23536: '⬆ LOOK UP'  [stamp]
- 23548: 'FOOTNOTE'  [stamp]

## segfault  (battle.js:23557)
Races: ai
DOM captions (3):
- 23576: '> scan --target ' + _ccinEsc(unitDisplayName(c.target))  [terminal]
- 23577: '> rm -rf /unit'  [terminal]
- 23590: 'Segmentation fault (core dumped)'  [terminal]

## openHouse  (battle.js:23606)
Races: door agent
DOM captions (3):
- 23629: '🚪 OPEN HOUSE'  [stamp]
- 23632: '🚪 ×' + (i + 1)  [signal]
- 23645: 'NOBODY HOME'  [stamp]

## haymaker  (battle.js:23650)
Races: homosapien, sidekick*
DOM captions (3):
- 23672: '👊 WIND-UP'  [stamp]
- 23673: '🌍 ROUND THE WORLD'  [signal]
- 23686: 'K.O.'  [stamp]

## bootHill  (battle.js:23694)
Races: cowboy
DOM captions (3):
- 23714: '🪢 YEEHAW'  [stamp]
- 23716: '⚰ HERE LIES ' + _ccinEsc(unitDisplayName(c.target)).toUpperCase()  [scripture]
- 23728: 'R.I.P.'  [stamp]
3D text in _sigBootHill3D:
- 32890: _finTextTex(name, { ink: '#3a2a10', bg: '#d8b060', w: 512, h: 190, fontPx: 90 }), side: THREE.DoubleSide, dept

## shrinkRay  (battle.js:23736)
Races: mad scientist, chef*
DOM captions (4):
- 23757: '> shrink --target ' + _ccinEsc(unitDisplayName(c.target))  [terminal]
- 23758: 'SIZE: 1/40'  [signal]
- 23759: '⬆ ACME'  [stamp]
- 23772: 'SCIENCE.'  [stamp]
3D text in _sigShrinkRay3D:
- 32974: _finTextTex('SIZE: 1/40', { ink: '#0a1a08', bg: '#c8ff9a', w: 512, h: 150, fontPx: 88 }), side: THREE.DoubleSi
- 32983: _finTextTex('ACME', { ink: '#e8e8e8', bg: '#2a2c30', w: 512, h: 150, fontPx: 100 }), side: THREE.DoubleSide, d

## keelhaul  (battle.js:23780)
Races: pirate
DOM captions (4):
- 23801: '⚓ ALL HANDS'  [stamp]
- 23802: '🪢 HOOKED'  [signal]
- 23803: '🌊 UNDER THE KEEL'  [signal]
- 23815: '☠ AND BACK'  [stamp]

## thousandCuts  (battle.js:23823)
Races: swordfighter, shogun, samurai slug, ninja, gladiator, origami girl, plastic surgeon
DOM captions (3):
- 23844: '刀 COUNTED'  [stamp]
- 23846: '999'  [signal]
- 23858: '1000.'  [stamp]
3D text in _sigThousandCuts3D:
- 33138: _finTextTex('0', { ink: '#ffffff', w: 256, h: 128, fontPx: 90 }), transparent: true, opacity: 1, depthWrite: f
- 33162: _finTextTex(String(count), { ink: '#ffffff', w: 256, h: 128, fontPx: 90 }); tally.material.needsUpdate = true;
- 33169: _finTextTex('1000', { ink: '#ffffff', w: 256, h: 128, fontPx: 90 }); tally.material.needsUpdate = true; tally.

## joust  (battle.js:23867)
Races: knight, amazon, nutcracker
DOM captions (3):
- 23888: '🐎 FULL TILT'  [stamp]
- 23889: '⚔ THE CHARGE'  [signal]
- 23902: '🏆 UNHORSED'  [stamp]

## theTrip  (battle.js:23910)
Races: shaman, hippie*
DOM captions (4):
- 23932: '🍄 THE DOSE'  [stamp]
- 23933: 'THE WALLS ARE BREATHING'  [glitch]
- 23934: '∞'  [signal]
- 23946: 'NO ONE HOME.'  [stamp]

## neuralyzer  (battle.js:23955)
Races: men in black
DOM captions (4):
- 23976: '🕶 LOOK HERE'  [stamp]
- 23978: '> memory --wipe 00:00:05\n> subject: ' + _ccinEsc(unitDisplayName(c.target)) + '\n> statu
- 23979: '🚗 THE SEDAN'  [signal]
- 23991: 'YOU SAW NOTHING.'  [stamp]

## mindOverMatter  (battle.js:23999)
Races: telepath
DOM captions (2):
- 24021: '🧠 THE LANDSCAPE IS A WEAPON'  [stamp]
- 24035: 'BURIED.'  [stamp]

## dangerClose  (battle.js:24045)
Races: marksman
DOM captions (4):
- 24067: '> fire mission\n> grid ' + String(p.x).padStart(2, '0') + '-' + String(p.y).padStart(2, '
- 24068: '🎯 TARGET PAINTED'  [signal]
- 24069: 'SHOT — OUT.'  [stamp]
- 24082: 'SPLASH — OUT.'  [stamp]
3D text in _sigDangerClose3D:
- 34001: _finTextSprite((o.ref || 'GRID ' + String(tx).padStart(2, '0') + '-' + String(ty).padStart(2, '0')) + '\nFIRE

## excommunicated  (battle.js:24090)
Races: priest, televangelist, pope
DOM captions (3):
- 24113: '✝ THE RITE'  [scripture]
- 24115: 'THE DOORS'  [stamp]
- 24127: 'CAST OUT.'  [scripture]

## abracadabra  (battle.js:24136)
Races: wizard, rabbit*
DOM captions (4):
- 24159: '🎩 NOTHING UP MY SLEEVE'  [stamp]
- 24161: '…'  [signal]
- 24162: '↑ A HUNDRED METRES UP'  [stamp]
- 24174: 'TA-DA.'  [stamp]
3D text in _sigAbracadabra3D:
- 34194: _finTextSprite('TA-DA!', { ink: '#ffe6a0', font: 'Georgia, serif', fontPx: 150, spriteW: ts * 2.4, opacity: 0

## theTower  (battle.js:24182)
Races: fortune teller, tarotdactyl
DOM captions (4):
- 24205: '🃏 THE DRAW'  [stamp]
- 24206: 'XVI · THE TOWER'  [scripture]
- 24208: '⚡'  [signal]
- 24220: 'THE CARD WAS RIGHT.'  [stamp]
3D text in _sigTheTower3D:
- 34260: _finTextTex('✦ ✧ ✦\n✧ ✦ ✧\n✦ ✧ ✦', { ink: '#d8b4ff', bg: '#2a0f4a', w: 384, h: 640, fontPx: 90 });
- 34261: _finTextTex('XVI\n▲\nTHE TOWER', { ink: '#ffe6a0', bg: '#1a1030', w: 384, h: 640, fontPx: 96, font: 'Georgia,

## feeFiFoFum  (battle.js:24229)
Races: giant
DOM captions (5):
- 24252: 'FEE'  [stamp]
- 24253: 'FI'  [stamp]
- 24254: 'FO'  [stamp]
- 24255: 'FUM.'  [stamp]
- 24268: 'GROUND INTO BREAD.'  [stamp]
3D text in _sigFeeFiFoFum3D:
- 34390: _finTextSprite('FEE · FI · FO · FUM', { ink: '#ffe6a0', font: 'Georgia, serif', fontPx: 70, spriteW: ts * 3.6,

## changeling  (battle.js:24277)
Races: fairy, mushroom girl*
DOM captions (4):
- 24299: '🧚 THE RING'  [stamp]
- 24300: 'THE DANCE BEGINS'  [signal]
- 24302: 'A HUNDRED YEARS'  [scripture]
- 24314: 'THE RING CLOSES.'  [stamp]
3D text in _sigChangeling3D:
- 34486: _finTextSprite('100 YEARS', { ink: '#ffe6a0', font: 'Georgia, serif', fontPx: 110, spriteW: ts * 2.6, opacity:

## ackAckAck  (battle.js:24319)
Races: martian
DOM captions (4):
- 24341: 'ULLA…'  [signal]
- 24343: 'ULLA… ULLA…'  [signal]
- 24344: '🔴 THE HEAT RAY'  [stamp]
- 24356: 'ACK ACK ACK.'  [stamp]

# BATCH 1, part 2 (23 set pieces, 17 3D words) — DONE 12-02

ascensionDenied · theProbe · blurryFootage · sleepParalysis · unmasking · compactor · factoryReset · rapture · beNotAfraid · intoTheSun · contract · kissOfDeath · femmeFatale · lastCall · hornOfLight · checkmate · returnToSender · boneRattle · ordnance · possessedPhoto · pileOn · pyramidScheme · wearingYou

## ascensionDenied  (battle.js:24360)
Races: nordic, archon
DOM captions (4):
- 24383: '✨ ASCEND'  [scripture]
- 24385: '…'  [clock]
- 24386: 'NOT THIS ONE.'  [stamp]
- 24399: 'DENIED.'  [stamp]

## theProbe  (battle.js:24403)
Races: grey
DOM captions (3):
- 24427: '> subject acquired\n> table: READY\n> probe: ×3'  [terminal]
- 24428: '🛸 FOR SCIENCE'  [stamp]
- 24442: 'RETURNED. SOME ASSEMBLY REQUIRED.'  [stamp]

## blurryFootage  (battle.js:24446)
Races: bigfoot, artist, beast tamer, cameraman, bear, abomination, tree person*
DOM captions (3):
- 24468: '● REC  00:10:31:47\n> tape 4 of 4\n> subject: unknown'  [terminal]
- 24470: 'FRAME 352'  [glitch]
- 24482: 'NOBODY WILL BELIEVE IT.'  [stamp]
3D text in _sigBlurryFootage3D:
- 34852: _finTextSprite('● REC   00:10:31:47\nFRAME 352', { ink: '#ff3a2a', font: 'monospace', fontPx: 60, spriteW: ts

## sleepParalysis  (battle.js:24486)
Races: shadow entity, clown*
DOM captions (4):
- 24508: '3:33 AM'  [clock]
- 24509: 'YOU CANNOT MOVE'  [stamp]
- 24511: 'IT IS IN THE CORNER'  [signal]
- 24524: 'IT IS CLOSER NOW.'  [stamp]
3D text in _sigSleepParalysis3D:
- 34925: _finTextSprite('3:33 AM', { ink: '#ff2a1a', font: 'monospace', fontPx: 100, spriteW: ts * 1.6, opacity: 0 });

## unmasking  (battle.js:24528)
Races: reptilian, draconian
DOM captions (4):
- 24550: '● ON AIR\n> channel 7 · LIVE'  [terminal]
- 24551: 'THE SKIN COMES OFF'  [stamp]
- 24553: 'BREAKING'  [signal]
- 24565: 'THEY WERE RIGHT ABOUT US.'  [stamp]
3D text in _sigUnmasking3D:
- 34995: _finTextSprite('● LIVE   BREAKING NEWS', { ink: '#ff2a2a', font: 'monospace', fontPx: 56, spriteW: ts * 2.6, o

## compactor  (battle.js:24570)
Races: robot, mechanic, mime*
DOM captions (4):
- 24591: '> compactor: ARMED\n> walls: 2\n> output: 1 cube'  [terminal]
- 24592: '⚠ STAND CLEAR'  [stamp]
- 24594: 'CUBED'  [glitch]
- 24607: 'ONE (1) CUBE.'  [stamp]
3D text in _sigCompactor3D:
- 35080: _finTextSprite('UNIT 1 → CUBE 1\n' + String(Math.floor(Math.random() * 9000) + 1000).padStart(4, '0'), { ink:

## factoryReset  (battle.js:24611)
Races: android
DOM captions (4):
- 24633: '⏻  POWERING DOWN'  [terminal]
- 24634: '> disassembling…\n> parts: 6\n> restoring defaults'  [terminal]
- 24636: '100%'  [glitch]
- 24648: 'SOME ASSEMBLY REQUIRED.'  [stamp]
3D text in _sigFactoryReset3D:
- 35132: _finTextSprite('⏻', { ink: '#4fd8ff', font: 'monospace', fontPx: 160, spriteW: ts * 1.0, spriteH: ts * 1.0, op
- 35140: _finTextSprite(sp[0] + '\n[' + String(i + 1).padStart(2, '0') + ']', { ink: '#4fd8ff', font: 'monospace', font
- 35149: _finTextSprite('THIS SIDE UP\n↑  FRAGILE  ↑', { ink: '#f2e6c8', font: 'monospace', fontPx: 52, spriteW: ts * 0
- 35156: _finTextSprite('RESTORING DEFAULTS\n' + bar + ' ' + p + '%', { ink: '#4fd8ff', font: 'monospace', fontPx: 52,

## rapture  (battle.js:24652)
Races: angel
DOM captions (5):
- 24675: '🎺 THE TRUMPET SOUNDS'  [scripture]
- 24676: 'PARTY OF ONE'  [stamp]
- 24678: '…'  [clock]
- 24679: 'IT WAS NOT WHAT THEY THOUGHT'  [signal]
- 24691: 'GOING DOWN.'  [stamp]

## beNotAfraid  (battle.js:24695)
Races: seraphim
DOM captions (4):
- 24720: '✨ RINGS WITHIN RINGS'  [scripture]
- 24722: 'BE NOT AFRAID'  [scripture]
- 24723: '👁 IT SEES YOU'  [signal]
- 24735: 'THEY WERE AFRAID.'  [stamp]
3D text in _sigBeNotAfraid3D:
- 35334: _finTextSprite('BE NOT AFRAID', { ink: '#ffe9a0', font: 'Georgia, serif', fontPx: 90, spriteW: ts * 3.0, opaci

## intoTheSun  (battle.js:24739)
Races: orb of light, moth queen
DOM captions (5):
- 24761: '☀ SUNRISE'  [scripture]
- 24762: 'GOING UP'  [stamp]
- 24764: '…'  [clock]
- 24765: 'NOVA'  [glitch]
- 24777: 'SCORCHED.'  [stamp]

## contract  (battle.js:24782)
Races: demon
DOM captions (5):
- 24805: '📜 THE CONTRACT'  [scripture]
- 24806: 'SIGNED: ' + unitDisplayName(c.target).toUpperCase()  [stamp]
- 24807: '> terms: see fine print\n> fine print: see terms\n> status: BINDING', 'terminal', actionM
- 24808: 'THE PIT COLLECTS'  [signal]
- 24822: 'PAID IN FULL.'  [stamp]
3D text in _sigContract3D:
- 35455: _finTextTex('CONTRACT\n\nTHE PARTY OF THE FIRST PART\nHEREBY CONVEYS, IN PERPETUITY,\nONE (1) SOUL.\n\nTERMS:
- 35463: _finTextSprite(name, { ink: '#ff5a1a', font: 'Georgia, serif', fontPx: 72, spriteW: ts * 3.0, opacity: 0 }); g

## kissOfDeath  (battle.js:24827)
Races: succubus, venus
DOM captions (5):
- 24850: '♪ LAST DANCE'  [signal]
- 24851: 'MAY I?'  [stamp]
- 24853: 'THE DIP'  [stamp]
- 24854: '💋'  [signal]
- 24866: 'OUT LIKE A CANDLE.'  [stamp]
3D text in _sigKissOfDeath3D:
- 35563: _finTextSprite('♥', { ink: '#ff5aa8', font: 'Georgia, serif', fontPx: 200, spriteW: ts * 0.9, spriteH: ts * 0.

## femmeFatale  (battle.js:24873)
Races: spy
DOM captions (3):
- 24895: '◉ THE GUN BARREL'  [signal]
- 24897: '💋 MARKED'  [stamp]
- 24910: 'SHAKEN, NOT STIRRED.'  [stamp]
3D text in _sigFemmeFatale3D:
- 35674: _finTextSprite('💋', { font: 'serif', fontPx: 200, spriteW: ts * 0.75, spriteH: ts * 0.75, opacity: 0, depthTe

## lastCall  (battle.js:24917)
Races: gambler, bunny girl
DOM captions (4):
- 24939: '🐰 LAST CALL'  [signal]
- 24941: 'ONE MORE SPIN'  [stamp]
- 24943: '🎰 JACKPOT'  [signal]
- 24953: 'THE HOUSE ALWAYS WINS.'  [stamp]

## hornOfLight  (battle.js:24961)
Races: unicorn
DOM captions (4):
- 24984: '☁ THE CLOUDS PART'  [scripture]
- 24985: '🦄 THE HORN SHINES'  [signal]
- 24987: 'DOWN THE LIGHT'  [stamp]
- 24999: 'PURE.'  [stamp]

## checkmate  (battle.js:25008)
Races: chess piece
DOM captions (4):
- 25030: '♟ THE PIECES RISE'  [signal]
- 25031: '♚ THE BLACK KING'  [scripture]
- 25032: 'CHECK'  [stamp]
- 25042: 'CHECKMATE.'  [stamp]

## returnToSender  (battle.js:25050)
Races: bligblog
DOM captions (3):
- 25072: '👽 TAKE ME TO YOUR LEADER'  [signal]
- 25073: 'WRONG LEADER.'  [stamp]
- 25086: 'RETURN TO SENDER.'  [stamp]

## boneRattle  (battle.js:25089)
Races: skeleton
DOM captions (4):
- 25111: '💀 EVERY SKELETON ON EARTH'  [scripture]
- 25113: '♪ SPOOKY · SCARY ♪'  [signal]
- 25114: '…AND THEY ALL POINT.'  [stamp]
- 25126: 'BONED.'  [stamp]
3D text in _sigBoneRattle3D:
- 36428: _finTextSprite('♪ SPOOKY · SCARY ♪', { ink: '#e8e0cc', font: 'Georgia, serif', fontPx: 60, spriteW: ts * 2.6,

## ordnance  (battle.js:25130)
Races: mech
DOM captions (4):
- 25153: '> hardpoints: 6/6 OPEN\n> payload: 30\n> address: ONE'  [terminal]
- 25154: '▣ LOCK'  [stamp]
- 25157: 'ALL OF IT'  [glitch]
- 25169: 'DELIVERED.'  [stamp]
3D text in _sigOrdnance3D:
- 36498: _finTextSprite('LOCK  ▣\n30 / 30', { ink: '#ff3020', font: 'monospace', fontPx: 60, spriteW: ts * 1.5, opacity

## possessedPhoto  (battle.js:25173)
Races: ghost, haunted doll
DOM captions (5):
- 25196: '📸 SMILE'  [stamp]
- 25197: 'DEVELOPING…'  [clock]
- 25198: 'WHO IS THAT BEHIND YOU'  [signal]
- 25199: 'IT BURNS FROM THE MIDDLE'  [scripture]
- 25211: 'NOT IN THE PICTURE.'  [stamp]
3D text in _sigPossessedPhoto3D:
- 36593: _finTextSprite('DEVELOPING…', { ink: '#f4f0e6', font: 'monospace', fontPx: 56, spriteW: ts * 1.8, opacity: 0,

## pileOn  (battle.js:25215)
Races: zombie, cheerleader, princess, rat*, goblin*
DOM captions (4):
- 25238: '🧟 THEY COME OVER THE EDGE'  [signal]
- 25240: 'DOGPILE'  [stamp]
- 25241: 'BRAAAINS'  [glitch]
- 25254: '…AND OFF WITH THE PIECES.'  [stamp]
3D text in _sigPileOn3D:
- 36675: _finTextSprite('BRAAAINS', { ink: '#9adf6a', font: 'Georgia, serif', fontPx: 96, spriteW: ts * 2.6, opacity: 0

## pyramidScheme  (battle.js:25258)
Races: annunaki
DOM captions (5):
- 25281: '🔺 AS ABOVE'  [scripture]
- 25282: 'SO BELOW'  [scripture]
- 25283: '> capstones: 3/3 CHARGED\n> converge: ONE TILE\n> yield: GLASS'  [terminal]
- 25284: 'GLASS'  [glitch]
- 25296: 'THE TILE IS GLASS.'  [stamp]
3D text in _sigPyramidScheme3D:
- 36742: _finTextTex('👁', { ink: '#ffd060', w: 128, h: 128, fontPx: 80 });
- 36758: _finTextSprite('AS ABOVE\nSO BELOW', { ink: '#ffd060', font: 'Georgia, serif', fontPx: 64, spriteW: ts * 2.2,

## wearingYou  (battle.js:25301)
Races: skinwalker
DOM captions (5):
- 25325: '👁 👁 👁'  [signal]
- 25327: 'HELLO.'  [stamp]
- 25328: 'IT HAS YOUR FACE NOW'  [scripture]
- 25329: '…AND YOUR NAME.'  [glitch]
- 25341: 'THERE IS ONE MORE OF THEM.'  [stamp]

# BATCH 2 (DONE 12-02, PR after #2873; 22 set pieces, 30 3D words)

fullMoon · petrified · threeWishes · nineLives · thePraying · theColony · specimen · theBridge · theLastVerse · aMurder · corruptedSave · theDose · nobody · orbitalDrop · darkDominion · lullaby · devoured · theFall · baphometsRite · halfMeasures · theWave · watchersVerdict

## fullMoon  (battle.js:25345)
Races: werewolf, wendigo
DOM captions (4):
- 25369: '🌕 THE MOON COMES DOWN TO WATCH'  [scripture]
- 25370: 'AWOOOO'  [stamp]
- 25373: '…IN REVERSE.'  [signal]
- 25386: 'A HEAP OF CLOTHES.'  [stamp]

## petrified  (battle.js:25390)
Races: gargoyle
DOM captions (7):
- 25414: '🗿 STONE'  [stamp]
- 25415: 'A CATHEDRAL, FOR ONE'  [scripture]
- 25416: 'A LOVELY GARDEN PIECE'  [signal]
- 25417: '…ON THE ROOF.'  [stamp]
- 25418: '🕊'  [signal]
- 25419: 'OOPS'  [glitch]
- 25431: 'SOME ASSEMBLY REQUIRED.'  [stamp]

## threeWishes  (battle.js:25435)
Races: djinn
DOM captions (9):
- 25460: '🪔 THREE. NO MORE.'  [scripture]
- 25461: 'WISH I'  [stamp]
- 25462: 'GRANTED.'  [signal]
- 25464: 'WISH II'  [stamp]
- 25465: 'GRANTED.'  [signal]
- 25466: 'WISH III'  [stamp]
- 25467: 'GRANTED.'  [signal]
- 25468: 'LITERALLY.'  [glitch]
- 25480: 'NO REFUNDS.'  [stamp]
3D text in _sigThreeWishes3D:
- 37162: _finTextSprite('"I WISH I WERE RICH"', { ink: '#ffd24a', font: 'Georgia, serif', fontPx: 46, spriteW: ts * 2.6
- 37163: _finTextSprite('"I WISH I COULD FLY"', { ink: '#ffd24a', font: 'Georgia, serif', fontPx: 46, spriteW: ts * 2.6
- 37164: _finTextSprite('"I WISH IT WOULD STOP"', { ink: '#ffd24a', font: 'Georgia, serif', fontPx: 46, spriteW: ts * 2
- 37167: _finTextSprite('⏸', { ink: '#ffffff', font: 'Georgia, serif', fontPx: 200, spriteW: ts * 0.7, spriteH: ts * 0.

## nineLives  (battle.js:25484)
Races: catgirl, leopard girl
DOM captions (4):
- 25508: '🐾 THE TABLE · THE COUNTER · THE SHELF · THE ROOF · THE LEDGE · THE BALCONY · THE TOWER ·
- 25512: String(8 - i)  [stamp]
- 25514: 'THE MOON'  [glitch]
- 25526: '0 LIVES. ALL AT ONCE.'  [stamp]
3D text in _sigNineLives3D:
- 37292: _finTextSprite('9', { ink: '#ffffff', font: 'Georgia, serif', fontPx: 220, spriteW: ts * 0.8, spriteH: ts * 0.
- 37293: _finTextSprite('LIVES', { ink: '#ffd24a', font: 'Georgia, serif', fontPx: 70, spriteW: ts * 1.0, opacity: 0, d
- 37295: _finTextTex(String(v), { ink: v ? '#ffffff' : '#ff4a4a', font: 'Georgia, serif', fontPx: 220 }); card.material

## thePraying  (battle.js:25530)
Races: mantid
DOM captions (5):
- 25555: '🦗 IT IS THE SIZE OF A BUILDING'  [signal]
- 25556: 'SAY GRACE'  [scripture]
- 25557: 'AMEN.'  [stamp]
- 25558: 'BLESS THIS MEAL'  [glitch]
- 25570: 'THE OTHER HALF IS STILL STANDING.'  [stamp]

## theColony  (battle.js:25576)
Races: antperson, cicada brood, bee queen*
DOM captions (4):
- 25599: '🐜 THE COLONY HAS BEEN NOTIFIED'  [signal]
- 25600: 'A MILLION SMALL PROBLEMS'  [scripture]
- 25602: 'EVERY ONE ACCOUNTED FOR.'  [stamp]
- 25614: 'IN PIECES.'  [stamp]

## specimen  (battle.js:25620)
Races: butterfly girl
DOM captions (3):
- 25641: 'A RARE ONE'  [scripture]
- 25643: 'HOLD STILL.'  [stamp]
- 25653: 'PINNED AND LABELLED.'  [stamp]

## theBridge  (battle.js:25656)
Races: mothman
DOM captions (5):
- 25680: '👁 👁'  [signal]
- 25681: 'POINT PLEASANT · DEC 15 1967'  [scripture]
- 25682: '⚠ THE WARNING NOBODY HEEDS'  [stamp]
- 25683: 'EYEBAR 330'  [glitch]
- 25696: 'NOBODY HEEDED.'  [stamp]
3D text in _sigTheBridge3D:
- 37631: _finTextSprite('⚠ THE BRIDGE IS NOT SAFE', { ink: '#ff5a3a', font: 'monospace', fontPx: 46, spriteW: ts * 2.4,

## theLastVerse  (battle.js:25700)
Races: siren
DOM captions (5):
- 25724: '🎵 THE ROCKS ARE RIGHT THERE'  [signal]
- 25725: '♪ COME CLOSER'  [scripture]
- 25728: 'THE LAST VERSE'  [stamp]
- 25729: '…'  [glitch]
- 25741: 'THE SEA GETS ITS OWN.'  [stamp]
3D text in _sigTheLastVerse3D:
- 37710: _finTextSprite(n % 2 ? '♪' : '♫', { ink: '#ff9ae8', font: 'Georgia, serif', fontPx: 170, spriteW: ts * 0.5, op

## aMurder  (battle.js:25745)
Races: scarecrow
DOM captions (5):
- 25768: '🐦‍⬛ ONE'  [stamp]
- 25769: 'A MURDER'  [scripture]
- 25770: '…OF CROWS'  [signal]
- 25772: 'CAW.'  [glitch]
- 25784: 'AS ONE.'  [stamp]

## corruptedSave  (battle.js:25788)
Races: glitch, hacker, cursed tv, virus, interface, streamer
DOM captions (7):
- 25811: '💾 TEXTURE: MISSING'  [terminal]
- 25812: 'MODEL: MISSING'  [terminal]
- 25813: 'SAVING… DO NOT POWER OFF'  [terminal]
- 25814: 'TILE: MISSING'  [terminal]
- 25815: '99%'  [glitch]
- 25827: 'FILE NOT FOUND'  [glitch]
- 25828: 'THE MEMORY OF THEM: MISSING'  [terminal]
3D text in _sigCorruptedSave3D:
- 37886: _finTextSprite('SAVING… 0%', { ink: '#3bd36a', font: 'monospace', fontPx: 60, spriteW: ts * 1.6, opacity: 0 })
- 37891: _finTextSprite('FILE NOT FOUND', { ink: '#ff00ff', font: 'monospace', fontPx: 64, spriteW: ts * 2.6, opacity:
- 37892: _finTextSprite('404', { ink: '#00ffff', font: 'monospace', fontPx: 170, spriteW: ts * 1.6, opacity: 0 }); e404
- 37924: _finTextTex((pcti >= 99 ? 'SAVING… 99%' : 'SAVING… ' + pcti + '%'), { ink: pcti >= 99 ? '#ff00ff' : '#3bd36a',

## theDose  (battle.js:25831)
Races: machine elves, medic
DOM captions (6):
- 25855: '🌈 FIVE MINUTES'  [signal]
- 25856: '…OF FOREVER'  [signal]
- 25857: 'THEY ARE SO GLAD YOU CAME'  [scripture]
- 25859: 'A GIFT'  [stamp]
- 25860: 'EVERYTHING AT ONCE'  [glitch]
- 25872: 'NOT BUILT FOR EVERYTHING.'  [stamp]
3D text in _sigTheDose3D:
- 37978: _finTextSprite(GLYPHS[i], { ink: '#ffffff', font: 'Georgia, serif', fontPx: 150, spriteW: ts * 0.34, opacity:
- 37992: _finTextSprite('EVERYTHING AT ONCE', { ink: '#ffffff', font: 'Georgia, serif', fontPx: 62, spriteW: ts * 3.2,

## nobody  (battle.js:25877)
Races: cyclops
DOM captions (7):
- 25902: '👁 THE CAVE'  [signal]
- 25903: 'THE ROCK OVER THE MOUTH'  [scripture]
- 25904: 'ONCE.'  [stamp]
- 25905: 'WHO DID THIS TO YOU?'  [terminal]
- 25907: '…'  [glitch]
- 25919: 'TWICE.'  [stamp]
- 25920: 'NOBODY.'  [scripture]
3D text in _sigNobody3D:
- 38096: _finTextSprite('WHO DID THIS TO YOU?', { ink: '#ffd060', font: 'Georgia, serif', fontPx: 50, spriteW: ts * 2.6
- 38097: _finTextSprite('NOBODY.', { ink: '#ffffff', font: 'Georgia, serif', fontPx: 64, spriteW: ts * 1.8, opacity: 0

## orbitalDrop  (battle.js:25923)
Races: cyborg, luchador*
DOM captions (7):
- 25949: '🛰 IGNITION'  [terminal]
- 25950: 'ALT ↑ ↑ ↑'  [terminal]
- 25951: 'ORBIT ACHIEVED · 400 KM'  [terminal]
- 25952: 'TARGET DESIGNATED'  [stamp]
- 25953: 'RE-ENTRY'  [signal]
- 25955: 'BRACE'  [glitch]
- 25968: 'FROM THE MOON, WITH LOVE.'  [stamp]
3D text in _sigOrbitalDrop3D:
- 38188: _finTextSprite('🛰 ORBIT ACHIEVED · 400 KM', { ink: '#4fd8ff', font: 'monospace', fontPx: 40, spriteW: ts * 2.

## darkDominion  (battle.js:25972)
Races: demon prince
DOM captions (5):
- 25996: '👑 THE COURT IS IN SESSION'  [scripture]
- 25997: 'THE HORDE CAME FOR ONE'  [stamp]
- 25999: 'ONE MORE'  [signal]
- 26000: 'SHUT.'  [glitch]
- 26012: 'DOMINION.'  [stamp]

## lullaby  (battle.js:26016)
Races: demon princess, monarch
DOM captions (4):
- 26040: '🎶 HUSH NOW'  [scripture]
- 26042: '♪ THE WHOLE UNDERWORLD SINGS'  [signal]
- 26044: 'zzz'  [glitch]
- 26056: 'NO WAKE-UPS.'  [stamp]
3D text in _sigLullaby3D:
- 38406: _finTextSprite('zzz', { ink: '#b04aff', font: 'Georgia, serif', fontPx: 90, spriteW: ts * 0.8, opacity: 0 });
- 38408: _finTextSprite(n % 2 ? '♪' : '♫', { ink: '#d8a0ff', font: 'Georgia, serif', fontPx: 120, spriteW: ts * 0.4, op

## devoured  (battle.js:26060)
Races: dreameater, hollow, ouroboros, hydra, flesheater*
DOM captions (6):
- 26084: '🌙 zzz'  [signal]
- 26085: 'A NICE DREAM'  [scripture]
- 26086: 'SOMETHING ELSE IS IN IT'  [stamp]
- 26089: 'THE DREAM WAS YOU'  [glitch]
- 26101: 'DEVOURED.'  [stamp]
- 26102: 'SWEET DREAMS.'  [scripture]
3D text in _sigDevoured3D:
- 38472: _finTextSprite('z z z', { ink: '#d8c8ff', font: 'Georgia, serif', fontPx: 80, spriteW: ts * 0.9, opacity: 0 })

## theFall  (battle.js:26105)
Races: fallen angel
DOM captions (7):
- 26130: '🕊 THE LIGHT'  [scripture]
- 26131: 'CARRIED UP'  [signal]
- 26132: 'THE GATES'  [stamp]
- 26133: 'CAST OUT'  [glitch]
- 26134: [ '9 000 FT', '6 000 FT', '3 000 FT', '1 000 FT' ][i]  [terminal]
- 26135: 'IT IS A LONG WAY DOWN'  [scripture]
- 26147: 'FALLEN.'  [stamp]
3D text in _sigTheFall3D:
- 38586: _finTextSprite('9 000 FT', { ink: '#ffffff', font: 'monospace', fontPx: 60, spriteW: ts * 1.5, opacity: 0 });
- 38587: _finTextTex(t, { ink: '#ffffff', font: 'monospace', fontPx: 60 }); });

## baphometsRite  (battle.js:26152)
Races: goatman
DOM captions (7):
- 26176: '⛧ THE SIGIL'  [scripture]
- 26178: 'SOLVE'  [stamp]
- 26179: 'ET COAGULA'  [stamp]
- 26181: '🐐 THE GOAT'  [signal]
- 26182: 'AS ABOVE, SO BELOW'  [scripture]
- 26183: 'THE OFFERING'  [glitch]
- 26195: 'ACCEPTED.'  [stamp]
3D text in _sigBaphometsRite3D:
- 38723: _finTextSprite('SOLVE', { ink: '#ff2a2a', font: 'Georgia, serif', fontPx: 64, spriteW: ts * 1.6, opacity: 0 })
- 38724: _finTextSprite('ET COAGULA', { ink: '#ff2a2a', font: 'Georgia, serif', fontPx: 56, spriteW: ts * 2.2, opacity:
- 38747: _finTextSprite('AS ABOVE', { ink: '#ffd0a0', font: 'Georgia, serif', fontPx: 52, spriteW: ts * 1.8, opacity: 0
- 38748: _finTextSprite('SO BELOW', { ink: '#ffd0a0', font: 'Georgia, serif', fontPx: 52, spriteW: ts * 1.8, opacity: 0
- 38752: _finTextSprite('THE OFFERING IS ACCEPTED.', { ink: '#ffffff', font: 'Georgia, serif', fontPx: 44, spriteW: ts

## halfMeasures  (battle.js:26199)
Races: halfdemon
DOM captions (6):
- 26225: '½'  [stamp]
- 26226: 'THE HUMAN HALF STEPS ASIDE'  [signal]
- 26227: 'THE OTHER HALF'  [scripture]
- 26231: 'NO HALF MEASURES'  [stamp]
- 26232: 'DOWN.'  [glitch]
- 26245: "I DIDN'T SEE ANYTHING."  [scripture]
3D text in _sigHalfMeasures3D:
- 38881: _finTextSprite('I DIDN’T SEE ANYTHING.', { ink: '#ffffff', font: 'Georgia, serif', fontPx: 46, spriteW: ts * 3

## theWave  (battle.js:26249)
Races: mermaid, lifeguard, firefighter*
DOM captions (5):
- 26276: '🌊 THE TIDE'  [signal]
- 26278: 'FROM OFF THE MAP'  [stamp]
- 26279: 'NINE TILES TALL'  [terminal]
- 26281: '…'  [glitch]
- 26294: 'ONLY ONE WAS STANDING THERE.'  [scripture]
3D text in _sigTheWave3D:
- 38992: _finTextSprite(n ? '♫' : '♪', { ink: '#dff8ff', fontPx: 120, spriteW: ts * 0.5, opacity: 0 }); nt.position.set
- 39019: _finTextSprite('ONLY ONE WAS STANDING THERE.', { ink: '#ffffff', font: 'Georgia, serif', fontPx: 40, spriteW:

## watchersVerdict  (battle.js:26298)
Races: nephilim
DOM captions (7):
- 26322: 'THE SKY HAS EYES'  [scripture]
- 26324: '👁 👁 👁 👁 👁 👁 👁 👁'  [eyes]
- 26325: '200 WITNESSES'  [stamp]
- 26326: 'ALL OF THEM, AT ONCE'  [signal]
- 26327: 'THE VERDICT'  [glitch]
- 26339: 'GUILTY.'  [stamp]
- 26340: 'SO SAY WE ALL.'  [scripture]
3D text in _sigWatchersVerdict3D:
- 39096: _finTextSprite('200 WITNESSES', { ink: '#fff0c0', font: 'Georgia, serif', fontPx: 60, spriteW: ts * 2.6, opaci
- 39097: _finTextSprite('GUILTY.', { ink: '#ffffff', font: 'Georgia, serif', fontPx: 80, spriteW: ts * 2.0, opacity: 0

# BATCH 3 (23 set pieces, 20 3D words)

**DONE (batch 3 thread, 12-02):** every floating word in this batch is gone (also Motion Carries' tally / AYE / EXPELLED and Nessie's photo caption, which the list missed); kept as real objects: Grave Robbery's headstone, By Order Of's decree, Prophecy's scroll. What replaced each: docs/notes/spells-vfx.md "BATCH 3".

theDrain · eventHorizon · heatDeath · unmade · shownTheDoor · theHarvest · upUpAndAway · airSupport · decommissioned · noMercy · wakeUpSheeple · byOrderOf · prophecyFulfilled · motionCarries · poseidonsWrath · extinctionEvent · hoard · graveRobbery · gardenVariety · releaseTheKraken · hairDay · nessieSurfaces · avalanche

## theDrain  (battle.js:26343)
Races: vampire, janitor
DOM captions (6):
- 26367: '🦇 THE NIGHT'  [scripture]
- 26368: 'A CLOUD OF BATS'  [signal]
- 26370: '🍷 THE GLASS'  [stamp]
- 26371: 'CHEERS.'  [stamp]
- 26373: 'THE LAST DROP'  [glitch]
- 26385: 'TO THE LAST DROP.'  [stamp]
3D text in _sigTheDrain3D:
- 39318: _finTextSprite('TO THE LAST DROP.', { ink: '#ff2040', font: 'Georgia, serif', fontPx: 52, spriteW: ts * 2.6, o

## eventHorizon  (battle.js:26389)
Races: voidweaver, librarian, professor*
DOM captions (7):
- 26414: '⚫ THE SEED'  [terminal]
- 26415: 'EVENT HORIZON · r = 0.42'  [terminal]
- 26416: 'NOTHING GETS OUT'  [stamp]
- 26417: 'SPAGHETTIFICATION'  [signal]
- 26419: 'THE FEED ENDS'  [glitch]
- 26430: 'SPAGHETTIFIED.'  [stamp]
- 26431: 'MASS: 0'  [terminal]
3D text in _sigEventHorizon3D:
- 39411: _finTextSprite('SPAGHETTIFIED.', { ink: '#c8b0ff', font: 'monospace', fontPx: 56, spriteW: ts * 2.8, opacity:
- 39412: _finTextSprite('MASS: 0', { ink: '#ffffff', font: 'monospace', fontPx: 60, spriteW: ts * 1.8, opacity: 0 }); m

## heatDeath  (battle.js:26435)
Races: cosmic wraith, boltzmann brain
DOM captions (8):
- 26460: '❄ THE LAST FOUR SECONDS'  [terminal]
- 26461: 't = 10¹² yr · THE STELLAR ERA'  [terminal]
- 26462: 't = 10⁴⁰ yr · THE DEGENERATE ERA'  [terminal]
- 26464: 't = 10¹⁰⁰ yr · THE DARK ERA'  [terminal]
- 26465: 'THE LAST STAR'  [scripture]
- 26466: '0 K'  [glitch]
- 26478: 'HEAT DEATH.'  [stamp]
- 26479: 'ENTROPY: MAXIMUM'  [terminal]
3D text in _sigHeatDeath3D:
- 39537: _finTextSprite('t = 10¹² yr', { ink: '#bfe8ff', font: 'monospace', fontPx: 54, spriteW: ts * 2.4, opacity: 0 }
- 39538: _finTextSprite('2.7 K', { ink: '#ffffff', font: 'monospace', fontPx: 70, spriteW: ts * 1.6, opacity: 0 }); tem
- 39540: _finTextTex(s, { ink: '#bfe8ff', font: 'monospace', fontPx: 54 }); clock.material.needsUpdate = true; }
- 39541: _finTextTex(s, { ink: '#ffffff', font: 'monospace', fontPx: 70 }); temp.material.needsUpdate = true; }

## unmade  (battle.js:26486)
Races: demiurge
DOM captions (1):
- 26520: 'UNMADE.'  [stamp]

## shownTheDoor  (battle.js:26528)
Races: janus
DOM captions (1):
- 26562: 'SHOWN THE DOOR.'  [stamp]

## theHarvest  (battle.js:26571)
Races: saturn
DOM captions (1):
- 26603: 'THE HARVEST.'  [stamp]

## upUpAndAway  (battle.js:26606)
Races: superhero, weatherman, harpy*, astronaut*, eagleman*
DOM captions (7):
- 26632: '🦸 UP'  [stamp]
- 26633: 'UP'  [stamp]
- 26634: 'AND AWAY'  [stamp]
- 26636: 'THE CURVE OF THE EARTH'  [scripture]
- 26637: 'AND THEN DOWN'  [signal]
- 26638: 'TERMINAL VELOCITY'  [glitch]
- 26651: 'THE LANDING.'  [stamp]
3D text in _sigUpUpAndAway3D:
- 39631: _finTextSprite('0 m/s', { ink: '#ffffff', font: 'monospace', fontPx: 64, spriteW: ts * 1.8, opacity: 0 }); g.a
- 39633: _finTextTex(s, { ink: s.indexOf('TERMINAL') >= 0 ? '#ff6a4a' : '#ffffff', font: 'monospace', fontPx: 64 }); sp
- 39634: _finTextSprite('AND THEN DOWN', { ink: '#ffd75a', font: 'Impact, Georgia, serif', fontPx: 80, spriteW: ts * 3.

## airSupport  (battle.js:26654)
Races: general
DOM captions (8):
- 26679: '▮ VIPER 1-1 · TWO SHIP · INBOUND'  [terminal]
- 26680: '▮ DANGER CLOSE'  [terminal]
- 26682: '▮ BOMBS AWAY'  [terminal]
- 26683: '▮ SPLASH · ONE'  [terminal]
- 26684: '▮ VIPER 1-2 · ENGINE… ENGINE…'  [glitch]
- 26685: '▮ EJECT EJECT EJECT'  [signal]
- 26697: '…AND CLOSER.'  [stamp]
- 26699: '▮ GOOD CHUTE · ONE'  [terminal]
3D text in _sigAirSupport3D:
- 39718: _finTextSprite('▮ DANGER CLOSE', { ink: '#7dffa0', font: 'monospace', fontPx: 58, spriteW: ts * 2.6, opacity:
- 39720: _finTextTex(s, { ink: '#7dffa0', font: 'monospace', fontPx: 58 }); radio.material.needsUpdate = true; }

## decommissioned  (battle.js:26702)
Races: droid
DOM captions (9):
- 26728: '🔧 END OF LIFE NOTICE'  [terminal]
- 26730: 'PACKAGING…'  [terminal]
- 26732: 'OBSOLETE'  [stamp]
- 26733: 'LABEL: ' + nm + ' · NO RETURNS'  [terminal]
- 26734: 'SHIPPING…'  [terminal]
- 26736: 'INCINERATOR · DOOR OPEN'  [signal]
- 26737: 'DOOR SHUT'  [glitch]
- 26749: 'END OF LIFE.'  [stamp]
- 26750: 'RECYCLED · 0 PARTS RECOVERED'  [terminal]
3D text in _sigDecommissioned3D:
- 39821: _finTextSprite((o.name || 'UNIT 0000') + '\n▌▌▌ ▌▌ ▌▌▌▌ ▌ ▌▌▌ ▌▌', { ink: '#111111', bg: '#f4f0e6', font: 'mon
- 39822: _finTextSprite('OBSOLETE', { ink: '#d81e1e', font: 'Impact, Georgia, serif', fontPx: 88, spriteW: ts * 1.5, op
- 39835: _finTextSprite('END OF LIFE\n' + (o.name || 'UNIT 0000') + ' · RECYCLED', { ink: '#111111', bg: '#f4f0e6', fon

## noMercy  (battle.js:26753)
Races: antihero, barbarian
DOM captions (5):
- 26776: '🩸 NO MERCY'  [stamp]
- 26778: '[THE CAMERA LOOKS AWAY]'  [terminal]
- 26781: b[2]  [terminal]
- 26792: 'NO WITNESSES.'  [stamp]
- 26793: '[FOOTSTEPS, LEAVING]'  [terminal]
3D text in _sigNoMercy3D:
- 39912: _finTextSprite(caps[0], { ink: '#ffffff', bg: '#000000', font: 'monospace', fontPx: 52, spriteW: ts * 3.0, opa
- 39914: _finTextTex(caps[i], { ink: '#ffffff', bg: '#000000', font: 'monospace', fontPx: 52 }); cap.material.needsUpda

## wakeUpSheeple  (battle.js:26796)
Races: conspiracy theorist
DOM captions (9):
- 26821: '📢 WAKE UP'  [stamp]
- 26823: 'EXHIBIT A'  [document]
- 26824: 'WHO BENEFITS?'  [document]
- 26825: 'FOLLOW THE MONEY'  [document]
- 26826: 'THE BOARD'  [signal]
- 26827: 'IT ALL CONNECTS'  [scripture]
- 26829: 'CASE CLOSED'  [glitch]
- 26841: 'IT WAS YOU ALL ALONG.'  [stamp]
- 26842: 'SHEEPLE: WOKEN'  [terminal]
3D text in _sigWakeUpSheeple3D:
- 39999: _finTextSprite(texts[k % texts.length], { ink: k % 3 === 1 ? '#d8202a' : '#111111', bg: k % 3 === 2 ? '#e8e0cc
- 40008: _finTextSprite('IT WAS YOU\nALL ALONG', { ink: '#d8202a', bg: '#f6f2e6', font: 'Impact, Georgia, serif', fontP
- 40009: _finTextSprite((o.name || 'THE VICTIM') + '\n= THE SHEEPLE', { ink: '#111111', bg: '#f6f2e6', font: 'monospace

## byOrderOf  (battle.js:26846)
Races: overlord, emperor, pharaoh
DOM captions (9):
- 26872: '☄ THE DECREE'  [scripture]
- 26873: 'BY ORDER OF THE OVERLORD'  [document]
- 26874: nm + ' IS HEREBY UNMADE'  [document]
- 26875: 'SEALED'  [stamp]
- 26876: 'THE SKY AGREES'  [signal]
- 26878: 'THE DEMONSTRATION'  [scripture]
- 26879: 'IMPACT'  [glitch]
- 26891: 'SO ORDERED.'  [stamp]
- 26892: 'THE DECREE IS FILED'  [terminal]

## prophecyFulfilled  (battle.js:26895)
Races: chosen one
DOM captions (8):
- 26921: '🌟 IT WAS WRITTEN'  [scripture]
- 26922: 'AND IN THE LAST DAYS'  [scripture]
- 26923: 'A CHOSEN ONE SHALL RISE'  [scripture]
- 26924: 'AND THE ONE CALLED ' + nm + '…'  [scripture]
- 26926: '…SHALL FALL.'  [scripture]
- 26927: 'THE LAST LINE'  [glitch]
- 26939: 'FULFILLED.'  [stamp]
- 26940: 'THE SCROLL ROLLS SHUT'  [scripture]

## motionCarries  (battle.js:26943)
Races: banker, skater, tech ceo, magician, quetzalcoatl, point guard, politician
DOM captions (8):
- 26968: '🗳 THE HOUSE WILL COME TO ORDER'  [document]
- 26970: 'QUORUM: NOBODY · PROCEEDING'  [terminal]
- 26971: 'ALL IN FAVOUR'  [document]
- 26973: 'THE MOTION CARRIES'  [stamp]
- 26974: 'ORDER. ORDER.'  [document]
- 26975: 'ON A TECHNICALITY'  [glitch]
- 26987: 'EXPELLED FROM REALITY.'  [stamp]
- 26988: 'MINUTES: APPROVED WITHOUT READING'  [terminal]

## poseidonsWrath  (battle.js:26991)
Races: deep sea diver, atlantean
DOM captions (7):
- 27015: '🔱 THE SEA COMES IN'  [signal]
- 27017: 'TO THE KNEES'  [terminal]
- 27018: 'FROM BELOW'  [scripture]
- 27020: 'THE TRIDENT'  [scripture]
- 27021: 'THE THRUST'  [glitch]
- 27033: "POSEIDON'S WRATH."  [stamp]
- 27034: 'THE SEA GOES OUT'  [terminal]

## extinctionEvent  (battle.js:27037)
Races: dinosaur
DOM captions (8):
- 27063: '🦖 66,000,000 YEARS AGO'  [terminal]
- 27064: 'THAT ONE WAS PERSONAL'  [scripture]
- 27065: 'A DOT IN THE SKY'  [signal]
- 27067: 'AIMED AT ONE UNIT'  [terminal]
- 27068: 'ATMOSPHERIC ENTRY'  [glitch]
- 27069: 'CHICXULUB'  [glitch]
- 27082: 'EXTINCT.'  [stamp]
- 27083: 'SPECIES REMAINING: 0'  [terminal]
3D text in _sigExtinctionEvent3D:
- 40428: _finTextSprite('AIMED AT ONE UNIT', { ink: '#ff6a4a', font: 'monospace', fontPx: 50, spriteW: ts * 2.6, opacit
- 40429: _finTextTex('† ' + nm + '\nEXTINCT', { ink: '#3a3630', bg: '#b8b0a4', font: 'Georgia, serif', fontPx: 60 }), s

## hoard  (battle.js:27086)
Races: leprechaun, dragon
DOM captions (6):
- 27111: '🐉 THE FULL SIZE'  [scripture]
- 27113: 'THE INHALE'  [signal]
- 27114: 'ROASTED'  [stamp]
- 27116: 'WELL DONE'  [glitch]
- 27130: 'ADDED TO THE COLLECTION.'  [stamp]
- 27131: 'HOARD +1'  [terminal]
3D text in _sigHoard3D:
- 40495: _finTextSprite('ADDED TO THE COLLECTION', { ink: '#ffd75a', font: 'Georgia, serif', fontPx: 46, spriteW: ts *

## graveRobbery  (battle.js:27134)
Races: ghoul, jack o lantern*, undead*
DOM captions (7):
- 27162: '⚰ THE PLOT WAS PRE-DUG'  [terminal]
- 27164: 'IN YOU GO'  [signal]
- 27166: '[A HAND]'  [terminal]
- 27167: 'R.I.P. ' + nm + ' · ' + date  [document]
- 27168: 'THE DATE WAS ALREADY CUT'  [glitch]
- 27179: 'REST IN PIECES.'  [stamp]
- 27180: '[A CROW]'  [terminal]
3D text in _sigGraveRobbery3D:
- 40591: _finTextTex('R.I.P.\n' + nm + '\n' + date, { ink: '#2a2a2e', bg: '#8a8a90', font: 'Georgia, serif', fontPx: 58

## gardenVariety  (battle.js:27183)
Races: farmer, gnome
DOM captions (9):
- 27208: '🍄 GARDEN VARIETY'  [stamp]
- 27209: 'PAINTED CERAMIC'  [terminal]
- 27210: 'GLAZED'  [stamp]
- 27211: 'PLACED IN A GARDEN'  [terminal]
- 27212: 'A LOVELY LAWN ORNAMENT'  [document]
- 27213: '[A LAWNMOWER]'  [terminal]
- 27215: 'MIND THE GNOME'  [glitch]
- 27227: 'MULCHED.'  [stamp]
- 27229: 'LAWN: IMMACULATE'  [terminal]
3D text in _sigGardenVariety3D:
- 40717: _finTextSprite('A LOVELY LAWN ORNAMENT', { ink: '#ffffff', bg: '#4f9a3a', font: 'Georgia, serif', fontPx: 44,
- 40732: _finTextSprite('MULCHED', { ink: '#ffffff', bg: '#c81a1a', font: 'Impact, Georgia, serif', fontPx: 96, spriteW

## releaseTheKraken  (battle.js:27233)
Races: kraken, starfish*
DOM captions (7):
- 27258: '🐙 RELEASE THE KRAKEN'  [scripture]
- 27260: 'EIGHT'  [stamp]
- 27261: 'THE LIFT'  [signal]
- 27262: 'THE NINTH THING'  [terminal]
- 27263: 'THE BEAK'  [glitch]
- 27276: 'THE WHOLE THING.'  [stamp]
- 27277: '[INK]'  [terminal]

## hairDay  (battle.js:27283)
Races: octopus girl
DOM captions (5):
- 27307: '🐙 HAIR DAY'  [scripture]
- 27309: 'ALL OF IT'  [stamp]
- 27310: 'UP'  [signal]
- 27324: 'AT ONCE.'  [stamp]
- 27325: '[INK]'  [terminal]

## nessieSurfaces  (battle.js:27328)
Races: sewer gator, mole man, loch ness monster, sharkman*, swamp monster*
DOM captions (6):
- 27353: '🦕 THE LOCH'  [scripture]
- 27355: 'THE NECK'  [signal]
- 27356: '📷 ONE BLURRY PHOTO'  [document]
- 27357: 'OUT OF FOCUS'  [glitch]
- 27370: 'EXHIBIT A.'  [stamp]
- 27371: 'INCONCLUSIVE'  [terminal]

## avalanche  (battle.js:27374)
Races: yeti
DOM captions (7):
- 27398: '🏔 AVALANCHE'  [stamp]
- 27399: 'THE MOUNTAIN'  [scripture]
- 27400: '[A CRACK]'  [terminal]
- 27402: 'IT DOES NOT STOP'  [signal]
- 27403: 'IT STOPS HERE'  [glitch]
- 27415: 'THE MOUNTAIN CAME TO YOU.'  [stamp]
- 27417: 'MARKED FOR SPRING'  [terminal]
3D text in _sigAvalanche3D:
- 41102: _finTextSprite('THE MOUNTAIN CAME TO YOU', { ink: '#ffffff', bg: '#2a5a9a', font: 'Impact, Georgia, serif', fo

# BATCH 4 (22 set pieces, 28 3D words)

**DONE (12-02):** every floating word in this batch replaced by side-colour light / particles / rings; no new code-made shapes. Kept: Recruited's headstone word, Book 'Em's tent number, Farewell's ♪ notes. What each one shows now: docs/notes/spells-vfx.md "SHOW IT, DON'T SAY IT", BATCH 4.

spaceDisco · assimilated · eruption · flashFrozen · throughTheWall · spiritBomb · topOfTheTower · theLabyrinth · recruited · sacredGeometry · hailMary · splitTheArrow · megazord · bonded · valhalla · observed · driveBy · theRuler · bookEm · theBloom · ascensionDay · farewellTour

## spaceDisco  (battle.js:27420)
Races: barbarella
DOM captions (7):
- 27445: '🪩 SPACE DISCO'  [stamp]
- 27446: 'THE FLOOR IS OPEN'  [signal]
- 27449: 'THE FINALE'  [scripture]
- 27450: '[THE CABLE]'  [terminal]
- 27451: 'THE WORST SEAT IN THE HOUSE'  [glitch]
- 27464: 'LAST DANCE.'  [stamp]
- 27465: 'ENCORE: DENIED'  [terminal]

## assimilated  (battle.js:27468)
Races: black goo
DOM captions (7):
- 27493: '🫧 THE OOZE'  [terminal]
- 27495: 'IT CLIMBS'  [signal]
- 27496: 'TAKEN APART'  [stamp]
- 27498: 'WE ARE MANY'  [scripture]
- 27499: 'THE FACE'  [glitch]
- 27512: 'ASSIMILATED.'  [stamp]
- 27513: 'HEADCOUNT: +1'  [terminal]
3D text in _sigAssimilated3D:
- 41269: _finTextSprite('WE ARE MANY', { ink: '#e8dccb', bg: '#050508', font: 'Impact, Georgia, serif', fontPx: 96, spr

## eruption  (battle.js:27516)
Races: golem
DOM captions (6):
- 27541: '🌋 THE MOUNTAIN OPENS'  [scripture]
- 27543: 'THE CRACKS'  [signal]
- 27545: 'ERUPTION'  [stamp]
- 27547: 'IT HAS ONE THING TO SAY'  [glitch]
- 27560: 'NO.'  [scripture]
- 27561: 'DORMANT AGAIN'  [terminal]
3D text in _sigEruption3D:
- 41331: _finTextSprite('NO.', { ink: '#ffb040', bg: '#2a2624', font: 'Impact, Georgia, serif', fontPx: 120, spriteW: t

## flashFrozen  (battle.js:27564)
Races: snowman*, ice queen, crystal guardian*
DOM captions (9):
- 27591: '🧊 FLASH FROZEN'  [stamp]
- 27592: 'MID-SCREAM'  [glitch]
- 27593: 'THE GALLERY'  [document]
- 27594: ['ANGLE ONE', 'ANGLE TWO', 'ANGLE THREE'][i]  [terminal]
- 27595: 'CENTREPIECE'  [scripture]
- 27596: '[A FINGERTIP]'  [terminal]
- 27597: 'TAP'  [glitch]
- 27610: 'SHATTERED.'  [stamp]
- 27611: 'COLLECTION: −1'  [terminal]
3D text in _sigFlashFrozen3D:
- 41412: _finTextSprite('CENTREPIECE', { ink: '#2a2420', bg: '#c8a040', font: 'Georgia, serif', fontPx: 72, spriteW: ts

## throughTheWall  (battle.js:27614)
Races: juggernaut
DOM captions (6):
- 27639: '🧱 THROUGH THE WALL'  [stamp]
- 27641: 'THREE MAPS OVER'  [terminal]
- 27642: ['ONE', 'TWO', 'THREE', 'FOUR'][i]  [glitch]
- 27643: 'AND THE NEXT ONE'  [signal]
- 27657: 'AND THE NEXT ONE.'  [stamp]
- 27658: 'WALLS REMAINING: 0'  [terminal]
3D text in _sigThroughTheWall3D:
- 41500: _finTextSprite('AND THE NEXT ONE', { ink: '#ffffff', bg: '#3a1a1a', font: 'Impact, Georgia, serif', fontPx: 64

## spiritBomb  (battle.js:27662)
Races: karate frog, monk, ki fighter
DOM captions (7):
- 27687: '🔵 SPIRIT BOMB'  [stamp]
- 27688: 'LEND ME YOUR ENERGY'  [scripture]
- 27689: ['A LITTLE', 'FROM EVERYONE', 'EVEN THEM', 'THE SKY TOO'][i]  [terminal]
- 27690: 'THE SIZE OF THE SKY'  [signal]
- 27691: 'ONE UNIT'  [glitch]
- 27704: 'SPENT.'  [stamp]
- 27705: 'ENERGY RETURNED: NONE'  [terminal]
3D text in _sigSpiritBomb3D:
- 41682: _finTextSprite('LEND ME YOUR ENERGY', { ink: '#dff4ff', font: 'Impact, Georgia, serif', fontPx: 64, spriteW: t

## topOfTheTower  (battle.js:27708)
Races: king kong
DOM captions (8):
- 27733: '🦍 TOP OF THE TOWER'  [stamp]
- 27735: 'THE CLIMB'  [terminal]
- 27736: 'BIPLANES'  [signal]
- 27737: 'SWATTED'  [glitch]
- 27738: 'IT WAS BEAUTY'  [scripture]
- 27739: 'KILLED THE BEAST'  [glitch]
- 27752: 'FROM THE TOP.'  [stamp]
- 27753: 'FLOORS: 102 · SURVIVORS: 0'  [terminal]
3D text in _sigTopOfTheTower3D:
- 41757: _finTextSprite('IT WAS BEAUTY', { ink: '#ffffff', bg: '#1a1410', font: 'Georgia, serif', fontPx: 72, spriteW:

## theLabyrinth  (battle.js:27756)
Races: minotaur
DOM captions (7):
- 27781: '🐂 THE LABYRINTH'  [stamp]
- 27783: 'RUN'  [glitch]
- 27784: ['LEFT', 'LEFT AGAIN', 'DEAD END'][i]  [terminal]
- 27785: 'THE MINOTAUR HAS NOT MOVED'  [scripture]
- 27786: 'NO THREAD THIS TIME'  [signal]
- 27799: 'GORED.'  [stamp]
- 27800: 'EXITS: 0 · TRIBUTE: PAID'  [terminal]
3D text in _sigTheLabyrinth3D:
- 41849: _finTextSprite('NO THREAD THIS TIME', { ink: '#f0e8d8', bg: '#2a1a10', font: 'Georgia, serif', fontPx: 60, spr

## recruited  (battle.js:27803)
Races: necromancer
DOM captions (7):
- 27828: '🪦 RECRUITED'  [stamp]
- 27829: 'THE INTERVIEW'  [document]
- 27830: ['STRENGTHS: SEVERAL', 'WEAKNESSES: ONE', 'AVAILABILITY: IMMEDIATE'][i], 'terminal', actio
- 27831: 'YOU\'RE HIRED'  [signal]
- 27843: '…'  [glitch]
- 27844: 'YOU START MONDAY'  [scripture]
- 27846: 'HEADCOUNT +1'  [terminal]
3D text in _sigRecruited3D:
- 41914: _finTextTex('RECRUITED', { ink: '#2a2a30', bg: '#7a7a80', fontPx: 60 }), side: THREE.DoubleSide })); rip.posit
- 41917: _finTextSprite('YOU START MONDAY', { ink: '#1a1a1a', bg: '#f2ecd8', font: 'Georgia, serif', fontPx: 56, sprite

## sacredGeometry  (battle.js:27849)
Races: occulus
DOM captions (5):
- 27874: '🔯 SACRED GEOMETRY'  [stamp]
- 27875: '16 VERTICES · 32 EDGES · 24 FACES · 8 CELLS'  [terminal]
- 27876: ['FOLD', 'FOLD', 'FOLD', 'THE ANGLES ARE WRONG'][i], i < 3 ? 'glitch' : 'scripture', actio
- 27889: 'A POINT.'  [stamp]
- 27890: 'DIMENSIONS: 0'  [terminal]
3D text in _sigSacredGeometry3D:
- 41995: _finTextSprite('THE ANGLES ARE WRONG', { ink: '#e8d8ff', bg: '#100818', font: 'Georgia, serif', fontPx: 56, sp

## hailMary  (battle.js:27893)
Races: quarterback
DOM captions (8):
- 27917: '🏈 THE HAIL MARY'  [stamp]
- 27918: '4TH AND FOREVER'  [terminal]
- 27919: 'HUT'  [glitch]
- 27920: 'FULL LENGTH OF THE FIELD'  [scripture]
- 27921: 'THE CATCH'  [signal]
- 27922: 'SPIKE'  [glitch]
- 27935: 'TOUCHDOWN.'  [stamp]
- 27936: 'HOME 6 · VISITORS 0 · 0:00'  [terminal]
3D text in _sigHailMary3D:
- 42087: _finTextSprite('TOUCHDOWN', { ink: '#ffffff', bg: '#2a5aa8', font: 'Impact, Georgia, serif', fontPx: 80, sprit

## splitTheArrow  (battle.js:27939)
Races: centaur, robinhood
DOM captions (6):
- 27964: '🏹 SPLIT THE ARROW'  [stamp]
- 27965: 'THE TOURNAMENT'  [document]
- 27966: ['ONE ARROW', 'THEN THE ARROW THAT SPLIT IT', 'THEN THE ARROW THAT SPLIT THAT'][i], i ? 's
- 27967: 'AND THE LAST ONE'  [signal]
- 27980: 'SPLIT.'  [stamp]
- 27981: 'ARROWS: 4 · TARGETS: 1 · HALVES: 2'  [terminal]
3D text in _sigSplitTheArrow3D:
- 42171: _finTextSprite('THEN THE ARROW THAT SPLIT IT', { ink: '#f8f0d8', bg: '#1a2a10', font: 'Georgia, serif', fontPx

## megazord  (battle.js:27984)
Races: super sentai
DOM captions (8):
- 28008: '🤖 MEGAZORD'  [stamp]
- 28009: "IT'S MORPHIN TIME"  [scripture]
- 28010: ['RED', 'BLUE', 'YELLOW', 'GREEN', 'PINK'][i]  [terminal]
- 28011: 'LOCKED'  [signal]
- 28012: 'CHEST CANNON'  [glitch]
- 28013: 'ONE TARGET'  [glitch]
- 28026: 'MORPHED.'  [stamp]
- 28027: 'MONSTER OF THE WEEK: DEFEATED'  [terminal]
3D text in _sigMegazord3D:
- 42244: _finTextSprite("IT'S MORPHIN TIME", { ink: '#ffffff', bg: '#d82a2a', font: 'Impact, Georgia, serif', fontPx: 7

## bonded  (battle.js:28030)
Races: symbiote
DOM captions (6):
- 28055: '🕷 BONDED'  [stamp]
- 28056: 'IT LEAVES'  [terminal]
- 28057: 'THE WRAP'  [glitch]
- 28058: 'WE ARE VENOM'  [scripture]
- 28072: 'WE.'  [stamp]
- 28073: 'HOSTS: 1 · MASS: +1'  [terminal]
3D text in _sigBonded3D:
- 42318: _finTextSprite('WE ARE VENOM', { ink: '#f4f4f8', bg: '#08080c', font: 'Impact, Georgia, serif', fontPx: 80, sp

## valhalla  (battle.js:28076)
Races: valkraye
DOM captions (8):
- 28102: '🛡 VALHALLA'  [stamp]
- 28103: 'THE CLOUDS PART'  [terminal]
- 28104: 'THE RIDER'  [signal]
- 28105: 'CHOSEN'  [scripture]
- 28106: 'BIFROST'  [terminal]
- 28107: 'NOT THIS ONE'  [glitch]
- 28120: 'NOT CHOSEN.'  [stamp]
- 28121: 'THE HALL: STILL 540 DOORS'  [terminal]
3D text in _sigValhalla3D:
- 42405: _finTextSprite('CHOSEN', { ink: '#ffd070', bg: '#1a1408', font: 'Georgia, serif', fontPx: 90, spriteW: ts * 2.

## observed  (battle.js:28124)
Races: watcher
DOM captions (8):
- 28148: '👁 OBSERVED'  [stamp]
- 28149: 'UNOBSERVED: ALL STATES AT ONCE'  [terminal]
- 28150: '|ψ⟩ = Σ aₙ|n⟩'  [terminal]
- 28151: 'THE WATCHER LOOKS'  [scripture]
- 28152: ['|1⟩', '|2⟩', '|3⟩'][i]  [glitch]
- 28153: 'REALLY LOOKS'  [signal]
- 28166: 'ψ → 0'  [stamp]
- 28167: 'PROBABILITY OF SURVIVAL: 0.000'  [terminal]
3D text in _sigObserved3D:
- 42486: _finTextSprite('ψ → 0', { ink: '#7fe0ff', bg: '#06101a', font: 'Georgia, serif', fontPx: 90, spriteW: ts * 1.8

## driveBy  (battle.js:28170)
Races: delivery boy, florida man, trucker, gangster
DOM captions (6):
- 28194: '🔫 DRIVE-BY'  [stamp]
- 28195: 'WALKING PACE'  [terminal]
- 28196: 'EVERY WINDOW DOWN'  [scripture]
- 28198: 'THE WHOLE CLIP'  [signal]
- 28211: 'EMPTIED.'  [stamp]
- 28212: 'ROUNDS: 14 · WITNESSES: 0'  [terminal]
3D text in _sigDriveBy3D:
- 42553: _finTextSprite('THE WHOLE CLIP', { ink: '#ffffff', bg: '#101014', font: 'Impact, Georgia, serif', fontPx: 72,

## theRuler  (battle.js:28215)
Races: priest:female
DOM captions (7):
- 28241: '📏 RULER'  [stamp]
- 28242: 'SISTER IS DISAPPOINTED'  [document]
- 28243: 'HOLD OUT YOUR HAND'  [scripture]
- 28244: ['ONE', 'TWO', 'THREE'][i]  [terminal]
- 28245: 'AND THE KNUCKLES WERE THE LEAST OF IT'  [signal]
- 28258: 'DETENTION.'  [stamp]
- 28259: 'RULERS: 0.5 + 0.5 · HANDS: 0'  [terminal]
3D text in _sigTheRuler3D:
- 42617: _finTextSprite('HOLD OUT YOUR HAND', { ink: '#1a1418', bg: '#f4ecd8', font: 'Georgia, serif', fontPx: 56, spri
- 42618: _finTextSprite('DETENTION', { ink: '#f4ecd8', bg: '#3a1010', font: 'Impact, Georgia, serif', fontPx: 84, sprit

## bookEm  (battle.js:28263)
Races: referee, police officer, time cop, sheriff*
DOM captions (8):
- 28288: '🚔 BOOK \'EM'  [stamp]
- 28289: 'UNIT 1954 · RESPONDING'  [terminal]
- 28291: 'YOU HAVE THE RIGHT TO REMAIN'  [document]
- 28292: '*click*'  [signal]
- 28293: 'WATCH YOUR HEAD'  [scripture]
- 28307: 'BOOKED.'  [stamp]
- 28308: 'CHARGES: ALL OF THEM · BAIL: DENIED'  [terminal]
- 28309: 'THE PAPERWORK TAKES A BEAT LONGER'  [document]
3D text in _sigBookEm3D:
- 42721: _finTextSprite('YOU HAVE THE RIGHT\nTO REMAIN', { ink: '#ffffff', bg: '#10203a', font: 'Georgia, serif', fontP
- 42722: _finTextSprite('BOOKED', { ink: '#10203a', bg: '#f4f4f8', font: 'Impact, Georgia, serif', fontPx: 92, spriteW:
- 42723: _finTextSprite('CITATION\n№ 1954', { ink: '#2a2a30', bg: '#fff8d8', font: 'Georgia, serif', fontPx: 56, sprite
- 42727: _finTextSprite('1', { ink: '#101014', fontPx: 160, spriteW: ts * 0.2, opacity: 1 }); one.position.set(0, ts *

## theBloom  (battle.js:28312)
Races: flower girl, jellyfish ufo, jellyfish, deep sea fish*
DOM captions (9):
- 28336: '🪼 THE BLOOM'  [stamp]
- 28337: 'WATER LEVEL: RISING'  [terminal]
- 28338: 'ONE OF US'  [scripture]
- 28339: 'TWELVE OF US'  [scripture]
- 28340: 'A HUNDRED OF US'  [scripture]
- 28341: 'A THOUSAND OF US'  [signal]
- 28354: 'STUNG.'  [stamp]
- 28355: 'BRAIN: NONE · HEART: NONE · REMORSE: NONE'  [terminal]
- 28356: 'A PRINT ON THE TILE'  [document]
3D text in _sigTheBloom3D:
- 42854: _finTextSprite('ONE OF US', { ink: '#9ff4ff', bg: '#082238', font: 'Georgia, serif', fontPx: 64, spriteW: ts *
- 42889: _finTextTex(counts[cn][1], { ink: '#9ff4ff', bg: '#082238', font: 'Georgia, serif', fontPx: 64 }); counter.mat

## ascensionDay  (battle.js:28359)
Races: sophia, cult leader
DOM captions (7):
- 28385: '🕯 ASCENSION DAY'  [stamp]
- 28387: 'THE FAMILY IS WAITING'  [scripture]
- 28389: 'THE CUP IS PASSED'  [document]
- 28391: 'DRINK'  [signal]
- 28404: 'ASCENDED.'  [stamp]
- 28405: 'ROBES: ONE MORE · MEMBERS: 42'  [terminal]
- 28406: 'WELCOME TO THE FAMILY'  [scripture]
3D text in _sigAscensionDay3D:
- 42972: _finTextSprite('THE FAMILY IS WAITING', { ink: '#ffe6a0', bg: '#1a0c16', font: 'Georgia, serif', fontPx: 52, s
- 42973: _finTextSprite('ONE MORE ROBE', { ink: '#1a0c16', bg: '#ffe6a0', font: 'Georgia, serif', fontPx: 64, spriteW:

## farewellTour  (battle.js:28414)
Races: influencer, music producer, vtuber, actor, popstar, ringmaster*
DOM captions (7):
- 28440: '🎤 FAREWELL TOUR'  [stamp]
- 28442: 'ONE NIGHT ONLY'  [signal]
- 28444: 'THE LAST SONG'  [scripture]
- 28446: '…AND THIS ONE GOES OUT TO YOU'  [document]
- 28459: 'ENCORE? NO.'  [stamp]
- 28460: 'ATTENDANCE: 80,000 · SURVIVORS: 79,999'  [terminal]
- 28461: 'SOLD OUT'  [scripture]
3D text in _sigFarewellTour3D:
- 43099: _finTextSprite('FAREWELL TOUR', { ink: '#ffffff', bg: '#ff4fa3', font: 'Georgia, serif', fontPx: 60, spriteW:
- 43102: _finTextTex('♪', { ink: '#ffe6f4', fontPx: 160 });
- 43104: _finTextSprite('SOLD OUT', { ink: '#ff4fa3', bg: '#111118', font: 'Georgia, serif', fontPx: 72, spriteW: ts *
- 43105: _finTextSprite('ONE NIGHT ONLY', { ink: '#ffffff', bg: '#111118', font: 'Georgia, serif', fontPx: 56, spriteW:

