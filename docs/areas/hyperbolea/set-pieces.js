/* HYPERBOLEA, THE SET PIECES (2026-11-30): the eight Meshy pieces the thread "Make Hyperbolea's set pieces" makes, name -> catalogue key.
   All eight are live since PR #2819 (11-30). A piece with `null` is not made yet: the district files already call `ctx.piece(name, …)` where it stands, and bake-hyperbolea.js places
   nothing for it (it prints WAITING) until its key is written here and its row is in data.js HQ_CATALOGUE. Then: `node bake-hyperbolea.js`. */
'use strict';
module.exports = {
    giant_skull: 'hb_giant_skull',      // the giant's skull with a doorway (the Skull Temple's front, plot 4,0)
    giant_rib: 'hb_giant_rib',        // one rib (the Bone Gate's arch, the Fallen Giant's cage)
    bronze_hand: 'hb_bronze_hand',      // the bronze hand idol (the Giant's Hand, plot 4,1)
    skull_cliff: 'hb_skull_cliff',      // the skull cut in the crag's face (the Skull Crag)
    hide_tent: 'hb_hide_tent',        // a hide tent (the Hide Camp)
    hanging_cage: 'hb_hanging_cage',     // a hanging cage (the Crag's Foot)
    serpent_arch: 'hb_serpent_arch',     // the serpent arch (the Serpent Temple's door)
    trophy_rack: 'hb_trophy_rack',      // a trophy rack (the camp, the Pit)
};
