# docs/areas/pvp/ : the PvP maps, one file a map

`<name>.js` = one 5v5 map cut from a story room. Build it with `node bake-pvp-map.js docs/areas/pvp/<name>.js`; it writes the room
`pvp_<name>` into data.js and refuses a board that is not fair. Read docs/notes/maps-terrain-battle.md "THE PVP MAPS' OWN ROOMS" first.

A small working file (Western Town's street as an edge board):

```js
module.exports = {
    id: 'pvp_example', from: 'site_prebuilt_area51_ow_town', x: 1.75, z: 5.25,   // from `node bake-pvp-map.js --find <room>`
    S: 13, layout: 'edge', label: 'Example', half: 's',                           // the south half is kept, the north half is its half turn
    // site: 'prebuilt_technoticlan',                                            // set it when the map REMAKES a site; leave it out for a new map
    edit(room, K) {
        const zones = []; for (let x = 5; x < 8; x++) for (const y of [5, 6, 7, 11, 12]) zones.push([x, y]);
        K.clear(zones);                 // nothing may stand in the middle or in a team's zone (the twin squares are cleared too)
        K.raise(3, 8, 1, 2, 1);         // two squares one level up, and their half turn
        K.propAt('hay_bale', 9, 9);     // a prop on a square, and its half turn
    }
};
```
