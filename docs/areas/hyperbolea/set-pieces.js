/* HYPERBOLEA, THE SET PIECES (2026-11-30): the eight Meshy pieces the thread "Make Hyperbolea's set pieces" makes, name -> catalogue key.
   A piece with `null` is not made yet: the district files already call `ctx.piece(name, …)` where it stands, and bake-hyperbolea.js places
   nothing for it (it prints WAITING) until its key is written here and its row is in data.js HQ_CATALOGUE. Then: `node bake-hyperbolea.js`. */
'use strict';
module.exports = {
    giant_skull: null,      // the giant's skull with a doorway (the Skull Temple's front, plot 4,0)
    giant_rib: null,        // one rib (the Bone Gate's arch, the Fallen Giant's cage)
    bronze_hand: null,      // the bronze hand idol (the Giant's Hand, plot 4,1)
    skull_cliff: null,      // the skull cut in the crag's face (the Skull Crag)
    hide_tent: null,        // a hide tent (the Hide Camp)
    hanging_cage: null,     // a hanging cage (the Crag's Foot)
    serpent_arch: null,     // the serpent arch (the Serpent Temple's door)
    trophy_rack: null,      // a trophy rack (the camp, the Pit)
};
