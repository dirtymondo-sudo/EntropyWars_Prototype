#!/usr/bin/env node
/* bake-quests.js (2026-12-02, THE QUEST STATES; mondo: "make it easy to add future quests too").
   node bake-quests.js <Entropy Wars story plan export .json> [--dry-run] [--only q_a,q_b]

   Reads the Story planner's export (Relationship Web > Story planner > Export) and writes every quest that has a GAME ID and at
   least one step into data.js STORY_QUESTS_PLANNED (between the BAKE-QUESTS lines; the block is rewritten whole each run, so a
   quest taken out of the plan leaves the game). A hand-written STORY_QUESTS row with the same id wins and is skipped here
   (it keeps its scenes, fights and holds). Each step's "Done when", optional and turn-in, the quest's order and its
   mentioned / accepted / botched / unbotched triggers come over as the planner holds them; data.js "THE QUEST STATES" has the
   rules. Every id a trigger names is checked against the game (rooms, tapes, quest fights, cast, quests) and printed when it is
   not found; nothing is guessed. Ends with `node --check data.js`. */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { loadGameData } = require('./load-data.js');

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
const dry = args.includes('--dry-run');
const onlyArg = args.find(a => a.startsWith('--only'));
const only = onlyArg ? (onlyArg.split('=')[1] || args[args.indexOf(onlyArg) + 1] || '').split(',').filter(Boolean) : null;
if (!file) { console.error('usage: node bake-quests.js <story plan export .json> [--dry-run] [--only q_a,q_b]'); process.exit(2); }

const X = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!X || X.kind !== 'entropy-wars-story-plan' || !Array.isArray(X.chapters)) { console.error('not a Story planner export (kind entropy-wars-story-plan)'); process.exit(2); }

const G = loadGameData();
const W = G.window || G;
const hand = new Set((W.STORY_QUESTS || []).filter(q => !(W.STORY_QUESTS_PLANNED || []).includes(q)).map(q => q.id));
const rooms = new Set(Object.keys((W.DOOR_HQ && W.DOOR_HQ.rooms) || {}));
const lessons = new Set((W.TUTORIAL_LESSONS || []).map(l => l.id));
const fights = new Set(Object.keys(W.QUEST_FIGHTS || {}));
const cast = new Set(Object.keys(W.DOOR_CAST || {}));
const STATES = ['unknown', 'mentioned', 'accepted', 'achieved', 'completed', 'botched'];

const planQuests = [];
X.chapters.forEach(c => (c.quests || []).forEach(q => planQuests.push({ c, q })));
const gameIds = new Set(planQuests.map(({ q }) => q.game && q.game.id).filter(Boolean).concat([...hand]));

const warn = [], rows = [], skipped = [];
const castId = (id) => { const s = String(id || '').replace(/^s:/, ''); return s; };
function checkTrig(t, where) {
    if (!t || !t.on) return null;
    const o = Object.assign({}, t);
    if (t.on === 'room' && !rooms.has(t.room)) warn.push(where + ': room "' + t.room + '" is not a DOOR HQ room (fine only if a zone files that room id)');
    if (t.on === 'lesson' && !lessons.has(t.lesson)) warn.push(where + ': tape "' + t.lesson + '" is not in TUTORIAL_LESSONS');
    if (t.on === 'fight' && !fights.has(t.fight)) warn.push(where + ': fight "' + t.fight + '" is not in QUEST_FIGHTS (add its row, or it never starts)');
    if (t.on === 'talk') { o.who = castId(t.who); if (!cast.has(o.who)) warn.push(where + ': "' + o.who + '" is not in DOOR_CAST (talk is filed at a cast member\'s post)'); }
    if (t.on === 'flag' && !t.flag) warn.push(where + ': a story flag with no name');
    if (t.on === 'quest') { if (!gameIds.has(t.quest)) warn.push(where + ': quest "' + t.quest + '" is in neither the game nor the plan'); if (STATES.indexOf(t.state) < 0) warn.push(where + ': "' + t.state + '" is not a quest state'); }
    ['room', 'lesson', 'fight', 'who', 'flag', 'quest'].forEach(k => { if (o[k] === '') delete o[k]; });
    return o;
}

planQuests.forEach(({ c, q }) => {
    const g = q.game || {}, id = String(g.id || '').trim();
    if (!id) return;
    if (only && only.indexOf(id) < 0) return;
    if (hand.has(id)) { skipped.push(id + ' (hand-written in data.js STORY_QUESTS)'); return; }
    const stages = (q.stages || []).filter(s => s && String(s.objective || '').trim());
    if (!stages.length) { skipped.push(id + ' (no steps)'); return; }
    const row = { id, v: 1, title: String(q.title || id).toUpperCase(), summary: q.summary || '', kind: q.kind || 'main', chapter: c.no || null };
    if (q.givenBy && q.givenBy.id) { const gv = castId(q.givenBy.id); if (cast.has(gv)) row.giver = gv; }
    if (g.order === 'any') row.order = 'any';
    ['mention', 'accept', 'botch', 'unbotch'].forEach(k => { const t = checkTrig(g[k], id + ' ' + k); if (t) row[k] = t; });
    if (!row.accept) warn.push(id + ': no "Accepted when": only a script call (quest:' + id + ':accepted) starts it');
    row.stages = stages.map((s, i) => {
        const st = { id: s.id || ('s' + (i + 1)), objective: s.objective };
        const d = checkTrig(s.done, id + ' step ' + (i + 1)); if (d) st.done = d; else warn.push(id + ' step ' + (i + 1) + ': no "Done when": only a script call (quest:' + id + ':achieved:' + st.id + ') ticks it');
        if (s.optional) st.optional = true;
        if (s.turnIn) st.turnIn = true;
        return st;
    });
    const ti = row.stages.filter(s => s.turnIn);
    if (ti.length > 1) warn.push(id + ': more than one turn-in step (the first one done completes the quest)');
    if (row.stages.every(s => s.optional || s.turnIn)) warn.push(id + ': every step is optional or a turn-in: it is achieved as soon as it is accepted');
    if (q.reward) row.rewardText = q.reward;   // the planner's words; a unit reward (`reward: { unit }`) is a hand-written row's
    rows.push(row);
});

const block = '// BAKE-QUESTS:BEGIN\n/* baked ' + new Date().toISOString() + ' from ' + path.basename(file) + ' by bake-quests.js: ' + rows.length + ' quest(s). Do not edit by hand. */\nconst STORY_QUESTS_PLANNED = ' + JSON.stringify(rows, null, 4) + ';\n// BAKE-QUESTS:END';
console.log('quests baked: ' + (rows.map(r => r.id + ' (' + r.stages.length + ' steps)').join(', ') || 'none'));
if (skipped.length) console.log('skipped: ' + skipped.join('; '));
warn.forEach(w => console.log('CHECK  ' + w));
if (dry) { console.log('--dry-run: data.js not written'); process.exit(0); }
const DATA = path.join(__dirname, 'data.js');
const src = fs.readFileSync(DATA, 'utf8');
const a = src.indexOf('// BAKE-QUESTS:BEGIN'), b = src.indexOf('// BAKE-QUESTS:END');
if (a < 0 || b < a) { console.error('data.js has no BAKE-QUESTS block'); process.exit(1); }
const out = src.slice(0, a) + block + src.slice(b + '// BAKE-QUESTS:END'.length);
fs.writeFileSync(DATA, out);
execFileSync(process.execPath, ['--check', DATA], { stdio: 'inherit' });
console.log('data.js written (node --check passed). Bump the ?v= token in index.html and deliver (CLAUDE.md RULE #1).');
