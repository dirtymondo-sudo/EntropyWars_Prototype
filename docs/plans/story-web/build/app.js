(function () {
'use strict';
const D = EW_DATA, RACE = {}, CAST = {}, ENT = {}, ENTS = [];
/* roster entries: one per race variant (id r:<race> or r:<race>:<gender>) and one per story character (id s:<id>) */
const raceId = (k, g) => { const r = RACE[k]; return r && r.v.length > 1 ? 'r:' + k + ':' + (r.v.some(v => v.g === g) ? g : r.dg) : 'r:' + k; };
D.races.forEach(r => { RACE[r.k] = r; const d = r.v.find(v => v.g === r.dg) || r.v[0]; r.img = d.img; r.v.forEach(v => { const e = { id: raceId(r.k, v.g), kind: 'race', r, v, n: v.n, t: r.t, img: v.img, ip: v.ip }; ENT[e.id] = e; ENTS.push(e); }); });
(D.cast || []).forEach(c => { CAST[c.id] = c; const e = { id: 's:' + c.id, kind: 'cast', c, n: c.n, t: c.t, img: c.img }; ENT[e.id] = e; ENTS.push(e); });
const GRP_NAME = { cast: 'Story cast', tape: 'Orientation tape squad', boss: 'Bosses' }, GRP_BADGE = { cast: 'STORY', tape: 'TAPE', boss: 'BOSS' };
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KEY = 'ew-relationship-web-v1';
const R_NODE = 36;

const FACTIONS = [['human', 'Human'], ['divine', 'Divine'], ['unholy', 'Unholy'], ['anomaly', 'Anomaly'], ['tech', 'Tech'], ['alien', 'Alien']];
const FNAME = Object.fromEntries(FACTIONS);
/* fx = what the tie means when the TARGET is attacked (the encounter tie-in):
   defend: actor steps in for target · defendRev: target steps in for actor · maybe / maybeRev: might step in
   attack: actor joins in against target · avoid: actor stays out */
const TYPES = [
  { id: 'defends', n: 'defends', one: '{a} defends {b}', both: '{a} and {b} defend each other', fx: 'defend', dir: 'ab' },
  { id: 'allied', n: 'allied', one: '{a} is allied to {b}', both: '{a} and {b} are allies', fx: 'defend', sym: 1, dir: 'both' },
  { id: 'family', n: 'family', one: '{a} is family to {b}', both: '{a} and {b} are family', fx: 'defend', sym: 1, dir: 'both' },
  { id: 'loves', n: 'loves', one: '{a} loves {b}', both: '{a} and {b} love each other', fx: 'defend', dir: 'ab' },
  { id: 'serves', n: 'serves', one: '{a} serves {b}', both: '{a} and {b} serve each other', fx: 'defend', dash: '11 5', dir: 'ab' },
  { id: 'worships', n: 'worships', one: '{a} worships {b}', both: '{a} and {b} worship each other', fx: 'defend', dash: '11 5', dir: 'ab' },
  { id: 'employs', n: 'employs', one: '{a} employs {b}', both: '{a} and {b} employ each other', fx: 'defendRev', dash: '11 5', dir: 'ab' },
  { id: 'created', n: 'created', one: '{a} created {b}', both: '{a} and {b} made each other', fx: 'maybeRev', dash: '11 5', dir: 'ab' },
  { id: 'owes', n: 'owes', one: '{a} owes {b}', both: '{a} and {b} owe each other', fx: 'maybe', dash: '11 4 2 4', dir: 'ab' },
  { id: 'rivals', n: 'rivals', one: '{a} is a rival of {b}', both: '{a} and {b} are rivals', fx: 'attack', sym: 1, dash: '5 5', dir: 'both' },
  { id: 'hunts', n: 'hunts', one: '{a} hunts {b}', both: '{a} and {b} hunt each other', fx: 'attack', dash: '5 5', dir: 'ab' },
  { id: 'hates', n: 'hates', one: '{a} hates {b}', both: '{a} and {b} hate each other', fx: 'attack', dash: '5 5', dir: 'ab' },
  { id: 'fears', n: 'fears', one: '{a} fears {b}', both: '{a} and {b} fear each other', fx: 'avoid', dash: '1.5 5', dir: 'ab' },
  { id: 'other', n: 'knows', one: '{a} is tied to {b}', both: '{a} and {b} are tied', fx: null, sym: 1, dir: 'both' },
];
const TYPE = Object.fromEntries(TYPES.map(t => [t.id, t]));
/* a group node (Circus, DOOR, a faction): a unit tied to it is in that group; no tie needed between members */
TYPE.member = { id: 'member', n: 'in', one: '{a} is in {b}', both: '{a} and {b} share a group', fx: null, dir: 'ab' };
/* THE FLOW BOARDS (2026-11-28): one event, then the next */
const FROLE = { enemy: ['Enemy', '#c6352b'], boss: ['Boss', '#84201c'], ally: ['Ally', '#24854f'], joins: ['Joins', '#3274c4'], dies: ['Dies', '#1b2320'], betrays: ['Betrays', '#7d4fc4'] };   // what a unit is in one event (on its member tie)
TYPE.next = { id: 'next', n: 'then', one: '{a}, then {b}', both: '{a} and {b}, one after the other', fx: null, dir: 'ab' };
const GCOL = ['#c6352b', '#d06a12', '#c79a12', '#46962f', '#0e9393', '#3274c4', '#7d4fc4', '#a02d63', '#2d8a5f', '#d4589a', '#8a5a2b', '#5b6670'];
/* two kinds of group: a PLACE (where they are) and a FACTION (who they side with). The board is laid out by one kind at a time
   (B.org); that kind gets the shaded areas and drags its members, the other shows as dots under each unit. Each kind keeps its
   own layout (B.lay), so switching back finds the arrangement as it was left. */
const gkOf = n => n && (n.gk === 'faction' || n.gk === 'event') ? n.gk : 'place';
const orgK = () => B.org === 'faction' ? 'faction' : 'place';
const isOrgGrp = n => isGrp(n) && gkOf(n) === orgK();
/* THE OTHER KIND IS NOT ON THE BOARD (2026-11-21, mondo: "whenever I switch to factions, it makes a huge long row at the top of all the
   places ... I have to scroll over all the way"): the groups of the kind the board is not organised by are not drawn, fitted or picked
   on the board (units still wear them as dots; their panels still reach them). Views place what they show themselves. */
const offK = n => !VIEW && !B.flow && isGrp(n) && gkOf(n) !== orgK();
/* a unit's home group of one kind: the first of that kind it joined. Its shaded area holds only its home members; a member
   whose home is elsewhere keeps a dashed line to it instead, so areas never stretch over each other */
function homeMap(kind) { const h = {}; Object.values(B.links).forEach(l => { if (l.type !== 'member' || l.secret || h[l.a]) return; const g = B.nodes[l.b]; if (isGrp(g) && gkOf(g) === kind && !isGrp(B.nodes[l.a])) h[l.a] = l.b; }); return h; }
const isGrp = n => !!n && n.kind === 'custom' && n.shape === 'group';
/* PLACES INSIDE PLACES (2026-11-18): a group can sit inside another group of its kind (`parent`): Disaster City holds Hero Plaza,
   Hero Plaza holds the Superhero Tower. The parent's area takes in its children's, and dragging it moves them too. */
const parentOf = n => { const p = n && n.parent && B.nodes[n.parent]; return isGrp(p) && gkOf(p) === gkOf(n) && p.id !== n.id ? p : null; };
const kidsOf = id => Object.values(B.nodes).filter(n => isGrp(n) && n.parent === id && parentOf(n));
const pathOf = g => { const out = [], seen = new Set(); let q = g; while (q && !seen.has(q.id)) { seen.add(q.id); out.unshift(q.name); q = parentOf(q); } return out.join(' \u203a '); };
function descOf(id) { const out = [], seen = new Set([id]), q = [id]; while (q.length) kidsOf(q.shift()).forEach(k => { if (!seen.has(k.id)) { seen.add(k.id); out.push(k); q.push(k.id); } }); return out; }
/* ONE UNIT, AN ICON IN EVERY PLACE (2026-11-18): a unit in more groups of the board's kind than its home one gets a copy of its
   icon in each of the others (where it spawns, too). A copy is the same unit: its spot is kept on the member tie (cx, cy). */
function copyList() {
  const k = orgK(), HM = homeMap(k), out = [], seen = {};
  Object.values(B.links).forEach(l => { if (l.type !== 'member' || l.secret) return; const g = B.nodes[l.b], u = B.nodes[l.a]; if (!isGrp(g) || gkOf(g) !== k || !u || isGrp(u) || u.kind === 'note' || !HM[l.a] || HM[l.a] === l.b) return;
    const i = seen[l.b] = (seen[l.b] || 0) + 1, a = i * 2.39996, r = 70 * Math.sqrt(i + 1.2);
    out.push({ l, u, g, x: Number.isFinite(l.cx) ? l.cx : Math.round(g.x + Math.cos(a) * r), y: Number.isFinite(l.cy) ? l.cy : Math.round(g.y + Math.sin(a) * r) }); });
  return out;
}
const gcol = n => (n && /^#[0-9a-f]{6}$/i.test(n.hex || '') ? n.hex : GCOL[(n && n.col) || 0] || GCOL[0]);
/* the units in a group node, or the groups a unit is in */
const membersOf = (id, board) => Object.values((board || B).links).filter(l => l.type === 'member' && l.b === id).map(l => l.a);
const groupsOf = (id, board) => Object.values((board || B).links).filter(l => l.type === 'member' && l.a === id).map(l => l.b);
const FX_NOTE = { defend: 'the actor steps in when the target is attacked', defendRev: 'the target steps in when the actor is attacked', maybe: 'the actor might step in for the target', maybeRev: 'the target might step in for the actor', attack: 'the actor joins in against the target', avoid: 'the actor stays out of it' };
const TEMPER_TEXT = { flee: 'runs', talk: 'talks', fight: 'fights' };
const STARTS_TEXT = { mug: 'walks up and mugs (pay or fight)', ground: 'gives one warning on its own ground, then fights', sight: 'attacks on sight', defend: 'starts a fight when it sees someone it defends get struck' };

/* ───────── state ───────── */
let S = null, B = null, sel = null, linkMode = false, groupMode = false, multi = new Set(), pendingSrc = null, editing = null;
let hist = [], hi = -1, G = {}, elById = new Map(), fresh = false, CP = [];
const stage = $('stage'), world = $('world'), edgesEl = $('edges'), tagsEl = $('tags'), nodesEl = $('nodes');

function seed() {
  const N = (k, x, y) => ({ id: 'r:' + k, kind: 'race', race: k, x, y, note: '' });
  const nodes = {};
  [N('police officer', -300, -130), N('chef', -30, -130), N('gangster', 240, -130), N('superhero', -300, 120), N('sidekick', -30, 120), N('bigfoot', 240, 120), N('yeti', 500, 120)]
    .filter(n => RACE[n.race]).forEach(n => { nodes[n.id] = n; });
  nodes.n_sample = { id: 'n_sample', kind: 'note', x: 380, y: -330, color: 'y', text: 'Story idea cards go anywhere on the board.\n\nWhat if the Chef is feeding both of them?' };
  const links = {};
  const Lk = (id, a, b, type, dir, label) => { if (nodes['r:' + a] && nodes['r:' + b]) links[id] = { id, a: 'r:' + a, b: 'r:' + b, type, dir, label, s: 2 }; };
  Lk('l_s1', 'police officer', 'chef', 'defends', 'ab', 'Sample, from the game rules: Guards defend Civilians');
  Lk('l_s2', 'gangster', 'chef', 'hunts', 'ab', 'Sample, made up: the protection money is late');
  Lk('l_s3', 'superhero', 'sidekick', 'allied', 'both', 'Sample, from the game rules: the heroes group');
  Lk('l_s4', 'bigfoot', 'yeti', 'rivals', 'both', 'Sample, made up: tired of being mistaken for each other');
  return {
    v: 1, active: 'example', order: ['example', 'main'], deleted: {}, ui: { group: 'faction', lastType: 'defends', legend: false },
    boards: {
      example: { id: 'example', name: 'Sample board', t: 0, sample: true, nodes, links, view: null },
      main: { id: 'main', name: 'Main board', t: 0, nodes: {}, links: {}, view: null },
    },
  };
}
function num(v, d) { v = +v; return Number.isFinite(v) ? v : d; }
function sanitizeBoard(b) {
  const o = { id: String(b.id || uid('b')).replace(/[^A-Za-z0-9_\-]/g, '_'), name: String(b.name || 'Board').slice(0, 80), t: num(b.t, 0), nodes: {}, links: {}, view: null };
  if (b.sample) o.sample = true;
  if (b.view && Number.isFinite(+b.view.k)) o.view = { x: num(b.view.x, 0), y: num(b.view.y, 0), k: clamp(num(b.view.k, 1), .02, 2.5) };
  const remap = {};
  Object.values(b.nodes || {}).forEach(n => {
    if (!n || !n.id) return;
    const m = { id: String(n.id), kind: n.kind, x: num(n.x, 0), y: num(n.y, 0) };
    if (n.kind === 'cast' && !CAST[n.cast]) { n = Object.assign({}, n, { kind: 'custom', name: n.name || n.cast }); m.kind = 'custom'; }
    if (n.kind === 'note') { m.text = String(n.text || ''); m.color = /^[ybgp]$/.test(n.color) ? n.color : 'y'; }
    else {
      m.note = String(n.note || '');
      if (n.kind === 'race' && RACE[n.race]) {
        /* a board saved before variants existed holds plain race keys: they resolve to the variant whose face they wore */
        m.race = n.race; if (RACE[n.race].v.length > 1) m.g = RACE[n.race].v.some(v => v.g === n.g) ? n.g : RACE[n.race].dg;
        m.id = raceId(m.race, m.g); if (m.id !== String(n.id)) remap[String(n.id)] = m.id; if (o.nodes[m.id] && m.id !== String(n.id)) return;
      }
      else if (n.kind === 'cast') { m.cast = n.cast; m.id = 's:' + n.cast; if (m.id !== String(n.id)) remap[String(n.id)] = m.id; }
      else { m.kind = 'custom'; m.name = String(n.name || n.race || 'Unnamed').slice(0, 60); m.sub = String(n.sub || '').slice(0, 60); m.faction = FNAME[n.faction] ? n.faction : ''; m.shape = /^(character|org|boss|place|group)$/.test(n.shape) ? n.shape : 'character'; if (m.shape === 'group') { m.col = clamp(Math.round(num(n.col, 0)), 0, GCOL.length - 1); m.gk = n.gk === 'faction' || n.gk === 'event' ? n.gk : 'place'; if (n.parent) m.parent = String(n.parent); if (/^#[0-9a-f]{6}$/i.test(n.hex || '')) m.hex = n.hex; if (n.src) m.src = String(n.src).slice(0, 100); if (n.fold) m.fold = 1; if (n.side) m.side = 1; if (n.fb && m.gk === 'event') m.fb = 1; if (n.kdir === 'across' && m.gk === 'event') m.kdir = 'across'; if (m.gk === 'event' && n.fx !== null && n.fy !== null && Number.isFinite(+n.fx) && Number.isFinite(+n.fy)) { m.fx = Math.round(+n.fx); m.fy = Math.round(+n.fy); } } if (RACE[n.race] && n.kind !== 'race') m.race = n.race; }
      if ((m.kind === 'race' || m.kind === 'cast') && n.nick && String(n.nick).trim()) m.nick = String(n.nick).trim().slice(0, 60);
    }
    o.nodes[m.id] = m;
  });
  Object.values(o.nodes).forEach(m => { if (m.parent) { m.parent = remap[m.parent] || m.parent; if (!o.nodes[m.parent] || m.parent === m.id) delete m.parent; } });
  o.org = b.org === 'faction' ? 'faction' : 'place';
  if (b.flow) o.flow = 1; if (b.free) o.free = 1; if (b.flowDir === 'across') o.flowDir = 'across'; if (b.plan) o.plan = num(b.plan, 0);
  if (Number.isFinite(+b.mapK) && +b.mapK > 0 && b.mapK !== null) o.mapK = +b.mapK; if (b.mapHide) o.mapHide = true; if (b.pfix) o.pfix = num(b.pfix, 0);
  if (b.lay && typeof b.lay === 'object') { o.lay = {}; ['place', 'faction'].forEach(k => { const L = b.lay[k]; if (!L || typeof L !== 'object') return; o.lay[k] = {}; Object.keys(L).forEach(id => { const q = L[id], nid = remap[id] || id; if (Array.isArray(q) && o.nodes[nid]) o.lay[k][nid] = [num(q[0], 0), num(q[1], 0)]; }); }); }
  Object.values(b.links || {}).forEach(l => {
    if (l && (remap[l.a] || remap[l.b])) l = Object.assign({}, l, { a: remap[l.a] || l.a, b: remap[l.b] || l.b });
    if (!l || !l.id || !o.nodes[l.a] || !o.nodes[l.b] || l.a === l.b || o.nodes[l.a].kind === 'note' || o.nodes[l.b].kind === 'note') return;
    o.links[l.id] = { id: String(l.id), a: l.a, b: l.b, type: TYPE[l.type] ? l.type : 'other', dir: /^(ab|ba|both)$/.test(l.dir) ? l.dir : 'ab', label: String(l.label || '').slice(0, 300), s: clamp(Math.round(num(l.s, 2)), 1, 3), ...(l.secret ? { secret: true } : {}), ...(l.type === 'member' && FROLE[l.role] ? { role: l.role } : {}), ...(l.auto ? { auto: 1 } : {}), ...(l.type === 'next' && l.choice ? { choice: true, col: clamp(Math.round(num(l.col, 0)), 0, GCOL.length - 1) } : {}), ...(l.from ? { from: String(l.from).slice(0, 40) } : {}), ...(l.until ? { until: String(l.until).slice(0, 40) } : {}), ...(l.type === 'member' && Number.isFinite(+l.cx) && Number.isFinite(+l.cy) && l.cx !== null && l.cy !== null ? { cx: Math.round(+l.cx), cy: Math.round(+l.cy) } : {}) };
  });
  if (b.gweb && typeof b.gweb === 'object') { o.gweb = {}; ['place', 'faction'].forEach(k => { const L = b.gweb[k]; if (!L || typeof L !== 'object') return; o.gweb[k] = {}; Object.keys(L).forEach(id => { const q = L[id], nid = remap[id] || id; if (Array.isArray(q) && o.nodes[nid]) o.gweb[k][nid] = [num(q[0], 0), num(q[1], 0)]; }); }); }
  if (b.events && typeof b.events === 'object') { o.events = {}; Object.values(b.events).forEach(ev => { if (!ev || !ev.id) return; const id = String(ev.id).replace(/[^A-Za-z0-9_\-]/g, '_');
    o.events[id] = { id, title: String(ev.title || '').slice(0, 120), when: String(ev.when || '').slice(0, 60), t: num(ev.t, 0), text: String(ev.text || '').slice(0, 4000), refs: [...new Set((Array.isArray(ev.refs) ? ev.refs : []).map(r => remap[r] || String(r)).filter(r => o.nodes[r] && o.nodes[r].kind !== 'note'))], col: clamp(Math.round(num(ev.col, 0)), 0, GCOL.length - 1), ...(ev.ch ? { ch: String(ev.ch).slice(0, 40) } : {}) }; }); }
  try { repairPlaces(o); } catch (e) {}
  try { renamePlaces(o); } catch (e) {}
  return o;
}
function sanitizeState(x) {
  const o = { v: 1, active: '', order: [], deleted: {}, ui: Object.assign({ group: 'faction', lastType: 'defends', legend: false }, x.ui || {}), boards: {} };
  Object.values(x.boards || {}).forEach(b => { if (b && typeof b === 'object') { const c = sanitizeBoard(b); o.boards[c.id] = c; } });
  (x.order || []).forEach(id => { if (o.boards[id] && !o.order.includes(id)) o.order.push(id); });
  Object.keys(o.boards).forEach(id => { if (!o.order.includes(id)) o.order.push(id); });
  Object.entries(x.deleted || {}).forEach(([k, v]) => { if (!o.boards[k]) o.deleted[k] = num(v, 0); });
  if (!o.order.length) { const m = { id: 'main', name: 'Main board', t: 0, nodes: {}, links: {}, view: null }; o.boards.main = m; o.order.push('main'); }
  o.active = o.boards[x.active] ? x.active : o.order[0];
  o.story = x.story ? sanitizePlan(x.story) : null;   // THE STORY PLANNER's plan (one for every board)
  o.cast = x.cast ? sanitizeCast(x.cast) : null;   // THE CHARACTER SHEETS (2026-11-25, one set for every board)
  return o;
}
function loadLocal() {
  try { const raw = localStorage.getItem(KEY); if (raw) return sanitizeState(JSON.parse(raw)); } catch (e) {}
  fresh = true; return sanitizeState(seed());
}
let localTimer = 0, localOk = true;
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); localOk = true; } catch (e) { localOk = false; } setSave(); }
function saveLocalSoon() { clearTimeout(localTimer); localTimer = setTimeout(saveLocal, 350); }

/* ───────── cloud (the artifact's db capability, when the page has it) ───────── */
const cloud = { db: null, state: 'off', dirty: new Set(), dels: new Set(), idx: false, story: false, cast: false, busy: false, timer: 0 };
function setSave() {
  const el = $('saveState'); let cls = 'local', txt = 'Saved on this device', tip = 'Boards are kept in this browser. Use Export, then Save a backup, to keep a copy elsewhere.';
  const pend = cloud.dirty.size || cloud.dels.size || cloud.idx || cloud.story || cloud.cast;
  if (cloud.state === 'loading') { cls = 'busy'; txt = 'Loading saved boards'; tip = ''; }
  else if (cloud.state === 'ok') { if (cloud.busy || pend) { cls = 'busy'; txt = 'Saving'; } else { cls = ''; txt = 'Saved'; } tip = cloud.db && cloud.db.server ? 'Saved on the game server: every computer that opens it from the game sees it.' : 'Saved with this page, and in this browser.'; }
  else if (cloud.state === 'ro') { txt = 'View only: changes stay on this device'; tip = 'You can change this board here, but only the owner can save it to the page.'; }
  else if (cloud.state === 'err') { cls = 'err'; txt = 'Not saved online: kept on this device'; tip = 'Saving to the page failed. Your work is in this browser. Save a backup from Export to be safe.'; }
  if (!localOk && cloud.state !== 'ok') { cls = 'err'; txt = 'Could not save: export a backup'; }
  el.className = cls; el.lastElementChild.textContent = txt; el.title = tip;
}
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
/* THE GAME'S SERVER (2026-11-18): opened from the game (Settings > Developer > Relationship Web, /dev/relationship-web), the
   boards save on the game server (server.js /api/story-web), so every computer that opens it there sees the same boards. */
/* THE PASSWORD (2026-11-18): the server asks for one; the first open picks it, each computer types it once (kept here) */
const webKey = { get: () => { try { return localStorage.getItem('ewWebKey') || ''; } catch (e) { return ''; } },
  set: k => { try { if (k) localStorage.setItem('ewWebKey', k); else localStorage.removeItem('ewWebKey'); } catch (e) {} } };
async function askWebKey(setup) {
  const k = window.prompt(setup
    ? 'Pick a password for your Relationship Web (6+ characters). Each computer asks for it once.'
    : 'Relationship Web password:');
  if (!k) return false;
  if (setup) {
    const r = await fetch('/api/story-web/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k }) });
    if (!r.ok && r.status !== 409) { let m = ''; try { m = (await r.json()).error || ''; } catch (e) {} window.alert(m || 'Could not set the password.'); return false; }
  }
  webKey.set(k); return true;
}
function serverDb() {
  const post = (p, data) => fetch('/api/story-web/doc', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-web-key': webKey.get() }, body: JSON.stringify({ path: p, data }) })
    .then(r => { if (!r.ok) { if (r.status === 401) webKey.set(''); const e = new Error('save ' + r.status); if (r.status === 400) e.code = 'invalid_argument'; throw e; } });
  return { server: true, doc: p => ({ set: d => post(p, d), delete: () => post(p, null) }) };
}
async function serverPull(asked) {
  const r = await withTimeout(fetch('/api/story-web', { cache: 'no-store', headers: { 'x-web-key': webKey.get() } }), 12000);
  if (r.status === 401 && !asked) {
    let setup = false; try { setup = !!(await r.json()).setup; } catch (e) {}
    webKey.set('');
    if (await askWebKey(setup)) return serverPull(true);
  }
  if (!r.ok) throw new Error('load ' + r.status);
  const d = (await r.json()).docs || {};
  return [d['web/index'] || null, Object.keys(d).filter(k => k.startsWith('boards/')).map(k => d[k]), d['story/plan'] || null, d['story/cast'] || null];
}
async function serverInit() {
  if (!/^https?:$/.test(location.protocol) || !/\/dev\/relationship-web/.test(location.pathname)) return false;
  cloud.db = serverDb(); cloud.state = 'loading'; setSave();
  try { const r = await serverPull(); mergeRemote(r[0], r[1]); mergeStory(r[2]); mergeCast(r[3]); cloud.state = 'ok'; } catch (e) { cloud.state = 'err'; }
  setSave(); if (cloud.state === 'ok') flushSoon(50);
  /* the other computer's changes: look again every 10 s and when this tab comes back */
  const again = async () => {
    const ae = document.activeElement; if (document.hidden || editing || (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) || cloud.busy || drag || pinch || cloud.dirty.size || cloud.dels.size || cloud.idx || cloud.story || cloud.cast || MV.drag) return;
    try { if (!webKey.get()) return; const r = await serverPull(true); if (cloud.busy || drag || pinch || cloud.dirty.size || cloud.story || cloud.cast) return; mergeRemote(r[0], r[1]); mergeStory(r[2]); mergeCast(r[3]); if (cloud.state === 'err') { cloud.state = 'ok'; setSave(); } } catch (e) {}
  };
  setInterval(again, 10000); window.addEventListener('focus', again); document.addEventListener('visibilitychange', again);
  return true;
}
async function cloudInit() {
  if (await serverInit()) return;
  if (!(window.claude && typeof window.claude.use === 'function')) return;
  let db = null; try { db = await window.claude.use('db'); } catch (e) {}
  if (!db) return;
  cloud.db = db; cloud.state = 'loading'; setSave();
  try {
    const res = await withTimeout(Promise.all([db.doc('web/index').get(), db.collection('boards').limit(500).get(), db.doc('story/plan').get().catch(() => null), db.doc('story/cast').get().catch(() => null)]), 12000);
    mergeRemote(res[0] && res[0].exists ? res[0].data() : null, (res[1].docs || []).map(d => d.data()).filter(Boolean));
    mergeStory(res[2] && res[2].exists ? res[2].data() : null);
    mergeCast(res[3] && res[3].exists ? res[3].data() : null);
    cloud.state = 'ok';
  } catch (e) { cloud.state = 'err'; }
  setSave(); if (cloud.state === 'ok') flushSoon(50);
}
function mergeRemote(idx, boards) {
  const rdel = (idx && idx.deleted) || {}; let changed = false; cloud.hasIdx = !!idx;
  Object.keys(rdel).forEach(id => { const lb = S.boards[id]; if (lb && (lb.t || 0) <= rdel[id]) { delete S.boards[id]; S.order = S.order.filter(x => x !== id); S.deleted[id] = rdel[id]; changed = true; } });
  const seen = new Set();
  boards.forEach(rb => {
    if (!rb || !rb.id) return; seen.add(rb.id);
    const ld = S.deleted[rb.id]; if (ld && ld >= (rb.t || 0)) { cloud.dels.add(rb.id); return; }
    const lb = S.boards[rb.id];
    if (!lb || (rb.t || 0) > (lb.t || 0)) { const c = sanitizeBoard(rb); if (lb && lb.view) c.view = lb.view; S.boards[c.id] = c; delete S.deleted[c.id]; changed = true; }
    else if ((lb.t || 0) > (rb.t || 0)) cloud.dirty.add(lb.id);
  });
  Object.values(S.boards).forEach(lb => { if (!seen.has(lb.id) && lb.t > 0) { cloud.dirty.add(lb.id); cloud.idx = true; } });
  const order = ((idx && idx.order) || []).filter(id => S.boards[id]);
  S.order.forEach(id => { if (S.boards[id] && !order.includes(id)) order.push(id); });
  Object.keys(S.boards).forEach(id => { if (!order.includes(id)) order.push(id); });
  if (order.join('|') !== S.order.join('|')) { S.order = order; changed = true; }
  if (!S.boards[S.active]) S.active = S.order[0];
  if (fresh && changed) { const own = S.order.find(id => S.boards[id].t > 0); if (own) S.active = own; }
  if (changed) { B = S.boards[S.active]; sel = null; hist = []; hi = -1; pushHist(); saveLocal(); ensureView(); renderAll(); }
}
function flushSoon(ms) { if (!cloud.db || cloud.state === 'ro' || cloud.state === 'loading') return; clearTimeout(cloud.timer); cloud.timer = setTimeout(flush, ms == null ? 1400 : ms); setSave(); }
async function flush() {
  if (!cloud.db || cloud.busy) return; cloud.busy = true; setSave();
  let cur = null;
  try {
    while (cloud.dirty.size || cloud.dels.size || cloud.idx || cloud.story || cloud.cast) {
      if (cloud.cast) { cur = null; cloud.cast = false; if (S.cast) { try { await cloud.db.doc('story/cast').set(JSON.parse(JSON.stringify(S.cast))); } catch (e) { cloud.cast = true; throw e; } } }
      if (cloud.story) { cur = null; cloud.story = false; if (S.story) { try { await cloud.db.doc('story/plan').set(JSON.parse(JSON.stringify(S.story))); } catch (e) { cloud.story = true; throw e; } } }
      for (const id of [...cloud.dirty]) { cur = id; cloud.dirty.delete(id); if (S.boards[id]) await cloud.db.doc('boards/' + id).set(JSON.parse(JSON.stringify(S.boards[id]))); }
      cur = null;
      for (const id of [...cloud.dels]) { cloud.dels.delete(id); if (!S.boards[id]) await cloud.db.doc('boards/' + id).delete(); }
      if (cloud.idx) { cloud.idx = false; await cloud.db.doc('web/index').set({ order: S.order.slice(), deleted: Object.assign({}, S.deleted), t: Date.now() }); cloud.hasIdx = true; }
    }
    cloud.state = 'ok';
  } catch (e) {
    if (cur) cloud.dirty.add(cur); cloud.idx = true;
    const code = e && e.code;
    if (code === 'invalid_argument' || code === 'not_granted' || code === 'revoked') cloud.state = 'ro';
    else { cloud.state = 'err'; clearTimeout(cloud.timer); cloud.timer = setTimeout(() => { cloud.state = 'ok'; flush(); }, 15000); }
  }
  cloud.busy = false; setSave();
}

/* ───────── history ───────── */
const snap = () => JSON.stringify({ boards: S.boards, order: S.order, active: S.active });
function pushHist() { hist = hist.slice(0, hi + 1); hist.push(snap()); if (hist.length > 120) hist.shift(); hi = hist.length - 1; }
function touch(id) { const b = S.boards[id || B.id]; if (b) { b.t = Date.now(); cloud.dirty.add(b.id); if (!cloud.hasIdx) cloud.idx = true; } }
function commit(opts) {
  opts = opts || {};
  touch(); if (opts.index) cloud.idx = true;
  pushHist(); saveLocal(); flushSoon();
  if (opts.light) { drawEdges(); updateButtons(); return; }
  renderAll();
}
function restore(i) {
  const before = JSON.parse(hist[hi]), after = JSON.parse(hist[i]); hi = i;
  const now = Date.now();
  Object.keys(before.boards).forEach(id => { if (!after.boards[id]) { S.deleted[id] = now; cloud.dels.add(id); } });
  Object.values(after.boards).forEach(b => { if (JSON.stringify(b) !== JSON.stringify(before.boards[b.id])) { b.t = now; cloud.dirty.add(b.id); delete S.deleted[b.id]; cloud.dels.delete(b.id); } });
  Object.keys(after.boards).forEach(id => { const v = S.boards[id] && S.boards[id].view; if (v) after.boards[id].view = v; });
  S.boards = after.boards; S.order = after.order; S.active = S.boards[after.active] ? after.active : S.order[0];
  B = S.boards[S.active]; cloud.idx = true; sel = null; stopEdit(false); ensureView(); saveLocal(); flushSoon(); renderAll();
}
const undo = () => { if (hi > 0) restore(hi - 1); };
const redo = () => { if (hi < hist.length - 1) restore(hi + 1); };

/* ───────── model helpers ───────── */
const initials = s => String(s || '?').split(/[\s\-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
function info(n) {
  if (n.kind === 'race') { const r = RACE[n.race], v = r.v.find(x => x.g === n.g) || r.v.find(x => x.g === r.dg) || r.v[0]; return { name: n.nick || v.n, sub: n.nick ? v.n : '', gname: v.n, t: r.t, img: v.img, ip: v.ip, ini: initials(n.nick || v.n), race: r, v }; }
  if (n.kind === 'cast') { const c = CAST[n.cast]; return { name: n.nick || c.n, sub: n.nick ? c.n : '', gname: c.n, t: c.t, img: c.img, ini: initials(n.nick || c.n), cast: c, badge: GRP_BADGE[c.grp] }; }
  const r = n.race && RACE[n.race];
  return { name: n.name, sub: n.sub, t: n.faction ? [n.faction] : [], img: r ? r.img : '', ini: initials(n.name), sq: n.shape === 'org' || n.shape === 'place', boss: n.shape === 'boss', custom: true };
}
const nm = id => { const n = B.nodes[id]; return n ? info(n).name : '?'; };
function picHTML(o) {
  const c1 = 'var(--f-' + (o.t[0] || 'none') + ')';
  return '<div class="pic' + (o.sq ? ' sq' : '') + '" style="--c1:' + c1 + (o.t[1] ? ';--c2:var(--f-' + o.t[1] + ')' : '') + (o.img ? ';--img:url(' + o.img + ')' + (o.ip ? ';--isz:240%;--ipos:50% 4%' : '') : '') + '">' + (o.img ? '' : esc(o.ini)) + '</div>';
}
function actorTarget(l) { return l.dir === 'ba' ? [l.b, l.a] : [l.a, l.b]; }
function sentence(l, names, plain) {
  const T = TYPE[l.type] || TYPE.other, at = actorTarget(l), f = names || nm;
  let s = (l.dir === 'both' ? T.both : T.one).replace('{a}', f(at[0])).replace('{b}', f(at[1]));
  if (l.secret) s = 'Secretly, ' + s;
  if (plain) return s + (l.label ? ' (' + l.label + ')' : '');
  return esc(s) + (l.label ? ' <em>&mdash; ' + esc(l.label) + '</em>' : '');
}
/* the derived defence view for one node, on one board */
function defence(board, x) {
  const o = { defenders: [], maybe: [], against: [], avoid: [], stepsInFor: [], mightFor: [], goesAfter: [], avoids: [], all: [] };
  Object.values(board.links).forEach(l => {
    if (l.a !== x && l.b !== x) return;
    const y = l.a === x ? l.b : l.a, T = TYPE[l.type] || TYPE.other, at = actorTarget(l);
    const xActs = l.dir === 'both' || at[0] === x, yActs = l.dir === 'both' || at[0] === y, it = { id: y, l };
    o.all.push(it);
    switch (T.fx) {
      case 'defend': if (yActs) o.defenders.push(it); if (xActs) o.stepsInFor.push(it); break;
      case 'defendRev': if (xActs) o.defenders.push(it); if (yActs) o.stepsInFor.push(it); break;
      case 'maybe': if (yActs) o.maybe.push(it); if (xActs) o.mightFor.push(it); break;
      case 'maybeRev': if (xActs) o.maybe.push(it); if (yActs) o.mightFor.push(it); break;
      case 'attack': if (yActs) o.against.push(it); if (xActs) o.goesAfter.push(it); break;
      case 'avoid': if (yActs) o.avoid.push(it); if (xActs) o.avoids.push(it); break;
    }
  });
  Object.keys(o).forEach(k => o[k].sort((a, b) => (b.l.s || 2) - (a.l.s || 2)));
  return o;
}
function hooks(board) {
  const out = [], seen = new Set(), ids = Object.keys(board.nodes).filter(id => board.nodes[id].kind !== 'note'), def = {};
  const f = id => info(board.nodes[id]).name;
  ids.forEach(id => { def[id] = defence(board, id); });
  ids.forEach(x => {
    const d = def[x];
    d.against.forEach(a => d.defenders.forEach(g => { if (a.id !== g.id) out.push({ ids: [a.id, x, g.id], t: 'If ' + f(a.id) + ' goes after ' + f(x) + ', ' + f(g.id) + ' steps in.' }); }));
    for (let i = 0; i < d.stepsInFor.length; i++) for (let j = i + 1; j < d.stepsInFor.length; j++) {
      const p = d.stepsInFor[i].id, q = d.stepsInFor[j].id;
      if (def[p].against.some(z => z.id === q) || def[q].against.some(z => z.id === p)) out.push({ ids: [x, p, q], t: f(x) + ' is caught between ' + f(p) + ' and ' + f(q) + ': bound to both, and they are enemies.' });
    }
    d.stepsInFor.forEach(p => { if (d.goesAfter.some(z => z.id === p.id)) { const k = [x, p.id].sort().join('|'); if (!seen.has(k)) { seen.add(k); out.push({ ids: [x, p.id], t: f(x) + ' both protects and goes after ' + f(p.id) + '.' }); } } });
  });
  return out;
}
function temperText(r) {
  const out = [];
  if (r.tmp && D.tempers[r.tmp]) {
    const t = D.tempers[r.tmp];
    out.push('Temper: ' + r.tmp + '. When struck it ' + t.ladder.map(s => TEMPER_TEXT[s] || s).join(', then ') + '. ' + (t.starts ? 'It ' + STARTS_TEXT[t.starts] + '. ' : 'It never starts a fight. ') + (t.joins ? 'It joins fights for its group.' : 'It does not join other units’ fights.'));
    if (r.tmp === 'guard') out.push('As a Guard it defends ' + D.guardDefends.map(s => s + 's').join(' and ') + ' in its district.');
    if (D.guardDefends.includes(r.tmp)) out.push('Guards in its district defend it.');
  } else out.push('No temper set in the game yet (HQ_NPC_TEMPERS.races).');
  if (r.grp) out.push('Group “' + r.grp + '”: stands up for ' + D.groups[r.grp].filter(k => k !== r.k).map(k => RACE[k] ? RACE[k].n : k).join(', ') + '.');
  return out;
}

/* ───────── view ───────── */
function ensureView() { if (!B.view) { B.view = { x: 0, y: 0, k: 1 }; fit(true); } }
function applyView() {
  const v = B.view;
  world.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px) scale(' + v.k + ')';
  stage.style.backgroundPosition = v.x + 'px ' + v.y + 'px'; stage.style.backgroundSize = 24 * v.k + 'px ' + 24 * v.k + 'px';
  positionPop(); saveLocalSoon();
}
function toWorld(cx, cy) { const r = stage.getBoundingClientRect(), v = B.view; return { x: (cx - r.left - v.x) / v.k, y: (cy - r.top - v.y) / v.k }; }
function viewCentre() { const r = stage.getBoundingClientRect(); return toWorld(r.left + r.width / 2, r.top + r.height / 2); }
function zoomAt(cx, cy, f) {
  const v = B.view, r = stage.getBoundingClientRect(), k = clamp(v.k * f, .02, 2.5), px = cx - r.left, py = cy - r.top;
  v.x = px - (px - v.x) * (k / v.k); v.y = py - (py - v.y) * (k / v.k); v.k = k; applyView();
}
function bbox(ids) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const FLO = flowOn() && !ids && flowCalc();
  (ids || (VIEW ? Object.keys(VIEW.pos) : Object.keys(B.nodes))).forEach(id => { const n0 = B.nodes[id]; if (!n0 || offK(n0)) return; if (FLO) { const r = FLW.R[id]; if (r) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); return; } if (FLW.inside.has(id)) return; } const n = vp(n0); if (n.kind === 'note') { x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x + 190); y1 = Math.max(y1, n.y + 130); } else { x0 = Math.min(x0, n.x - 60); y0 = Math.min(y0, n.y - 50); x1 = Math.max(x1, n.x + 60); y1 = Math.max(y1, n.y + 76); } });
  return x0 === Infinity ? null : { x0, y0, x1, y1 };
}
function fit(silent) {
  const r0 = stage.getBoundingClientRect(), v = B.view, r = { width: r0.width, height: r0.height - tlH() }; let b = bbox();
  /* the world map behind a places board is part of what fits on screen (11-22) */
  const mc = $('bgMap'), W = PL.world; if (b && mc && !mc.hidden && W && B.mapK > 0) b = { x0: Math.min(b.x0, 0), y0: Math.min(b.y0, 0), x1: Math.max(b.x1, W.w * B.mapK), y1: Math.max(b.y1, W.h * B.mapK) };
  if (!r.width) return;
  if (!b) { v.x = r.width / 2; v.y = r.height / 2; v.k = 1; }
  else { const pad = 40, k = clamp(Math.min((r.width - pad * 2) / (b.x1 - b.x0), (r.height - pad * 2 - 40) / (b.y1 - b.y0)), .02, 1.15); v.k = k; v.x = r.width / 2 - (b.x0 + b.x1) / 2 * k; v.y = r.height / 2 - (b.y0 + b.y1) / 2 * k; }
  if (!silent) applyView();
}
function centreOn(id) { const n0 = B.nodes[id]; if (!n0) return; const n = vp(n0); const r = stage.getBoundingClientRect(), v = B.view; v.x = r.width / 2 - n.x * v.k; v.y = r.height / 2 - n.y * v.k; applyView(); }

/* ───────── rendering: board ───────── */
function renderNodes() {
  let h = '';
  if (VIEW && VIEW.kind === 'gweb') gwebCalc(VIEW);
  const gw = VIEW && VIEW.kind === 'gweb', fg = sel && sel.kind === 'node' && (isGrp(B.nodes[sel.id]) || (gw && VIEW.pos[sel.id])) ? sel.id : null, ev0 = sel && sel.kind === 'event' && B.events && B.events[sel.id];
  const FLO = flowOn(); if (FLO) flowCalc(); else FLW = null;
  const fm = ev0 ? evLight(ev0) : fg && !FLO ? (gw ? gwebNear(fg) : new Set(membersOf(fg).concat(fg))) : null;
  const dots = {}; Object.values(B.links).forEach(l => { if (l.type !== 'member') return; const g = B.nodes[l.b]; if (isGrp(g) && (!isOrgGrp(g) || l.secret)) (dots[l.a] = dots[l.a] || []).push({ g, sec: !!l.secret }); });
  Object.values(B.nodes).forEach(n0 => {
    if ((VIEW && !VIEW.pos[n0.id]) || offK(n0) || (FLO && FLW.inside.has(n0.id))) return;
    const n = VIEW ? Object.assign({}, n0, vp(n0)) : n0;
    const s = (sel && sel.kind !== 'link' && sel.id === n.id ? ' sel' : '') + (multi.has(n.id) ? ' lasso' : '') + (fm && n.kind !== 'note' && !fm.has(n.id) ? ' dim' : '');
    if (n.kind === 'note') { h += '<div class="note c-' + (n.color || 'y') + s + '" data-id="' + esc(n.id) + '" style="left:' + n.x + 'px;top:' + n.y + 'px"><div class="grip"><span>Idea</span><span>drag</span></div><textarea spellcheck="false" placeholder="Story idea, hook, open question…" aria-label="Story idea">' + esc(n.text) + '</textarea></div>'; return; }
    if (isGrp(n)) { const k = membersOf(n.id).length; h += '<div class="node gnode' + (gkOf(n) === 'faction' ? ' fac' : '') + s + (pendingSrc === n.id ? ' src' : '') + '" data-id="' + esc(n.id) + '" style="left:' + n.x + 'px;top:' + n.y + 'px;--gc:' + gcol(n) + '"><div class="pic gp">' + esc(n.name) + '<small>' + k + '</small></div><div class="handle"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6h8M6.5 2.5 10 6l-3.500 3.500"/></svg></div></div>'; return; }
    const o = info(n);
    h += '<div class="node' + s + (pendingSrc === n.id ? ' src' : '') + '" data-id="' + esc(n.id) + '" style="left:' + n.x + 'px;top:' + n.y + 'px">' + picHTML(o) + (o.boss ? '<span class="boss">BOSS</span>' : '') + (o.badge ? '<span class="boss story">' + o.badge + '</span>' : '') +
      '<div class="nm">' + esc(o.name) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + (dots[n.id] ? '<span class="gdots">' + dots[n.id].map(d => '<i' + (d.sec ? ' class="sec"' : '') + ' style="--gc:' + gcol(d.g) + '" title="' + (d.sec ? 'Secretly in ' : '') + esc(d.g.name) + '"></i>').join('') + '</span>' : '') + '</div>' +
      '<div class="handle" title="Drag to another unit to tie them together"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6h8M6.5 2.5 10 6l-3.500 3.500"/></svg></div></div>';
  });
  CP = VIEW || FLO ? [] : copyList(); if (FLO) h = flowHTML() + h;
  if (VIEW && VIEW.labels) VIEW.labels.forEach(q => { h += '<div class="vlabel' + (q.fac ? ' fac' : '') + (q.none ? ' none' : '') + '" style="left:' + q.x + 'px;top:' + q.y + 'px;--gc:' + q.col + '">' + esc(q.t) + '</div>'; });
  CP.forEach(c => { const o = info(c.u), sl = (sel && sel.kind === 'node' && sel.id === c.u.id ? ' sel' : '') + (fm && !fm.has(c.u.id) ? ' dim' : '');
    h += '<div class="node copy' + sl + '" data-cid="' + esc(c.l.id) + '" style="left:' + c.x + 'px;top:' + c.y + 'px;--gc:' + gcol(c.g) + '">' + picHTML(o) + '<div class="nm">' + esc(o.name) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</div></div>'; });
  nodesEl.innerHTML = h; elById = new Map();
  nodesEl.querySelectorAll('[data-id]').forEach(el => { elById.set(el.dataset.id, el); });
  nodesEl.querySelectorAll('[data-cid]').forEach(el => { elById.set('cp:' + el.dataset.cid, el); });
  nodesEl.querySelectorAll('[data-fe]').forEach(el => { elById.set(el.dataset.fe, el); });
  nodesEl.querySelectorAll('.note textarea').forEach(autosize);
}
function autosize(t) { t.style.height = 'auto'; t.style.height = Math.max(54, t.scrollHeight) + 'px'; }
function geom(l, i, n) {
  const A0 = B.nodes[l.a], B0 = B.nodes[l.b]; if (!A0 || !B0) return null; const A = vp(A0), Bn = vp(B0);
  let p = A, q = Bn; if (l.a > l.b) { p = Bn; q = A; }
  const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  const off = (i - (n - 1) / 2) * 52, mx = (p.x + q.x) / 2 + nx * off, my = (p.y + q.y) / 2 + ny * off;
  const cx = 2 * mx - (p.x + q.x) / 2, cy = 2 * my - (p.y + q.y) / 2;
  const T = TYPE[l.type] || TYPE.other, arrows = !(T.sym && l.dir === 'both') && l.type !== 'member', aA = arrows && (l.dir === 'ba' || l.dir === 'both'), aB = arrows && (l.dir === 'ab' || l.dir === 'both');
  const sw = l.sw || (l.type === 'member' ? 1.6 : [0, 1.7, 2.7, 4.4][l.s || 2]), al = 9 + Math.min(sw, 5) * 1.6;
  const end = (N, arrow) => { let ux = cx - N.x, uy = cy - N.y; const m = Math.hypot(ux, uy) || 1; ux /= m; uy /= m; const r0 = R_NODE + 5; return { tx: N.x + ux * r0, ty: N.y + uy * r0, lx: N.x + ux * (r0 + (arrow ? al * .8 : 0)), ly: N.y + uy * (r0 + (arrow ? al * .8 : 0)), ux, uy }; };
  const ea = end(A, aA), eb = end(Bn, aB);
  const path = 'M' + ea.lx.toFixed(1) + ' ' + ea.ly.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + eb.lx.toFixed(1) + ' ' + eb.ly.toFixed(1);
  const head = e => { const bx = e.tx + e.ux * al, by = e.ty + e.uy * al, w = al * .48; return 'M' + e.tx.toFixed(1) + ' ' + e.ty.toFixed(1) + 'L' + (bx - e.uy * w).toFixed(1) + ' ' + (by + e.ux * w).toFixed(1) + 'L' + (bx + e.uy * w).toFixed(1) + ' ' + (by - e.ux * w).toFixed(1) + 'Z'; };
  const tw = clamp(Math.hypot(eb.tx - ea.tx, eb.ty - ea.ty) - 36, 96, 230);
  return { tw, path, sw, heads: (aA ? head(ea) : '') + (aB ? head(eb) : ''), m: { x: .25 * ea.lx + .5 * cx + .25 * eb.lx, y: .25 * ea.ly + .5 * cy + .25 * eb.ly }, T };
}
function hull(P) { const p = P.map(q => ({ x: q.x, y: q.y })).sort((a, b) => a.x - b.x || a.y - b.y), cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), lo = [], up = [];
  p.forEach(q => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
  p.slice().reverse().forEach(q => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
  return lo.slice(0, -1).concat(up.slice(0, -1)); }
function drawEdges() {
  const groups = {}; G = {};
  const gw = VIEW && VIEW.kind === 'gweb';
  Object.values(B.links).concat(gw ? VIEW.bundles : []).forEach(l => { const k = l.a < l.b ? l.a + '|' + l.b : l.b + '|' + l.a; (groups[k] = groups[k] || []).push(l); });
  let svg = '', tags = '', fsvg = '', ftag = '';
  const focus = sel && sel.kind === 'node' ? sel.id : null, ev0 = sel && sel.kind === 'event' && B.events && B.events[sel.id], evS = ev0 ? evLight(ev0) : null;
  const HM = homeMap(orgK());
  const FLO = flowOn() && FLW && FLW.board === B.id, CPS = VIEW || FLO ? [] : copyList(), own = g => [g].concat(membersOf(g.id).filter(id => HM[id] === g.id || (isGrp(B.nodes[id]) && !offK(B.nodes[id]))).map(id => B.nodes[id]).filter(Boolean), CPS.filter(c => c.g.id === g.id).map(c => ({ x: c.x, y: c.y })));
  const depth = g => { let d = 0, p = g; while ((p = parentOf(p)) && d < 20) d++; return d; };
  if (FLO) FLW.pp = flowPorts();
  if (gw && !VIEW.fold) Object.keys(VIEW.pos).map(id => B.nodes[id]).filter(n => isGrp(n) && kidsOf(n.id).length).sort((a, b) => depth(a) - depth(b)).forEach(n => { const pts = [n].concat(descOf(n.id)).filter(g => VIEW.pos[g.id]).map(g => VIEW.pos[g.id]); if (pts.length < 2) return; const hp = hull(pts).map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)); svg += '<path class="hull gw" d="M' + hp.join('L') + 'Z" fill="' + gcol(n) + '" stroke="' + gcol(n) + '"/>'; });
  else if (VIEW) (VIEW.hulls || []).forEach(q => { if (q.pts.length < 2) return; const hp = hull(q.pts).map(p => p.x.toFixed(1) + ' ' + p.y.toFixed(1)); svg += '<path class="hull' + (q.zone ? ' vz' : '') + '" d="M' + hp.join('L') + 'Z" fill="' + q.col + '" stroke="' + q.col + '"/>'; });
  else if (!FLO) Object.values(B.nodes).filter(isOrgGrp).sort((a, b) => depth(a) - depth(b)).forEach(n => { const pts = own(n).concat(...descOf(n.id).filter(isOrgGrp).map(own)); if (pts.length < 2) return; const hp = hull(pts).map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)); svg += '<path class="hull" d="M' + hp.join('L') + 'Z" fill="' + gcol(n) + '" stroke="' + gcol(n) + '"/>'; });
  if (focus) CPS.filter(c => c.u.id === focus || c.g.id === focus).forEach(c => { const u = c.u; svg += '<path class="cpline" d="M' + u.x + ' ' + u.y + 'L' + c.x + ' ' + c.y + '" stroke="' + gcol(c.g) + '"/>'; });
  Object.values(groups).forEach(arr => {
    arr.sort((a, b) => a.id < b.id ? -1 : 1).forEach((l, i) => {
      const away = false;
      if (FLO) { const ia = FLW.inside.has(l.a), ib = FLW.inside.has(l.b);
        if (l.type === 'next') { if (isEv(B.nodes[l.a]) && isEv(B.nodes[l.b])) { const o = flowElbow(l, sel && sel.kind === 'link' && sel.id === l.id); if (o) { fsvg += o.svg; ftag += o.tag; } } return; }
        if ((l.type === 'member' && (ia || ib)) || (ia && !isEv(B.nodes[l.a])) || (ib && !isEv(B.nodes[l.b]))) return; }
      if (VIEW && (!VIEW.pos[l.a] || !VIEW.pos[l.b] || (!l.bx && (VIEW.links === 'sel' ? focus !== l.a && focus !== l.b : !VIEW.links.has(l.id))))) return;
      if (l.type === 'member' && !VIEW && !away && focus !== l.a && focus !== l.b && !(sel && sel.kind === 'link' && sel.id === l.id)) return;
      if (offK(B.nodes[l.a]) || offK(B.nodes[l.b])) return;
      if (l.type !== 'member' && !tieOn(l)) return;   // THE STORY TOOLKIT: the board at one chapter
      const g = geom(l, i, arr.length); if (!g) return; G[l.id] = g;
      const mem = l.type === 'member', c = mem ? gcol(B.nodes[l.b]) : 'var(--t-' + g.T.id + ')', isSel = sel && (sel.kind === 'link' || sel.kind === 'bundle') && sel.id === l.id, dim = (focus && l.a !== focus && l.b !== focus) || (evS && !(evS.has(l.a) && evS.has(l.b)));
      if (l.bx) { const nb = l.bx.ties.length; svg += '<g class="edge bundle' + (isSel ? ' sel' : '') + '" data-id="' + esc(l.id) + '"' + (dim ? ' opacity=".18"' : '') + '><path class="hit" d="' + g.path + '" stroke-width="' + (g.sw + 14) + '"/>' + (isSel ? '<path class="halo" d="' + g.path + '" stroke-width="' + (g.sw + 9) + '"/>' : '') + '<path class="ln" d="' + g.path + '" stroke="' + c + '" stroke-width="' + g.sw.toFixed(1) + '"' + (g.T.dash ? ' stroke-dasharray="' + g.T.dash + '"' : '') + '/>' + (g.heads ? '<path class="ah" d="' + g.heads + '" fill="' + c + '"/>' : '') + '</g>';
        if (nb > 1 || isSel || (focus && (l.a === focus || l.b === focus))) tags += '<div class="tag btag' + (isSel ? ' sel' : '') + (dim ? ' dim' : '') + '" data-id="' + esc(l.id) + '" style="left:' + g.m.x.toFixed(1) + 'px;top:' + g.m.y.toFixed(1) + 'px;--c:' + c + '"><b>' + g.T.n + '</b> \u00d7' + nb + '</div>'; return; }
      svg += '<g class="edge' + (isSel ? ' sel' : '') + (l.secret ? ' secret' : '') + '" data-id="' + esc(l.id) + '"' + (dim ? ' opacity=".22"' : '') + '><path class="hit" d="' + g.path + '"/>' +
        (isSel ? '<path class="halo" d="' + g.path + '" stroke-width="' + (g.sw + 9) + '"/>' : '') +
        '<path class="ln" d="' + g.path + '" stroke="' + c + '" stroke-width="' + g.sw + '"' + (l.type === 'member' && l.secret ? ' stroke-dasharray="2 6"' : away ? ' stroke-dasharray="7 6"' : g.T.dash ? ' stroke-dasharray="' + g.T.dash + '"' : '') + '/>' +
        (g.heads ? '<path class="ah" d="' + g.heads + '" fill="' + c + '"/>' : '') + '</g>';
      if (!mem) tags += '<div class="tag' + (gw ? ' gwt' : '') + (isSel ? ' sel' : '') + (dim ? ' dim' : '') + '" data-id="' + esc(l.id) + '" style="left:' + g.m.x.toFixed(1) + 'px;top:' + g.m.y.toFixed(1) + 'px;max-width:' + Math.round(g.tw) + 'px;--c:' + c + (editing === l.id ? ';visibility:hidden' : '') + '"><b>' + (l.secret ? 'secretly ' : '') + g.T.n + '</b>' + (l.label ? ' ' + esc(l.label) : '') + '</div>';
    });
  });
  edgesEl.innerHTML = svg + '<path id="temp" d="" />'; tagsEl.innerHTML = tags; $('fedges').innerHTML = fsvg + (FLO ? flowTrail() : ''); $('ftags').innerHTML = ftag;   // a flow board's THEN lines sit over the boxes they run through
  if (editing && G[editing]) { const te = $('tagedit'); te.style.left = G[editing].m.x + 'px'; te.style.top = G[editing].m.y + 'px'; }
  positionPop();
}
function renderOverlays() {
  const n = Object.keys(B.nodes).length, hint = $('hint'), ban = $('banner');
  hint.hidden = n > 0;
  if (!n) hint.innerHTML = '<h2>Nothing pinned yet</h2><p>Pick units from the roster to pin them here. Then drag from a unit’s red handle to another unit and type why they are tied.</p><p class="muted">Add named characters and story-idea cards from the bar above.</p>';
  ban.hidden = !B.sample;
  if (B.sample) ban.innerHTML = '<span><b>Sample board.</b> Two ties come from the game’s rules, two are made up to show how it works.</span><button class="btn sm pri" data-act="goMain">Start on a blank board</button>';
  stage.classList.toggle('linkmode', linkMode); stage.classList.toggle('lassomode', groupMode);
  $('btnLink').classList.toggle('on', linkMode);
  $('btnGroup').classList.toggle('on', groupMode);
  $('btnGweb').classList.toggle('on', !!(VIEW && VIEW.kind === 'gweb')); stage.classList.toggle('gwebmode', !!(VIEW && VIEW.kind === 'gweb'));
  [...$('orgSeg').children].forEach(b => b.classList.toggle('on', b.dataset.org === orgK()));
  const fl = !!B.flow; ['orgSeg', 'btnGweb', 'btnMap', 'grpArrange'].forEach(k => { $(k).hidden = fl; }); $('flowSeg').hidden = !fl; [...$('flowSeg').children].forEach(b => b.classList.toggle('on', b.dataset.fdir === (B.flowDir === 'across' ? 'across' : 'down')));
  $('btnFold').hidden = !fl; if (fl) $('btnFold').textContent = Object.values(B.nodes).some(n => isEv(n) && !n.fold && membersOf(n.id).length) ? 'Fold all' : 'Open all';
  $('flowToggleBtn').textContent = fl ? 'Make it a web board' : 'Make it a flow board'; stage.classList.toggle('flowmode', fl);
}
function renderLegend() {
  const cnt = {}; Object.values(B.nodes).forEach(n => { if (n.kind !== 'note') (info(n).t.length ? info(n).t : ['none']).forEach(t => { cnt[t] = (cnt[t] || 0) + 1; }); });
  let h = '<div><div class="lrow">' + FACTIONS.map(f => '<span class="li" style="--c:var(--f-' + f[0] + ')"><i></i>' + f[1] + (cnt[f[0]] ? ' ' + cnt[f[0]] : '') + '</span>').join('') + '</div><div class="muted" style="margin-top:3px">Ring colour is the unit’s type. Two colours: two types.</div></div><div class="lrow">';
  h += TYPES.map(t => '<span class="li"><svg viewBox="0 0 26 8"><path d="M1 4h24" stroke="var(--t-' + t.id + ')" stroke-width="2.4" fill="none"' + (t.dash ? ' stroke-dasharray="' + t.dash + '"' : '') + '/></svg>' + t.n + '</span>').join('') + '</div>';
  $('legendBody').innerHTML = h;
}

/* ───────── rendering: roster ───────── */
const rf = { q: '', fac: new Set(), where: '' };
function rosterMatch(e) {
  if (rf.fac.size && !e.t.some(t => rf.fac.has(t))) return false;
  if (e.kind === 'cast') {
    const c = e.c; if (rf.where) return false;
    if (rf.q) { const hay = (c.n + ' ' + c.id + ' ' + c.title + ' ' + c.dept + ' ' + c.race + ' ' + c.rooms.join(' ') + ' ' + GRP_NAME[c.grp] + ' story cast character').toLowerCase(); if (!rf.q.split(/\s+/).every(w => hay.includes(w))) return false; }
    return true;
  }
  const r = e.r;
  if (rf.where) { const k = rf.where[0], v = rf.where.slice(2); if (k === 'b' && !r.bio.includes(v)) return false; if (k === 'h' && r.home !== v && !r.also.includes(v)) return false; if (k === 'w' && !r.walks.includes(v)) return false; }
  if (rf.q) { const hay = (r.v.map(v => v.n).join(' ') + ' ' + r.n + ' ' + r.k + ' ' + r.fam.join(' ') + ' ' + r.home + ' ' + r.bio.join(' ') + ' ' + r.role + ' ' + r.tmp + ' ' + r.grp + ' ' + r.t.join(' ')).toLowerCase(); if (!rf.q.split(/\s+/).every(w => hay.includes(w))) return false; }
  return true;
}
const pretty = s => String(s).replace(/_/g, ' ');
function rosterGroups() {
  const by = S.ui.group, groups = new Map(), add = (g, e) => { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(e); };
  const hit = ENTS.filter(rosterMatch), out = [];
  ['cast', 'tape', 'boss'].forEach(g => { const list = hit.filter(e => e.kind === 'cast' && e.c.grp === g); if (list.length) out.push({ k: g, name: GRP_NAME[g], col: '', list, story: true }); });
  hit.filter(e => e.kind === 'race').forEach(e => { const r = e.r;
    if (by === 'faction') add(r.t[0] || 'none', e);
    else if (by === 'home') add(r.home || 'No home site', e);
    else if (by === 'biome') (r.bio.length ? r.bio : ['no biome']).forEach(b => add(b, e));
    else if (by === 'role') add(r.role || 'unknown', e);
    else add(r.tmp || 'no temper yet', e);
  });
  let keys = [...groups.keys()];
  if (by === 'faction') keys = FACTIONS.map(f => f[0]).filter(k => groups.has(k)); else keys.sort((a, b) => a.localeCompare(b));
  keys.forEach(k => out.push({ k, name: by === 'faction' ? (FNAME[k] || 'Untyped') : pretty(k), col: by === 'faction' ? 'var(--f-' + k + ')' : '', list: groups.get(k).slice().sort((a, b) => a.r.n.localeCompare(b.r.n) || (a.v.g < b.v.g ? 1 : -1)) }));
  return out;
}
let shown = [];
function tileHTML(e, label) {
  return '<button class="tile' + (B.nodes[e.id] ? ' onb' : '') + (e.kind === 'cast' ? ' story' : '') + '" data-id="' + esc(e.id) + '" title="' + esc(e.n + (e.kind === 'cast' ? (e.c.title ? ' · ' + e.c.title : '') : (e.r.home ? ' · ' + e.r.home : ''))) + '">' + picHTML({ t: e.t, img: e.img, ip: e.ip, ini: initials(e.n) }) + '<span>' + esc(label || e.n) + '</span></button>';
}
function renderRoster() {
  const rt = S.ui.rtab === 'places' || S.ui.rtab === 'factions' ? S.ui.rtab : 'units'; [...$('rtabs').children].forEach(b => b.classList.toggle('on', b.dataset.rt === rt));
  $('upanel').hidden = rt !== 'units'; $('gpanel').hidden = rt === 'units'; if (rt !== 'units') { $('gq').placeholder = rt === 'places' ? 'Search places' : 'Search factions'; renderGList(); return; }
  const gs = rosterGroups(); shown = []; let h = '';
  gs.forEach((g, gi) => {
    const races = g.story ? g.list.length : new Set(g.list.map(e => e.r.k)).size;
    h += '<div class="ghead"><h3>' + (g.col ? '<i style="--c:' + g.col + '"></i>' : '') + esc(g.name) + ' <span>' + g.list.length + '</span></h3><button class="btn sm ghost" data-addgroup="' + gi + '" title="Pin all ' + g.list.length + ' to the board">+ all</button></div><div class="tiles">';
    for (let i = 0; i < g.list.length; i++) {
      const e = g.list[i], nx = g.list[i + 1]; if (!shown.includes(e.id)) shown.push(e.id);
      /* the two variants of one race sit together in one double tile */
      if (e.kind === 'race' && nx && nx.kind === 'race' && nx.r === e.r) { if (!shown.includes(nx.id)) shown.push(nx.id); h += '<div class="pair">' + tileHTML(e) + tileHTML(nx) + '</div>'; i++; }
      else h += tileHTML(e);
    }
    h += '</div>';
  });
  if (!gs.length) h = '<p class="empty">Nothing matches. Clear the search or the filters.</p>';
  $('rlist').innerHTML = h; $('rlist')._groups = gs;
  $('rcount').textContent = shown.length + ' of ' + ENTS.length + ' shown';
  $('addShown').disabled = !shown.some(id => !B.nodes[id]);
  $('fchips').innerHTML = FACTIONS.map(f => '<button class="chip' + (rf.fac.has(f[0]) ? ' on' : '') + '" data-f="' + f[0] + '" style="--c:var(--f-' + f[0] + ')" aria-pressed="' + rf.fac.has(f[0]) + '"><i></i>' + f[1] + '</button>').join('');
}
function initWhere() {
  const bio = [...new Set(D.races.flatMap(r => r.bio))].sort(), home = [...new Set(D.races.map(r => r.home).filter(Boolean))].sort((a, b) => a.localeCompare(b)), walks = [...new Set(D.races.flatMap(r => r.walks))].sort();
  $('whereSel').innerHTML = '<option value="">Anywhere</option><optgroup label="Biome">' + bio.map(b => '<option value="b:' + esc(b) + '">' + esc(pretty(b)) + '</option>').join('') + '</optgroup><optgroup label="Home site">' + home.map(b => '<option value="h:' + esc(b) + '">' + esc(b) + '</option>').join('') + '</optgroup><optgroup label="Walks the encounter table of">' + walks.map(b => '<option value="w:' + esc(b) + '">' + esc(b) + '</option>').join('') + '</optgroup>';
  $('groupSel').value = S.ui.group || 'faction';
}

/* ───────── rendering: inspector ───────── */
function relList(items, cls) { return items.map(it => '<li data-link="' + esc(it.l.id) + '"><i style="--c:' + (it.l.type === 'member' ? 'var(--ink3)' : 'var(--t-' + it.l.type + ')') + '"></i><span>' + sentence(it.l) + '</span></li>').join(''); }
function whyLine(it, verb) { const T = TYPE[it.l.type]; return '<li data-link="' + esc(it.l.id) + '"><i style="--c:var(--t-' + it.l.type + ')"></i><span><b>' + esc(nm(it.id)) + '</b> ' + verb + ' <em>(' + (it.l.secret ? 'secretly ' : '') + T.n + ')' + (it.l.label ? ' because: ' + esc(it.l.label) : '. No reason written yet.') + '</em></span></li>'; }
function typeChips(l) { const T2 = (isEv(B.nodes[l.a]) && isEv(B.nodes[l.b]) ? [TYPE.next] : []).concat(isGrp(B.nodes[l.a]) || isGrp(B.nodes[l.b]) ? [TYPE.member].concat(TYPES) : TYPES); return '<div class="tchips">' + T2.map(t => '<button class="tchip' + (l.type === t.id ? ' on' : '') + '" data-ltype="' + t.id + '" style="--c:' + (t.id === 'member' ? 'var(--ink3)' : 'var(--t-' + t.id + ')') + '" title="' + esc(t.one.replace('{a}', 'A').replace('{b}', 'B') + (t.fx ? '. In a fight: ' + FX_NOTE[t.fx] + '.' : '')) + '">' + t.n + '</button>').join('') + '</div>'; }
function dirSeg(l) { const a = esc(nm(l.a)), b = esc(nm(l.b)); return '<div class="seg" role="group" aria-label="Direction"><button class="' + (l.dir === 'ab' ? 'on' : '') + '" data-ldir="ab" title="' + a + ' to ' + b + '">&rarr;</button><button class="' + (l.dir === 'both' ? 'on' : '') + '" data-ldir="both" title="Both ways">&harr;</button><button class="' + (l.dir === 'ba' ? 'on' : '') + '" data-ldir="ba" title="' + b + ' to ' + a + '">&larr;</button></div>'; }
function strengthSeg(l) { return '<div class="seg" role="group" aria-label="Strength">' + [[1, 'weak'], [2, 'firm'], [3, 'unbreakable']].map(s => '<button class="' + ((l.s || 2) === s[0] ? 'on' : '') + '" data-lstr="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>'; }
function renderInspector() {
  const el = $('inspector'); let h = '<div class="ins"><button class="btn sm closeins" data-act="closeIns" style="align-self:flex-end">Close</button>';
  const bun = sel && sel.kind === 'bundle' && VIEW && VIEW.bundles && VIEW.bundles.find(q => q.id === sel.id), evS = sel && sel.kind === 'event' && B.events && B.events[sel.id];
  if (bun) {
    const o = bun.bx, T = TYPE[bun.type] || TYPE.other, A = esc(nm(bun.a)), Z = esc(nm(bun.b)), arrow = bun.dir === 'both' ? ' \u2194 ' : bun.dir === 'ab' ? ' \u2192 ' : ' \u2190 ';
    h += '<h2>' + A + arrow + Z + '</h2><p style="margin:-6px 0 0"><span class="badge" style="--c:var(--t-' + T.id + ')">' + T.n + '</span> \u00d7' + o.ties.length + '</p>' +
      '<div class="prow">' + [bun.a, bun.b].map(id => { const g = B.nodes[id]; return isGrp(g) ? '<button class="gchip sm' + (gkOf(g) === 'faction' ? ' fac' : '') + '" data-node="' + esc(id) + '" style="--gc:' + gcol(g) + '">' + esc(g.name) + '</button>' : '<button class="btn sm" data-node="' + esc(id) + '">' + esc(nm(id)) + '</button>'; }).join('') + '</div>' +
      '<div><h4>The ties in it</h4><ul class="rel">' + relList(o.ties.filter(id => B.links[id]).map(id => ({ l: B.links[id] }))) + '</ul></div>';
  } else if (evS) {
    const ev = evS, rf = evRefs(ev), L = evList(), i = L.indexOf(ev);
    h += '<h2>Event</h2><label class="field"><span>Title</span><input class="inp" id="evTitle" maxlength="120" value="' + esc(ev.title) + '"></label>' +
      '<label class="field"><span>When</span><input class="inp" id="evWhen" maxlength="60" value="' + esc(ev.when) + '" placeholder="Year 1999, before the Fall, day 3\u2026"></label>' +
      '<label class="field"><span>Happens in the story at</span><select class="inp" id="evCh"><option value="">Before the game, or not in a chapter</option>' + (S.story ? S.story.chapters : []).map((c, i) => '<option value="' + esc(c.id) + '"' + (ev.ch === c.id ? ' selected' : '') + '>Ch ' + (i + 1) + (c.name ? ' · ' + esc(c.name) : '') + '</option>').join('') + '</select></label>' +
      '<div><h4>Colour</h4><div class="gsw">' + GCOL.map((c, k) => '<button data-evcol="' + k + '"' + ((ev.col || 0) === k ? ' class="on"' : '') + ' style="--gc:' + c + '" aria-label="Colour ' + (k + 1) + '"></button>').join('') + '</div></div>' +
      '<label class="field"><span>What happens</span><textarea class="inp" id="evText" style="min-height:90px">' + esc(ev.text) + '</textarea></label>' +
      '<div><h4>Linked to (' + rf.length + ')</h4>' + (rf.length ? '<div class="prow">' + rf.map(id => { const g = B.nodes[id]; return (isGrp(g) ? '<span class="gchip sm' + (gkOf(g) === 'faction' ? ' fac' : '') + ' evref" style="--gc:' + gcol(g) + '"><button data-node="' + esc(id) + '">' + esc(g.name) + '</button>' : '<span class="evref unit"><button data-node="' + esc(id) + '">' + esc(nm(id)) + '</button>') + '<button class="x" data-evunref="' + esc(id) + '" aria-label="Unlink">\u00d7</button></span>'; }).join('') + '</div>' : '<p class="muted">Nothing yet.</p>') + '</div>' +
      '<label class="field"><span>Link a faction, place, unit or character</span><input class="inp" id="pickEv" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" placeholder="Type a name: Illuminati, Hell, Pope\u2026"></label>' + (evPicks(ev.id), '') + '<div class="pickl" role="listbox" hidden></div>' +
      '<div class="prow"><button class="btn sm" data-act="evEarlier"' + (i <= 0 ? ' disabled' : '') + '>\u2190 Earlier</button><button class="btn sm" data-act="evLater"' + (i >= L.length - 1 ? ' disabled' : '') + '>Later \u2192</button><button class="btn sm" data-act="evShow"' + (rf.length ? '' : ' disabled') + '>Show on the board</button></div>' +
      '<div class="prow"><button class="btn" data-act="evNew">+ Event after this</button><button class="btn danger" data-act="delSel">Delete this event</button></div>';
  } else if (sel && sel.kind === 'link' && B.links[sel.id] && B.links[sel.id].type === 'next') {
    const l = B.links[sel.id], at = actorTarget(l);
    h += '<h2>' + esc(nm(at[0])) + ' \u2192 ' + esc(nm(at[1])) + '</h2>' +
      '<label class="field"><span>Label</span><textarea class="inp" id="insLabel" maxlength="300">' + esc(l.label) + '</textarea></label>' +
      '<label class="prow"><input type="checkbox" id="insChoice"' + (l.choice ? ' checked' : '') + '> <span>A choice</span></label>' +
      (l.choice ? '<div class="gsw">' + GCOL.map((c, i) => '<button data-lcol="' + i + '"' + ((l.col || 0) === i ? ' class="on"' : '') + ' style="--gc:' + c + '" aria-label="Colour ' + (i + 1) + '"></button>').join('') + '</div>' : '') +
      '<div class="prow"><button class="btn sm" data-act="swapLink">Swap ends</button><button class="btn danger" data-act="delSel">Delete</button></div>';
  } else if (sel && sel.kind === 'link' && B.links[sel.id]) {
    const l = B.links[sel.id];
    h += '<h2>' + sentence(l).replace(/<em>.*$/, '') + '</h2>' +
      '<div><h4>Kind of tie</h4>' + typeChips(l) + '</div>' +
      '<div class="prow">' + dirSeg(l) + '<button class="btn sm" data-act="swapLink">Swap ends</button></div>' +
      '<label class="field"><span>Why? This text sits on the line.</span><textarea class="inp" id="insLabel" maxlength="300" placeholder="He owes him a debt from the Roswell job…">' + esc(l.label) + '</textarea></label>' +
      '<div><h4>How strong</h4>' + strengthSeg(l) + '</div>' +
      '<label class="prow"><input type="checkbox" id="insSecret"' + (l.secret ? ' checked' : '') + '> <span>Secret: the others on the board do not know</span></label>' +
      (S.story && S.story.chapters.length ? '<div><h4>In the story</h4><div class="prow"><select class="sel" id="tieFrom" aria-label="From chapter"><option value="">from the start</option>' + S.story.chapters.map((c, i) => '<option value="' + esc(c.id) + '"' + (l.from === c.id ? ' selected' : '') + '>from Ch ' + (i + 1) + '</option>').join('') + '</select><select class="sel" id="tieUntil" aria-label="Until chapter"><option value="">to the end</option>' + S.story.chapters.map((c, i) => '<option value="' + esc(c.id) + '"' + (l.until === c.id ? ' selected' : '') + '>ends in Ch ' + (i + 1) + '</option>').join('') + '</select></div></div>' : '') +
      (l.type === 'next' ? '' : TYPE[l.type].fx ? '<p class="muted">In a fight: ' + FX_NOTE[TYPE[l.type].fx] + '.</p>' : '<p class="muted">This kind of tie has no effect on who joins a fight.</p>') +
      '<div class="prow"><button class="btn danger" data-act="delSel">Delete this tie</button></div>';
  } else if (sel && sel.kind === 'node' && B.nodes[sel.id] && B.nodes[sel.id].kind === 'note') {
    const n = B.nodes[sel.id];
    h += '<h2>Story idea card</h2><div><h4>Colour</h4><div class="prow">' + [['y', 'Yellow'], ['b', 'Blue'], ['g', 'Green'], ['p', 'Pink']].map(c => '<button class="btn sm' + (n.color === c[0] ? ' on' : '') + '" data-notecol="' + c[0] + '">' + c[1] + '</button>').join('') + '</div></div><p class="muted">Type straight onto the card. Drag it by its top strip.</p><div class="prow"><button class="btn danger" data-act="delSel">Delete this card</button></div>';
  } else if (sel && sel.kind === 'node' && isGrp(B.nodes[sel.id])) {
    const n = B.nodes[sel.id], mem = Object.values(B.links).filter(l => l.type === 'member' && l.b === n.id), ties = defence(B, n.id).all.filter(it => it.l.type !== 'member');
    h += '<div class="idh"><div class="gchip' + (gkOf(n) === 'faction' ? ' fac' : '') + '" style="--gc:' + gcol(n) + '">' + esc(n.name) + '</div></div>';
    h += '<label class="field"><span>Name</span><input class="inp" id="cName" maxlength="40" value="' + esc(n.name) + '"></label>';
    h += '<div><h4>Kind</h4><div class="seg">' + (B.flow || isEv(n) ? [['event', 'Event'], ['flash', 'Flashback'], ['place', 'Place'], ['faction', 'Faction']] : [['place', 'Place'], ['faction', 'Faction']]).map(k => '<button data-gk="' + k[0] + '"' + ((n.fb ? 'flash' : gkOf(n)) === k[0] ? ' class="on"' : '') + '>' + k[1] + '</button>').join('') + '</div></div>';
    h += '<div><h4>Colour</h4><div class="gsw">' + GCOL.map((c, i) => '<button data-gcol="' + i + '"' + (!n.hex && (n.col || 0) === i ? ' class="on"' : '') + ' style="--gc:' + c + '" aria-label="Colour ' + (i + 1) + '"></button>').join('') + '</div></div>';
    if (!isEv(n)) { const bad = new Set([n.id].concat(descOf(n.id).map(k => k.id))), opts = Object.values(B.nodes).filter(g => isGrp(g) && gkOf(g) === gkOf(n) && !bad.has(g.id)).sort((a, b) => a.name.localeCompare(b.name)), par = parentOf(n), kids = kidsOf(n.id);
      h += '<label class="field"><span>Inside</span><select class="sel" id="gParent"><option value="">Nowhere</option>' + opts.map(g => '<option value="' + esc(g.id) + '"' + (par && par.id === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>').join('') + '</select></label>';
      if (kids.length) h += '<div><h4>Inside it (' + kids.length + ')</h4><div class="prow">' + kids.sort((a, b) => a.name.localeCompare(b.name)).map(g => '<button class="gchip sm' + (gkOf(g) === 'faction' ? ' fac' : '') + '" data-node="' + esc(g.id) + '" style="--gc:' + gcol(g) + '">' + esc(g.name) + '</button>').join('') + '</div></div>'; }
    h += '<div><h4>Members (' + mem.length + ')</h4>' + (mem.length ? '<ul class="rel gmem">' + mem.map(l => '<li data-node="' + esc(l.a) + '"' + (l.secret ? ' class="sec"' : '') + '><span>' + esc(nm(l.a)) + '</span>' + (isEv(n) ? '' : '<button class="gsec' + (l.secret ? ' on' : '') + '" data-gsecret="' + esc(l.id) + '">secret</button>') + '<button class="x" data-unlink="' + esc(l.id) + '" aria-label="Take out of the group">×</button></li>').join('') + '</ul>' : '<p class="muted">None yet.</p>') + '</div>';
    h += '<label class="field"><span>Add a unit</span><input class="inp" id="pickUnit" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" placeholder="Type a name: Librarian, Pope\u2026"></label>' + (unitPicks(n.id), '') + '<div class="pickl" role="listbox" hidden></div>';
    if (isEv(n)) { const ord = Object.values(B.links).filter(l => l.type === 'next' && (l.a === n.id || l.b === n.id));
      h += '<div><h4>Order</h4>' + (ord.length ? '<ul class="rel gmem">' + ord.map(l => { const at = actorTarget(l), o = at[0] === n.id ? at[1] : at[0]; return '<li data-node="' + esc(o) + '"><span>' + (at[0] === n.id ? 'Then ' : 'After ') + '<b>' + esc(nm(o)) + '</b></span><button class="x" data-unlink="' + esc(l.id) + '" aria-label="Remove">×</button></li>'; }).join('') + '</ul>' : '') + '<div class="prow"><button class="btn sm" data-act="fNext" title="A new event this one causes, under it">+ Then</button><button class="btn sm" data-act="fWith" title="A new event at the same time, beside it, caused by the same events">+ Meanwhile</button><button class="btn sm" data-act="fInside" title="A new event inside this box">+ Inside</button><button class="btn sm" data-act="fFold">' + (n.fold ? 'Open' : 'Fold') + '</button><span class="seg sm" title="Which way the events inside this box run"><button data-kd="down" class="' + (n.kdir === 'across' ? '' : 'on') + '">Inside ↓</button><button data-kd="across" class="' + (n.kdir === 'across' ? 'on' : '') + '">Inside →</button></span>' + (/^plan:/.test(n.src || '') ? '<button class="btn sm" data-act="fPlan">Open in the planner</button>' : '') + '</div></div>'; }
    if (ties.filter(it => it.l.type !== 'next').length) h += '<div><h4>Ties</h4><ul class="rel">' + relList(ties.filter(it => it.l.type !== 'next')) + '</ul></div>';
    if (!isEv(n)) { const es = eventsOf(n.id); h += '<div><h4>Timeline' + (es.length ? ' (' + es.length + ')' : '') + '</h4>' + (es.length ? '<ul class="rel">' + es.map(ev => '<li data-ev="' + esc(ev.id) + '"><i style="--c:' + GCOL[ev.col || 0] + '"></i><span>' + (ev.when ? '<b>' + esc(ev.when) + '</b> ' : '') + esc(ev.title || 'Untitled') + '</span></li>').join('') + '</ul>' : '') + '<button class="btn sm" data-act="evNew">+ Event with ' + esc(isGrp(n) ? n.name : info(n).name) + '</button></div>'; }
    h += '<label class="field"><h4 style="margin:0">' + (isEv(n) ? 'Summary' : 'Notes') + '</h4><textarea class="inp" id="insNote">' + esc(n.note || '') + '</textarea></label>';
    h += '<div class="prow"><button class="btn danger" data-act="delSel">Take off the board</button></div>';
  } else if (sel && sel.kind === 'node' && B.nodes[sel.id]) {
    const n = B.nodes[sel.id], o = info(n), r = o.race, cst = o.cast, d = defence(B, n.id), name = esc(o.name);
    h += '<div class="idh">' + picHTML(o) + '<div class="meta"><h2>' + name + '</h2>' + (r ? '<span class="key">race key: ' + esc(r.k) + (r.v.length > 1 ? ' \u00b7 gender: ' + o.v.g : '') + '</span>' : cst ? '<span class="key">' + (cst.grp === 'cast' ? 'DOOR_CAST.' : cst.grp === 'boss' ? 'BOSS_DEFS: ' : 'tutorial tape: ') + esc(cst.grp === 'tape' ? cst.raw : cst.id) + '</span>' : '<span class="key">custom ' + esc(n.shape || 'character') + '</span>') + '<div class="badges">' + (o.t.length ? o.t.map(t => '<span class="badge" style="--c:var(--f-' + t + ')">' + FNAME[t] + '</span>').join('') : '<span class="badge">no type</span>') + (r && r.role ? '<span class="badge">' + esc(r.role) + '</span>' : '') + (cst ? '<span class="badge">' + GRP_NAME[cst.grp] + '</span>' : '') + '</div>' + (r && r.cs ? '<span class="stamp">' + esc(r.cs) + '</span>' : '') + '</div></div>';
    if (r || cst) h += '<label class="field"><span>Name</span><input class="inp" id="cNick" maxlength="60" value="' + esc(n.nick || '') + '" placeholder="' + esc(o.gname) + '"></label>';
    if (r || cst || (n.kind === 'custom' && n.shape !== 'org' && n.shape !== 'place')) h += '<div class="prow"><button class="btn sm" data-sheet="' + esc(n.id) + '">Open the full character sheet</button></div>';
    if (r) {
      h += '<dl class="facts"><dt>Home site</dt><dd>' + esc(r.home || 'none on file') + (r.also.length ? ', also ' + esc(r.also.join(', ')) : '') + '</dd><dt>Biomes</dt><dd>' + (r.bio.length ? esc(r.bio.map(pretty).join(', ')) : 'none on file') + '</dd>' + (r.walks.length ? '<dt>Walks</dt><dd>' + esc(r.walks.join(', ')) + ' (encounter tables)</dd>' : '') + '<dt>Families</dt><dd>' + esc(r.fam.join(', ')) + '</dd>' + (r.fin ? '<dt>Finisher</dt><dd>' + esc(r.fin[0]) + '</dd>' : '') + '</dl>';
      const lore = r.dos || (r.cn ? 'Customs: ' + r.cn + '.' : ''), qs = o.v.q || r.q;
      if (o.v.sp) h += '<p class="muted" style="margin:0">This version\u2019s own spells (RACE_GENDER_SPELLS): ' + esc(o.v.sp.join(', ')) + '</p>';
      if (r.v.length > 1) h += '<p class="muted" style="margin:0">Other version: ' + esc(r.v.filter(x => x !== o.v).map(x => x.n).join(', ')) + (B.nodes[raceId(r.k, r.v.find(x => x !== o.v).g)] ? ' (on this board)' : '') + '</p>';
      if (lore || qs.length || r.fin) h += '<div><h4>On file</h4>' + (lore ? '<p style="margin:0 0 6px">' + esc(lore) + '</p>' : '') + qs.map(q => '<p class="quote">' + esc(q) + '</p>').join('') + (!lore && !qs.length && r.fin ? '<p class="quote">' + esc(r.fin[1]) + '</p>' : '') + '</div>';
    } else if (cst) {
      const base = cst.race && RACE[cst.race];
      h += '<dl class="facts">' + (cst.title ? '<dt>Title</dt><dd>' + esc(cst.title) + '</dd>' : '') + (cst.dept ? '<dt>Department</dt><dd>' + esc(cst.dept) + '</dd>' : '') + (cst.g ? '<dt>Gender</dt><dd>' + esc(cst.g) + '</dd>' : '') + (base ? '<dt>Race</dt><dd>' + esc(base.n) + ' (' + esc(cst.race) + ')</dd>' : cst.tmpl ? '<dt>Unit template</dt><dd>' + esc(cst.tmpl) + ' (the cast default)</dd>' : '') + (cst.rooms.length ? '<dt>Found in</dt><dd>' + esc(cst.rooms.join('; ')) + '</dd>' : '') + (cst.hidden ? '<dt>Appears</dt><dd>Cutscenes only. Never stands in the building.</dd>' : '') + '<dt>Portrait</dt><dd>' + (cst.ik === 'model' ? 'Taken from this character’s own 3D model' : cst.ik === 'race' ? 'Borrowed from the ' + esc(base ? base.n : cst.race) + ' unit, as the game does' : 'None in the game files') + '</dd></dl>';
      if (cst.desc) h += '<div><h4>On file</h4><p style="margin:0">' + esc(cst.desc) + '</p></div>';
      if (cst.doing.length) h += '<div><h4>At their post</h4>' + cst.doing.map(q => '<p class="quote">' + esc(q) + '</p>').join('') + '</div>';
      const ln = cst.lines.concat(cst.says.map(x => '“' + x + '”').filter(x => !cst.lines.includes(x)));
      if (ln.length) h += '<div><h4>Lines in the game</h4>' + ln.slice(0, 12).map(q => '<p class="quote">' + esc(q) + '</p>').join('') + (ln.length > 12 ? '<p class="muted">and ' + (ln.length - 12) + ' more in the cutscenes</p>' : '') + '</div>';
    } else {
      h += '<div class="two"><label class="field"><span>Name</span><input class="inp" id="cName" maxlength="60" value="' + esc(n.name) + '"></label><label class="field"><span>Role or title</span><input class="inp" id="cSub" maxlength="60" value="' + esc(n.sub || '') + '"></label><label class="field"><span>Kind</span><select class="sel" id="cShape">' + [['character', 'Character'], ['boss', 'Boss'], ['org', 'Organisation'], ['place', 'Place']].map(x => '<option value="' + x[0] + '"' + (n.shape === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label><label class="field"><span>Type</span><select class="sel" id="cFaction"><option value="">None</option>' + FACTIONS.map(f => '<option value="' + f[0] + '"' + (n.faction === f[0] ? ' selected' : '') + '>' + f[1] + '</option>').join('') + '</select></label></div><label class="field"><span>Portrait borrowed from</span><select class="sel" id="cRace"><option value="">Initials only</option>' + D.races.slice().sort((a, b) => a.n.localeCompare(b.n)).map(x => '<option value="' + esc(x.k) + '"' + (n.race === x.k ? ' selected' : '') + '>' + esc(x.n) + '</option>').join('') + '</select></label>';
    }
    if (flowOn() && FLW) { const st = flowStory(n.id); if (st.length) h += '<div><h4>In the story (' + st.length + ')</h4><ul class="rel gmem">' + st.map((o, i) => '<li data-node="' + esc(o.ev) + '"' + (o.dead ? ' class="fdeadrow"' : '') + '><span>' + (i + 1) + '. ' + esc(nm(o.ev)) + (o.fb ? ' <i>flashback</i>' : '') + (o.dead ? ' <b>\u271d after dying</b>' : '') + '</span><select class="sel sm" data-frole="' + esc(o.l.id) + '" aria-label="Role"><option value="">\u2014</option>' + Object.entries(FROLE).map(([k, v]) => '<option value="' + k + '"' + (o.l.role === k ? ' selected' : '') + '>' + v[0] + '</option>').join('') + '</select></li>').join('') + '</ul></div>'; }
    const gin = Object.values(B.links).filter(l => l.type === 'member' && l.a === n.id && isGrp(B.nodes[l.b]) && !(flowOn() && isEv(B.nodes[l.b]))).map(l => B.nodes[l.b]);
    const gsec = new Set(Object.values(B.links).filter(l => l.type === 'member' && l.a === n.id && l.secret).map(l => l.b));
    h += '<label class="field"><span>Add to a place or a faction</span><input class="inp" id="pickGrp" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" placeholder="Type a name: Hell, The Bowl, Illuminati\u2026"></label>' + (grpPicks(n.id), '') + '<div class="pickl" role="listbox" hidden></div>';
    if (gin.length) h += '<div><h4>Groups</h4><div class="prow">' + ['event', 'place', 'faction'].map(k => gin.filter(g => gkOf(g) === k).map(g => '<button class="gchip sm' + (k === 'faction' ? ' fac' : '') + (gsec.has(g.id) ? ' sec' : '') + '" data-node="' + esc(g.id) + '" style="--gc:' + gcol(g) + '">' + (gsec.has(g.id) ? '<i>secretly</i> ' : '') + esc(g.name) + '</button>').join('')).join('') + '</div></div>';
    h += '<label class="field"><h4 style="margin:0">Wants, fears, motive</h4><textarea class="inp" id="insNote" placeholder="What does ' + name + ' want on this board?">' + esc(n.note || '') + '</textarea></label>';
    h += '<div><h4>Ties on this board</h4>' + (d.all.some(it => it.l.type !== 'member') ? '<ul class="rel">' + relList(d.all.filter(it => it.l.type !== 'member')) + '</ul>' : '<p class="muted">None yet. Drag from the red handle on ' + name + ' to another unit.</p>') + '</div>';
    h += '<div><h4>If ' + name + ' is attacked</h4>';
    if (d.defenders.length + d.maybe.length + d.against.length + d.avoid.length === 0) h += '<p class="muted">Nobody on this board has a reason to step in, yet.</p>';
    else h += (d.defenders.length ? '<div class="dgroup"><b>Comes to the defence</b><ul class="rel">' + d.defenders.map(it => whyLine(it, 'steps in')).join('') + '</ul></div>' : '') + (d.maybe.length ? '<div class="dgroup"><b>Might step in</b><ul class="rel">' + d.maybe.map(it => whyLine(it, 'might step in')).join('') + '</ul></div>' : '') + (d.against.length ? '<div class="dgroup"><b>Joins in against</b><ul class="rel">' + d.against.map(it => whyLine(it, 'piles on')).join('') + '</ul></div>' : '') + (d.avoid.length ? '<div class="dgroup"><b>Stays well out of it</b><ul class="rel">' + d.avoid.map(it => whyLine(it, 'keeps away')).join('') + '</ul></div>' : '');
    if (d.stepsInFor.length + d.goesAfter.length + d.mightFor.length + d.avoids.length) h += '<div class="dgroup"><b>' + name + ' in other fights</b><ul class="rel">' + d.stepsInFor.map(it => whyLine(it, 'is who ' + name + ' steps in for')).join('') + d.mightFor.map(it => whyLine(it, 'is who ' + name + ' might step in for')).join('') + d.goesAfter.map(it => whyLine(it, 'is who ' + name + ' goes after')).join('') + d.avoids.map(it => whyLine(it, 'is who ' + name + ' avoids')).join('') + '</ul></div>';
    h += '</div>';
    if (r) h += '<div><h4>Already in the game’s encounter rules</h4><ul class="rel">' + temperText(r).map(t => '<li class="game">' + esc(t) + '</li>').join('') + '</ul></div>';
    else if (cst && cst.grp === 'cast') h += '<div><h4>Already in the game\u2019s encounter rules</h4><ul class="rel"><li class="game">Story cast have no temper: they cannot be struck on the walk (HQ_NPC_TEMPERS).</li></ul></div>';
    { const es = eventsOf(n.id); h += '<div><h4>Timeline' + (es.length ? ' (' + es.length + ')' : '') + '</h4>' + (es.length ? '<ul class="rel">' + es.map(ev => '<li data-ev="' + esc(ev.id) + '"><i style="--c:' + GCOL[ev.col || 0] + '"></i><span>' + (ev.when ? '<b>' + esc(ev.when) + '</b> ' : '') + esc(ev.title || 'Untitled') + '</span></li>').join('') + '</ul>' : '') + '<button class="btn sm" data-act="evNew">+ Event with ' + esc(isGrp(n) ? n.name : info(n).name) + '</button></div>'; }
    h += '<div class="prow"><button class="btn" data-act="vFocus">Show connections</button><button class="btn" data-act="vPath">Find the way to…</button></div>';
    h += '<div class="prow"><button class="btn" data-act="tieFrom">Tie to another unit</button><button class="btn danger" data-act="delSel">Take off the board</button></div>';
  } else {
    const ns = Object.values(B.nodes), units = ns.filter(n => n.kind !== 'note'), nl = Object.keys(B.links).length, hk = hooks(B);
    h += '<h2>' + esc(B.name) + '</h2><p class="muted" style="margin:-8px 0 0">' + units.length + ' pinned, ' + nl + (nl === 1 ? ' tie, ' : ' ties, ') + (ns.length - units.length) + ' idea cards</p>';
    h += '<div><h4>Story hooks from these ties</h4>' + (hk.length ? '<ul class="rel">' + hk.slice(0, 14).map(k => '<li data-node="' + esc(k.ids[1]) + '"><span>' + esc(k.t) + '</span></li>').join('') + '</ul>' + (hk.length > 14 ? '<p class="muted">and ' + (hk.length - 14) + ' more</p>' : '') : '<p class="muted">Hooks appear here when ties collide: a hunter and a defender of the same unit, or one unit bound to two enemies.</p>') + '</div>';
    const rows = units.map(n => ({ n, d: defence(B, n.id) })).filter(x => x.d.defenders.length || x.d.against.length);
    h += '<div><h4>Who defends whom</h4>' + (rows.length ? '<ul class="rel">' + rows.map(x => '<li data-node="' + esc(x.n.id) + '"><span><b>' + esc(info(x.n).name) + '</b>' + (x.d.defenders.length ? ' is defended by ' + esc(x.d.defenders.map(i => nm(i.id)).join(', ')) : '') + (x.d.defenders.length && x.d.against.length ? ';' : '') + (x.d.against.length ? ' is targeted by ' + esc(x.d.against.map(i => nm(i.id)).join(', ')) : '') + '.</span></li>').join('') + '</ul>' : '<p class="muted">No defending or hostile ties on this board yet.</p>') + '</div>';
    h += '<div><h4>How to</h4><p class="muted">Click a roster unit to pin it. Drag from a unit’s red handle (or hold Shift and drag) to tie it to another, then type the reason. Click a line to change its kind or direction. Scroll to zoom, drag the board to move.</p></div>';
  }
  el.innerHTML = h + '</div>';
}
const narrow = () => window.matchMedia('(max-width: 860px)').matches;
function renderPop() {
  const pop = $('linkpop');
  if (!(sel && sel.kind === 'link' && B.links[sel.id]) || !(editing || narrow())) { pop.hidden = true; return; }
  const l = B.links[sel.id]; pop.hidden = false;
  pop.innerHTML = '<div style="font-weight:600">' + sentence(l).replace(/<em>.*$/, '') + '</div>' + typeChips(l) + '<div class="prow">' + dirSeg(l) + '<button class="btn sm" data-act="editLabel">Edit text</button><span class="sp"></span><button class="btn sm danger" data-act="delSel">Delete</button></div>';
  positionPop();
}
function positionPop() {
  const pop = $('linkpop'); if (pop.hidden || !sel || !G[sel.id]) return;
  const v = B.view, m = G[sel.id].m, r = stage.getBoundingClientRect(), w = pop.offsetWidth, hh = pop.offsetHeight;
  let x = m.x * v.k + v.x - w / 2, y = m.y * v.k + v.y + 24;
  if (y + hh > r.height - 8) y = m.y * v.k + v.y - hh - 24;
  pop.style.left = clamp(x, 8, Math.max(8, r.width - w - 8)) + 'px'; pop.style.top = clamp(y, 8, Math.max(8, r.height - hh - 8)) + 'px';
}
function renderBoardSel() { $('boardSel').innerHTML = S.order.map(id => '<option value="' + esc(id) + '"' + (id === S.active ? ' selected' : '') + '>' + esc(S.boards[id].name) + '</option>').join(''); }
function updateButtons() { $('btnUndo').disabled = hi <= 0; $('btnRedo').disabled = hi >= hist.length - 1; }

/* panels are not rebuilt while a pointer is down, so a click never loses its target */
let pressing = false, deferred = false;
function renderPanels() { if (pressing) { deferred = true; return; } renderRoster(); renderInspector(); renderPop(); renderTimeline(); }
document.addEventListener('pointerdown', () => { pressing = true; }, true);
const release = () => { pressing = false; if (deferred) { deferred = false; setTimeout(renderPanels, 0); } };
document.addEventListener('pointerup', release, true); document.addEventListener('pointercancel', release, true);
function renderAll() { if (VIEW && VIEW.board !== B.id) VIEW = null; renderViewBar(); renderMapBg(); renderBoardSel(); renderNodes(); drawEdges(); renderOverlays(); renderLegend(); applyView(); renderPanels(); updateButtons(); }

/* ───────── actions ───────── */
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2600); }
function select(s) { sel = s; if (!s || s.kind !== 'link') stopEdit(true); renderNodes(); drawEdges(); renderPanels(); }
let GRID = null;
function freeSpot(c, taken) {
  if (!GRID) { GRID = []; for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) GRID.push([i * 170, j * 160]); GRID.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1])); }
  for (const g of GRID) { const x = Math.round(c.x + g[0]), y = Math.round(c.y + g[1]); if (!taken.some(t => Math.abs(t.x - x) < 150 && Math.abs(t.y - y) < 140)) return { x, y }; }
  return { x: c.x, y: c.y };
}
const takenList = () => Object.values(B.nodes).map(n => n.kind === 'note' ? { x: n.x + 95, y: n.y + 60 } : { x: n.x, y: n.y });
function addEntries(ids, at) {
  ids = ids.filter(id => ENT[id] && !B.nodes[id]); if (!ids.length) return 0;
  const c = at || viewCentre(), taken = takenList();
  if (flowOn()) flowCalc();
  ids.forEach((id, i) => { const e = ENT[id], p = at && i === 0 ? { x: Math.round(at.x), y: Math.round(at.y) } : flowOn() ? flowSpot() : freeSpot(c, taken); taken.push(p);
    B.nodes[id] = e.kind === 'cast' ? { id, kind: 'cast', cast: e.c.id, x: p.x, y: p.y, note: '' } : Object.assign({ id, kind: 'race', race: e.r.k, x: p.x, y: p.y, note: '' }, e.r.v.length > 1 ? { g: e.v.g } : {}); });
  if (ids.length === 1) sel = { kind: 'node', id: ids[0] };
  commit();
  if (ids.length > 1) { toast('Pinned ' + ids.length); fit(); }
  return ids.length;
}
/* THE PICKERS (2026-11-19, mondo: "it is hard to put a unit in more than 1 spot because I have to go hunting for it in this big web, it
   would be nice if a dropdown menu was there"): type to pick. A unit: any place or faction on the board (with the places it is inside),
   or any place in the game not on the board yet (it is added in its right spot). A group: any unit on the board, or any from the roster. */
let PICK = new Map();
function grpPicks(uid0) {
  PICK = new Map(); const inG = new Set(Object.values(B.links).filter(l => l.type === 'member' && l.a === uid0).map(l => l.b));
  Object.values(B.nodes).filter(g => isGrp(g) && !inG.has(g.id)).map(g => [pathOf(g) + (gkOf(g) === 'faction' ? ' (faction)' : ''), g]).sort((a, b) => a[0].localeCompare(b[0])).forEach(([v, g]) => { if (!PICK.has(v)) PICK.set(v, { g: g.id }); });
  const game = (v, src, name, a) => { if (placeOnBoard(src, name)) return; v += ' (from the game)'; if (!PICK.has(v)) PICK.set(v, { m: a }); };
  PL.zones.forEach(z => { game(z.n, placeSrc(z), z.n, [z.k, null, null]); (z.s || []).forEach(s => game(z.n + ' \u203a ' + s.n, 'map:' + z.k + ':@' + s.k, s.n, [z.k, '@' + s.k, null]));
    z.d.forEach(d => { const s = subOf(z, d), pre = z.n + ' \u203a ' + (s ? s.n + ' \u203a ' : ''); game(pre + d.n, placeSrc(z, d.k), d.n, [z.k, d.k, null]); d.p.forEach(pn => game(pre + d.n + ' \u203a ' + pn, placeSrc(z, d.k, pn), pn, [z.k, d.k, pn])); }); });
  return [...PICK.keys()];
}
function unitPicks(gid) {
  PICK = new Map(); const inG = new Set(Object.values(B.links).filter(l => l.type === 'member' && l.b === gid).map(l => l.a)), seen = {};
  const add = (v, o) => { if (PICK.has(v)) v += ' (' + (o.id || o.e).replace(/^[rs]:/, '') + ')'; if (!PICK.has(v)) PICK.set(v, o); };
  Object.values(B.nodes).filter(n => n.kind !== 'note' && !isGrp(n) && !inG.has(n.id)).map(n => { const o = info(n); return [o.name + (n.nick && o.gname && o.gname !== o.name ? ' (' + o.gname + ')' : ''), n.id]; }).sort((a, b) => a[0].localeCompare(b[0])).forEach(([v, id]) => add(v, { id }));
  ENTS.filter(e => !B.nodes[e.id]).slice().sort((a, b) => a.n.localeCompare(b.n)).forEach(e => add(e.n + ' (from the roster)', { e: e.id }));
  return [...PICK.keys()];
}
function joinGroup(a, b) { if (!B.nodes[a] || !B.nodes[b] || Object.values(B.links).some(l => l.type === 'member' && l.a === a && l.b === b)) return false; const id = uid('l'); B.links[id] = { id, a, b, type: 'member', dir: 'ab', label: '', s: 1 }; return true; }
function pickChosen(t) {
  const p = PICK.get(t.value); if (!p || !sel || !B.nodes[sel.id]) return false; const me = sel.id;
  if (t.id === 'pickGrp') { const g = p.g || addFromMap(p.m[0], p.m[1], p.m[2], false); if (!g) return true; joinGroup(me, g); sel = { kind: 'node', id: me }; commit(); toast(nm(me) + ' is in ' + B.nodes[g].name + ' now'); }
  else { let u = p.id; if (!u) { const e = ENT[p.e], g = B.nodes[me], q = freeSpot({ x: g.x + 120, y: g.y + 90 }, takenList()); u = e.id; B.nodes[u] = e.kind === 'cast' ? { id: u, kind: 'cast', cast: e.c.id, x: q.x, y: q.y, note: '' } : Object.assign({ id: u, kind: 'race', race: e.r.k, x: q.x, y: q.y, note: '' }, e.r.v.length > 1 ? { g: e.v.g } : {}); }
    joinGroup(u, me); sel = { kind: 'node', id: me }; commit(); toast(nm(u) + ' is in ' + B.nodes[me].name + ' now'); }
  setTimeout(() => { const i = $(t.id); if (i) i.focus(); }, 0); return true;
}
function addNote() { const c = viewCentre(), p = freeSpot({ x: c.x - 95, y: c.y - 60 }, takenList().map(t => ({ x: t.x - 95, y: t.y - 60 }))), id = uid('n'); B.nodes[id] = { id, kind: 'note', x: p.x, y: p.y, color: 'y', text: '' }; sel = { kind: 'node', id }; commit(); const t = elById.get(id); if (t) t.querySelector('textarea').focus(); }
function removeSel() {
  if (!sel) return;
  if (sel.kind === 'bundle') return;
  if (sel.kind === 'link') delete B.links[sel.id];
  else if (sel.kind === 'event') { if (B.events) delete B.events[sel.id]; }
  else { const was = flowOn() && isEv(B.nodes[sel.id]) ? membersOf(sel.id) : []; delete B.nodes[sel.id]; Object.values(B.links).forEach(l => { if (l.a === sel.id || l.b === sel.id) delete B.links[l.id]; }); flowRestack(was.filter(id => !isEv(B.nodes[id]))); Object.values(B.events || {}).forEach(ev => { ev.refs = ev.refs.filter(r => r !== sel.id); }); }
  sel = null; stopEdit(false); commit();
}
function createLink(a, b) {
  if (a === b || !B.nodes[a] || !B.nodes[b]) return;
  if (B.flow && isEv(B.nodes[a]) && isEv(B.nodes[b])) { if (!Object.values(B.links).some(l => l.type === 'next' && actorTarget(l)[0] === a && actorTarget(l)[1] === b)) { const id = uid('l'); B.links[id] = { id, a, b, type: 'next', dir: 'ab', label: '', s: 2 }; } sel = { kind: 'node', id: a }; pendingSrc = null; $('toast').hidden = true; commit(); return; }
  if (isGrp(B.nodes[a]) !== isGrp(B.nodes[b])) {
    if (isGrp(B.nodes[a]) && !isGrp(B.nodes[b])) { const x = a; a = b; b = x; }
    if (!Object.values(B.links).some(l => l.type === 'member' && l.a === a && l.b === b)) { const id = uid('l'); B.links[id] = { id, a, b, type: 'member', dir: 'ab', label: '', s: 1 }; }
    sel = { kind: 'node', id: b }; pendingSrc = null; $('toast').hidden = true; commit(); return;
  }
  const T = TYPE[S.ui.lastType] || TYPE.defends, id = uid('l');
  B.links[id] = { id, a, b, type: T.id, dir: T.dir || 'ab', label: '', s: 2 };
  sel = { kind: 'link', id }; pendingSrc = null; $('toast').hidden = true; commit(); startEdit(id);
}
function setLink(patch) {
  if (patch.type === 'member') { const l0 = sel && B.links[sel.id]; if (l0 && isGrp(B.nodes[l0.a]) && !isGrp(B.nodes[l0.b])) { const x = l0.a; l0.a = l0.b; l0.b = x; } patch = Object.assign({ dir: 'ab', label: '' }, patch); }
  const l = sel && sel.kind === 'link' && B.links[sel.id]; if (!l) return;
  if (patch.type && patch.type !== l.type) { const T = TYPE[patch.type]; S.ui.lastType = patch.type; if (T.sym) patch.dir = 'both'; else if (TYPE[l.type].sym && l.dir === 'both') patch.dir = T.dir || 'ab'; }
  Object.assign(l, patch); if (!l.secret) delete l.secret;
  commit();
}
function startEdit(id) {
  const l = B.links[id]; if (!l || !G[id]) return;
  editing = id; const te = $('tagedit'), inp = $('tagInput'); te.hidden = false; inp.value = l.label || ''; drawEdges();
  renderPop(); inp.focus(); inp.select();
}
function stopEdit(save) {
  if (!editing) return; const id = editing, l = B.links[id], v = $('tagInput').value.trim(); editing = null; $('tagedit').hidden = true;
  if (save && l && v !== (l.label || '')) { l.label = v; commit(); } else { drawEdges(); if (pressing) deferred = true; else renderPop(); }
}
$('tagInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); stopEdit(true); } else if (e.key === 'Escape') { e.preventDefault(); stopEdit(false); } e.stopPropagation(); });
$('tagInput').addEventListener('blur', () => { stopEdit(true); });
function switchBoard(id) { if (!S.boards[id]) return; stopEdit(true); S.active = id; B = S.boards[id]; if (id === PLAN_BOARD) planBoard(true); sel = null; multi.clear(); pendingSrc = null; ensureView(); saveLocal(); renderAll(); }
function newBoard(name, from) {
  const id = uid('b'), src = from ? JSON.parse(JSON.stringify(from)) : { nodes: {}, links: {}, view: null };
  S.boards[id] = { id, name, t: Date.now(), nodes: src.nodes, links: src.links, view: src.view }; if (src.events) S.boards[id].events = src.events; if (src.gweb) S.boards[id].gweb = src.gweb; if (src.flow) S.boards[id].flow = 1; if (src.free) S.boards[id].free = 1; if (src.flowDir) S.boards[id].flowDir = src.flowDir; S.order.push(id); S.active = id; B = S.boards[id]; sel = null;
  ensureView(); commit({ index: true });
}
/* THE "IN THE GAME NOW" BOARD (2026-11-18): where the game puts every unit today (build/spawns.js reads data.js). Made once as its own
   board; asked again, it is brought up to date: units and places that are still there keep their spots, the rest is laid out. */
function gameBoard() {
  const G0 = D.spawns; if (!G0) return toast('No game data in this build');
  const id = 'game_spawns', old = S.boards[id], N = JSON.parse(JSON.stringify(G0.nodes)), L = JSON.parse(JSON.stringify(G0.links));
  Object.values(N).forEach(n => { const o = old && old.nodes[n.id]; n.x = o ? o.x : 0; n.y = o ? o.y : 0; });
  if (old) { const at = {}; Object.values(old.links).forEach(l => { if (l.type === 'member' && Number.isFinite(l.cx)) at[l.a + '>' + l.b] = [l.cx, l.cy]; }); Object.values(L).forEach(l => { const q = at[l.a + '>' + l.b]; if (q) { l.cx = q[0]; l.cy = q[1]; } }); }
  const fresh = !old || Object.values(N).some(n => !old.nodes[n.id]);
  S.boards[id] = sanitizeBoard({ id, name: old ? old.name : 'In the game now', t: Date.now(), nodes: N, links: L, view: old ? old.view : null, org: 'place' });
  if (!S.order.includes(id)) S.order.push(id); delete S.deleted[id]; cloud.dels.delete(id);
  S.active = id; B = S.boards[id]; sel = null; multi.clear(); ensureView(); cloud.idx = true;
  if (fresh) sortGroups(); else { commit({ index: true }); fit(); }
  toast(old ? 'Brought up to date with the game' : 'Made from the game: every unit where it spawns');
}
function deleteBoard(id) {
  delete S.boards[id]; S.order = S.order.filter(x => x !== id); S.deleted[id] = Date.now(); cloud.dels.add(id); cloud.dirty.delete(id);
  if (!S.order.length) { S.boards.main = { id: 'main', name: 'Main board', t: Date.now(), nodes: {}, links: {}, view: null }; S.order.push('main'); delete S.deleted.main; cloud.dels.delete('main'); cloud.dirty.add('main'); }
  S.active = S.order[0]; B = S.boards[S.active]; sel = null; ensureView(); cloud.idx = true; pushHist(); saveLocal(); flushSoon(); renderAll();
}
function setOrg(k) {
  if (VIEW) closeView();
  if (orgK() === k) return;
  const cur = orgK(); B.lay = B.lay || {}; B.lay[cur] = {}; Object.values(B.nodes).forEach(n => { B.lay[cur][n.id] = [n.x, n.y]; });
  B.org = k; multi.clear();
  const L = B.lay[k];
  if (L && Object.keys(L).length) { Object.values(B.nodes).forEach(n => { if (L[n.id]) { n.x = L[n.id][0]; n.y = L[n.id][1]; } }); commit(); fit(); }
  else sortGroups();
}
/* lay the board out by the groups of the kind it is organised by: one area per group, its pill in the middle, its members
   round it; units in none of them together at the end; the other kind's pills in a row along the top; idea cards to the right */
/* where a place group is on the world map: its map place, else a zone or district of the same name */
function atOf(g) {
  if (!g) return null; const m = /^map:([^:]+)(?::(.+))?$/.exec(g.src || ''), z = m && PL.zones.find(q => q.k === m[1]);
  if (z) { if (!m[2]) return z.at; if (m[2][0] === '@') { const s = (z.s || []).find(q => '@' + q.k === m[2].split(':')[0]); return (s && s.at) || null; } const d = z.d.find(q => m[2] === String(q.k) || m[2].startsWith(q.k + ':')); return (d && d.at) || null; }
  for (const q of PL.zones) { if (psame(q.n, g.name)) return q.at; const s = (q.s || []).find(x => psame(x.n, g.name)); if (s) return s.at || null; const d = q.d.find(x => psame(x.n, g.name)); if (d) return d.at || null; }
  return null;
}
let mapOn = false;
function sortGroups() {
  const k = orgK(), N = Object.values(B.nodes), grps = N.filter(n => isGrp(n) && gkOf(n) === k), other = N.filter(n => isGrp(n) && gkOf(n) !== k);
  const home = homeMap(k), cps = copyList(), byName = (a, b) => nm(a).localeCompare(nm(b));
  /* one cluster a group: its pill, its own units and copies round it, the places inside it in a ring outside those */
  const make = g => { const m = N.filter(n => home[n.id] === g.id).map(n => n.id).sort(byName).map(id => ({ id })).concat(cps.filter(c => c.g.id === g.id).sort((a, b) => byName(a.u.id, b.u.id)).map(c => ({ lid: c.l.id })));
    const kids = kidsOf(g.id).filter(c => gkOf(c) === k).map(make).sort((a, b) => b.r - a.r), inner = m.length ? 70 * Math.sqrt(m.length + 2.2) + 40 : 70;
    let r = inner; if (kids.length) { const ring = inner + Math.max(...kids.map(c => c.r)) + 30, circ = kids.reduce((t, c) => t + 2 * c.r + 30, 0); const R = Math.max(ring, circ / (2 * Math.PI)); r = R + Math.max(...kids.map(c => c.r)); }
    return { g, m, kids, inner, r: r + 20 }; };
  const put = (c, cx, cy) => {
    c.g.x = Math.round(cx); c.g.y = Math.round(cy);
    c.m.forEach((e, i) => { const r = 70 * Math.sqrt(i + 2.2), a = i * 2.39996, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r); if (e.id) { B.nodes[e.id].x = x; B.nodes[e.id].y = y; } else { B.links[e.lid].cx = x; B.links[e.lid].cy = y; } });
    if (!c.kids.length) return;
    const big = Math.max(...c.kids.map(q => q.r)), circ = c.kids.reduce((t, q) => t + 2 * q.r + 30, 0), R = Math.max(c.inner + big + 30, circ / (2 * Math.PI));
    /* on the map: each place inside sits on the side of its parent where it really is */
    const pa = mapOn && atOf(c.g), dir = q => { const a = pa && atOf(q.g); return a && (a[0] !== pa[0] || a[1] !== pa[1]) ? Math.atan2(a[1] - pa[1], a[0] - pa[0]) : null; };
    const ks = c.kids.map(q => ({ q, a: dir(q) })), known = ks.filter(e => e.a != null).sort((x, y) => x.a - y.a);
    const order = known.length ? known.concat(ks.filter(e => e.a == null)).map(e => e.q) : c.kids;
    let ang = known.length ? known[0].a - (2 * known[0].q.r + 30) / circ * Math.PI : -Math.PI / 2;
    order.forEach(q => { const span = (2 * q.r + 30) / circ * Math.PI * 2; ang += span / 2; put(q, cx + Math.cos(ang) * R, cy + Math.sin(ang) * R); ang += span / 2; });
  };
  const cl = grps.filter(g => !parentOf(g)).map(make);
  const loose = N.filter(n => n.kind !== 'note' && !isGrp(n) && !home[n.id]).map(n => n.id).sort(byName);
  if (loose.length) cl.push({ g: null, m: loose.map(id => ({ id })), kids: [], r: 70 * Math.sqrt(loose.length + .35) + 60 });
  if (!cl.length) return toast('Pin a few units first');
  cl.sort((a, b) => (!a.g) - (!b.g) || b.r - a.r);
  /* THE MAP BEHIND (2026-11-19, mondo: "when i sort by location the actual map pulls up on the screen and they are sorted the exact same
     way as now just in the correct spots relative to the map"): each place stands where it is on the world map, pushed apart only
     as far as it takes to not overlap; places that are not on the map (space, the Astral Realm, DOOR HQ, his own) line up beside it */
  const WM = PL.world, onMap = k === 'place' && WM ? cl.filter(c => c.g && atOf(c.g)) : [];
  if (onMap.length >= 3) {
    mapOn = true;
    const K = Math.round(Math.sqrt(onMap.reduce((t, c) => t + 4 * c.r * c.r, 0) * 1.25 / (WM.w * WM.h)) * 10) / 10;
    onMap.forEach(c => { const a = atOf(c.g); c.tx = (a[0] - WM.x0) * K; c.ty = (a[1] - WM.y0) * K; c.x = c.tx; c.y = c.ty; });
    for (let it = 0; it < 400; it++) {
      for (let i = 0; i < onMap.length; i++) for (let j = i + 1; j < onMap.length; j++) { const a = onMap[i], b = onMap[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); const need = a.r + b.r + 30; if (d >= need) continue; if (d < .01) { dx = (i - j) || 1; dy = .5; d = Math.hypot(dx, dy); } const push = (need - d) / 2, wa = b.r * b.r / (a.r * a.r + b.r * b.r); a.x -= dx / d * push * 2 * wa; a.y -= dy / d * push * 2 * wa; b.x += dx / d * push * 2 * (1 - wa); b.y += dy / d * push * 2 * (1 - wa); }
      const pull = it < 300 ? .04 : 0; onMap.forEach(c => { c.x += (c.tx - c.x) * pull; c.y += (c.ty - c.y) * pull; });
    }
    onMap.forEach(c => put(c, c.x, c.y));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity; onMap.forEach(c => { x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); y0 = Math.min(y0, c.y - c.r); });
    x1 = Math.max(x1, WM.w * K); y0 = Math.min(y0, 0);
    const rest = cl.filter(c => !onMap.includes(c)), RW = Math.max(Math.sqrt(rest.reduce((t, c) => t + 4 * c.r * c.r, 0)) * 1.2, 2 * Math.max(0, ...rest.map(c => c.r)));
    let x = 0, y = 0, rowH = 0, maxX = x1;
    rest.forEach(c => { if (x > 0 && x + 2 * c.r > RW) { x = 0; y += rowH + 40; rowH = 0; } const cx = x1 + 160 + x + c.r, cy = y0 + y + c.r; x += 2 * c.r + 40; rowH = Math.max(rowH, 2 * c.r); maxX = Math.max(maxX, cx + c.r);
      if (c.g) put(c, cx, cy); else c.m.forEach((e, i) => { const r = 70 * Math.sqrt(i + .35), a = i * 2.39996; B.nodes[e.id].x = Math.round(cx + Math.cos(a) * r); B.nodes[e.id].y = Math.round(cy + Math.sin(a) * r); }); });
    N.filter(n => n.kind === 'note').forEach((n, i) => { n.x = Math.round(maxX + 60); n.y = Math.round(y0 + i * 180); });
    mapOn = false; B.mapK = K; commit(); fit(); return;
  }
  delete B.mapK;
  const W = Math.max(Math.sqrt(cl.reduce((t, c) => t + 4 * c.r * c.r, 0)) * 1.5, 2 * Math.max(...cl.map(c => c.r)));
  let x = 0, y = 0, rowH = 0, maxX = 0;
  cl.forEach(c => {
    if (x > 0 && x + 2 * c.r > W) { x = 0; y += rowH + 40; rowH = 0; }
    const cx = x + c.r, cy = y + c.r; x += 2 * c.r + 40; rowH = Math.max(rowH, 2 * c.r); maxX = Math.max(maxX, x);
    if (c.g) put(c, cx, cy);
    else c.m.forEach((e, i) => { const r = 70 * Math.sqrt(i + .35), a = i * 2.39996; B.nodes[e.id].x = Math.round(cx + Math.cos(a) * r); B.nodes[e.id].y = Math.round(cy + Math.sin(a) * r); });
  });
  N.filter(n => n.kind === 'note').forEach((n, i) => { n.x = Math.round(maxX + 60); n.y = i * 180; });
  commit(); fit();
}
function arrange(mode) {
  delete B.mapK;
  const ids = Object.keys(B.nodes).filter(id => B.nodes[id].kind !== 'note'); if (ids.length < 2) return toast('Pin a few units first');
  if (mode === 'ties') {
    const P = ids.map(id => ({ id, x: B.nodes[id].x, y: B.nodes[id].y })), ix = Object.fromEntries(P.map((p, i) => [p.id, i])), E = Object.values(B.links).map(l => [ix[l.a], ix[l.b]]);
    for (let it = 0; it < 260; it++) {
      const f = P.map(() => [0, 0]), cool = 1 - it / 260;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { let dx = P[i].x - P[j].x, dy = P[i].y - P[j].y; let d2 = dx * dx + dy * dy; if (d2 < 1) { dx = Math.random() - .5; dy = Math.random() - .5; d2 = 1; } const d = Math.sqrt(d2), k = Math.min(60, 26000 / d2); f[i][0] += dx / d * k; f[i][1] += dy / d * k; f[j][0] -= dx / d * k; f[j][1] -= dy / d * k; }
      E.forEach(e => { const a = P[e[0]], b = P[e[1]], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - 230) * .06; f[e[0]][0] += dx / d * k; f[e[0]][1] += dy / d * k; f[e[1]][0] -= dx / d * k; f[e[1]][1] -= dy / d * k; });
      P.forEach((p, i) => { p.x += clamp(f[i][0], -40, 40) * cool; p.y += clamp(f[i][1], -40, 40) * cool; });
    }
    P.forEach(p => { B.nodes[p.id].x = Math.round(p.x); B.nodes[p.id].y = Math.round(p.y); });
  } else {
    const groups = {}; ids.forEach(id => { const n = B.nodes[id], o = info(n); const k = mode === 'home' ? ((o.race && o.race.home) || (o.cast && (o.cast.rooms[0] || GRP_NAME[o.cast.grp])) || 'Elsewhere') : (o.t[0] || 'none'); (groups[k] = groups[k] || []).push(id); });
    let keys = Object.keys(groups); if (mode !== 'home') keys = FACTIONS.map(f => f[0]).concat('none').filter(k => groups[k]); else keys.sort();
    const rad = keys.map(k => 62 * Math.sqrt(groups[k].length) + 70), sum = rad.reduce((a, b) => a + b, 0), big = keys.length === 1 ? 0 : Math.max(sum / Math.PI * 1.05, Math.max(...rad) * 1.25);
    let ang = -Math.PI / 2;
    keys.forEach((k, gi) => {
      const span = rad[gi] / sum * Math.PI * 2; ang += span / 2; const cx = Math.cos(ang) * big, cy = Math.sin(ang) * big; ang += span / 2;
      groups[k].sort((a, b) => nm(a).localeCompare(nm(b))).forEach((id, i) => { const r = 66 * Math.sqrt(i + .35), a = i * 2.39996; B.nodes[id].x = Math.round(cx + Math.cos(a) * r); B.nodes[id].y = Math.round(cy + Math.sin(a) * r * 1.12); });
    });
  }
  commit(); fit();
}

/* ───────── THE VIEWS (2026-11-19, mondo: "choosing a person and just seeing who all they are connected to, or grouping by location
   but then grouping by faction in each zone"): a view lays out part of the board for looking at. It keeps its own spots (VIEW.pos);
   nothing on the board moves or saves, and closing it (the bar's Close, or Escape) brings the board back as it was.
   focus: one unit and everyone tied to it, 1-3 steps out, friends on the left, enemies on the right
   path: the shortest chains of ties between two units (through shared groups only when ties alone do not join them)
   zones: every top place, its units sorted into their factions inside it
   command: serves / employs / worships as org charts, the boss on top
   family: created / family as family trees, makers above what they made, family side by side ───────── */
let VIEW = null, pathFrom = null;
const vp = n => (VIEW && VIEW.pos[n.id]) || n;
const FRIEND = new Set(['defend', 'defendRev']), FOE = new Set(['attack', 'avoid']);
const sideOf = l => { const fx = (TYPE[l.type] || TYPE.other).fx; return FRIEND.has(fx) ? 0 : FOE.has(fx) ? 2 : 1; };
function tieAdj(withGroups) {
  const adj = {}, add = (a, b, l) => { (adj[a] = adj[a] || []).push({ o: b, l }); };
  Object.values(B.links).forEach(l => { const A = B.nodes[l.a], Bn = B.nodes[l.b]; if (!A || !Bn || A.kind === 'note' || Bn.kind === 'note') return; if (l.type === 'member' && (!withGroups || l.secret)) return; add(l.a, l.b, l); add(l.b, l.a, l); });
  return adj;
}
function openView(v) {
  if (!Object.keys(v.pos).length) return false;
  if (!VIEW) v.back = Object.assign({}, B.view); else v.back = VIEW.back;
  v.board = B.id; VIEW = v; multi.clear(); linkMode = false; pendingSrc = null; renderAll(); fit(); return true;
}
function closeView() { if (!VIEW) return; const back = VIEW.back; VIEW = null; pathFrom = null; if (back) B.view = back; renderAll(); }
function viewFocus(id, hops) {
  hops = clamp(hops || 1, 1, 3);
  const adj = tieAdj(false), depth = { [id]: 0 }, par = {}, side = {}, q = [id];
  while (q.length) { const x = q.shift(); if (depth[x] >= hops) continue; (adj[x] || []).forEach(e => { if (depth[e.o] == null) { depth[e.o] = depth[x] + 1; par[e.o] = x; side[e.o] = depth[x] ? side[x] : sideOf(e.l); q.push(e.o); } }); }
  const ids = Object.keys(depth); if (ids.length < 2) { toast(nm(id) + ' has no ties yet'); return false; }
  const pos = { [id]: { x: 0, y: 0 } }, ang = { [id]: 0 }; let R = 0;
  for (let k = 1; k <= hops; k++) {
    const ring = ids.filter(x => depth[x] === k); if (!ring.length) break;
    const key = x => k === 1 ? side[x] * 10 : ((-Math.PI / 2 - ang[par[x]]) % (2 * Math.PI) + 4 * Math.PI) % (2 * Math.PI);
    ring.sort((a, b) => key(a) - key(b) || nm(a).localeCompare(nm(b)));
    R = Math.max(R + 230, ring.length * 125 / (2 * Math.PI));
    ring.forEach((x, i) => { const a = -Math.PI / 2 - (i + .5) / ring.length * 2 * Math.PI; ang[x] = a; pos[x] = { x: Math.round(Math.cos(a) * R), y: Math.round(Math.sin(a) * R) }; });
  }
  const shown = new Set(ids), links = new Set(Object.values(B.links).filter(l => l.type !== 'member' && shown.has(l.a) && shown.has(l.b)).map(l => l.id));
  const cnt = [0, 0, 0]; ids.forEach(x => { if (depth[x] === 1) cnt[side[x]]++; });
  return openView({ kind: 'focus', id, hops, pos, links, n: ids.length - 1, cnt });
}
function viewPath(a, b) {
  let via = false, best = null;
  for (const wg of [false, true]) {
    const adj = tieAdj(wg), dist = { [a]: 0 }, q = [a];
    while (q.length) { const x = q.shift(); if (x === b) break; (adj[x] || []).forEach(e => { if (dist[e.o] == null) { dist[e.o] = dist[x] + 1; q.push(e.o); } }); }
    if (dist[b] == null) continue;
    /* every shortest route: walk back from b over steps that go one closer to a */
    const back = {}; Object.keys(dist).forEach(x => (adj[x] || []).forEach(e => { if (dist[e.o] === dist[x] + 1) (back[e.o] = back[e.o] || []).push({ o: x, l: e.l }); }));
    const routes = [], walk = (x, acc) => { if (routes.length >= 6) return; if (x === a) { routes.push(acc); return; } (back[x] || []).forEach(e => walk(e.o, [e].concat(acc))); };
    walk(b, []); best = { routes, d: dist[b] }; via = wg; break;
  }
  if (!best) { toast(nm(a) + ' and ' + nm(b) + ' are not joined by any chain of ties or groups'); return false; }
  const cols = {}, links = new Set(); cols[a] = 0;
  best.routes.forEach(r => { let step = 0; r.forEach(e => { step++; links.add(e.l.id); }); });
  best.routes.forEach(r => { let x = a; r.forEach((e, i) => { const o = e.l.a === x ? e.l.b : e.l.a; cols[o] = i + 1; x = o; }); });
  const pos = {}, byCol = {}; Object.entries(cols).forEach(([id, c]) => (byCol[c] = byCol[c] || []).push(id));
  Object.entries(byCol).forEach(([c, ids]) => ids.sort((p, q) => nm(p).localeCompare(nm(q))).forEach((id, i) => { pos[id] = { x: +c * 300, y: Math.round((i - (ids.length - 1) / 2) * 170) }; }));
  return openView({ kind: 'path', a, b, pos, links, d: best.d, routes: best.routes.length, via });
}
function viewZones() {
  const N = Object.values(B.nodes), units = N.filter(n => n.kind !== 'note' && !isGrp(n)), hp = homeMap('place'), hf = homeMap('faction');
  const top = id => { let g = B.nodes[id], seen = 0; while (g && parentOf(g) && seen++ < 30) g = parentOf(g); return g; };
  const Z = new Map(); units.forEach(u => { const z = hp[u.id] ? top(hp[u.id]) : null, zk = z ? z.id : '', fk = hf[u.id] || '';
    if (!Z.has(zk)) Z.set(zk, { g: z, f: new Map() }); const zz = Z.get(zk); if (!zz.f.has(fk)) zz.f.set(fk, []); zz.f.get(fk).push(u.id); });
  const pos = {}, hulls = [], labels = [], byName = (p, q) => nm(p).localeCompare(nm(q));
  const zones = [...Z.values()].map(z => { const fs = [...z.f.entries()].map(([fk, ids]) => ({ g: fk ? B.nodes[fk] : null, ids: ids.sort(byName), r: 66 * Math.sqrt(ids.length + 1.5) + 34 })).sort((p, q) => (!p.g) - (!q.g) || q.r - p.r);
    /* the factions of a zone in a tight row-packed block */
    const W = Math.max(Math.sqrt(fs.reduce((t, f) => t + 4 * f.r * f.r, 0)) * 1.25, 2 * Math.max(...fs.map(f => f.r)));
    let x = 0, y = 0, rowH = 0, w = 0; fs.forEach(f => { if (x > 0 && x + 2 * f.r > W) { x = 0; y += rowH + 30; rowH = 0; } f.cx = x + f.r; f.cy = y + f.r; x += 2 * f.r + 30; rowH = Math.max(rowH, 2 * f.r); w = Math.max(w, x - 30); });
    return { g: z.g, fs, w, h: y + rowH, n: fs.reduce((t, f) => t + f.ids.length, 0) }; }).sort((p, q) => (!p.g) - (!q.g) || q.n - p.n);
  const W = Math.max(Math.sqrt(zones.reduce((t, z) => t + (z.w + 260) * (z.h + 300), 0)) * 1.35, Math.max(...zones.map(z => z.w + 260)));
  let x = 0, y = 0, rowH = 0;
  zones.forEach(z => { const zw = z.w + 260, zh = z.h + 300; if (x > 0 && x + zw > W) { x = 0; y += rowH + 60; rowH = 0; }
    const ox = x + 130, oy = y + 200, pts = [];
    z.fs.forEach(f => { const cx = ox + f.cx, cy = oy + f.cy, fp = [];
      f.ids.forEach((id, i) => { const r = 66 * Math.sqrt(i + .35), a = i * 2.39996, p = { x: Math.round(cx + Math.cos(a) * r), y: Math.round(cy + Math.sin(a) * r) }; pos[id] = p; fp.push(p); pts.push(p); });
      const top0 = Math.min(...fp.map(p => p.y));
      if (f.g) { hulls.push({ pts: fp.concat([{ x: cx, y: top0 - 70 }]), col: gcol(f.g) }); labels.push({ x: cx, y: top0 - 70, t: f.g.name, col: gcol(f.g), fac: 1, id: f.g.id }); }
      else labels.push({ x: cx, y: top0 - 70, t: 'No faction', col: '#7a807a', fac: 1, none: 1 }); });
    const zt = Math.min(...pts.map(p => p.y)) - 150;
    hulls.unshift({ pts: pts.concat([{ x: ox + z.w / 2, y: zt }]), col: z.g ? gcol(z.g) : '#7a807a', zone: 1 });
    labels.push({ x: ox + z.w / 2, y: zt, t: z.g ? z.g.name : 'In no place yet', col: z.g ? gcol(z.g) : '#7a807a', id: z.g && z.g.id, none: !z.g });
    x += zw + 60; rowH = Math.max(rowH, zh); });
  return openView({ kind: 'zones', pos, hulls, labels, links: 'sel', n: zones.length });
}
/* org charts and family trees: up = [child, parent, link], peer = [a, b, link] on one row */
function viewTree(kind) {
  const up = [], peer = [];
  Object.values(B.links).forEach(l => { const A = B.nodes[l.a], Bn = B.nodes[l.b]; if (!A || !Bn || A.kind === 'note' || Bn.kind === 'note') return; const [x, y] = actorTarget(l);
    if (kind === 'command') { if (l.type === 'serves' || l.type === 'worships') (l.dir === 'both' ? peer.push([l.a, l.b, l]) : up.push([x, y, l])); else if (l.type === 'employs') (l.dir === 'both' ? peer.push([l.a, l.b, l]) : up.push([y, x, l])); }
    else { if (l.type === 'created') (l.dir === 'both' ? peer.push([l.a, l.b, l]) : up.push([y, x, l])); else if (l.type === 'family') peer.push([l.a, l.b, l]); } });
  if (!up.length && !peer.length) { toast(kind === 'command' ? 'No serves, employs or worships ties on this board' : 'No created or family ties on this board'); return false; }
  const L = {}; up.concat(peer).forEach(e => { L[e[0]] = 0; L[e[1]] = 0; });
  for (let it = 0; it < 40; it++) { let ch = false; up.forEach(([c, p]) => { if (L[c] < L[p] + 1 && L[p] < 10) { L[c] = L[p] + 1; ch = true; } }); peer.forEach(([a, b]) => { const m = Math.max(L[a], L[b]); if (L[a] !== m || L[b] !== m) { L[a] = L[b] = m; ch = true; } }); if (!ch) break; }
  /* one tree a joined set */
  const root = {}, find = x => root[x] === x ? x : (root[x] = find(root[x])); Object.keys(L).forEach(x => { root[x] = x; }); up.concat(peer).forEach(e => { root[find(e[0])] = find(e[1]); });
  const comps = {}; Object.keys(L).forEach(x => (comps[find(x)] = comps[find(x)] || []).push(x));
  const pars = {}, peers = {}; up.forEach(([c, p]) => (pars[c] = pars[c] || []).push(p)); peer.forEach(([a, b]) => { (peers[a] = peers[a] || []).push(b); (peers[b] = peers[b] || []).push(a); });
  const trees = Object.values(comps).map(ids => { const rows = {}; ids.forEach(x => (rows[L[x]] = rows[L[x]] || []).push(x)); const ks = Object.keys(rows).map(Number).sort((a, b) => a - b), ix = {};
    ks.forEach(k => { rows[k].sort((a, b) => nm(a).localeCompare(nm(b))); rows[k].forEach((x, i) => { ix[x] = i; }); });
    for (let s = 0; s < 6; s++) ks.forEach(k => { const bc = x => { const ps = (pars[x] || []).filter(p => ix[p] != null), qs = (peers[x] || []).filter(p => ix[p] != null); const all = ps.concat(qs); return all.length ? all.reduce((t, p) => t + ix[p], 0) / all.length : ix[x]; };
      const v = {}; rows[k].forEach(x => { v[x] = bc(x); }); rows[k].sort((a, b) => v[a] - v[b] || nm(a).localeCompare(nm(b))); rows[k].forEach((x, i) => { ix[x] = i; }); });
    const w = Math.max(...ks.map(k => rows[k].length)); return { ids, rows, ks, w, h: ks.length }; }).sort((a, b) => b.ids.length - a.ids.length);
  const pos = {}, labels = [], MAXW = 2600; let x = 0, y = 0, rowH = 0;
  trees.forEach(t => { const tw = t.w * 150; if (x > 0 && x + tw > MAXW) { x = 0; y += rowH + 260; rowH = 0; }
    t.ks.forEach((k, li) => { const r = t.rows[k], off = (t.w - r.length) * 75; r.forEach((id, i) => { pos[id] = { x: x + off + i * 150, y: y + li * 210 }; }); });
    x += tw + 220; rowH = Math.max(rowH, t.h * 210); });
  return openView({ kind, pos, labels, links: new Set(up.concat(peer).map(e => e[2].id)), n: trees.length });
}
function renderViewBar() {
  const bar = $('viewbar'); if (!VIEW) { bar.hidden = true; return; }
  const V = VIEW, b = s => '<b>' + esc(s) + '</b>'; let t = '';
  if (V.kind === 'focus') t = b(nm(V.id)) + ': ' + V.n + ' tied within ' + V.hops + (V.hops === 1 ? ' step' : ' steps') + (V.hops === 1 ? ' <span class="muted">(' + V.cnt[0] + ' friendly, left · ' + V.cnt[2] + ' hostile, right · ' + V.cnt[1] + ' other)</span>' : '') + '<div class="seg">' + [1, 2, 3].map(k => '<button data-hops="' + k + '"' + (V.hops === k ? ' class="on"' : '') + '>' + k + '</button>').join('') + '</div><button class="btn sm" data-vact="pathFrom">Path to…</button>';
  else if (V.kind === 'path') t = b(nm(V.a)) + ' to ' + b(nm(V.b)) + ': ' + V.d + (V.d === 1 ? ' step' : ' steps') + (V.routes > 1 ? ', ' + V.routes + ' routes' : '') + (V.via ? ' <span class="muted">(through shared groups: no chain of ties joins them)</span>' : '');
  else if (V.kind === 'zones') t = b('Places, factions inside') + ' <span class="muted">' + V.n + ' places · each unit in its first place and first faction</span>';
  else if (V.kind === 'command') t = b('Chain of command') + ' <span class="muted">serves, employs, worships · boss on top · ' + V.n + (V.n === 1 ? ' chart' : ' charts') + '</span>';
  else if (V.kind === 'gweb') { gwebCalc(V); const nb = V.bundles.reduce((q, x) => q + x.bx.ties.length, 0) + V.links.size;
    t = b(V.gk === 'faction' ? 'Faction web' : 'Place web') + '<div class="seg">' + [['faction', 'Factions'], ['place', 'Places']].map(k => '<button data-gwk="' + k[0] + '"' + (V.gk === k[0] ? ' class="on"' : '') + '>' + k[1] + '</button>').join('') + '</div>' +
      '<div class="seg">' + [['all', 'All ties'], ['f', 'Friendly'], ['h', 'Hostile']].map(k => '<button data-gws="' + k[0] + '"' + (V.side === k[0] ? ' class="on"' : '') + '>' + k[1] + '</button>').join('') + '</div>' +
      (V.nested ? '<button class="btn sm' + (V.fold ? ' on' : '') + '" data-gwt="fold" title="Count the groups inside a group as that group">Fold inside</button>' : '') +
      '<button class="btn sm' + (V.loners ? ' on' : '') + '" data-gwt="loners" title="Show units in no ' + (V.gk === 'faction' ? 'faction' : 'place') + ' as themselves">Loners</button><button class="btn sm" data-gwt="spread" title="Lay out again: friends together, enemies apart">Spread out</button>' +
      ' <span class="muted">' + V.nG + (V.nG === 1 ? ' group' : ' groups') + ' \u00b7 ' + nb + ' ties' + (V.hidden ? ' \u00b7 ' + V.hidden + ' with a unit in no ' + (V.gk === 'faction' ? 'faction' : 'place') + ' left out' : '') + '</span>'; }
  else if (V.kind === 'family') t = b('Family trees') + ' <span class="muted">made above, what they made below · family side by side · ' + V.n + (V.n === 1 ? ' tree' : ' trees') + '</span>';
  bar.innerHTML = '<span>' + t + '</span><button class="btn sm pri" data-vact="close">Close view</button>'; bar.hidden = false;
}
$('viewbar').addEventListener('click', e => { const h = e.target.closest('[data-hops]'); if (h) return viewFocus(VIEW.id, +h.dataset.hops);
  const gb = e.target.closest('[data-gwk], [data-gws], [data-gwt]'); if (gb && VIEW && VIEW.kind === 'gweb') { const V = VIEW;
    if (gb.dataset.gwt === 'spread') return gwebSpread();
    if (gb.dataset.gwk) V.gk = gb.dataset.gwk; else if (gb.dataset.gws) V.side = gb.dataset.gws; else V[gb.dataset.gwt] = !V[gb.dataset.gwt];
    if (sel && sel.kind === 'bundle') sel = null; renderAll(); if (gb.dataset.gwk || gb.dataset.gwt) fit(); return; }
  const a = e.target.closest('[data-vact]'); if (!a) return;
  if (a.dataset.vact === 'close') closeView(); else if (a.dataset.vact === 'pathFrom') { pathFrom = VIEW.id; toast('Now tap the unit to find the way to'); } });

/* ───────── THE GROUP WEB (2026-11-21, mondo: "see and group the faction relationships without the individual links showing") ─────────
   A view of the places or the factions only: every tie between their members is summed onto one line a kind between the two groups
   (rivals x4), a tie straight between two groups is drawn as itself. Its own spots per board and kind (B.gweb), so a layout stays;
   groups inside a group (the inspector's Inside) sit in its shade and move with it: that is how groups of groups are made. */
function gwebCalc(V) {
  const k = V.gk, grps = Object.values(B.nodes).filter(n => isGrp(n) && gkOf(n) === k);
  const topOf = g => { let p = g, s = 0; while (V.fold && parentOf(p) && s++ < 30) p = parentOf(p); return p; };
  const shown = new Set(grps.filter(g => !V.fold || !parentOf(g)).map(g => g.id)), ug = {};
  Object.values(B.links).forEach(l => { if (l.type !== 'member' || l.secret) return; const g = B.nodes[l.b], u = B.nodes[l.a]; if (!isGrp(g) || gkOf(g) !== k || !u || isGrp(u)) return; (ug[l.a] = ug[l.a] || new Set()).add(topOf(g).id); });
  const ends = id => { const n = B.nodes[id]; if (!n || n.kind === 'note') return []; if (isGrp(n)) return gkOf(n) === k ? [topOf(n).id] : []; if (ug[id]) return [...ug[id]]; return V.loners ? [id] : []; };
  const bm = {}, real = new Set(), lon = new Set(), inner = {}; let hidden = 0;
  Object.values(B.links).forEach(l => {
    if (l.type === 'member' || !B.nodes[l.a] || !B.nodes[l.b]) return;
    const sd = sideOf(l); if ((V.side === 'f' && sd !== 0) || (V.side === 'h' && sd !== 2)) return;
    const A = ends(l.a), Z = ends(l.b); if (!A.length || !Z.length) { hidden++; return; }
    [l.a, l.b].forEach((id, i) => { const e = i ? Z : A; if (e.length === 1 && e[0] === id && !isGrp(B.nodes[id])) lon.add(id); });
    if (A.length === 1 && Z.length === 1 && A[0] === l.a && Z[0] === l.b) { real.add(l.id); return; }
    A.forEach(a => Z.forEach(b => {
      if (a === b) { inner[a] = (inner[a] || 0) + 1; return; }
      const flip = a > b, x = flip ? b : a, y = flip ? a : b, key = 'bx:' + x + '|' + y + '|' + l.type;
      const o = bm[key] = bm[key] || { a: x, b: y, type: l.type, ab: 0, ba: 0, both: 0, ties: [] };
      if (o.ties.includes(l.id)) return; o.ties.push(l.id);
      if (l.dir === 'both') o.both++; else if ((l.dir === 'ab') !== flip) o.ab++; else o.ba++;
    }));
  });
  const bundles = Object.entries(bm).map(([id, o]) => ({ id, a: o.a, b: o.b, type: o.type, dir: o.both || (o.ab && o.ba) ? 'both' : o.ab ? 'ab' : 'ba', s: 2, sw: Math.min(11, 1.3 + 1.6 * Math.sqrt(o.ties.length)), label: '', bx: o }));
  const ids = [...shown].concat(V.loners ? [...lon] : []);
  B.gweb = B.gweb || {}; const st = B.gweb[k] = B.gweb[k] || {}, miss = ids.filter(id => !st[id]);
  if (miss.length) { const fixed = {}; ids.forEach(id => { if (st[id]) fixed[id] = { x: st[id][0], y: st[id][1] }; }); const p = gwebLayout(ids, bundles, real, fixed, V); miss.forEach(id => { st[id] = [p[id].x, p[id].y]; }); }
  V.pos = {}; ids.forEach(id => { V.pos[id] = { x: st[id][0], y: st[id][1] }; });
  V.links = real; V.bundles = bundles; V.hidden = hidden; V.inner = inner; V.nG = shown.size; V.nested = grps.some(g => parentOf(g));
  return V;
}
/* the spread: friends pull together, enemies push apart, a group stays by the group it is inside */
function gwebLayout(ids, bundles, real, fixed, V) {
  const n = ids.length, P = {}, W = {}, key = (a, b) => a < b ? a + '|' + b : b + '|' + a, R0 = Math.max(320, n * 70);
  ids.forEach((id, i) => { const f = fixed[id], a = i / Math.max(1, n) * Math.PI * 2; P[id] = f ? { x: f.x, y: f.y } : { x: Math.round(Math.cos(a) * R0), y: Math.round(Math.sin(a) * R0) }; });
  const fx = Object.keys(fixed); if (fx.length) { const c = fx.reduce((t, id) => ({ x: t.x + fixed[id].x / fx.length, y: t.y + fixed[id].y / fx.length }), { x: 0, y: 0 }); ids.forEach((id, i) => { if (!fixed[id]) { const a = i * 2.39996; P[id] = { x: Math.round(c.x + Math.cos(a) * R0 * 1.3), y: Math.round(c.y + Math.sin(a) * R0 * 1.3) }; } }); }
  const add = (a, b, w) => { if (!P[a] || !P[b]) return; W[key(a, b)] = (W[key(a, b)] || 0) + w; };
  bundles.forEach(q => { const s = sideOf(q); add(q.a, q.b, (s === 0 ? 1 : s === 2 ? -1 : .3) * Math.sqrt(q.bx.ties.length)); });
  real.forEach(id => { const l = B.links[id], s = sideOf(l); add(l.a, l.b, s === 0 ? 1.5 : s === 2 ? -1.5 : .4); });
  if (!V.fold) ids.forEach(id => { const p = B.nodes[id] && parentOf(B.nodes[id]); if (p && P[p.id]) add(id, p.id, 3); });
  /* Fruchterman-Reingold with a pull to the middle: friends attract (d^2 / K), enemies only push within reach */
  const K = 210; let temp = 420;
  for (let it = 0; it < 420; it++) {
    const F = {}; ids.forEach(id => { F[id] = { x: 0, y: 0 }; });
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = ids[i], b = ids[j], A = P[a], Bq = P[b]; let dx = Bq.x - A.x, dy = Bq.y - A.y; const d = Math.max(20, Math.hypot(dx, dy)); dx /= d; dy /= d;
      const w = W[key(a, b)] || 0; let f = -K * K / d;
      if (w > 0) f += Math.min(w, 4) * d * d / K * .5; else if (w < 0 && d < K * 3) f += Math.max(w, -4) * K * K / d * .6;
      F[a].x += dx * f; F[a].y += dy * f; F[b].x -= dx * f; F[b].y -= dy * f;
    }
    ids.forEach(id => { if (fixed[id]) return; const f = F[id], p = P[id]; f.x -= p.x * .9; f.y -= p.y * .9; const m = Math.hypot(f.x, f.y) || 1, st = Math.min(m, temp); p.x += f.x / m * st; p.y += f.y / m * st; });
    temp = Math.max(2, temp * .985);
  }
  ids.forEach(id => { P[id].x = Math.round(P[id].x); P[id].y = Math.round(P[id].y); });
  return P;
}
function openGweb() {
  const v = gwebCalc({ kind: 'gweb', gk: orgK(), side: 'all', fold: false, loners: false, pos: {} });
  if (!Object.keys(v.pos).length) { toast('No ' + (v.gk === 'faction' ? 'factions' : 'places') + ' on this board yet: + Group makes one'); return false; }
  return openView(v);
}
function gwebSpread() {
  if (!VIEW || VIEW.kind !== 'gweb') return; const ids = Object.keys(VIEW.pos), p = gwebLayout(ids, VIEW.bundles, VIEW.links, {}, VIEW);
  const st = B.gweb[VIEW.gk]; ids.forEach(id => { st[id] = [p[id].x, p[id].y]; }); commit(); fit();
}
/* who a picked pill or event lights up in the group web */
function gwebNear(id) { const s = new Set([id]); if (!VIEW || VIEW.kind !== 'gweb') return s; VIEW.bundles.forEach(q => { if (q.a === id) s.add(q.b); if (q.b === id) s.add(q.a); }); VIEW.links.forEach(lid => { const l = B.links[lid]; if (l && l.a === id) s.add(l.b); if (l && l.b === id) s.add(l.a); }); return s; }

/* ───────── THE TIMELINE (2026-11-21, mondo: "place events and link them to factions or groups/places or characters") ─────────
   Events per board (B.events: title, when (free text: Year 1999, Before the Fall), what happens, colour, refs = node ids on the board).
   The dock along the bottom shows them in order (t); drag a card sideways to move it in time. Rows: one, or one per faction / place
   (an event sits in the row of every group it names and the home group of every unit it names). Picking an event lights its units
   on the board; picking a unit or group lights its events. */
const tlOpen = () => !!S.ui.tl;
const evList = () => Object.values(B.events || {}).sort((a, b) => a.t - b.t || a.title.localeCompare(b.title));
const evRefs = ev => (ev.refs || []).filter(id => B.nodes[id] && B.nodes[id].kind !== 'note');
const eventsOf = id => evList().filter(ev => evRefs(ev).includes(id));
function evLight(ev) { const s = new Set(); evRefs(ev).forEach(id => { s.add(id); if (isGrp(B.nodes[id])) membersOf(id).forEach(m => s.add(m)); else groupsOf(id).forEach(g => s.add(g)); }); return s; }
function newEvent(refs) {
  B.events = B.events || {}; const L = evList(), after = sel && sel.kind === 'event' && B.events[sel.id], id = uid('e');
  const t = after ? (() => { const i = L.indexOf(after), nx = L[i + 1]; return nx ? (after.t + nx.t) / 2 : after.t + 1; })() : (L.length ? L[L.length - 1].t + 1 : 0);
  const r0 = (refs || []).filter(x => B.nodes[x]), g0 = r0.map(x => B.nodes[x]).find(isGrp);
  B.events[id] = { id, title: 'New event', when: '', t, text: '', refs: r0, col: g0 ? (g0.col || 0) : 5 };
  S.ui.tl = true; sel = { kind: 'event', id }; commit();
  $('roster').classList.remove('open'); if (narrow()) $('inspector').classList.add('open');
  setTimeout(() => { const i = $('evTitle'); if (i) { i.focus(); i.select(); } tlScrollTo(id); }, 0);
}
function selectEvent(id) { if (!B.events || !B.events[id]) return; if (!tlOpen()) { S.ui.tl = true; saveLocalSoon(); } select({ kind: 'event', id }); setTimeout(() => tlScrollTo(id), 0); }
function tlScrollTo(id) { const el = $('tlBody') && $('tlBody').querySelector('[data-ev="' + id + '"]'); if (el) { const b = $('tlBody'), x = el.offsetLeft - b.clientWidth / 2 + el.offsetWidth / 2; b.scrollTo({ left: Math.max(0, x), behavior: 'smooth' }); } }
function evMove(id, d) { const L = evList(), i = L.findIndex(e => e.id === id), j = i + d; if (i < 0 || j < 0 || j >= L.length) return; const x = L[i]; L.splice(i, 1); L.splice(j, 0, x); L.forEach((e, k) => { e.t = k; }); commit(); setTimeout(() => tlScrollTo(id), 0); }
function evFit(ev) { const ids = [...evLight(ev)].filter(id => !VIEW || VIEW.pos[id]); if (!ids.length) return toast('Nothing it names is on this view'); const r = stage.getBoundingClientRect(), b = bbox(ids), v = B.view, h = r.height - tlH(); const k = clamp(Math.min((r.width - 80) / (b.x1 - b.x0), (h - 80) / (b.y1 - b.y0)), .02, 1.15); v.k = k; v.x = r.width / 2 - (b.x0 + b.x1) / 2 * k; v.y = h / 2 - (b.y0 + b.y1) / 2 * k; applyView(); }
const tlH = () => tlOpen() && !$('timeline').hidden ? $('timeline').offsetHeight : 0;
const TL_W = 188, TL_ROW = 96, TL_LAB = 132;
function tlRows(L) {
  const mode = S.ui.tlRows === 'faction' || S.ui.tlRows === 'place' ? S.ui.tlRows : 'one';
  if (mode === 'one') return { mode, rows: [{ id: '', name: '', ev: L }] };
  const HM = homeMap(mode), rows = new Map(), none = { id: '_none', name: mode === 'faction' ? 'No faction' : 'No place', ev: [] };
  L.forEach(ev => { const gs = new Set(); evRefs(ev).forEach(id => { const n = B.nodes[id]; if (isGrp(n)) { if (gkOf(n) === mode) gs.add(id); } else if (HM[id]) gs.add(HM[id]); });
    if (!gs.size) none.ev.push(ev); gs.forEach(g => { if (!rows.has(g)) rows.set(g, { id: g, name: B.nodes[g].name, g: B.nodes[g], ev: [] }); rows.get(g).ev.push(ev); }); });
  const out = [...rows.values()]; if (none.ev.length) out.push(none); return { mode, rows: out };
}
function renderTimeline() {
  const el = $('timeline'); stage.classList.toggle('tlopen', tlOpen()); $('btnTl').classList.toggle('on', tlOpen());
  if (!tlOpen()) { el.hidden = true; return; }
  const L = evList(), R = tlRows(L), col = {}, sl = sel && sel.kind === 'node' ? sel.id : null, mine = sl ? new Set(eventsOf(sl).map(e => e.id)) : null, sb = $('tlBody'), sx = sb ? sb.scrollLeft : 0, sy = sb ? sb.scrollTop : 0;
  L.forEach((e, i) => { col[e.id] = i; });
  let h = '<div class="tlhead"><b>Timeline</b><span class="muted">' + L.length + (L.length === 1 ? ' event' : ' events') + (mine ? ' · ' + mine.size + ' with ' + esc(nm(sl)) : '') + '</span><span class="sp"></span>' +
    '<div class="seg" id="tlRowsSeg" title="Rows">' + [['one', 'One row'], ['faction', 'By faction'], ['place', 'By place']].map(m => '<button data-tlrows="' + m[0] + '"' + (R.mode === m[0] ? ' class="on"' : '') + '>' + m[1] + '</button>').join('') + '</div>' +
    '<button class="btn sm pri" data-tl="new">+ Event</button><button class="btn sm" data-tl="close" aria-label="Close timeline">Close</button></div>';
  const lab = R.mode !== 'one', w = (lab ? TL_LAB : 12) + Math.max(1, L.length) * TL_W + 20, hh = Math.max(1, R.rows.length) * TL_ROW + 8;
  h += '<div id="tlBody"><div class="tlin" style="width:' + w + 'px;height:' + hh + 'px">';
  R.rows.forEach((r, ri) => {
    const y = ri * TL_ROW + 4, xs = r.ev.map(e => (lab ? TL_LAB : 12) + col[e.id] * TL_W);
    if (xs.length) h += '<div class="tlline" style="top:' + (y + 44) + 'px;left:' + (xs[0] + 10) + 'px;width:' + (xs[xs.length - 1] - xs[0]) + 'px"></div>';
    if (lab) h += '<div class="tllab' + (r.g && gkOf(r.g) === 'faction' ? ' fac' : '') + (r.g ? '' : ' none') + '" style="top:' + y + 'px;--gc:' + (r.g ? gcol(r.g) : '#7a807a') + '"' + (r.g ? ' data-node="' + esc(r.id) + '"' : '') + '>' + esc(r.name) + '</div>';
    r.ev.forEach(e => { const rf = evRefs(e), cls = (sel && sel.kind === 'event' && sel.id === e.id ? ' sel' : '') + (mine ? (mine.has(e.id) ? ' hit' : ' dim') : '');
      h += '<div class="ev' + cls + '" data-ev="' + esc(e.id) + '" style="left:' + ((lab ? TL_LAB : 12) + col[e.id] * TL_W) + 'px;top:' + y + 'px;--gc:' + GCOL[e.col || 0] + '">' + (e.when ? '<small>' + esc(e.when) + '</small>' : '') + '<b>' + esc(e.title || 'Untitled') + '</b>' +
        (rf.length ? '<span class="evrefs">' + rf.slice(0, 3).map(id => { const n = B.nodes[id]; return isGrp(n) ? '<i class="g' + (gkOf(n) === 'faction' ? ' fac' : '') + '" style="--gc:' + gcol(n) + '">' + esc(n.name) + '</i>' : '<i>' + esc(nm(id)) + '</i>'; }).join('') + (rf.length > 3 ? '<i>+' + (rf.length - 3) + '</i>' : '') + '</span>' : '') + '</div>'; });
  });
  if (!L.length) h += '<div class="tlempty muted">No events yet.</div>';
  h += '</div></div>';
  el.innerHTML = h; el.hidden = false;
  const nb = $('tlBody'); nb.scrollLeft = sx; nb.scrollTop = sy; tlPin();
}
let tdrag = null;
$('timeline').addEventListener('click', e => {
  const b = e.target.closest('[data-tl], [data-tlrows], .tllab[data-node]'); if (!b) return;
  if (b.dataset.tlrows) { S.ui.tlRows = b.dataset.tlrows; saveLocalSoon(); renderTimeline(); return; }
  if (b.dataset.node) { select({ kind: 'node', id: b.dataset.node }); if ((!VIEW || VIEW.pos[b.dataset.node]) && !offK(B.nodes[b.dataset.node])) centreOn(b.dataset.node); return; }
  if (b.dataset.tl === 'new') newEvent(sel && sel.kind === 'node' && B.nodes[sel.id] && B.nodes[sel.id].kind !== 'note' ? [sel.id] : []);
  else if (b.dataset.tl === 'close') { S.ui.tl = false; saveLocalSoon(); renderTimeline(); }
});
$('timeline').addEventListener('pointerdown', e => {
  const c = e.target.closest('.ev'); if (!c || e.button > 0) return;
  tdrag = { id: c.dataset.ev, el: c, sx: e.clientX, x0: c.offsetLeft, moved: false, pid: e.pointerId }; try { c.setPointerCapture(e.pointerId); } catch (err) {}
});
$('timeline').addEventListener('pointermove', e => {
  if (!tdrag || tdrag.pid !== e.pointerId) return; const dx = e.clientX - tdrag.sx;
  if (!tdrag.moved) { if (Math.abs(dx) < 6) return; tdrag.moved = true; tdrag.el.classList.add('drag'); }
  tdrag.el.style.left = (tdrag.x0 + dx) + 'px';
});
function tlEnd(e) {
  if (!tdrag || tdrag.pid !== e.pointerId) return; const d = tdrag; tdrag = null;
  if (!d.moved) { selectEvent(d.id); return; }
  if (e.type === 'pointercancel') { renderTimeline(); return; }
  const L = evList(), i = L.findIndex(q => q.id === d.id), lab = tlRows(L).mode !== 'one', j = clamp(Math.round((d.el.offsetLeft - (lab ? TL_LAB : 12)) / TL_W), 0, L.length - 1);
  if (i < 0 || i === j) { renderTimeline(); return; }
  const x = L[i]; L.splice(i, 1); L.splice(j, 0, x); L.forEach((q, k) => { q.t = k; }); sel = { kind: 'event', id: d.id }; commit();
}
$('timeline').addEventListener('scroll', e => { if (e.target.id === 'tlBody') tlPin(); }, true);
function tlPin() { const b = $('tlBody'); if (b) b.querySelectorAll('.tllab').forEach(l => { l.style.transform = 'translateX(' + b.scrollLeft + 'px)'; }); }
$('timeline').addEventListener('pointerup', tlEnd); $('timeline').addEventListener('pointercancel', tlEnd);
$('timeline').addEventListener('wheel', e => { const b = e.target.closest('#tlBody'); if (!b) return; if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && b.scrollHeight <= b.clientHeight + 2) { b.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
$('btnTl').addEventListener('click', () => { S.ui.tl = !tlOpen(); saveLocalSoon(); renderTimeline(); });
$('btnGweb').addEventListener('click', () => { if (VIEW && VIEW.kind === 'gweb') closeView(); else openGweb(); });
/* the event picker: anything on the board, any roster unit, any place in the game */
function evPicks(evId) {
  PICK = new Map(); const ev = B.events[evId], have = new Set(ev ? ev.refs : []);
  const add = (v, o) => { if (PICK.has(v)) v += ' (' + (o.id || o.e || '').replace(/^[rs]:/, '') + ')'; if (!PICK.has(v)) PICK.set(v, o); };
  Object.values(B.nodes).filter(g => isGrp(g) && !have.has(g.id)).map(g => [pathOf(g) + (gkOf(g) === 'faction' ? ' (faction)' : ' (place)'), g.id]).sort((a, b) => a[0].localeCompare(b[0])).forEach(([v, id]) => add(v, { id }));
  Object.values(B.nodes).filter(n => n.kind !== 'note' && !isGrp(n) && !have.has(n.id)).map(n => { const o = info(n); return [o.name + (n.nick && o.gname && o.gname !== o.name ? ' (' + o.gname + ')' : ''), n.id]; }).sort((a, b) => a[0].localeCompare(b[0])).forEach(([v, id]) => add(v, { id }));
  ENTS.filter(e => !B.nodes[e.id]).slice().sort((a, b) => a.n.localeCompare(b.n)).forEach(e => add(e.n + ' (from the roster)', { e: e.id }));
  PL.zones.forEach(z => { const game = (v, src, name, a) => { if (placeOnBoard(src, name)) return; add(v + ' (from the game)', { m: a }); };
    game(z.n, placeSrc(z), z.n, [z.k, null, null]); z.d.forEach(d => { const s = subOf(z, d); game(z.n + ' › ' + (s ? s.n + ' › ' : '') + d.n, placeSrc(z, d.k), d.n, [z.k, d.k, null]); }); });
  return [...PICK.keys()];
}
function evPickChosen(t) {
  const p = PICK.get(t.value), ev = sel && sel.kind === 'event' && B.events[sel.id]; if (!p || !ev) return false;
  let id = p.id;
  if (!id && p.e) { const e = ENT[p.e], q = freeSpot(viewCentre(), takenList()); id = e.id; B.nodes[id] = e.kind === 'cast' ? { id, kind: 'cast', cast: e.c.id, x: q.x, y: q.y, note: '' } : Object.assign({ id, kind: 'race', race: e.r.k, x: q.x, y: q.y, note: '' }, e.r.v.length > 1 ? { g: e.v.g } : {}); }
  if (!id && p.m) { id = addFromMap(p.m[0], p.m[1], p.m[2], false); sel = { kind: 'event', id: ev.id }; }
  if (!id) return true;
  if (!ev.refs.includes(id)) ev.refs.push(id); commit(); toast(nm(id) + ' is linked to ' + (ev.title || 'the event'));
  setTimeout(() => { const i = $('pickEv'); if (i) i.focus(); }, 0); return true;
}

/* ───────── pointer handling on the board ───────── */
const ptrs = new Map(); let drag = null, pinch = null, raf = 0;
/* every unit tied to this one, through any chain of ties */
function groupOf(id) { const seen = new Set([id]), q = [id], adj = {}; Object.values(B.links).forEach(l => { if (l.type === 'member') return; (adj[l.a] = adj[l.a] || []).push(l.b); (adj[l.b] = adj[l.b] || []).push(l.a); }); while (q.length) (adj[q.shift()] || []).forEach(o => { if (!seen.has(o) && B.nodes[o]) { seen.add(o); q.push(o); } }); return [...seen]; }
function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; }
function setMulti(ids) { multi = new Set(ids.filter(id => B.nodes[id])); renderNodes(); }
function nodeAt(p, not) { if (flowOn() && FLW) { const ex = new Set([not].concat(isEv(B.nodes[not]) ? flowDesc(not) : [])), hit = flowHit(p, ex); if (hit) return hit; } let best = null, bd = 46; Object.values(B.nodes).forEach(n0 => { if (n0.kind === 'note' || n0.id === not || (VIEW && !VIEW.pos[n0.id]) || offK(n0) || (flowOn() && FLW && FLW.inside.has(n0.id))) return; const n = Object.assign({}, n0, vp(n0)); const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bd) { bd = d; best = n.id; } }); return best; }
stage.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button > 1) return;
  const t = e.target;
  if (t.closest('.overlay') || t.closest('#tagedit')) return;
  const copyEl = t.closest('.copy');
  if (copyEl && e.button === 0 && !linkMode) { closeMenus(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { stage.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault(); const c = CP.find(q => q.l.id === copyEl.dataset.cid); if (!c) return; const p0 = toWorld(e.clientX, e.clientY); drag = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, kind: 'node', nid: c.u.id, px: p0.x, py: p0.y, grp: [], cps: [{ lid: c.l.id, x: c.x, y: c.y }], copy: true }; return; }
  const fcEl = flowOn() ? t.closest('.fchip') : null, feEl = flowOn() && !fcEl ? t.closest('.fcard') : null;
  if (feEl && e.button === 0 && t.closest('[data-ffold]')) { const n = B.nodes[t.closest('[data-ffold]').dataset.ffold]; if (n) { if (n.fold) delete n.fold; else n.fold = 1; commit(); } e.preventDefault(); return; }
  if ((fcEl || feEl) && e.button === 0 && !ptrs.size) {
    closeMenus(); const ae0 = document.activeElement; if (ae0 && /INPUT|TEXTAREA|SELECT/.test(ae0.tagName)) ae0.blur();
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { stage.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault();
    const p0 = toWorld(e.clientX, e.clientY), base = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, px: p0.x, py: p0.y }, onH = !!t.closest('.handle');
    if (feEl && (linkMode || e.shiftKey || onH)) drag = Object.assign(base, { kind: 'link', from: feEl.dataset.fe, tap: linkMode && !onH });
    else if (fcEl) drag = Object.assign(base, { kind: 'fchip', nid: fcEl.dataset.fn, lid: fcEl.dataset.fl, els: [fcEl] });
    else { const id = feEl.dataset.fe; drag = Object.assign(base, { kind: 'fcard', nid: id, els: [...nodesEl.querySelectorAll('[data-fe="' + id + '"], [data-anc~="' + id + '"]')], ex: new Set([id].concat(flowDesc(id))) }); }
    return;
  }
  const nodeEl = t.closest('.node:not(.copy)'), noteEl = t.closest('.note'), tagEl = t.closest('.tag'), edgeEl = t.closest('.edge'), onHandle = !!t.closest('.handle');
  const nid = nodeEl ? nodeEl.dataset.id : noteEl ? noteEl.dataset.id : null, lid = tagEl ? tagEl.dataset.id : edgeEl ? edgeEl.getAttribute('data-id') : null;
  if (noteEl && t.tagName === 'TEXTAREA') { if (!sel || sel.id !== nid) { sel = { kind: 'node', id: nid }; noteEl.classList.add('sel'); drawEdges(); renderPanels(); } return; }
  closeMenus();
  const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) ae.blur();
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  e.preventDefault();
  if (ptrs.size === 2) { const a = [...ptrs.values()]; if (drag && drag.kind === 'node' && drag.moved) commit(); drag = null; clearTemp(); pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, k: B.view.k, cx: (a[0].x + a[1].x) / 2, cy: (a[0].y + a[1].y) / 2 }; return; }
  if (ptrs.size > 2) return;
  const p = toWorld(e.clientX, e.clientY), base = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
  if (VIEW && VIEW.kind === 'gweb' && nodeEl && nid && VIEW.pos[nid] && e.button === 0 && (linkMode || e.shiftKey || onHandle)) { drag = Object.assign(base, { kind: 'link', from: nid, tap: linkMode && !onHandle }); return; }
  if (VIEW) { if (nid && e.button === 0 && VIEW.pos[nid]) { const ids = VIEW.kind === 'gweb' && !VIEW.fold && isGrp(B.nodes[nid]) && !e.altKey ? [nid].concat(descOf(nid).map(k => k.id)).filter(id => VIEW.pos[id]) : [nid]; drag = Object.assign(base, { kind: 'vnode', nid, px: p.x, py: p.y, grp: ids.map(id => ({ id, x: VIEW.pos[id].x, y: VIEW.pos[id].y })) }); } else if (lid && e.button === 0) drag = Object.assign(base, { kind: 'edge', lid, vx: B.view.x, vy: B.view.y }); else drag = Object.assign(base, { kind: 'pan', vx: B.view.x, vy: B.view.y }); return; }
  if (nodeEl && e.button === 0 && (linkMode || e.shiftKey || onHandle)) drag = Object.assign(base, { kind: 'link', from: nid, tap: linkMode && !onHandle });
  else if (nid && e.button === 0) { const n = B.nodes[nid], gset = isGrp(n) && isOrgGrp(n) !== e.altKey ? [n].concat(descOf(nid)) : null, HMd = gset ? homeMap(orgK()) : null, grp = gset ? [...new Set(gset.map(g => g.id).concat(...gset.map(g => Object.values(B.links).filter(l => l.type === 'member' && l.b === g.id && !l.secret && (HMd[l.a] === g.id || !isOrgGrp(g) || isGrp(B.nodes[l.a]))).map(l => l.a))))] : isGrp(n) ? [nid] : e.altKey && n.kind !== 'note' ? groupOf(nid) : multi.has(nid) ? [...multi].filter(id => B.nodes[id]) : [nid]; const gids = gset ? new Set(gset.map(g => g.id)) : null; drag = Object.assign(base, { kind: 'node', nid, px: p.x, py: p.y, grp: grp.filter(id => B.nodes[id]).map(id => ({ id, x: B.nodes[id].x, y: B.nodes[id].y })), cps: gids ? CP.filter(c => gids.has(c.g.id)).map(c => ({ lid: c.l.id, x: c.x, y: c.y })) : [] }); }
  else if (lid && e.button === 0) drag = Object.assign(base, { kind: 'edge', lid, vx: B.view.x, vy: B.view.y });
  else if (e.button === 0 && (groupMode || e.altKey)) drag = Object.assign(base, { kind: 'lasso', pts: [p] });
  else drag = Object.assign(base, { kind: 'pan', vx: B.view.x, vy: B.view.y });
});
function clearTemp() { if (FLW) FLW.drag = null; const t = $('temp'); if (t) t.setAttribute('d', ''); stage.classList.remove('linking', 'panning'); nodesEl.querySelectorAll('.node.drop, .node.grab, .fcard.drop').forEach(n => n.classList.remove('drop', 'grab')); }
stage.addEventListener('pointermove', e => {
  const P = ptrs.get(e.pointerId); if (!P) return; P.x = e.clientX; P.y = e.clientY;
  if (pinch) { const a = [...ptrs.values()]; if (a.length < 2) return; const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, cx = (a[0].x + a[1].x) / 2, cy = (a[0].y + a[1].y) / 2; B.view.x += cx - pinch.cx; B.view.y += cy - pinch.cy; pinch.cx = cx; pinch.cy = cy; zoomAt(cx, cy, (pinch.k * d / pinch.d) / B.view.k); return; }
  if (!drag || drag.pid !== e.pointerId) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (!drag.moved) { if (Math.hypot(dx, dy) < 5) return; drag.moved = true; if (drag.kind === 'link') stage.classList.add('linking'); if (drag.kind === 'pan' || drag.kind === 'edge') stage.classList.add('panning'); }
  const p = toWorld(e.clientX, e.clientY);
  if (drag.kind === 'pan' || drag.kind === 'edge') { B.view.x = drag.vx + dx; B.view.y = drag.vy + dy; applyView(); }
  else if (drag.kind === 'vnode') { if (!VIEW) return; drag.grp.forEach(g => { const q = VIEW.pos[g.id]; if (!q) return; q.x = Math.round(g.x + p.x - drag.px); q.y = Math.round(g.y + p.y - drag.py); if (VIEW.kind === 'gweb' && B.gweb && B.gweb[VIEW.gk]) B.gweb[VIEW.gk][g.id] = [q.x, q.y]; const el = elById.get(g.id); if (el) { el.style.left = q.x + 'px'; el.style.top = q.y + 'px'; } }); if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawEdges(); }); }
  else if (drag.kind === 'fcard' || drag.kind === 'fchip') {
    const mx = p.x - drag.px, my = p.y - drag.py; drag.els.forEach(el => { el.style.transform = 'translate(' + mx + 'px,' + my + 'px)'; el.classList.add('grab'); });
    if (drag.kind === 'fcard' && FLW) { FLW.drag = { ids: drag.ex, dx: mx, dy: my }; if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawEdges(); }); }
    const hit = flowHit(p, drag.ex); nodesEl.querySelectorAll('.fcard.drop').forEach(n => n.classList.remove('drop')); if (hit && elById.get(hit)) elById.get(hit).classList.add('drop');
  }
  else if (drag.kind === 'node') {
    const mx = p.x - drag.px, my = p.y - drag.py;
    drag.grp.forEach(g => { const n = B.nodes[g.id]; if (!n) return; n.x = Math.round(g.x + mx); n.y = Math.round(g.y + my); const el = elById.get(n.id); if (el) { el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; if (drag.grp.length > 1) el.classList.add('grab'); } });
    (drag.cps || []).forEach(c => { const l = B.links[c.lid]; if (!l) return; l.cx = Math.round(c.x + mx); l.cy = Math.round(c.y + my); const el = elById.get('cp:' + c.lid); if (el) { el.style.left = l.cx + 'px'; el.style.top = l.cy + 'px'; } const q = CP.find(z => z.l.id === c.lid); if (q) { q.x = l.cx; q.y = l.cy; } });
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawEdges(); });
  } else if (drag.kind === 'lasso') {
    drag.pts.push(p); $('temp').setAttribute('d', 'M' + drag.pts.map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('L') + 'Z');
  } else if (drag.kind === 'link') {
    const a = vp(B.nodes[drag.from]), hit = nodeAt(p, drag.from), q = hit ? vp(B.nodes[hit]) : p;
    $('temp').setAttribute('d', 'M' + a.x + ' ' + a.y + 'L' + q.x + ' ' + q.y);
    nodesEl.querySelectorAll('.node.drop').forEach(n => n.classList.remove('drop')); if (hit && elById.get(hit)) elById.get(hit).classList.add('drop');
  }
});
let lastTap = { id: null, t: 0 };
function tapNode(id) { if (pathFrom && pathFrom !== id && B.nodes[id] && B.nodes[id].kind !== 'note') { const a = pathFrom; pathFrom = null; viewPath(a, id); return; } select({ kind: 'node', id }); }
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if (pinch) { if (ptrs.size < 2) pinch = null; drag = null; return; }
  if (!drag || drag.pid !== e.pointerId) return;
  const d = drag; drag = null; clearTemp();
  if (e.type === 'pointercancel') { if (d.kind === 'node' && d.moved) commit(); if (d.kind === 'fcard' || d.kind === 'fchip') renderNodes(); return; }
  if (d.kind === 'lasso') { if (d.moved && d.pts.length > 2) { setMulti(Object.values(B.nodes).filter(n => !offK(n) && inPoly(n.x, n.y, d.pts)).map(n => n.id)); if (sel) select(null); } else if (multi.size) setMulti([]); return; }
  if (d.kind === 'vnode') { if (!d.moved) tapNode(d.nid); else if (VIEW && VIEW.kind === 'gweb') commit({ light: true }); }
  else if (d.kind === 'fcard') { if (!d.moved) tapNode(d.nid); else { const p = toWorld(e.clientX, e.clientY); flowDropCard(d.nid, p.x - d.px, p.y - d.py, p); } }
  else if (d.kind === 'fchip') { if (!d.moved) tapNode(d.nid); else flowDropChip(d, toWorld(e.clientX, e.clientY), e.altKey || e.ctrlKey || e.metaKey); }
  else if (d.kind === 'node') { if (d.moved) { sel = { kind: 'node', id: d.nid }; if (flowOn() && d.grp.length === 1 && B.nodes[d.nid] && B.nodes[d.nid].kind !== 'note' && !isEv(B.nodes[d.nid])) { const T = flowHit(toWorld(e.clientX, e.clientY)); if (T) joinGroup(d.nid, T); } commit(); } else tapNode(d.nid); }
  else if (d.kind === 'link') {
    if (d.moved) { const pw = toWorld(e.clientX, e.clientY), hit = nodeAt(pw, d.from); if (hit) createLink(d.from, hit); else if (flowOn() && isEv(B.nodes[d.from])) flowNew(d.from, null, 'then', pw); }
    else if (d.tap) { if (pendingSrc && pendingSrc !== d.from) createLink(pendingSrc, d.from); else { pendingSrc = pendingSrc === d.from ? null : d.from; renderNodes(); if (pendingSrc) toast('Now tap the unit to tie ' + nm(d.from) + ' to'); } }
    else select({ kind: 'node', id: d.from });
  }
  else if (d.kind === 'edge' && /^bx:/.test(d.lid)) { if (!d.moved) select({ kind: 'bundle', id: d.lid }); }
  else if (d.kind === 'edge') { if (!d.moved) { const now = Date.now(), dbl = lastTap.id === d.lid && now - lastTap.t < 420; lastTap = { id: d.lid, t: now }; select({ kind: 'link', id: d.lid }); if (dbl) startEdit(d.lid); } }
  else if (!d.moved) { if (pendingSrc) { pendingSrc = null; } multi.clear(); if (sel) select(null); else renderNodes(); }
}
stage.addEventListener('pointerup', endPtr); stage.addEventListener('pointercancel', endPtr);
stage.addEventListener('wheel', e => { if (e.target.closest('.overlay')) return; e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))); }, { passive: false });
nodesEl.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA') { const el = e.target.closest('.note'), n = el && B.nodes[el.dataset.id]; if (n) { n.text = e.target.value; autosize(e.target); saveLocalSoon(); } } });
nodesEl.addEventListener('change', e => { if (e.target.tagName === 'TEXTAREA') { touch(); pushHist(); saveLocal(); flushSoon(); updateButtons(); } });
$('zin').onclick = () => { const r = stage.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.25); };
$('zout').onclick = () => { const r = stage.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, .8); };
$('zfit').onclick = () => fit();

/* ───────── roster events ───────── */
let rdrag = null, swallow = false;
$('rlist').addEventListener('pointerdown', e => { const t = e.target.closest('.tile'); if (!t || e.pointerType === 'touch' || e.button !== 0) return; rdrag = { k: t.dataset.id, sx: e.clientX, sy: e.clientY, on: false }; });
window.addEventListener('pointermove', e => {
  if (!rdrag) return; const g = $('ghost');
  if (!rdrag.on) { if (Math.hypot(e.clientX - rdrag.sx, e.clientY - rdrag.sy) < 7) return; rdrag.on = true; if (rdrag.gi) g.innerHTML = '<span class="gpill' + (rdrag.gi.gk === 'faction' ? ' fac' : '') + '" style="--gc:' + (/^#[0-9a-f]{6}$/i.test(rdrag.gi.hex) ? rdrag.gi.hex : GCOL[rdrag.gi.col] || GCOL[0]) + '">' + esc(rdrag.gi.name) + '</span>'; else { const en = ENT[rdrag.k]; g.innerHTML = picHTML({ t: en.t, img: en.img, ip: en.ip, ini: initials(en.n) }); } g.hidden = false; }
  if (flowOn()) { const r = stage.getBoundingClientRect(), hit = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom ? flowHit(toWorld(e.clientX, e.clientY)) : null; nodesEl.querySelectorAll('.fcard.drop').forEach(n => { if (n.dataset.fe !== hit) n.classList.remove('drop'); }); if (hit && elById.get(hit)) elById.get(hit).classList.add('drop'); }
  g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
});
window.addEventListener('pointerup', e => {
  if (!rdrag) return; const d = rdrag; rdrag = null; $('ghost').hidden = true; if (!d.on) return;
  swallow = true; setTimeout(() => { swallow = false; }, 0);
  const r = stage.getBoundingClientRect();
  nodesEl.querySelectorAll('.fcard.drop').forEach(n => n.classList.remove('drop'));
  if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom && d.gi) { gpanelPut(d.gi, toWorld(e.clientX, e.clientY)); return; }
  if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom && flowOn()) { const at = toWorld(e.clientX, e.clientY), T = flowHit(at); if (T) { flowPut(d.k, T); return; } }
  if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { if (B.nodes[d.k]) { toast(ENT[d.k].n + ' is already on this board'); select({ kind: 'node', id: d.k }); } else addEntries([d.k], toWorld(e.clientX, e.clientY)); }
});
$('rlist').addEventListener('click', e => {
  if (swallow) return;
  const g = e.target.closest('[data-addgroup]'); if (g) { const grp = $('rlist')._groups[+g.dataset.addgroup]; if (!addEntries(grp.list.map(x => x.id))) toast('All of these are already on the board'); return; }
  const t = e.target.closest('.tile'); if (!t) return; const k = t.dataset.id;
  if (flowOn() && sel && sel.kind === 'node' && isEv(B.nodes[sel.id])) { flowPut(k, sel.id); return; }
  if (B.nodes[k] && pathFrom && pathFrom !== k) tapNode(k); else if (B.nodes[k]) { select({ kind: 'node', id: k }); centreOn(k); } else addEntries([k]);
  if (window.matchMedia('(max-width: 860px)').matches && !e.shiftKey) toast(ENT[k].n + ' pinned');
});
$('q').addEventListener('input', e => { rf.q = e.target.value.trim().toLowerCase(); renderRoster(); });
$('fchips').addEventListener('click', e => { const c = e.target.closest('[data-f]'); if (!c) return; const f = c.dataset.f; if (rf.fac.has(f)) rf.fac.delete(f); else rf.fac.add(f); renderRoster(); });
$('whereSel').addEventListener('change', e => { rf.where = e.target.value; renderRoster(); });
$('groupSel').addEventListener('change', e => { S.ui.group = e.target.value; saveLocalSoon(); renderRoster(); });
$('addShown').addEventListener('click', () => { addEntries(shown.slice()); });

/* ───────── inspector + popover events ───────── */
function panelClick(e) {
  if (e.target.closest('select')) return;
  const b = e.target.closest('button, li'); if (!b) return;
  if (b.dataset.lcol) { const l = sel && sel.kind === 'link' && B.links[sel.id]; if (l) { l.col = +b.dataset.lcol; l.choice = true; commit(); } return; }
  if (b.dataset.sheet) { sheetOpen(b.dataset.sheet); return; }
  if (e.target.closest('[data-gsecret]')) { const l = B.links[e.target.closest('[data-gsecret]').dataset.gsecret]; if (l) { if (l.secret) delete l.secret; else l.secret = true; } return commit(); }
  if (e.target.closest('[data-unlink]')) { delete B.links[e.target.closest('[data-unlink]').dataset.unlink]; return commit(); }
  if (b.dataset.ltype) return setLink({ type: b.dataset.ltype });
  if (b.dataset.ldir) return setLink({ dir: b.dataset.ldir });
  if (b.dataset.lstr) return setLink({ s: +b.dataset.lstr });
  if (b.dataset.unlink) { e.stopPropagation(); delete B.links[b.dataset.unlink]; return commit(); }
  if (b.dataset.gk) { const n = B.nodes[sel.id], fb = b.dataset.gk === 'flash'; n.gk = fb ? 'event' : b.dataset.gk; if (fb) n.fb = 1; else delete n.fb; planFb(n); return commit(); }
  if (b.dataset.gcol) { B.nodes[sel.id].col = +b.dataset.gcol; delete B.nodes[sel.id].hex; return commit(); }
  if (b.dataset.link) { select({ kind: 'link', id: b.dataset.link }); return; }
  if (b.dataset.evunref) { const ev = sel && B.events && B.events[sel.id]; if (ev) { ev.refs = ev.refs.filter(r => r !== b.dataset.evunref); commit(); } return; }
  if (b.dataset.evcol) { const ev = sel && B.events && B.events[sel.id]; if (ev) { ev.col = +b.dataset.evcol; commit(); } return; }
  if (b.dataset.ev) { selectEvent(b.dataset.ev); return; }
  if (b.dataset.node) { select({ kind: 'node', id: b.dataset.node }); if ((!VIEW || VIEW.pos[b.dataset.node]) && !offK(B.nodes[b.dataset.node])) centreOn(b.dataset.node); return; }
  if (b.dataset.notecol) { B.nodes[sel.id].color = b.dataset.notecol; return commit(); }
  if (b.dataset.kd) { if (sel && isEv(B.nodes[sel.id])) flowKdir(sel.id, b.dataset.kd); return; }
  act(b.dataset.act);
}
$('inspector').addEventListener('click', panelClick);
$('linkpop').addEventListener('click', panelClick);
$('linkpop').addEventListener('pointerdown', e => { if (editing) e.preventDefault(); });
$('banner').addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.act); });
$('inspector').addEventListener('input', e => {
  const t = e.target;
  if (/^pick(Grp|Unit|Ev)$/.test(t.id)) { pickSel = 0; pickList(t); return; }
  { const ev = sel && sel.kind === 'event' && B.events && B.events[sel.id]; if (ev && /^ev(Title|When|Text)$/.test(t.id)) { ev[t.id === 'evTitle' ? 'title' : t.id === 'evWhen' ? 'when' : 'text'] = t.value; if (t.id !== 'evText') renderTimeline(); saveLocalSoon(); return; } }
  if (t.id === 'insLabel' && sel && B.links[sel.id]) { B.links[sel.id].label = t.value; drawEdges(); }
  else if (t.id === 'insNote' && sel && B.nodes[sel.id]) B.nodes[sel.id].note = t.value;
});
$('inspector').addEventListener('change', e => {
  const t = e.target, n = sel && sel.kind === 'node' && B.nodes[sel.id];
  if (/^pick(Grp|Unit|Ev)$/.test(t.id)) return;
  if (t.dataset.frole) { const l = B.links[t.dataset.frole]; if (l) { if (FROLE[t.value]) l.role = t.value; else delete l.role; commit(); } return; }
  if (t.id === 'insChoice') { const l = sel && sel.kind === 'link' && B.links[sel.id]; if (l) { if (t.checked) { l.choice = true; if (l.col == null) l.col = 0; } else { delete l.choice; delete l.col; } commit(); } return; }
  if (/^ev(Title|When|Text)$/.test(t.id)) { const ev = sel && B.events && B.events[sel.id]; if (ev) { ev.title = ev.title.trim(); ev.when = ev.when.trim(); } commit({ light: true }); renderTimeline(); return; }
  if (t.id === 'insLabel' && sel && B.links[sel.id]) { B.links[sel.id].label = t.value.trim(); return commit({ light: true }); }
  if (t.id === 'insNote') return flowOn() ? commit() : commit({ light: true });
  if (t.id === 'insSecret') return setLink({ secret: t.checked });
  if (t.id === 'tieFrom' || t.id === 'tieUntil') { const l = sel && sel.kind === 'link' && B.links[sel.id]; if (l) { const k = t.id === 'tieFrom' ? 'from' : 'until'; if (t.value) l[k] = t.value; else delete l[k]; commit(); } return; }
  if (t.id === 'evCh') { const ev = sel && sel.kind === 'event' && B.events && B.events[sel.id]; if (ev) { if (t.value) ev.ch = t.value; else delete ev.ch; commit({ light: true }); } return; }
  if (!n) return;
  if (t.id === 'gParent') { if (t.value) n.parent = t.value; else delete n.parent; return commit(); }
  if (t.id === 'cNick') { const v = t.value.trim(); if (v && v !== info(Object.assign({}, n, { nick: '' })).gname) n.nick = v; else delete n.nick; } else if (t.id === 'cName') n.name = t.value.trim() || 'Unnamed'; else if (t.id === 'cSub') n.sub = t.value.trim(); else if (t.id === 'cShape') n.shape = t.value; else if (t.id === 'cFaction') n.faction = t.value; else if (t.id === 'cRace') { if (t.value) n.race = t.value; else delete n.race; } else return;
  commit();
});

/* THE PICK LIST (2026-11-21, mondo: "typing the name of a character to add them to a place/group does not seem to be working"):
   the browser's own datalist only matches the start of a word, so a unit with a story name ("Madame Zora (Fortune Teller (F))") never
   came up for "fortune". Our own list: every word typed may sit anywhere in the name, the game name or the race key. */
const pnorm = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function pickText(v) { const p = PICK.get(v) || {}, n = p.id && B.nodes[p.id], e = p.e && ENT[p.e]; let x = v;
  if (n && n.kind !== 'note') { const o = info(n); x += ' ' + (o.gname || '') + ' ' + (n.race || '') + ' ' + (n.cast || ''); }
  if (e) x += ' ' + e.n + ' ' + (e.r ? e.r.k : e.c ? e.c.id : ''); return pnorm(x); }
let pickSel = 0;
function pickList(t) {
  const box = t.closest('label') && t.closest('label').nextElementSibling; if (!box || !box.classList.contains('pickl')) return;
  const q = pnorm(t.value), ws = q ? q.split(' ') : [];
  const hits = [...PICK.keys()].map(v => { const tx = pickText(v), lv = pnorm(v); if (!ws.every(w => tx.includes(w))) return null; return { v, r: !q ? 3 : lv.startsWith(q) ? 0 : ws.every(w => (' ' + tx).includes(' ' + w)) ? 1 : 2 }; }).filter(Boolean)
    .sort((a, b) => a.r - b.r || a.v.localeCompare(b.v)).slice(0, 60);
  pickSel = clamp(pickSel, 0, Math.max(0, hits.length - 1));
  box.innerHTML = hits.length ? hits.map((h, i) => '<div class="po' + (i === pickSel ? ' on' : '') + '" role="option" data-pv="' + esc(h.v) + '">' + esc(h.v) + '</div>').join('') : '<div class="po none">No match</div>';
  const was = box.hidden; box.hidden = false; if (was) box.scrollIntoView({ block: 'nearest' }); const on = box.querySelector('.po.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function pickTake(t, v) { t.value = v; const box = t.closest('label').nextElementSibling; if (box) box.hidden = true; if (t.id === 'pickEv') evPickChosen(t); else pickChosen(t); }
$('inspector').addEventListener('focusin', e => { if (/^pick(Grp|Unit|Ev)$/.test(e.target.id)) { pickSel = 0; pickList(e.target); } });
$('inspector').addEventListener('focusout', e => { if (/^pick(Grp|Unit|Ev)$/.test(e.target.id)) { const t = e.target; setTimeout(() => { const box = t.closest('label') && t.closest('label').nextElementSibling; if (box && document.activeElement !== t) box.hidden = true; }, 150); } });
$('inspector').addEventListener('keydown', e => { const t = e.target; if (!/^pick(Grp|Unit|Ev)$/.test(t.id)) return; const box = t.closest('label').nextElementSibling, n = box ? box.querySelectorAll('.po[data-pv]').length : 0;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pickSel = clamp(pickSel + (e.key === 'ArrowDown' ? 1 : -1), 0, Math.max(0, n - 1)); pickList(t); }
  else if (e.key === 'Enter') { e.preventDefault(); const on = box && box.querySelector('.po.on[data-pv]'); if (on) pickTake(t, on.dataset.pv); }
  else if (e.key === 'Escape') { if (box) box.hidden = true; e.stopPropagation(); } });
$('inspector').addEventListener('mousedown', e => { const o = e.target.closest('.po[data-pv]'); if (!o) return; e.preventDefault(); const box = o.closest('.pickl'), t = box.previousElementSibling.querySelector('input'); pickTake(t, o.dataset.pv); });

/* ───────── menus, modal, bar ───────── */
function closeMenus() { document.querySelectorAll('.menu').forEach(m => { m.hidden = true; }); }
[['btnBoardMenu', 'boardMenu'], ['btnArrange', 'arrangeMenu'], ['btnFile', 'fileMenu']].forEach(p => {
  $(p[0]).addEventListener('click', e => { e.stopPropagation(); const m = $(p[1]), was = m.hidden; closeMenus(); m.hidden = !was; });
  $(p[1]).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { closeMenus(); act(b.dataset.act); } });
});
document.addEventListener('click', e => { if (!e.target.closest('.menuwrap')) closeMenus(); });
function modal(html, mount) { const m = $('modal'); m.innerHTML = '<div class="dlg" role="dialog" aria-modal="true">' + html + '</div>'; m.hidden = false; if (mount) mount(m.firstElementChild); const f = m.querySelector('[autofocus]'); if (f) f.focus(); }
function closeModal() { $('modal').hidden = true; $('modal').innerHTML = ''; }
$('modal').addEventListener('pointerdown', e => { if (e.target === $('modal')) closeModal(); });
let dlCap; /* undefined = not asked yet, null = unavailable */
async function saveFile(name, text, btn) {
  if (window.claude && typeof window.claude.use === 'function') {
    if (dlCap === undefined) { try { dlCap = await window.claude.use('downloads'); } catch (e) { dlCap = null; } }
    if (dlCap) { try { await dlCap.save({ filename: name, data: text }); toast('Saved ' + name); return; } catch (e) { if (e && e.code === 'declined') return toast('Save cancelled'); } }
  }
  /* no downloads capability here (the page opened on its own, outside the viewer): an ordinary browser download */
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Saved ' + name); } catch (e) { toast('Could not save the file. Use Copy instead.'); }
}
function copyText(ta) { const done = () => toast('Copied'); const fb = () => { ta.focus(); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Select the text and copy it'); } }; try { navigator.clipboard.writeText(ta.value).then(done, fb); } catch (e) { fb(); } }
const stamp = () => new Date().toISOString().slice(0, 10);
function backupJSON() { return JSON.stringify({ app: 'ew-relationship-web', v: 1, exported: new Date().toISOString(), order: S.order, boards: S.boards }); }
/* the export shaped for data.js: race keys exactly as in AVAILABLE_RACES */
function gameExport(all) {
  const boards = all ? S.order.map(id => S.boards[id]).filter(b => !b.sample) : [B];
  /* a reference: race key and gender kept apart; story characters by their own id in the game data */
  const ref = (b, id) => { const n = b.nodes[id];
    if (n.kind === 'race') { const r = RACE[n.race], g = r.v.length > 1 ? n.g : r.v[0].g; return { key: r.v.length > 1 ? n.race + ':' + g : n.race, kind: 'race', race: n.race, gender: g }; }
    if (n.kind === 'cast') { const c = CAST[n.cast]; return { key: 'character:' + c.id, kind: 'character', id: c.id, race: c.race || null, gender: c.g || null }; }
    return { key: 'custom:' + n.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), kind: 'custom', race: null, gender: null }; };
  const out = { _about: 'Entropy Wars relationship web. `race` values match AVAILABLE_RACES and `gender` is separate (male / female). Story characters are listed in `characters` under their own id from the game data (DOOR_CAST, BOSS_DEFS, the tutorial tape) and referenced as character:<id>. Custom characters are custom:<name>, listed in `custom`. `names` holds the story name given to a race or character on the board (key -> name). `from` is the one who acts, `to` the one acted on.', version: 2, exported: new Date().toISOString(), boards: boards.map(b => b.name),
    types: Object.fromEntries(TYPES.map(t => [t.id, { effect: t.fx || 'none', means: t.fx ? FX_NOTE[t.fx] : 'no effect on who joins a fight' }])), relations: [], defence: {}, groups: {}, boardGroups: {}, motives: {}, names: {}, characters: {}, custom: {} };
  const D2 = out.defence, adj = {};
  const side = (o, p, r) => { o[p] = r.kind === 'race' ? r.race : r.key; o[p + 'Kind'] = r.kind; o[p + 'Gender'] = r.gender; return o; };
  boards.forEach(b => {
    Object.values(b.nodes).forEach(n => { if (n.kind === 'note') return; const r = ref(b, n.id);
      if (n.kind === 'custom') out.custom[r.key] = { name: n.name, title: n.sub || '', kind: n.shape, type: n.faction || null, portraitRace: n.race || null };
      if (n.kind === 'cast') { const c = CAST[n.cast]; out.characters[c.id] = { name: c.raw, title: c.title || '', source: c.grp === 'cast' ? 'DOOR_CAST' : c.grp === 'boss' ? 'BOSS_DEFS' : 'TUTORIAL_LESSONS', race: c.race || null, gender: c.g || null }; }
      if (n.nick) out.names[r.key] = n.nick;
      if (n.note) (out.motives[r.key] = out.motives[r.key] || []).push(n.note); });
    Object.values(b.links).forEach(l => {
      const at = actorTarget(l), f = ref(b, at[0]), t = ref(b, at[1]);
      if (l.type === 'member') { const g = out.boardGroups[t.key] = out.boardGroups[t.key] || { name: b.nodes[l.b].name, kind: gkOf(b.nodes[l.b]), members: [], secretMembers: [] }; const ls = l.secret ? g.secretMembers : g.members; if (!ls.includes(f.key)) ls.push(f.key); return; }
      out.relations.push(Object.assign(side(side({}, 'from', f), 'to', t), { type: l.type, mutual: l.dir === 'both', why: l.label || '', strength: l.s || 2, secret: !!l.secret, board: b.name }));
      if (l.dir === 'both' && (l.type === 'allied' || l.type === 'family') && f.kind === 'race' && t.kind === 'race' && f.race !== t.race) { (adj[f.race] = adj[f.race] || new Set()).add(t.race); (adj[t.race] = adj[t.race] || new Set()).add(f.race); }
    });
    Object.values(b.nodes).forEach(n => {
      if (n.kind === 'note') return; const d = defence(b, n.id), r = ref(b, n.id), row = it => Object.assign(side({}, 'by', ref(b, it.id)), { type: it.l.type, why: it.l.label || '', strength: it.l.s || 2, secret: !!it.l.secret });
      if (d.defenders.length + d.maybe.length + d.against.length + d.avoid.length === 0) return;
      const s = D2[r.key] = D2[r.key] || { kind: r.kind, race: r.race, gender: r.gender, defendedBy: [], mightBeDefendedBy: [], attackedBy: [], avoidedBy: [] };
      d.defenders.forEach(it => s.defendedBy.push(row(it))); d.maybe.forEach(it => s.mightBeDefendedBy.push(row(it))); d.against.forEach(it => s.attackedBy.push(row(it))); d.avoid.forEach(it => s.avoidedBy.push(row(it)));
    });
  });
  out.events = []; boards.forEach(b => Object.values(b.events || {}).sort((x, y) => x.t - y.t).forEach(ev => out.events.push({ title: ev.title, when: ev.when, what: ev.text, board: b.name, links: ev.refs.filter(id => b.nodes[id]).map(id => isGrp(b.nodes[id]) ? (gkOf(b.nodes[id]) === 'faction' ? 'faction:' : 'place:') + b.nodes[id].name : ref(b, id).key) })));
  /* allied / family components between races, in the shape of HQ_NPC_TEMPERS.groups (race keys, as there) */
  const seen = new Set();
  Object.keys(adj).sort().forEach(k => { if (seen.has(k)) return; const comp = [], st = [k]; while (st.length) { const c = st.pop(); if (seen.has(c)) continue; seen.add(c); comp.push(c); adj[c].forEach(x => st.push(x)); } if (comp.length > 1) out.groups['web_' + comp.sort()[0].replace(/[^a-z0-9]+/g, '_')] = comp; });
  return out;
}
function act(a) {
  if (VIEW && /^arr/.test(a)) closeView();
  switch (a) {
    case 'closeIns': $('inspector').classList.remove('open'); break;
    case 'delSel': removeSel(); break;
    case 'swapLink': { const l = sel && B.links[sel.id]; if (l) { const x = l.a; l.a = l.b; l.b = x; commit(); } break; }
    case 'editLabel': if (sel) startEdit(sel.id); break;
    case 'tieFrom': linkMode = true; groupMode = false; pendingSrc = sel.id; $('inspector').classList.remove('open'); renderNodes(); renderOverlays(); toast('Now tap the unit to tie ' + nm(sel.id) + ' to'); break;
    case 'goMain': switchBoard(S.boards.main ? 'main' : (S.order.find(id => !S.boards[id].sample) || S.order[0])); if (B.sample) newBoard('Main board'); break;
    case 'newBoard': newBoard('Board ' + (S.order.length + 1)); act('renameBoard'); break;
    case 'dupBoard': newBoard(B.name + ' copy', B); break;
    case 'gameBoard': gameBoard(); break;
    case 'newFlow': newBoard('Flow ' + (S.order.length + 1), { nodes: {}, links: {}, view: null, flow: 1 }); act('renameBoard'); break;
    case 'flowToggle': flowToggle(); break;
    case 'planBoard': planBoard(); break;
    case 'fFold': { const n = sel && B.nodes[sel.id]; if (n) { if (n.fold) delete n.fold; else n.fold = 1; commit(); } break; }
    case 'fPlan': { const q = sel && B.nodes[sel.id] && String(B.nodes[sel.id].src || '').split(':'); if (q && q[0] === 'plan') { kitGo(q[2] ? 'quest' : 'chapter', q[2] || q[1]); storyOpen(true); } break; }
    case 'fNext': if (sel && isEv(B.nodes[sel.id])) flowNew(sel.id, null); break;
    case 'fWith': if (sel && isEv(B.nodes[sel.id])) flowNew(sel.id, null, 'with'); break;
    case 'fInside': if (sel && isEv(B.nodes[sel.id])) flowNew(null, sel.id); break;
    case 'renameBoard': modal('<h2>Name this board</h2><input class="inp" id="mName" maxlength="80" autofocus value="' + esc(B.name) + '"><div class="acts"><button class="btn" data-x="cancel">Cancel</button><button class="btn pri" data-x="ok">Save name</button></div>', d => { const ok = () => { const v = $('mName').value.trim(); if (v && v !== B.name) { B.name = v; delete B.sample; commit(); } closeModal(); }; d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'ok') ok(); else if (x === 'cancel') closeModal(); }); $('mName').addEventListener('keydown', e => { if (e.key === 'Enter') ok(); }); $('mName').select(); }); break;
    case 'delBoard': { const n = Object.keys(B.nodes).length; modal('<h2>Delete “' + esc(B.name) + '”?</h2><p>' + (n ? 'Its ' + n + ' pinned items and ' + Object.keys(B.links).length + ' ties go with it. ' : '') + 'Undo brings it back until you close the page.</p><div class="acts"><button class="btn" data-x="cancel" autofocus>Keep it</button><button class="btn pri" data-x="ok">Delete board</button></div>', d => d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'ok') { closeModal(); deleteBoard(B.id); } else if (x === 'cancel') closeModal(); })); break; }
    case 'arrGroups': sortGroups(); break;
    case 'evNew': newEvent(sel && sel.kind === 'node' && B.nodes[sel.id] ? [sel.id] : sel && sel.kind === 'event' && B.events[sel.id] ? B.events[sel.id].refs.slice() : []); break;
    case 'evEarlier': if (sel) evMove(sel.id, -1); break; case 'evLater': if (sel) evMove(sel.id, 1); break;
    case 'evShow': { const ev = sel && B.events && B.events[sel.id]; if (ev) evFit(ev); break; }
    case 'vGweb': openGweb(); break;
    case 'vFocus': if (sel) viewFocus(sel.id, VIEW && VIEW.kind === 'focus' ? VIEW.hops : 1); break;
    case 'vPath': if (sel) { pathFrom = sel.id; $('inspector').classList.remove('open'); toast('Now tap the unit to find the way to'); } break;
    case 'vZones': viewZones(); break; case 'vCommand': viewTree('command'); break; case 'vFamily': viewTree('family'); break;
    case 'arrMap': mapToggle(); break;
    case 'arrFaction': arrange('faction'); break; case 'arrHome': arrange('home'); break; case 'arrTies': arrange('ties'); break;
    case 'backup': modal('<h2>Save a backup</h2><p>Every board, as one JSON file. Keep it anywhere; load it back from Export, Load a backup.</p><textarea class="inp code" id="mText" readonly></textarea><div class="acts"><button class="btn" data-x="cancel">Close</button><button class="btn" data-x="copy">Copy</button><button class="btn pri" data-x="save">Save file</button></div>', d => { $('mText').value = backupJSON(); d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'cancel') closeModal(); else if (x === 'copy') copyText($('mText')); else if (x === 'save') saveFile('entropy-wars-relationship-web-' + stamp() + '.json', $('mText').value); }); }); break;
    case 'restore': modal('<h2>Load a backup</h2><p>Choose a backup file, or paste its contents below.</p><div class="prow"><button class="btn" data-x="pick">Choose a file…</button><span class="muted" id="mFile"></span></div><textarea class="inp code" id="mText" placeholder="{ &quot;app&quot;: &quot;ew-relationship-web&quot;, … }" style="min-height:140px"></textarea><p class="muted" id="mErr"></p><div class="acts"><button class="btn" data-x="cancel">Cancel</button><button class="btn" data-x="replace">Replace all my boards</button><button class="btn pri" data-x="merge">Add as extra boards</button></div>', d => { d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'cancel') closeModal(); else if (x === 'pick') $('fileIn').click(); else if (x === 'merge' || x === 'replace') { const r = importJSON($('mText').value, x === 'replace'); if (r.err) $('mErr').textContent = r.err; else { closeModal(); toast(r.msg); } } }); }); break;
    case 'exportGame': modal('<h2>Export for the game</h2><p>Race keys are exactly those in AVAILABLE_RACES, with gender as its own field. Story characters sit in <code>characters</code> under their id from the game data. <code>relations</code> is every tie; <code>defence</code> is who steps in for whom and why; <code>groups</code> has the shape of HQ_NPC_TEMPERS.groups.</p><div class="prow"><div class="seg" id="mScope"><button class="on" data-s="one">This board</button><button data-s="all">All boards</button></div><div class="seg" id="mFmt"><button class="on" data-f="json">JSON</button><button data-f="js">data.js const</button></div><span class="muted" id="mSum"></span></div><textarea class="inp code" id="mText" readonly></textarea><div class="acts"><button class="btn" data-x="cancel">Close</button><button class="btn" data-x="copy">Copy</button><button class="btn pri" data-x="save">Save file</button></div>', d => { let all = false, js = false; const fill = () => { const o = gameExport(all), t = JSON.stringify(o, null, 2); $('mText').value = js ? '/* Relationship web, exported ' + stamp() + ' */\nconst EW_RACE_RELATIONS = ' + t + ';\n' : t; $('mSum').textContent = o.relations.length + ' ties, ' + Object.keys(o.defence).length + ' units with a defence entry'; }; fill(); d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { all = b.dataset.s === 'all'; [...$('mScope').children].forEach(c => c.classList.toggle('on', c === b)); fill(); } else if (b.dataset.f) { js = b.dataset.f === 'js'; [...$('mFmt').children].forEach(c => c.classList.toggle('on', c === b)); fill(); } else if (b.dataset.x === 'cancel') closeModal(); else if (b.dataset.x === 'copy') copyText($('mText')); else if (b.dataset.x === 'save') saveFile('ew-race-relations-' + stamp() + (js ? '.txt' : '.json'), $('mText').value); }); }); break;
  }
}
function importJSON(text, replace) {
  let x; try { x = JSON.parse(text); } catch (e) { return { err: 'That is not valid JSON. Paste the whole backup file.' }; }
  if (!x || typeof x.boards !== 'object' || !x.boards) return { err: 'No boards found in that file. It needs to be a backup saved from this tool.' };
  const inc = Object.values(x.boards).filter(b => b && typeof b === 'object').map(sanitizeBoard); if (!inc.length) return { err: 'That backup has no boards in it.' };
  const now = Date.now();
  if (replace) { Object.keys(S.boards).forEach(id => { S.deleted[id] = now; cloud.dels.add(id); }); S.boards = {}; S.order = []; }
  const order = (x.order || []).filter(id => inc.some(b => b.id === id)); inc.forEach(b => { if (!order.includes(b.id)) order.push(b.id); });
  order.forEach(id => { const b = inc.find(z => z.id === id); if (S.boards[b.id]) { if (JSON.stringify(S.boards[b.id].nodes) === JSON.stringify(b.nodes) && JSON.stringify(S.boards[b.id].links) === JSON.stringify(b.links)) return; b.id = uid('b'); b.name += ' (loaded)'; } b.t = now; delete S.deleted[b.id]; cloud.dels.delete(b.id); S.boards[b.id] = b; S.order.push(b.id); cloud.dirty.add(b.id); });
  if (!S.order.length) return { err: 'Nothing new in that backup.' };
  S.active = S.boards[S.active] ? S.active : S.order[0]; if (replace) S.active = S.order[0]; B = S.boards[S.active]; sel = null; ensureView(); cloud.idx = true; pushHist(); saveLocal(); flushSoon(0); renderAll();
  return { msg: 'Loaded ' + inc.length + (inc.length === 1 ? ' board' : ' boards') };
}
$('fileIn').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const t = $('mText'); if (t) { t.value = String(rd.result); $('mFile').textContent = f.name; } }; rd.readAsText(f); e.target.value = ''; });
$('boardSel').addEventListener('change', e => switchBoard(e.target.value));
$('btnGroup').addEventListener('click', () => { groupMode = !groupMode; if (groupMode) linkMode = false; pendingSrc = null; renderNodes(); renderOverlays(); });
$('btnLink').addEventListener('click', () => { linkMode = !linkMode; if (linkMode) groupMode = false; pendingSrc = null; renderNodes(); renderOverlays(); if (linkMode) toast('Tie mode: drag from one unit to another, or tap one then the other'); });
$('btnNote').addEventListener('click', addNote);
$('orgSeg').addEventListener('click', e => { const b = e.target.closest('[data-org]'); if (b) setOrg(b.dataset.org); });
/* ───────── THE GAME'S MAP (2026-11-18): every zone, district and Disaster City plot as a ready place group, the world map beside them ───────── */
const PL = D.places || { zones: [], world: null };
const TERR = { coast: '#9cc9e0', snow: '#f1f4f6', mountain: '#a39b8f', grass: '#a9c98c', forest: '#5d8d59', scrub: '#c3b585', mesa: '#c38c5e', desert: '#e2cf98' };
function hueCol(hex) { const v = parseInt(hex.slice(1), 16), r = (v >> 16) / 255, g = (v >> 8 & 255) / 255, b = (v & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const hue = c => { if (c.mx === c.mn) return -1; let h = c.mx === c.r ? (c.g - c.b) / (c.mx - c.mn) : c.mx === c.g ? 2 + (c.b - c.r) / (c.mx - c.mn) : 4 + (c.r - c.g) / (c.mx - c.mn); return (h * 60 + 360) % 360; };
  const me = { r, g, b, mx, mn }; if (mx - mn < .12) return 11; const h = hue(me); let best = 0, bd = 999;
  GCOL.forEach((c, i) => { if (i === 11) return; const w = parseInt(c.slice(1), 16), q = { r: (w >> 16) / 255, g: (w >> 8 & 255) / 255, b: (w & 255) / 255 }; q.mx = Math.max(q.r, q.g, q.b); q.mn = Math.min(q.r, q.g, q.b); const d = Math.min(Math.abs(hue(q) - h), 360 - Math.abs(hue(q) - h)); if (d < bd) { bd = d; best = i; } }); return best; }
const placeSrc = (z, dk, pn) => 'map:' + z.k + (dk != null ? ':' + dk : '') + (pn != null ? ':' + pn : '');
/* a place already on the board: the same map place, or a place group of his with the same name ("Sewers" = "The Sewers", "Came A Lot" = "Came A Lot Kingdom") */
const pwords = t => String(t).toLowerCase().replace(/^the\s+/, '').split(/\s+/).map(w => w.replace(/[^a-z0-9+]+/g, '')).filter(Boolean);
const psame = (x, y) => { const a = pwords(x), b = pwords(y), [s1, l1] = a.length <= b.length ? [a, b] : [b, a]; return s1.length > 0 && s1.every((w, i) => w === l1[i]) && l1.length - s1.length <= 1 && !l1.slice(s1.length).includes('+') && s1.join('').length >= 4; };
const subOf = (z, d) => d && d.s && z.s ? z.s.find(s => s.k === d.s) : null;
/* THE ZONES' OWN PARTS (2026-11-19, mondo: "how am i supposed to know if thats in heaven or hell or the vatican? They should just already
   be in their correct area"): a district from the map that sits right in its zone, in a zone with parts (Heaven + Hell + Vatican, Outer
   Space), moves into its part: his own Heaven / Hell / Vatican group when there is one, else a new one. Once a board (pfix). Nothing is deleted. */
/* THE PLACES' NEW NAMES (2026-11-23, mondo picked one name: "Bohemian Grove"): a place group made from the map keeps the name it was
   added with, so a place the game renamed is renamed here too, only while it still carries the old name (his own names stay) */
const PLACE_RENAMES = { 'map:woods:G': ['The Ritual Ground', 'Bohemian Grove'] };
function renamePlaces(b) {
  Object.values(b.nodes || {}).forEach(n => { const r = n && n.kind === 'custom' && n.src && PLACE_RENAMES[n.src]; if (r && n.name === r[0]) n.name = r[1]; });
}
function repairPlaces(b) {
  if (b.pfix >= 1 || !PL.zones.length) return false;
  const G = Object.values(b.nodes).filter(n => n.kind === 'custom' && n.shape === 'group'), bySrc = src => G.find(n => n.src === src); let ch = false;
  PL.zones.forEach(z => { if (!z.s) return; const zg = bySrc('map:' + z.k);
    z.s.forEach(s => {
      const ds = s.d.map(k => bySrc('map:' + z.k + ':' + k)).filter(g => g && (!g.parent || (zg && g.parent === zg.id))); if (!ds.length) return;
      let sg = bySrc('map:' + z.k + ':@' + s.k) || G.find(n => !n.src && n.gk !== 'faction' && psame(n.name, s.n));
      if (!sg) { sg = { id: 'pz_' + z.k + '_' + s.k, kind: 'custom', name: s.n, sub: '', shape: 'group', col: hueCol(z.c), gk: 'place', faction: '', x: Math.round(ds.reduce((t, g) => t + g.x, 0) / ds.length), y: Math.round(ds.reduce((t, g) => t + g.y, 0) / ds.length) - 60, note: '' }; b.nodes[sg.id] = sg; G.push(sg); }
      sg.src = 'map:' + z.k + ':@' + s.k; if (!sg.parent && zg && zg.id !== sg.id) sg.parent = zg.id;
      ds.forEach(g => { if (g.id !== sg.id) { g.parent = sg.id; ch = true; } });
    }); });
  b.pfix = 1; return ch;
}
function placeOnBoard(src, name) { return Object.values(B.nodes).find(n => isGrp(n) && n.src === src) || Object.values(B.nodes).find(n => isGrp(n) && !n.src && gkOf(n) === 'place' && psame(n.name, name)); }
function addPlace(src, name, hex, parentId) {
  let g = placeOnBoard(src, name);
  if (g) { g.src = src; if (parentId && !parentOf(g) && parentId !== g.id) g.parent = parentId; return g.id; }
  const par = parentId && B.nodes[parentId], p = freeSpot(par ? { x: par.x + 160, y: par.y + 120 } : viewCentre(), takenList()), id = uid('c');
  B.nodes[id] = { id, kind: 'custom', name: String(name).slice(0, 40), sub: '', shape: 'group', col: hueCol(hex), gk: 'place', faction: '', x: p.x, y: p.y, note: '', src };
  if (parentId) B.nodes[id].parent = parentId; return id;
}
function addFromMap(zk, dk, pn, withKids) {
  const z = PL.zones.find(q => q.k === zk); if (!z) return;
  const zid = addPlace(placeSrc(z), z.n, z.c, null); let last = zid;
  const addS = s => addPlace('map:' + z.k + ':@' + s.k, s.n, z.c, zid);
  const addD = d => { const s = subOf(z, d), did = addPlace(placeSrc(z, d.k), d.n, d.c, s ? addS(s) : zid); last = did; return did; };
  if (dk == null) { if (withKids) z.d.forEach(addD); }
  else if (dk[0] === '@') { const s = (z.s || []).find(q => '@' + q.k === dk); if (!s) return; last = addS(s); if (withKids) { z.d.filter(d => d.s === s.k).forEach(addD); last = addS(s); } }
  else { const d = z.d.find(q => q.k === dk); if (!d) return; const did = addD(d); if (pn != null) last = addPlace(placeSrc(z, d.k, pn), pn, d.c, did); else if (withKids) d.p.forEach(n => addPlace(placeSrc(z, d.k, n), n, d.c, did)); }
  commit(); return last;
}
function mapHTML() {
  const on = (src, n) => !!placeOnBoard(src, n), btn = (on2, a) => on2 ? '<span class="pon">on board</span>' : '<button class="btn sm" ' + a + '>Add</button>';
  return PL.zones.map(z => '<div class="pz" data-z="' + esc(z.k) + '"><div class="pzh"><i style="--gc:' + z.c + '"></i><button class="pzn" data-zopen="' + esc(z.k) + '">' + esc(z.n) + '</button>' + btn(on(placeSrc(z), z.n), 'data-padd="' + esc(z.k) + '"') + (z.d.length ? '<button class="btn sm" data-paddall="' + esc(z.k) + '">Add with ' + z.d.length + ' districts</button>' : '') + '</div>' +
    '<div class="pzd"' + (mapOpen === z.k ? '' : ' hidden') + '>' + (z.s || []).concat([null]).map(s => { const ds = z.d.filter(d => s ? d.s === s.k : !(z.s || []).some(q => q.k === d.s)); return (s ? '<div class="pd psub"><div class="pdh"><span><b>' + esc(s.n) + '</b></span>' + btn(on('map:' + z.k + ':@' + s.k, s.n), 'data-padd="' + esc(z.k) + '" data-pd="@' + esc(s.k) + '"') + '<button class="btn sm" data-paddall="' + esc(z.k) + '" data-pd="@' + esc(s.k) + '">Add with ' + ds.length + ' districts</button></div></div>' : '') + ds.map(d => '<div class="pd' + (s ? ' pin' : '') + '"><div class="pdh"><span>' + esc(d.n) + '</span>' + btn(on(placeSrc(z, d.k), d.n), 'data-padd="' + esc(z.k) + '" data-pd="' + esc(d.k) + '"') + (d.p.length ? '<button class="btn sm" data-paddall="' + esc(z.k) + '" data-pd="' + esc(d.k) + '">Add with ' + d.p.length + ' places</button>' : '') + '</div>' +
      (d.p.length ? '<div class="pps">' + d.p.map(n => on(placeSrc(z, d.k, n), n) ? '<span class="pp on">' + esc(n) + '</span>' : '<button class="pp" data-padd="' + esc(z.k) + '" data-pd="' + esc(d.k) + '" data-pp="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>' : '') + '</div>').join(''); }).join('') + '</div></div>').join('');
}
let mapOpen = null;
/* the Places-from-the-game map: 7 canvas pixels a square (was 5, drawn 465 px wide: "the map is really small", 11-22) */
const MAP_S = 7;
function drawWorld(cv) {
  const W = PL.world; if (!W || !cv) return; const S = MAP_S, x = cv.getContext('2d'); cv.width = W.w * S; cv.height = W.h * S;
  x.fillStyle = '#dfe4de'; x.fillRect(0, 0, cv.width, cv.height);
  W.g.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const t = W.key[row[i]]; x.fillStyle = TERR[t] || '#dfe4de'; x.fillRect(i * S, j * S, S, S); } });
  x.font = '600 13px system-ui, sans-serif'; x.textAlign = 'center';
  const placed = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  PL.zones.forEach(z => { if (!z.at) return; const px = (z.at[0] - W.x0) * S, py = (z.at[1] - W.y0) * S; x.beginPath(); x.arc(px, py, mapOpen === z.k ? 9 : 6, 0, Math.PI * 2); x.fillStyle = z.c; x.fill(); x.lineWidth = 2; x.strokeStyle = '#1b2421'; x.stroke(); placed.push({ x: px - 7, y: py - 7, w: 14, h: 14 }); });
  PL.zones.forEach(z => { if (!z.at) return; const px = (z.at[0] - W.x0) * S, py = (z.at[1] - W.y0) * S, tw = x.measureText(z.n).width + 8;
    const tries = [[-tw / 2, 10], [-tw / 2, -27], [11, -8], [-tw - 11, -8], [-tw / 2, 29], [-tw / 2, -46], [11, 11], [-tw - 11, 11], [11, -27], [-tw - 11, -27]].map(o => ({ x: px + o[0], y: py + o[1], w: tw, h: 17 }));
    const r = tries.find(t => !placed.some(q => hit(t, q))) || tries[0]; placed.push(r);
    x.fillStyle = mapOpen === z.k ? '#1b2421' : 'rgba(255,255,255,.88)'; x.fillRect(r.x, r.y, r.w, r.h); x.fillStyle = mapOpen === z.k ? '#fff' : '#1b2421'; x.fillText(z.n, r.x + r.w / 2, r.y + 13); });
}
function openMap() {
  const off = PL.zones.filter(z => !z.at);
  modal('<h2>Places from the game</h2><div class="mapwrap"><div class="mapside"><canvas id="worldMap"></canvas>' + (off.length ? '<div class="prow offmap">' + off.map(z => '<button class="gchip sm" style="--gc:' + z.c + ';color:#1b2421" data-zopen="' + esc(z.k) + '">' + esc(z.n) + '</button>').join('') + '</div>' : '') + '</div><div class="maplist" id="mapList">' + mapHTML() + '</div></div><div class="acts"><button class="btn pri" data-x="cancel">Done</button></div>', d => {
    d.classList.add('wide'); drawWorld($('worldMap'));
    const redraw = () => { const sc = $('mapList').scrollTop; $('mapList').innerHTML = mapHTML(); $('mapList').scrollTop = sc; drawWorld($('worldMap')); };
    const show = k => { mapOpen = mapOpen === k ? null : k; redraw(); const row = d.querySelector('.pz[data-z="' + k + '"]'); if (row && mapOpen) row.scrollIntoView({ block: 'nearest' }); };
    $('worldMap').addEventListener('click', e => { const W = PL.world, r = e.target.getBoundingClientRect(), sx = e.target.width / r.width, mx = (e.clientX - r.left) * sx, my = (e.clientY - r.top) * sx; let best = null, bd = 40; PL.zones.forEach(z => { if (!z.at) return; const dd = Math.hypot((z.at[0] - W.x0) * MAP_S - mx, (z.at[1] - W.y0) * MAP_S - my); if (dd < bd) { bd = dd; best = z.k; } }); if (best) show(best); });
    d.addEventListener('click', e => {
      const o = e.target.closest('[data-zopen]'); if (o) return show(o.dataset.zopen);
      const a = e.target.closest('[data-padd],[data-paddall]'); if (!a) { if (e.target.closest('[data-x]')) closeModal(); return; }
      const all = a.hasAttribute('data-paddall'), zk = a.dataset.padd || a.dataset.paddall, id = addFromMap(zk, a.dataset.pd != null ? a.dataset.pd : null, a.dataset.pp != null ? a.dataset.pp : null, all);
      if (id) { const n = B.nodes[id]; toast(n.name + ' is on the board'); } redraw();
    });
  });
}
$('btnMap').addEventListener('click', openMap);
/* Show or hide the world map (11-22): hiding hides it; showing brings up whatever it needs: the Places layout, out of the group web,
   and a sort into groups by places when the board was never laid on the map */
function mapToggle() {
  if (!PL.world) return toast('No world map in this build');
  if (!$('bgMap').hidden) { B.mapHide = true; commit(); return; }
  delete B.mapHide;
  if (VIEW && VIEW.kind === 'gweb') closeView();
  if (orgK() !== 'place') setOrg('place');
  if (!(B.mapK > 0)) { sortGroups(); if (!(B.mapK > 0)) return toast('Put at least three places from the map on the board'); return; }
  commit(); fit();
}
/* the world map under a board sorted by places (B.mapK = board pixels a map square) */
let bgDrawn = false;
function renderMapBg() {
  /* 11-22 fix (mondo: "show/hide the world map isn't working; the map is really small"): `k` used to end in the view test, so it was
     `true`, not the scale, and the map drew 1 board pixel a square (93 px under a 5,000 px board), too small to see shown or hidden */
  const cv = $('bgMap'), W = PL.world, on = W && orgK() === 'place' && !B.mapHide && B.mapK > 0 && !(VIEW && VIEW.kind === 'gweb'), k = on ? +B.mapK : 0; if (!cv) return;
  cv.hidden = !on; if (!on) return;
  if (!bgDrawn) { const S = 4, x = cv.getContext('2d'); cv.width = W.w * S; cv.height = W.h * S; x.fillStyle = '#dfe4de'; x.fillRect(0, 0, cv.width, cv.height);
    W.g.forEach((row, j) => { for (let i = 0; i < row.length; i++) { x.fillStyle = TERR[W.key[row[i]]] || '#dfe4de'; x.fillRect(i * S, j * S, S, S); } }); bgDrawn = true; }
  cv.style.width = W.w * k + 'px'; cv.style.height = W.h * k + 'px';
}
$('btnGroupNode').addEventListener('click', () => {
  modal('<h2>Add a group</h2><label class="field"><span>Name</span><input class="inp" id="mName" maxlength="40" autofocus placeholder="The Circus"></label><div class="seg" id="mGk">' + (B.flow ? '<button data-gk="event" class="on">Event</button><button data-gk="flash">Flashback</button>' : '') + '<button data-gk="place"' + (!B.flow && orgK() === 'place' ? ' class="on"' : '') + '>Place</button><button data-gk="faction"' + (!B.flow && orgK() === 'faction' ? ' class="on"' : '') + '>Faction</button></div><div class="gsw" id="mCol">' + GCOL.map((c, i) => '<button data-col="' + i + '"' + (i ? '' : ' class="on"') + ' style="--gc:' + c + '" aria-label="Colour ' + (i + 1) + '"></button>').join('') + '</div><div class="acts"><button class="btn" data-x="cancel">Cancel</button><button class="btn pri" data-x="ok">Pin to board</button></div>', d => {
    let col = Object.values(B.nodes).filter(isGrp).length % GCOL.length, gk = B.flow ? 'event' : orgK(); [...$('mCol').children].forEach((c, i) => c.classList.toggle('on', i === col));
    const ok = () => { const name = $('mName').value.trim(); if (!name) { $('mName').focus(); return; } const id = uid('c'), p = freeSpot(viewCentre(), takenList()); const fb = gk === 'flash'; if (fb) gk = 'event'; B.nodes[id] = { id, kind: 'custom', name, sub: '', shape: 'group', col, gk, faction: '', x: p.x, y: p.y, note: '' }; if (fb) B.nodes[id].fb = 1; if (B.flow && gk === 'event' && flowOn()) { flowCalc(); const c = viewCentre(), q = flowFreeSpot(null, c.x - FC.minW / 2, c.y - 50, FC.minW, 110, false); B.nodes[id].fx = q.x; B.nodes[id].fy = q.y; } if (B.flow && gk !== 'event') { flowCalc(); const q = flowSpot(); B.nodes[id].x = q.x; B.nodes[id].y = q.y; } sel = { kind: 'node', id }; closeModal(); commit(); };
    d.addEventListener('click', e => { const k = e.target.closest('[data-gk]'); if (k) { gk = k.dataset.gk; [...$('mGk').children].forEach(x => x.classList.toggle('on', x === k)); return; } const c = e.target.closest('[data-col]'); if (c) { col = +c.dataset.col; [...$('mCol').children].forEach((x, i) => x.classList.toggle('on', i === col)); return; } const x = e.target.dataset.x; if (x === 'ok') ok(); else if (x === 'cancel') closeModal(); }); d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') ok(); });
  });
});
$('btnCustom').addEventListener('click', () => {
  modal('<h2>Add a character</h2><p>For anyone who is not a roster race: a named boss, an agent, an organisation, a place.</p><div class="two"><label class="field"><span>Name</span><input class="inp" id="mName" maxlength="60" autofocus placeholder="Agent Forrest"></label><label class="field"><span>Role or title</span><input class="inp" id="mSub" maxlength="60" placeholder="Field agent"></label><label class="field"><span>Kind</span><select class="sel" id="mShape"><option value="character">Character</option><option value="boss">Boss</option><option value="org">Organisation</option><option value="place">Place</option></select></label><label class="field"><span>Type</span><select class="sel" id="mFac"><option value="">None</option>' + FACTIONS.map(f => '<option value="' + f[0] + '">' + f[1] + '</option>').join('') + '</select></label></div><label class="field"><span>Portrait borrowed from a race</span><select class="sel" id="mRace"><option value="">Initials only</option>' + D.races.slice().sort((a, b) => a.n.localeCompare(b.n)).map(x => '<option value="' + esc(x.k) + '">' + esc(x.n) + '</option>').join('') + '</select></label><div class="acts"><button class="btn" data-x="cancel">Cancel</button><button class="btn pri" data-x="ok">Pin to board</button></div>', d => {
    const ok = () => { const name = $('mName').value.trim(); if (!name) { $('mName').focus(); return; } const id = uid('c'), p = freeSpot(viewCentre(), takenList()); B.nodes[id] = { id, kind: 'custom', name, sub: $('mSub').value.trim(), shape: $('mShape').value, faction: $('mFac').value, x: p.x, y: p.y, note: '' }; if ($('mRace').value) B.nodes[id].race = $('mRace').value; sel = { kind: 'node', id }; closeModal(); commit(); };
    $('mRace').addEventListener('change', e => { const r = RACE[e.target.value]; if (r && !$('mFac').value) $('mFac').value = r.t[0] || ''; });
    d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'ok') ok(); else if (x === 'cancel') closeModal(); }); d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') ok(); });
  });
});
$('btnUndo').addEventListener('click', undo); $('btnRedo').addEventListener('click', redo);
$('btnRoster').addEventListener('click', () => { $('inspector').classList.remove('open'); $('roster').classList.toggle('open'); });
$('btnIns').addEventListener('click', () => { $('roster').classList.remove('open'); $('inspector').classList.toggle('open'); });
stage.addEventListener('pointerdown', () => { $('roster').classList.remove('open'); $('inspector').classList.remove('open'); }, true);
$('legend').addEventListener('toggle', () => { S.ui.legend = $('legend').open; saveLocalSoon(); });
document.addEventListener('keydown', e => {
  if (!$('modal').hidden) { if (e.key === 'Escape') closeModal(); return; }
  if (ST.open) return;   // THE STORY PLANNER has its own keys
  const typing = /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''));
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
  if (mod && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(); return; }
  if (typing || mod || e.altKey) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { if (sel) { e.preventDefault(); removeSel(); } }
  else if (e.key === 'Escape') { closeMenus(); if (multi.size) setMulti([]); else if (linkMode || pendingSrc) { linkMode = false; pendingSrc = null; renderNodes(); renderOverlays(); } else if (pathFrom) { pathFrom = null; toast('Path search off'); } else if (sel) select(null); else if (VIEW) closeView(); }
  else if (e.key === 'l' || e.key === 'L') $('btnLink').click();
  else if (e.key === 'g' || e.key === 'G') $('btnGroup').click();
  else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); addNote(); }
  else if (e.key === 't' || e.key === 'T') $('btnTl').click();
  else if (e.key === 'w' || e.key === 'W') $('btnGweb').click();
  else if (e.key === 'f' || e.key === 'F') fit();
  else if (e.key === '/') { e.preventDefault(); $('roster').classList.add('open'); $('q').focus(); }
  else if (e.key === 'Enter' && sel && sel.kind === 'link') { e.preventDefault(); startEdit(sel.id); }
});
window.addEventListener('resize', () => { positionPop(); });
window.addEventListener('pagehide', saveLocal);
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveLocal(); if (cloud.db && (cloud.dirty.size || cloud.idx || cloud.story || cloud.cast)) { clearTimeout(cloud.timer); flush(); } } });

/* ═════════ THE STORY PLANNER (2026-11-22) ═════════
   mondo: "add a Chapter/Quest planner, where I can add chapters with multiple quests, and the game map on the screen so I can plan
   the route the player is meant to take and how the story will play out", then "make the planner easy for me to plan the quests"
   from the chapter-by-chapter plan (Rogers' Level Up!: the spine, the beat chart, enemies, mechanics, cutscenes).
   One plan for every board, saved as doc `story/plan` beside the boards (server /api/story-web, the same password).
   Three tabs: MAP (chapters + quests, the world painted from the game's own ground pictures, the route), BEAT CHART (the plan's
   table, built from the chapters, with what it notices + the mechanics' intro / repeat / combine grid + the seven questions),
   SPINE (the one-sheet, the six bands, every chapter's questions). Units are roster ids (r:<race>, s:<cast>), places are map refs
   ('hq', 'z:<zone>', 'd:<zone>:<district>'), so a plan does not hang on any one board. Nothing in the game reads it yet. */
const SD = D.story || { rooms: [], quests: [] };
const STORY_TABS = ['map', 'beat', 'spine', 'chars', 'facts', 'myst', 'world', 'flow', 'play', 'lore', 'pitch', 'checks'];
const KIT_RENDER = {};   // THE STORY TOOLKIT's tabs (filled below)
const ST = { open: false, tab: 'map', sel: null, pick: null, at: 0, mapLayer: 'surface' };
const STEPS9 = ['1 · The hero wants something', '2 · Something disrupts their life', '3 · The hero tries to fix it', '4 · The attempt fails', '5 · A reversal makes it worse', '6 · A bigger problem', '7 · The final problem, the most at risk', '8 · The hero faces it and wins', '9 · The hero gets what they wanted'];
const GOALS = [['escape', 'Escape'], ['explore', 'Explore'], ['learn', 'Learn'], ['choice', 'Choice']];
const BANDS = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'];
const MECHS = ['Board fight', 'Tapes', 'Doors', 'Door gun', 'Capture door', 'One-way door', 'Fire + water', 'Liquid flows downhill', 'Skating', 'Driving', 'Flying the ship', 'Moving platforms'];
const CHCOL = ['#ffd66b', '#ff8a5c', '#7fd98c', '#9fc2ff', '#ff7fbf', '#c8a2ff', '#5fe0d0', '#ffb84d', '#b9f27c', '#f0f0f0', '#ff5a5a', '#8fb0c4'];
/* the plan's questions (the chapter-by-chapter guide, word for word); `first` = the seven to answer first */
const SPINE_Q = [
  { h: 'The one-sheet (Chapter 4)', q: [['os1', 'In one sentence, what is Entropy Wars?', 1], ['os2', 'What are the three or four things a player should tell a friend about it?'], ['os3', 'How long should the full story be: rough hours, or number of chapters? DOOR_STORY plans six bands of two or three chapters each (12 to 18 chapters). Is that still right?'], ['os4', 'Is the public demo PvP only, or PvP plus the first quest?']] },
  { h: 'The story spine (Chapter 3)', q: [['sp1', 'Who sent the anonymous referral that got you hired, and why? The cast offers Locke, Glass, the Janitor and Dorian as candidates.', 1], ['sp2', 'What does DOOR collect entropy for? One reading of your notes is a thermostat (keep it level, as the Doorman wants). Yes, no, or something else?', 1], ['sp3', 'What is the final choice? Does the player choose open or closed at the end, and does that change the ending?', 1], ['sp4', "Who filed the false reports on your parents' deaths, and did the Doorman sign them?"], ['sp5', 'How do the newer ideas fit the cast-sheet story: August Tomorrow and the Chronocult, Dorian stealing the door gun from the future, the Black Cube and its overload, the Galactic Federation stepping in? Is the Black Cube overload the endgame threat?', 1], ['sp6', "The cast sheet says Elle Vator's faction is Money; project notes later list her as an Opener. Which is right?"], ['sp7', 'Which secrets should the player know before the characters do (suspense), and which should land as surprises?'], ['sp8', "Is Kit the catgirl race's story skin once you meet her, or her own locked unit?"]] },
  { h: 'The beat chart and the world (Chapter 9)', q: [['lv1', 'After the first quest, which zone is the first real mission? Which zones belong to bands L2 to L4, and which are late game?', 1], ['lv2', 'Are zones locked by rank (story order), or can the player walk anywhere and the story just points the way?'], ['lv3', 'Should the world map show locked zones greyed out, or hide them until they open?'], ['lv4', 'What is the weenie of each zone (the landmark you see from far away)?'], ['lv5', 'Are side quests in scope for the slice, or main line only for now?']] },
  { h: 'Enemies and bosses (Chapter 11)', q: [['en1', 'Who is the boss of each band? Dorian is surely the last. Who comes before him?'], ['en2', 'Do bosses keep the one-statline rule with no exception?'], ['en3', 'Should zone enemies come straight from the Relationship Web (who lives where), with the factions as squads?'], ['en4', 'Can some fights be won without a kill (talk a unit down, capture it, survive N rounds)?']] },
  { h: 'Mechanics, hazards, calm spots (Chapter 12)', q: [['me1', 'Which mechanic does each early chapter teach first? For example, is capture taught in chapter 2?'], ['me2', 'Should the skating, driving and ship flying be required by the story somewhere, or stay optional?'], ['me3', 'Which zone hazards matter in battle (ice, fire, deep water, the void), and which are scenery only?']] },
  { h: 'Cutscenes and the script (Chapter 16)', q: [['cs1', 'How long should a cutscene be at most? Scenes A to F are short. Is that the target?'], ['cs2', 'Should every cutscene be skippable, including the first time?'], ['cs3', 'Is voice acting ever planned, or subtitles only for good?'], ['cs4', 'Will you write every line yourself in the Cutscene Editor, or should I draft scenes (marked as drafts) for you to rewrite?', 1]] },
];
const SPINE_BY = {}; SPINE_Q.forEach(g => g.q.forEach(q => { SPINE_BY[q[0]] = q; }));
const BAND_F = [['trust', 'What DOOR trusts you with'], ['zone', 'Which zone opens'], ['lie', 'The lie you believe'], ['clue', 'The clue about your parents']];

/* ── the plan ── */
const sStr = (v, n) => String(v == null ? '' : v).slice(0, n);
const sIds = a => [...new Set((Array.isArray(a) ? a : []).map(x => String(x)).filter(x => ENT[x]))].slice(0, 60);
const sPt = p => p && Number.isFinite(+p.x) && Number.isFinite(+p.y) ? { x: +(+p.x).toFixed(2), y: +(+p.y).toFixed(2) } : null;
const sRef = r => typeof r === 'string' && /^(hq|z:[\w-]+|d:[\w-]+:[\w-]+)$/.test(r) ? r : '';
function sanitizePlan(p) {
  if (!p || typeof p !== 'object') return null;
  const o = { v: 1, t: num(p.t, 0), chapters: [], clues: [], ans: {}, bands: {} };
  (Array.isArray(p.chapters) ? p.chapters : []).slice(0, 60).forEach(c => {
    if (!c || !c.id) return;
    const ch = { id: sStr(c.id, 40), name: sStr(c.name, 80), col: clamp(Math.round(num(c.col, 0)), 0, CHCOL.length - 1), band: BANDS.includes(c.band) ? c.band : '', step: clamp(Math.round(num(c.step, 0)), 0, 9),
      goal: GOALS.some(g => g[0] === c.goal) ? c.goal : '', zone: sRef(c.zone), enemies: sIds(c.enemies), mech: [...new Set((Array.isArray(c.mech) ? c.mech : []).map(m => sStr(m, 40)).filter(Boolean))].slice(0, 20),
      boss: ENT[c.boss] ? c.boss : '', bossText: sStr(c.bossText, 120), reward: sStr(c.reward, 160), lie: sStr(c.lie, 300), trust: sStr(c.trust, 300), notes: sStr(c.notes, 4000), quests: [] };
    (Array.isArray(c.quests) ? c.quests : []).slice(0, 60).forEach(q => {
      if (!q || !q.id) return;
      ch.quests.push({ id: sStr(q.id, 40), name: sStr(q.name, 100), kind: q.kind === 'side' ? 'side' : 'main', where: sRef(q.where), at: sPt(q.at), ug: !!q.ug, fb: !!q.fb, summary: sStr(q.summary, 2000), game: sStr(q.game, 60),
        steps: (Array.isArray(q.steps) ? q.steps : []).slice(0, 40).map(s => Object.assign({ id: sStr(s && s.id || uid('s'), 40), text: sStr(s && s.text, 300), at: sPt(s && s.at) }, gqStepClean(s))),
        cast: sIds(q.cast), scenes: (Array.isArray(q.scenes) ? q.scenes : []).slice(0, 30).map(s => ({ n: sStr(s && s.n, 100), how: s && s.how === 'played' ? 'played' : 'cut' })), reward: sStr(q.reward, 160), notes: sStr(q.notes, 4000) });
    });
    o.chapters.push(ch);
  });
  const chIds = new Set(o.chapters.map(c => c.id));
  (Array.isArray(p.clues) ? p.clues : []).slice(0, 200).forEach(c => { if (c && c.id) o.clues.push({ id: sStr(c.id, 40), text: sStr(c.text, 300), plant: chIds.has(c.plant) ? c.plant : '', pay: chIds.has(c.pay) ? c.pay : '' }); });
  Object.keys(p.ans || {}).forEach(k => { if (SPINE_BY[k] && p.ans[k]) o.ans[k] = sStr(p.ans[k], 4000); });
  BANDS.forEach(b => { const x = p.bands && p.bands[b]; if (!x) return; const y = {}; BAND_F.forEach(f => { if (x[f[0]]) y[f[0]] = sStr(x[f[0]], 400); }); if (Object.keys(y).length) o.bands[b] = y; });
  kitSanitize(p, o);   // THE STORY TOOLKIT (2026-11-25): facts, gates, endings, secrets, lore, pitches
  return o;
}
/* the first plan: Chapter 1 = the ORIENTATION quest that is in the game (its facts only; everything else is his to fill) */
function seedPlan() {
  const p = { v: 1, t: 0, chapters: [], clues: [], ans: {}, bands: {} };
  SD.quests.forEach((q, i) => {
    const cast = ['s:player'].concat(q.reward && q.reward.unit === 'catgirl' && ENT['s:kit'] ? ['s:kit'] : [], ENT['s:rhonda'] ? ['s:rhonda'] : [], ENT['r:shadow entity'] ? ['r:shadow entity'] : []);
    p.chapters.push({ id: 'ch_' + q.id, name: q.title, col: i % CHCOL.length, band: i === 0 ? 'L1' : '', step: 0, goal: '', zone: q.start === 'hq' ? 'hq' : '', enemies: i === 0 && ENT['r:shadow entity'] ? ['r:shadow entity'] : [], mech: i === 0 ? ['Tapes', 'Board fight'] : [], boss: '', bossText: '',
      reward: q.reward && q.reward.unit === 'catgirl' ? 'Kit (the Catgirl) joins the party' : '', lie: '', trust: '', notes: '',
      quests: [{ id: 'q_' + q.id, name: q.title, kind: 'main', where: q.start === 'hq' ? 'hq' : '', at: null, ug: false, summary: q.summary, game: q.id, steps: q.steps.map((s, j) => ({ id: 's' + j, text: s, at: null })), cast, scenes: q.scenes.map(s => ({ n: s.n, how: 'cut' })), reward: q.reward && q.reward.unit === 'catgirl' ? 'Kit (the Catgirl) joins the party' : '', notes: '' }] });
  });
  return sanitizePlan(p);
}
const plan = () => { if (!S.story) S.story = seedPlan(); return S.story; };
function storySave(light) { const P = plan(); P.t = Date.now(); cloud.story = true; saveLocalSoon(); flushSoon(); if (!light) storyRender(); else storyLight(); }
function mergeStory(rp) { if (!rp) { if (S.story && S.story.t > 0) cloud.story = true; return; } const L = S.story; if (!L || (num(rp.t, 0) > (L.t || 0))) { S.story = sanitizePlan(rp); saveLocal(); if (ST.open) storyRender(); } else if ((L.t || 0) > num(rp.t, 0)) cloud.story = true; }

/* ── places ── */
const ZK = Object.fromEntries((PL.zones || []).map(z => [z.k, z]));
const UG_HUBS = new Set(); { const by = {}; SD.rooms.forEach(r => { (by[r.hub] = by[r.hub] || []).push(r.layer); }); Object.entries(by).forEach(([h, ls]) => { if (ls.every(l => l === 'under')) UG_HUBS.add(h); }); }
function placeOf(ref) {
  if (!ref) return null; if (ref === 'hq') return { ref, n: 'DOOR HQ', zk: 'hq', at: null, c: '#ffd66b' };
  const m = ref.split(':'), z = ZK[m[1]]; if (!z) return null;
  if (m[0] === 'z') return { ref, n: z.n, zk: z.k, at: z.at || null, c: z.c };
  const d = z.d.find(q => q.k === m[2]); return d ? { ref, n: d.n + ', ' + z.n, short: d.n, zk: z.k, at: d.at || z.at || null, c: d.c || z.c } : null;
}
const PLACES = (() => { const out = [{ ref: 'hq', n: 'DOOR HQ' }]; (PL.zones || []).forEach(z => { out.push({ ref: 'z:' + z.k, n: z.n }); z.d.forEach(d => out.push({ ref: 'd:' + z.k + ':' + d.k, n: d.n + ', ' + z.n })); }); return out; })();
function nearestPlace(x, y) { let best = null, bd = Infinity; (PL.zones || []).forEach(z => { const t = (at, ref, pen) => { if (!at) return; const dd = Math.hypot(at[0] - x, at[1] - y) + pen; if (dd < bd) { bd = dd; best = ref; } }; t(z.at, 'z:' + z.k, 1.5); z.d.forEach(d => t(d.at, 'd:' + z.k + ':' + d.k, 0)); }); return bd < 9 ? best : null; }
/* who lives in a zone today (the game's own spawns, the "in the game now" board's data) */
const ZONE_UNITS = (() => {
  const sp = D.spawns || { nodes: {}, links: {} }, N = sp.nodes, zOf = id => { let g = N[id], n = 0; while (g && g.parent && n++ < 8) g = N[g.parent]; return g && /^z_/.test(g.id) ? g.id.slice(2) : null; }, out = {};
  Object.values(sp.links || {}).forEach(l => { if (l.type !== 'member' || !ENT[l.a]) return; const z = zOf(l.b); if (!z) return; (out[z] = out[z] || new Set()).add(l.a); });
  Object.keys(out).forEach(k => { out[k] = [...out[k]]; }); return out;
})();
const zoneOfRef = ref => { const p = placeOf(ref); return p ? p.zk : null; };

/* ── order, the route ── */
function flatQuests() { const out = []; plan().chapters.forEach((c, ci) => c.quests.forEach((q, qi) => out.push({ c, q, ci, qi, no: (ci + 1) + '.' + (q.kind === 'side' ? String.fromCharCode(97 + c.quests.filter((x, j) => j < qi && x.kind === 'side').length) : (c.quests.filter((x, j) => j < qi && x.kind !== 'side').length + 1)) }))); return out; }
const qPoint = q => q.at ? [q.at.x, q.at.y] : (placeOf(q.where) || {}).at || null;
const qUnder = q => q.ug || UG_HUBS.has(zoneOfRef(q.where));
const findQ = id => { for (const c of plan().chapters) { const q = c.quests.find(x => x.id === id); if (q) return { c, q }; } return null; };
const findC = id => plan().chapters.find(c => c.id === id);
const chNo = id => plan().chapters.findIndex(c => c.id === id) + 1;
/* zones open by chapter N: every zone named by chapters 1..N (the chapter's zone or any of its quests) */
function openZones(n) { const s = new Set(['hq']); plan().chapters.slice(0, n).forEach(c => { const z = zoneOfRef(c.zone); if (z) s.add(z); c.quests.forEach(q => { const zq = zoneOfRef(q.where); if (zq) s.add(zq); }); }); return s; }
/* the mechanics: a chapter's NEW ones are those no earlier chapter used; a mechanic used with another old one = combined */
function mechTable() {
  const seen = new Set(), rows = {}, order = [];
  plan().chapters.forEach((c, i) => { const old = c.mech.filter(m => seen.has(m)); c.mech.forEach(m => { if (!rows[m]) { rows[m] = {}; order.push(m); } rows[m][i] = !seen.has(m) ? 'intro' : old.length > 1 ? 'combine' : 'repeat'; }); c.mech.forEach(m => seen.add(m)); });
  MECHS.forEach(m => { if (!rows[m]) { rows[m] = {}; order.push(m); } });
  return { rows, order };
}
const newMech = i => { const prev = new Set(); plan().chapters.slice(0, i).forEach(c => c.mech.forEach(m => prev.add(m))); return plan().chapters[i].mech.filter(m => !prev.has(m)); };
function noticed() {
  const P = plan(), C = P.chapters, out = [], nm = (i) => 'Ch ' + (i + 1);
  for (let i = 1; i < C.length; i++) if (!newMech(i).length && !newMech(i - 1).length && i - 1 > 0) out.push(nm(i - 1) + ' and ' + nm(i) + ' teach no new mechanic: two chapters in a row with nothing new.');
  for (let i = 2; i < C.length; i++) if (C[i].goal && C[i].goal === C[i - 1].goal && C[i].goal === C[i - 2].goal) out.push(nm(i - 2) + ', ' + (i) + ' and ' + (i + 1) + ' all have the goal ' + GOALS.find(g => g[0] === C[i].goal)[1] + '.');
  for (let i = 1; i < C.length; i++) { const a = BANDS.indexOf(C[i - 1].band), b = BANDS.indexOf(C[i].band); if (a >= 0 && b >= 0 && b < a) out.push(nm(i) + ' is in band ' + C[i].band + ', lower than ' + nm(i - 1) + ' (' + C[i - 1].band + ').'); }
  P.clues.forEach(cl => { const t = cl.text || 'A clue'; if (cl.plant && !cl.pay) out.push('"' + t + '" (planted in ' + nm(chNo(cl.plant) - 1) + ') never pays off yet.'); else if (cl.plant && cl.pay && chNo(cl.pay) <= chNo(cl.plant)) out.push('"' + t + '" pays off in ' + nm(chNo(cl.pay) - 1) + ', before or where it is planted.'); else if (!cl.plant && cl.pay) out.push('"' + t + '" pays off in ' + nm(chNo(cl.pay) - 1) + ' but is never planted.'); });
  const noBoss = C.filter(c => !c.boss && !c.bossText).length; if (C.length && noBoss) out.push(noBoss === C.length ? 'No chapter has a boss yet.' : noBoss + ' of ' + C.length + ' chapters have no boss yet.');
  const steps = new Set(C.map(c => c.step).filter(Boolean)), miss = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(s => !steps.has(s)); if (C.length && miss.length) out.push('Story steps with no chapter yet: ' + miss.join(', ') + '.');
  C.forEach((c, i) => { if (!c.quests.some(q => q.kind === 'main')) out.push(nm(i) + ' has no main quest.'); });
  return out;
}

/* ── the map: the world painted once per layer from the game's ground pictures (map.js _zmPaint's look) ── */
const MAP_PICS = window.EW_MAP_PICS || 'https://cdn.entropywars.net/Assets/ui/map/';
const SKIND = [null, [92, 142, 70], [64, 108, 62], [138, 112, 78], [206, 186, 132], [222, 230, 240], [132, 128, 120], [132, 134, 142], [146, 108, 72], [74, 66, 64], [98, 58, 48], [236, 236, 246], [176, 94, 62], [124, 104, 186], [212, 178, 84], [112, 122, 134]];
const STERR = { coast: [36, 74, 146], snow: [222, 230, 240], mountain: [132, 128, 120], grass: [92, 142, 70], forest: [50, 90, 54], scrub: [170, 160, 110], mesa: [176, 120, 80], desert: [206, 186, 132] };
const MPX = 2, MPP = 12 * MPX; // painted pixels a square, a plot
const MV = { k: 0, cx: 6, cy: 10, base: {}, pics: {}, drag: null };
function stPaint(d, nx, nz, S, hs) {
  const Wd = nx * S, out = new Uint8ClampedArray(Wd * nz * S * 4); let lo = 255, hi = 0;
  for (let k = 0; k < nx * nz; k++) { if (d[k * 4 + 2] & 64) continue; const h = d[k * 4]; if (h < lo) lo = h; if (h > hi) hi = h; }
  const span = Math.max(1, hi - lo), H = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return null; const k = j * nx + i; return (d[k * 4 + 2] & 64) ? null : d[k * 4] * hs; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, h8 = d[k * 4], g = d[k * 4 + 1], b = d[k * 4 + 2]; if (b & 64) continue;
    const h = h8 * hs, t = (h8 - lo) / span, hl = H(i - 1, j), hu = H(i, j - 1), sh = Math.max(-46, Math.min(46, ((hl == null ? 0 : h - hl) + (hu == null ? 0 : h - hu)) * 14)); let c;
    if (b & 4) c = [44, 86, 158]; else if (b & 32) c = [36, 74, 146]; else if (b & 8) c = [226, 96, 34]; else if (b & 16) c = [118, 186, 52];
    else { const base = SKIND[g] || SKIND[6], lift = .78 + .42 * t; c = [base[0] * lift + sh, base[1] * lift + sh, base[2] * lift + sh]; if ((b & 128) && g >= 1 && g <= 3) c = [40 + 30 * t + sh * .5, 74 + 34 * t + sh * .5, 44 + 20 * t + sh * .5]; else if (b & 128) c = c.map(v => v * .62); else if (b & 1) c = c.map(v => v * .72); }
    if ((b & 2) && !(b & 128)) c = [34 + sh * .3, 84 + sh * .3, 40];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = ((j * S + y) * Wd + i * S + x) * 4; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; }
  }
  return out;
}
function mapBase(layer) {
  if (MV.base[layer]) return MV.base[layer];
  const W = PL.world; if (!W) return null;
  const cv = document.createElement('canvas'); cv.width = W.w * MPP; cv.height = W.h * MPP; const x = cv.getContext('2d');
  x.fillStyle = '#0a0d10'; x.fillRect(0, 0, cv.width, cv.height);
  if (layer === 'surface') W.g.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const t = STERR[W.key[row[i]]] || [20, 24, 28]; x.fillStyle = 'rgb(' + t.map(v => v * .55 | 0) + ')'; x.fillRect(i * MPP, j * MPP, MPP, MPP); } });
  MV.base[layer] = cv;
  SD.rooms.filter(r => r.layer === layer).forEach(r => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); const px = stPaint(cx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, MPX, r.hs); c.width = im.width * MPX; c.height = im.height * MPX; cx.putImageData(new ImageData(px, c.width, c.height), 0, 0); x.drawImage(c, (r.x - W.x0) * MPP, (r.y - W.y0) * MPP, r.w * MPP, r.h * MPP); storyDrawMap(); } catch (e) {} };
    im.src = MAP_PICS + r.room + '.png?h=' + r.v;
  });
  return cv;
}
const mapCv = () => $('stMap');
function mapFit() { const cv = mapCv(), W = PL.world; if (!cv || !W) return; MV.k = Math.min(cv.clientWidth / 74, cv.clientHeight / 66); MV.cx = 5; MV.cy = 9; }
const m2s = (px, py) => { const cv = mapCv(); return [cv.clientWidth / 2 + (px - MV.cx) * MV.k, cv.clientHeight / 2 + (py - MV.cy) * MV.k]; };
const s2m = (sx, sy) => { const cv = mapCv(); return [MV.cx + (sx - cv.clientWidth / 2) / MV.k, MV.cy + (sy - cv.clientHeight / 2) / MV.k]; };
let mapPins = [];
function storyDrawMap() {
  const cv = mapCv(); if (!cv || !ST.open || ST.tab !== 'map') return;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  if (!MV.k) mapFit();
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#05070a'; x.fillRect(0, 0, w, h);
  const W = PL.world, base = mapBase(ST.mapLayer);
  if (base && W) { const [ox, oy] = m2s(W.x0, W.y0); x.imageSmoothingEnabled = MV.k < MPP; x.drawImage(base, ox, oy, W.w * MV.k, W.h * MV.k); }
  const P = plan(), atN = ST.at, open = atN ? openZones(atN) : null;
  /* the zones not open yet at chapter N: shaded */
  if (open) SD.rooms.filter(r => r.layer === ST.mapLayer && !open.has(r.hub)).forEach(r => { const [a, b] = m2s(r.x, r.y); x.fillStyle = 'rgba(5,7,10,.66)'; x.fillRect(a, b, r.w * MV.k, r.h * MV.k); });
  /* names: the zones; the districts when close */
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  (PL.zones || []).forEach(z => {
    if (!z.at) return; const ug = UG_HUBS.has(z.k); if ((ST.mapLayer === 'under') !== ug) return;
    const [X, Y] = m2s(z.at[0], z.at[1]); if (X < -80 || Y < -40 || X > w + 80 || Y > h + 40) return;
    x.font = '600 13px "Special Elite", "Courier New", monospace'; const s = z.n.toUpperCase(), tw = x.measureText(s).width + 10;
    const LY = Y - 26; x.fillStyle = 'rgba(0,0,0,.75)'; x.fillRect(X - tw / 2, LY - 9, tw, 18); x.strokeStyle = '#fff'; x.lineWidth = 1; x.strokeRect(X - tw / 2 + .5, LY - 8.5, tw - 1, 17); x.fillStyle = '#fff'; x.fillText(s, X, LY + 4);
    if (open && !open.has(z.k)) { x.font = '600 10px "IBM Plex Mono", monospace'; x.fillStyle = '#c8c8c8'; x.fillText('NOT OPEN AT CH ' + atN, X, LY - 13); }
    if (MV.k > 26) z.d.forEach(d => { if (!d.at || (Math.abs(d.at[0] - z.at[0]) < .6 && Math.abs(d.at[1] - z.at[1]) < .6)) return; const [dx, dy] = m2s(d.at[0], d.at[1]); x.font = '500 11px "IBM Plex Sans", system-ui, sans-serif'; const dw = x.measureText(d.n).width + 8; x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(dx - dw / 2, dy - 7, dw, 15); x.fillStyle = '#e8e8e8'; x.fillText(d.n, dx, dy + 4); });
  });
  /* the route: main quests in story order; a side quest hangs off the main quest before it */
  const FQ = flatQuests().filter(f => !atN || f.ci < atN), pts = FQ.map(f => ({ f, p: qPoint(f.q) }));
  const line = (a, b, col, dash, lw) => { x.save(); x.setLineDash(dash); x.lineCap = 'round'; x.strokeStyle = '#000'; x.lineWidth = lw + 4; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.setLineDash([]);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 46) { const an = Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; x.fillStyle = col; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(mx + Math.cos(an) * 9, my + Math.sin(an) * 9); x.lineTo(mx + Math.cos(an + 2.5) * 9, my + Math.sin(an + 2.5) * 9); x.lineTo(mx + Math.cos(an - 2.5) * 9, my + Math.sin(an - 2.5) * 9); x.closePath(); x.fill(); x.stroke(); } x.restore(); };
  const tray = $('stTray'), trayAt = id => { const el = tray && tray.querySelector('[data-tq="' + id + '"]'); if (!el) return null; const r = el.getBoundingClientRect(), c = cv.getBoundingClientRect(); return [r.left - c.left + 14, r.top - c.top + r.height / 2]; };
  const scr = it => it.p ? m2s(it.p[0], it.p[1]) : trayAt(it.f.q.id);
  let lastMain = null;
  pts.forEach(it => {
    const col = CHCOL[it.f.c.col] || '#fff', here = scr(it);
    if (it.f.q.kind === 'side') { if (lastMain && here && scr(lastMain)) line(scr(lastMain), here, col, [10, 7], 2.5); return; }
    if (lastMain && here && scr(lastMain)) line(scr(lastMain), here, col, (qUnder(it.f.q) || qUnder(lastMain.f.q)) ? [2, 6] : [], 4);
    lastMain = it;
  });
  /* the picked quest's steps: small pins joined to it */
  mapPins = [];
  const selQ = ST.sel && ST.sel.kind === 'quest' ? findQ(ST.sel.id) : null;
  if (selQ && !(atN && chNo(selQ.c.id) > atN)) { const qp = qPoint(selQ.q); selQ.q.steps.forEach((s, i) => { if (!s.at) return; const sp = m2s(s.at.x, s.at.y); if (qp) line(m2s(qp[0], qp[1]), sp, '#ffffff', [3, 4], 1.5); x.beginPath(); x.arc(sp[0], sp[1], 9, 0, 7); x.fillStyle = '#ffd66b'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = '#000'; x.font = '600 10px "IBM Plex Mono", monospace'; x.fillText(String(i + 1), sp[0], sp[1] + 3.5); mapPins.push({ kind: 'step', q: selQ.q.id, s: s.id, x: sp[0], y: sp[1], r: 10 }); }); }
  pts.forEach(it => {
    if (!it.p) return; const [X, Y] = m2s(it.p[0], it.p[1]); if (X < -30 || Y < -30 || X > w + 30 || Y > h + 30) return;
    const col = CHCOL[it.f.c.col] || '#fff', on = ST.sel && ((ST.sel.kind === 'quest' && ST.sel.id === it.f.q.id) || (ST.sel.kind === 'chapter' && ST.sel.id === it.f.c.id));
    x.save(); x.beginPath(); x.arc(X, Y, on ? 18 : 15, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 3; x.strokeStyle = '#000'; if (it.f.q.kind === 'side') x.setLineDash([4, 3]); x.stroke(); x.setLineDash([]);
    x.lineWidth = on ? 3 : 1.5; x.strokeStyle = '#fff'; x.beginPath(); x.arc(X, Y, (on ? 18 : 15) + 2.5, 0, 7); x.stroke();
    x.fillStyle = '#000'; x.font = '600 11px "IBM Plex Mono", monospace'; x.fillText(it.f.no, X, Y + 4); x.restore();
    mapPins.push({ kind: 'quest', q: it.f.q.id, x: X, y: Y, r: 17 });
  });
  /* the hover card */
  if (MV.hover) { const f = flatQuests().find(z => z.q.id === MV.hover.q); if (f) { const p = placeOf(f.q.where), t1 = f.no + ' · ' + (f.q.name || 'Untitled quest'), t2 = (p ? p.n : 'No place yet') + (qUnder(f.q) ? ' · underground' : '') + (f.q.kind === 'side' ? ' · side quest' : ''); x.font = '600 12px "IBM Plex Sans", system-ui, sans-serif'; const bw = Math.max(x.measureText(t1).width, x.measureText(t2).width * .95) + 18; const hx = Math.min(MV.hover.x + 22, w - bw - 6), hy = MV.hover.y - 10; x.fillStyle = '#000'; x.fillRect(hx, hy, bw, 40); x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(hx, hy, bw, 40); x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(t1, hx + 9, hy + 16); x.font = '11.5px "IBM Plex Sans", system-ui, sans-serif'; x.fillStyle = '#bbb'; x.fillText(t2, hx + 9, hy + 32); } }
  if (ST.pick) { x.fillStyle = 'rgba(0,0,0,.8)'; x.fillRect(w / 2 - 170, 52, 340, 30); x.strokeStyle = '#4fd36a'; x.lineWidth = 2; x.strokeRect(w / 2 - 170, 52, 340, 30); x.fillStyle = '#4fd36a'; x.textAlign = 'center'; x.font = '600 13px "IBM Plex Sans", system-ui, sans-serif'; x.fillText('Click the map to place it · Escape to stop', w / 2, 72); }
}
function mapHit(sx, sy) { for (let i = mapPins.length - 1; i >= 0; i--) { const p = mapPins[i]; if (Math.hypot(p.x - sx, p.y - sy) <= p.r) return p; } return null; }

/* ── the panels ── */
const face = id => { const e = ENT[id]; if (!e) return ''; const n = (e.kind === 'cast' && e.c ? e.c.n : e.n); return '<span class="stchip" data-ent="' + esc(id) + '">' + (e.img ? '<img alt="" src="' + e.img + '">' : '<i>' + esc(initials(n)) + '</i>') + esc(n) + '<b data-unent="' + esc(id) + '" title="Remove">×</b></span>'; };
const entName = id => { const e = ENT[id]; return e ? (e.kind === 'cast' && e.c ? e.c.n : e.n) : ''; };
const seg = (f, opts, val) => '<div class="stseg" data-seg="' + f + '">' + opts.map(o => '<button data-v="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? ' class="on"' : '') + '>' + esc(o[1]) + '</button>').join('') + '</div>';
const fld = (lab, html) => '<div class="stlbl">' + lab + '</div>' + html;
const pickBox = (id, ph, cur) => (cur ? '<div class="stcur">' + esc(cur) + '</div>' : '') + '<div class="stpick"><input class="stinp" data-pick="' + id + '" placeholder="' + esc(ph) + '" autocomplete="off"><div class="stpl" hidden></div></div>';
function renderLeft() {
  const P = plan(); let h = '<h3>CHAPTERS</h3>';
  P.chapters.forEach((c, ci) => {
    const col = CHCOL[c.col], z = placeOf(c.zone), on = ST.sel && ST.sel.kind === 'chapter' && ST.sel.id === c.id;
    h += '<div class="stch' + (on ? ' on' : '') + '" style="--cc:' + col + '" data-ch="' + esc(c.id) + '" draggable="true"><div class="hd"><span class="dot" style="background:' + col + '"></span>Ch ' + (ci + 1) + (c.name ? ' · ' + esc(c.name) : '') + '</div>'
      + '<div class="sub">' + [c.band, z ? z.n : '', c.quests.length + (c.quests.length === 1 ? ' quest' : ' quests')].filter(Boolean).map(esc).join(' · ') + '</div>';
    flatQuests().filter(f => f.c === c).forEach(f => { const q = f.q, qon = ST.sel && ST.sel.kind === 'quest' && ST.sel.id === q.id;
      h += '<div class="stq' + (q.kind === 'side' ? ' side' : '') + (qon ? ' on' : '') + '" data-q="' + esc(q.id) + '" draggable="true"><span class="n" style="background:' + col + '">' + f.no + '</span><span class="t">' + esc(q.name || 'Untitled quest') + '</span><span class="k">' + (q.kind === 'side' ? 'SIDE' : 'MAIN') + (q.game ? ' · GAME' : '') + '</span></div>'; });
    h += '<button class="stadd" data-addq="' + esc(c.id) + '">+ Quest</button></div>';
  });
  h += '<button class="stbtn g" data-act="addCh">+ Chapter</button>';
  $('stLeft').innerHTML = h;
}
function renderTray() {
  const off = [{ ref: 'hq', n: 'DOOR HQ' }].concat((PL.zones || []).filter(z => !z.at).map(z => ({ ref: 'z:' + z.k, n: z.n })));
  const FQ = flatQuests().filter(f => !ST.at || f.ci < ST.at);
  let h = '<div class="tt">OFF THE MAP</div>';
  off.forEach(o => { const qs = FQ.filter(f => !f.q.at && (f.q.where === o.ref || (f.q.where && f.q.where.startsWith('d:' + o.ref.slice(2) + ':') && !qPoint(f.q)))); h += '<div class="o"><span class="on">' + esc(o.n) + '</span>' + qs.map(f => '<span class="n" data-tq="' + esc(f.q.id) + '" style="background:' + CHCOL[f.c.col] + '">' + f.no + '</span>').join('') + '</div>'; });
  const none = FQ.filter(f => !f.q.where && !f.q.at); if (none.length) h += '<div class="o"><span class="on" style="color:#ff8a8a">No place yet</span>' + none.map(f => '<span class="n" data-tq="' + esc(f.q.id) + '" style="background:' + CHCOL[f.c.col] + '">' + f.no + '</span>').join('') + '</div>';
  $('stTray').innerHTML = h;
}
function chapterForm(c) {
  const P = plan(), ci = P.chapters.indexOf(c), z = zoneOfRef(c.zone), lives = (ZONE_UNITS[z] || []).filter(id => !c.enemies.includes(id));
  const factions = Object.values(B.nodes).filter(n => isGrp(n) && gkOf(n) === 'faction' && membersOf(n.id).some(id => ENT[id]));
  const nm = newMech(ci), plants = P.clues.filter(k => k.plant === c.id), pays = P.clues.filter(k => k.pay === c.id && k.plant !== c.id);
  let h = '<div class="sthd"><h3>CHAPTER ' + (ci + 1) + '</h3><span class="sp"></span><button class="stbtn sm" data-act="chUp" title="Earlier">◂</button><button class="stbtn sm" data-act="chDown" title="Later">▸</button></div>';
  h += fld('Name', '<input class="stinp" data-f="name" value="' + esc(c.name) + '" placeholder="Chapter name">');
  h += fld('Colour', '<div class="stcols">' + CHCOL.map((k, i) => '<button data-col="' + i + '" style="background:' + k + '"' + (i === c.col ? ' class="on"' : '') + '></button>').join('') + '</div>');
  h += fld('Band (rank)', seg('band', BANDS.map(b => [b, b]), c.band));
  h += fld('Expected party level <span class="stmuted">(at the start of the chapter)</span>', '<input class="stinp sm" type="number" min="0" data-kclv="1" value="' + (c.lv || '') + '" placeholder="level">') + fld('Status', seg('cstatus', QSTAT, c.status || ''));
  h += fld('Story step (the nine steps)', '<select class="stinp" data-f="step"><option value="0">Pick a step…</option>' + STEPS9.map((s, i) => '<option value="' + (i + 1) + '"' + (c.step === i + 1 ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select>');
  h += fld('Goal of the chapter', seg('goal', GOALS, c.goal));
  h += fld('Zone it opens', '<div class="strow">' + pickBox('zone', placeOf(c.zone) ? 'Change…' : 'Type a zone or district…', placeOf(c.zone) ? placeOf(c.zone).n : '') + '<button class="stbtn sm" data-act="pickZone">On map</button></div>');
  h += fld('Enemies', '<div class="stchips">' + c.enemies.map(face).join('') + '</div>' + pickBox('enemy', 'Add a unit…')
    + (lives.length ? '<div class="stsub">Lives in ' + esc(placeOf('z:' + z) ? placeOf('z:' + z).n : 'this zone') + ' (click to add)</div><div class="stlives">' + lives.slice(0, 40).map(id => '<button data-addenemy="' + esc(id) + '" title="' + esc(entName(id)) + '">' + (ENT[id].img ? '<img alt="" src="' + ENT[id].img + '">' : esc(initials(entName(id)))) + '</button>').join('') + '</div>' : '')
    + (factions.length ? '<select class="stinp" data-act="squad"><option value="">+ Squad from a faction on this board…</option>' + factions.map(f => '<option value="' + esc(f.id) + '">' + esc(f.name) + ' (' + membersOf(f.id).filter(id => ENT[id]).length + ')</option>').join('') + '</select>' : ''));
  h += fld('Mechanics used <span class="stmuted">(new ones are found by themselves)</span>', '<div class="stmech">' + [...new Set(MECHS.concat(c.mech))].map(m => '<button data-mech="' + esc(m) + '"' + (c.mech.includes(m) ? ' class="on' + (nm.includes(m) ? ' new' : '') + '"' : '') + '>' + esc(m) + (nm.includes(m) ? ' · NEW' : '') + '</button>').join('') + '</div><input class="stinp" data-act="mechAdd" placeholder="Another mechanic, press Enter">');
  h += fld('Boss', '<div class="stchips">' + (c.boss ? face(c.boss).replace('data-unent', 'data-unboss') : '') + '</div>' + pickBox('boss', c.boss ? 'Change the boss…' : 'Pick a unit…') + '<input class="stinp" data-f="bossText" value="' + esc(c.bossText) + '" placeholder="or a note: the arena, the twist…">');
  h += fld('Reward', '<input class="stinp" data-f="reward" value="' + esc(c.reward) + '" placeholder="A unit, a key, a rank…">');
  h += fld('Clues', plants.map(k => '<div class="stclue"><b class="pl">plant</b><input class="stinp" data-clue="' + esc(k.id) + '" value="' + esc(k.text) + '" placeholder="The clue"><select class="stinp" data-cluepay="' + esc(k.id) + '"><option value="">pays off: not yet</option>' + P.chapters.map((x, i) => x.id === c.id ? '' : '<option value="' + esc(x.id) + '"' + (k.pay === x.id ? ' selected' : '') + '>pays off: Ch ' + (i + 1) + '</option>').join('') + '</select><button class="stx" data-delclue="' + esc(k.id) + '">×</button></div>').join('')
    + pays.map(k => '<div class="stclue"><b class="py">payoff</b><span>' + esc(k.text || 'A clue') + '</span><span class="stmuted">planted in Ch ' + chNo(k.plant) + '</span></div>').join('') + '<button class="stadd" data-act="addClue">+ Plant a clue here</button>');
  h += fld('What DOOR trusts you with', '<input class="stinp" data-f="trust" value="' + esc(c.trust) + '">');
  h += fld('The lie you believe', '<input class="stinp" data-f="lie" value="' + esc(c.lie) + '">');
  h += fld('Notes', '<textarea class="stinp" data-f="notes" rows="4">' + esc(c.notes) + '</textarea>');
  h += '<div class="strow" style="margin-top:14px"><button class="stbtn g" data-addq="' + esc(c.id) + '">+ Quest</button><span class="sp"></span><button class="stbtn r" data-act="delCh">Delete chapter</button></div>';
  return h;
}
/* ═════════ THE QUEST STATES, THE GAME'S SIDE (2026-12-02) ═════════
   mondo: "make sure we have these quest systems set up and implemented ... and make it easy to add future quests too". A quest here
   runs in the game once its steps say how the game ticks them off: each step's DONE WHEN (walk into a room, finish a tape, win a
   fight, talk to someone, a story flag goes up, another quest reaches a state; blank = a script ticks it), optional, turn-in; the
   quest's ORDER and when it is MENTIONED / ACCEPTED / BOTCHED. Export the plan, `node bake-quests.js <file>` writes data.js
   STORY_QUESTS_PLANNED (data.js "THE QUEST STATES" has the rules). The target of a trigger is typed: the bake checks every id. */
const GQ_ON = [['', 'Script only'], ['hq', 'In the building'], ['room', 'Walk into room'], ['lesson', 'Finish tape'], ['fight', 'Win fight'], ['talk', 'Talk to'], ['flag', 'Story flag up'], ['quest', 'Quest reaches']];
const GQ_HINT = { room: 'room id (training, office…)', lesson: 'tape id (first_steps…)', fight: 'QUEST_FIGHTS id', talk: 'cast id (rhonda…)', flag: 'flag name', quest: 'quest id:state (q_x:completed)' };
const GQ_TRIG = [['mention', 'Mentioned when', 'heard of it, not committed'], ['accept', 'Accepted when', 'took it on'], ['botch', 'Botched when', 'can no longer be done'], ['unbotch', 'Unbotched when', 'back on']];
function gqTrigClean(t) { if (!t || typeof t !== 'object' || ['hq', 'room', 'lesson', 'fight', 'talk', 'flag', 'quest'].indexOf(t.on) < 0) return null; return { on: t.on, a: sStr(t.a, 80) }; }
function gqStepClean(s) { const o = {}; const d = gqTrigClean(s && s.done); if (d) o.done = d; if (s && s.opt) o.opt = true; if (s && s.turn) o.turn = true; return o; }
function gqClean(g) { g = (g && typeof g === 'object') ? g : {}; const o = { id: sStr(g.id, 60), order: g.order === 'any' ? 'any' : '' }; ['mention', 'accept', 'botch', 'unbotch'].forEach(k => { const t = gqTrigClean(g[k]); if (t) o[k] = t; }); return o; }
function gqSel(attrs, on) { return '<select class="stinp sm" ' + attrs + '>' + GQ_ON.map(o => '<option value="' + o[0] + '"' + (o[0] === (on || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>'; }
function gqTarget(attrs, t) { return (t && t.on && t.on !== 'hq') ? '<input class="stinp sm" ' + attrs + ' value="' + esc(t.a || '') + '" placeholder="' + esc(GQ_HINT[t.on] || '') + '">' : ''; }
function gqStepRow(s) {
  const d = s.done || null, a = 'data-gstep="' + esc(s.id) + '"';
  return '<div class="strow kmini gqstep"><span class="stmuted">Done when</span>' + gqSel(a + ' data-gk="on"', d && d.on) + gqTarget(a + ' data-gk="a"', d)
    + '<label class="stcheck"><input type="checkbox" ' + a + ' data-gk="opt"' + (s.opt ? ' checked' : '') + '> Optional</label><label class="stcheck"><input type="checkbox" ' + a + ' data-gk="turn"' + (s.turn ? ' checked' : '') + '> Turn-in</label></div>';
}
function gqForm(q) {
  const g = q.gm = gqClean(q.gm);
  let h = '<div class="strow"><span class="stmuted">Game id</span><input class="stinp sm" data-gq="id" value="' + esc(g.id || q.game || '') + '" placeholder="q_' + esc((q.name || 'name').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)) + '"><span class="stmuted">Steps</span><select class="stinp sm" data-gq="order"><option value=""' + (g.order ? '' : ' selected') + '>In order</option><option value="any"' + (g.order === 'any' ? ' selected' : '') + '>Any order</option></select></div>';
  GQ_TRIG.forEach(([k, label, tip]) => { h += '<div class="strow kmini"><span class="stmuted" title="' + esc(tip) + '">' + esc(label) + '</span>' + gqSel('data-gq="' + k + '.on"', g[k] && g[k].on) + gqTarget('data-gq="' + k + '.a"', g[k]) + '</div>'; });
  return fld('In the game <span class="stmuted">(unknown → mentioned → accepted → achieved → completed, + botched)</span>', h);
}
function gqInput(q, t) {
  const v = t.type === 'checkbox' ? t.checked : t.value, rerender = t.tagName === 'SELECT' || t.type === 'checkbox';
  if (t.dataset.gstep) {
    const s = q.steps.find(x => x.id === t.dataset.gstep); if (!s) return;
    const k = t.dataset.gk;
    if (k === 'opt' || k === 'turn') { if (v) s[k] = true; else delete s[k]; }
    else if (k === 'on') { if (v) s.done = { on: v, a: (s.done && s.done.a) || '' }; else delete s.done; }
    else if (k === 'a' && s.done) s.done.a = v;
  } else {
    const g = q.gm = q.gm || {}, [k, f] = t.dataset.gq.split('.');
    if (!f) { g[k] = v; if (k === 'id') q.game = v; }
    else if (f === 'on') { if (v) g[k] = { on: v, a: (g[k] && g[k].a) || '' }; else delete g[k]; }
    else if (g[k]) g[k].a = v;
  }
  storySave(!rerender);
}
/* the export's game fields: a trigger as data.js writes it (bake-quests.js reads these) */
function gqTrigOut(t) {
  if (!t || !t.on) return null;
  if (t.on === 'hq') return { on: 'hq' };
  if (t.on === 'quest') { const [quest, state] = String(t.a || '').split(':'); return { on: 'quest', quest: quest || '', state: state || 'completed' }; }
  const key = { room: 'room', lesson: 'lesson', fight: 'fight', talk: 'who', flag: 'flag' }[t.on];
  const o = { on: t.on }; o[key] = String(t.a || '').trim(); return o;
}
function gqStepOut(s) { const o = {}; const d = gqTrigOut(s.done); if (d) o.done = d; if (s.opt) o.optional = true; if (s.turn) o.turnIn = true; return o; }
function gqOut(q) { const g = q.gm || {}, o = { id: g.id || q.game || '', order: g.order === 'any' ? 'any' : 'strict' }; GQ_TRIG.forEach(([k]) => { const t = gqTrigOut(g[k]); if (t) o[k] = t; }); return o; }
function questForm(c, q) {
  const f = flatQuests().find(z => z.q === q), p = placeOf(q.where);
  let h = '<div class="sthd"><h3>QUEST ' + f.no + '</h3></div>';
  h += fld('Name', '<input class="stinp" data-qf="name" value="' + esc(q.name) + '" placeholder="Quest name">');
  h += '<div class="strow" style="margin-top:8px">' + seg('kind', [['main', 'Main'], ['side', 'Side']], q.kind) + (q.game ? '<span class="stmuted">In the game: ' + esc(q.game) + '</span>' : '') + '</div>';
  h += fld('Chapter', '<select class="stinp" data-act="moveQ">' + plan().chapters.map((x, i) => '<option value="' + esc(x.id) + '"' + (x === c ? ' selected' : '') + '>Ch ' + (i + 1) + (x.name ? ' · ' + esc(x.name) : '') + '</option>').join('') + '</select>');
  h += fld('Where', '<div class="strow">' + pickBox('where', p ? 'Change…' : 'Type a place…', p ? p.n : '') + '<button class="stbtn sm" data-act="pickQ">On map</button></div>' + (q.at ? '<div class="stsub">Pinned on the map · <button class="stlink" data-act="unpinQ">unpin</button></div>' : '') + '<label class="stcheck"><input type="checkbox" data-act="ug"' + (qUnder(q) ? ' checked' : '') + (UG_HUBS.has(zoneOfRef(q.where)) ? ' disabled' : '') + '> Underground</label><label class="stcheck"><input type="checkbox" data-act="fbq"' + (q.fb ? ' checked' : '') + '> Flashback</label>');
  h += questKitForm(c, q);
  h += fld('Summary', '<textarea class="stinp" data-qf="summary" rows="3">' + esc(q.summary) + '</textarea>');
  h += fld('Steps <span class="stmuted">(each can have its own pin; "Done when" = how the game ticks it off)</span>', q.steps.map((s, i) => '<div class="ststep"><b>' + (i + 1) + '</b><input class="stinp" data-step="' + esc(s.id) + '" value="' + esc(s.text) + '"><button class="stbtn sm' + (s.at ? ' on' : '') + '" data-pickstep="' + esc(s.id) + '" title="Place this step on the map">⌖</button><button class="stx" data-delstep="' + esc(s.id) + '">×</button></div>' + gqStepRow(s)).join('') + '<button class="stadd" data-act="addStep">+ Step</button>');
  h += gqForm(q);
  h += fld('Characters', '<div class="stchips">' + q.cast.map(face).join('') + '</div>' + pickBox('cast', 'Add a character or unit…'));
  h += fld('Cutscenes <span class="stmuted">(a cutscene, or played through)</span>', q.scenes.map((s, i) => '<div class="ststep"><input class="stinp" data-scene="' + i + '" value="' + esc(s.n) + '"><div class="stseg sm" data-scenehow="' + i + '"><button data-v="cut"' + (s.how === 'cut' ? ' class="on"' : '') + '>Cutscene</button><button data-v="played"' + (s.how === 'played' ? ' class="on"' : '') + '>Played</button></div><button class="stx" data-delscene="' + i + '">×</button></div>' + sceneKit(kq(q), i)).join('') + '<button class="stadd" data-act="addScene">+ Scene</button>');
  h += fld('Reward', '<input class="stinp" data-qf="reward" value="' + esc(q.reward) + '">');
  h += fld('Notes', '<textarea class="stinp" data-qf="notes" rows="4">' + esc(q.notes) + '</textarea>');
  h += '<div class="strow" style="margin-top:14px"><button class="stbtn" data-act="selCh">Open chapter</button><span class="sp"></span><button class="stbtn r" data-act="delQ">Delete quest</button></div>';
  return h;
}
function renderRight() {
  const el = $('stRight'), s = ST.sel; let h = '';
  if (s && s.kind === 'quest') { const f = findQ(s.id); if (f) h = questForm(f.c, f.q); }
  else if (s && s.kind === 'chapter') { const c = findC(s.id); if (c) h = chapterForm(c); }
  if (!h) h = '<h3>THE PLAN</h3><div class="stmuted" style="font-size:13px">' + plan().chapters.length + ' chapters · ' + flatQuests().length + ' quests</div>';
  const sc = el.scrollTop; el.innerHTML = h; el.scrollTop = sc;
}
function renderBeat() {
  const P = plan(), cells = (v, miss) => v ? v : '<span class="stmiss">' + (miss || 'pick') + '</span>';
  let h = '<h3>BEAT CHART <span class="stmuted" style="font:12px var(--font-body)">· built from your chapters · click a row to edit it</span></h3><div class="sttbl"><table><tr><th>Chapter</th><th>Band</th><th>Story step</th><th>Goal</th><th>Zone</th><th>Enemies</th><th>New mechanic</th><th>Boss</th><th>Reward</th><th>Clue planted</th><th>Quests</th></tr>';
  P.chapters.forEach((c, i) => {
    const z = placeOf(c.zone), nm = newMech(i), cl = P.clues.filter(k => k.plant === c.id).map(k => k.text || 'a clue');
    h += '<tr data-editch="' + esc(c.id) + '"><td class="ch"><span class="dot" style="background:' + CHCOL[c.col] + '"></span>' + (i + 1) + (c.name ? ' · ' + esc(c.name) : '') + '</td><td>' + cells(c.band) + '</td><td>' + cells(c.step ? esc(STEPS9[c.step - 1]) : '') + '</td><td>' + cells(c.goal ? GOALS.find(g => g[0] === c.goal)[1] : '') + '</td><td>' + cells(z ? esc(z.n) : '') + '</td>'
      + '<td>' + (c.enemies.length ? c.enemies.map(id => '<span class="stmini">' + (ENT[id].img ? '<img alt="" src="' + ENT[id].img + '">' : '') + esc(entName(id)) + '</span>').join('') : cells('')) + '</td>'
      + '<td>' + (nm.length ? esc(nm.join(', ')) : '<span class="stmiss">none new</span>') + '</td><td>' + cells(c.boss ? esc(entName(c.boss)) + (c.bossText ? ' · ' + esc(c.bossText) : '') : esc(c.bossText)) + '</td><td>' + cells(esc(c.reward)) + '</td><td>' + (cl.length ? esc(cl.join(' · ')) : '<span class="stmuted">—</span>') + '</td><td>' + c.quests.length + '</td></tr>';
  });
  h += '<tr><td colspan="11"><button class="stadd" data-act="addCh">+ Chapter</button></td></tr></table></div>';
  const N = noticed(); h += '<div class="stflags"><b>THINGS THE CHART NOTICED</b>' + (N.length ? N.map(t => '<div>⚠ ' + esc(t) + '</div>').join('') : '<div>Nothing yet.</div>') + '</div>';
  const M = mechTable(); h += '<div class="stlbl" style="margin-top:16px">Mechanics: introduce alone, repeat, then combine</div><div class="sttbl"><table class="stgrid"><tr><th>Mechanic</th>' + P.chapters.map((c, i) => '<th>Ch ' + (i + 1) + '</th>').join('') + '</tr>'
    + M.order.map(m => '<tr><td>' + esc(m) + '</td>' + P.chapters.map((c, i) => { const v = M.rows[m][i]; return '<td class="' + (v || '') + '">' + (v === 'combine' ? 'combined' : v || '') + '</td>'; }).join('') + '</tr>').join('') + '</table></div>';
  $('stBeatMain').innerHTML = h;
  let s = '<h3>ANSWER THESE FIRST</h3><div class="stmuted" style="font-size:12px">The seven questions from your plan. Answers save with the plan.</div>';
  SPINE_Q.forEach(g => g.q.filter(q => q[2]).forEach(q => { s += '<div class="stqa"><div>' + esc(q[1]) + '</div><textarea class="stinp" data-ans="' + q[0] + '" rows="2" placeholder="Type here…">' + esc(P.ans[q[0]] || '') + '</textarea></div>'; }));
  s += '<div class="stmuted" style="font-size:12px;margin-top:8px">The Spine tab has the rest: the one-sheet, the six bands and every chapter\'s questions.</div>';
  $('stBeatSide').innerHTML = s;
}
function renderSpine() {
  const P = plan(); let h = '<h3>THE SIX BANDS</h3><div class="sttbl"><table><tr><th>Band</th>' + BAND_F.map(f => '<th>' + esc(f[1]) + '</th>').join('') + '<th>Chapters</th></tr>';
  BANDS.forEach(b => { const x = P.bands[b] || {}, chs = P.chapters.map((c, i) => c.band === b ? 'Ch ' + (i + 1) : '').filter(Boolean); h += '<tr><td class="ch">' + b + '</td>' + BAND_F.map(f => '<td><textarea class="stinp" rows="2" data-band="' + b + '" data-bf="' + f[0] + '">' + esc(x[f[0]] || '') + '</textarea></td>').join('') + '<td>' + (chs.join(', ') || '<span class="stmuted">none yet</span>') + '</td></tr>'; });
  h += '</table></div>';
  SPINE_Q.forEach(g => { h += '<h3 style="margin-top:20px">' + esc(g.h.toUpperCase()) + '</h3>'; g.q.forEach(q => { h += '<div class="stqa"><div>' + (q[2] ? '<b class="stfirst">FIRST</b> ' : '') + esc(q[1]) + '</div><textarea class="stinp" data-ans="' + q[0] + '" rows="2" placeholder="Type here…">' + esc(P.ans[q[0]] || '') + '</textarea></div>'; }); });
  const el = $('st_spine'), sc = el.scrollTop; el.innerHTML = h; el.scrollTop = sc;
}
function storyLight() { if (!ST.open || ST.tab === 'chars') return; if (KIT_RENDER[ST.tab]) { if (ST.tab === 'checks') renderChecks(); return; } if (ST.tab === 'map') { renderLeft(); renderTray(); storyDrawMap(); } }
function storyRender() {
  if (!ST.open) return;
  $('story').querySelectorAll('[data-sttab]').forEach(b => b.classList.toggle('on', b.dataset.sttab === ST.tab));
  STORY_TABS.forEach(t => { const el = $('st_' + t); if (el) el.hidden = ST.tab !== t; });
  kitTabCounts();
  if (ST.tab === 'chars') { sheetsRender(); return; }
  if (KIT_RENDER[ST.tab]) { KIT_RENDER[ST.tab](); return; }
  const atSel = $('stAt'); atSel.innerHTML = '<option value="0">All chapters</option>' + plan().chapters.map((c, i) => '<option value="' + (i + 1) + '"' + (ST.at === i + 1 ? ' selected' : '') + '>World at Ch ' + (i + 1) + '</option>').join('');
  $('stLayer').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === ST.mapLayer));
  if (ST.tab === 'map') { renderLeft(); renderTray(); renderRight(); requestAnimationFrame(storyDrawMap); }
  else if (ST.tab === 'beat') renderBeat(); else renderSpine();
}
function storyOpen(on) { ST.open = on; $('story').hidden = !on; $('app').hidden = on; S.ui.story = on; if (ST.tab) S.ui.storyTab = ST.tab; saveLocalSoon(); if (on) { plan(); storyRender(); } else { if (B && B.id === PLAN_BOARD) planBoard(true); renderAll(); } }

/* ── editing ── */
function addChapter() { const P = plan(), c = { id: uid('ch'), name: '', col: P.chapters.length % CHCOL.length, band: '', step: 0, goal: '', zone: '', enemies: [], mech: [], boss: '', bossText: '', reward: '', lie: '', trust: '', notes: '', quests: [] }; P.chapters.push(c); ST.sel = { kind: 'chapter', id: c.id }; if (ST.tab !== 'map') ST.tab = 'map'; storySave(); }
function addQuest(cid) { const c = findC(cid); if (!c) return; const q = { id: uid('q'), name: '', kind: 'main', where: c.zone || '', at: null, ug: false, summary: '', game: '', steps: [], cast: [], scenes: [], reward: '', notes: '' }; c.quests.push(q); ST.sel = { kind: 'quest', id: q.id }; storySave(); setTimeout(() => { const i = $('stRight').querySelector('[data-qf="name"]'); if (i) i.focus(); }, 0); }
function curQ() { return ST.sel && ST.sel.kind === 'quest' ? findQ(ST.sel.id) : null; }
function curC() { return ST.sel && ST.sel.kind === 'chapter' ? findC(ST.sel.id) : null; }
function confirmBox(text, yes, fn) { modal('<h2>' + esc(text) + '</h2><div class="acts"><button class="btn" data-x="cancel">Keep it</button><button class="btn pri" data-x="ok" style="background:#c6352b;border-color:#c6352b">' + esc(yes) + '</button></div>', d => d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'ok') { closeModal(); fn(); } else if (x === 'cancel') closeModal(); })); }
function pickOptions(kind) {
  if (kind === 'zone' || kind === 'where') return PLACES.map(p => ({ v: p.ref, n: p.n }));
  return ENTS.map(e => ({ v: e.id, n: (e.kind === 'cast' && e.c ? e.c.n : e.n), sub: e.kind === 'cast' ? 'story' : (e.v && e.r.v.length > 1 ? e.v.g : ''), img: e.img }));
}
function pickShow(inp) {
  const box = inp.nextElementSibling, q = pnorm(inp.value), ws = q ? q.split(' ') : [];
  const hits = pickOptions(inp.dataset.pick).map(o => { const t = pnorm(o.n + ' ' + o.v + ' ' + (o.sub || '')); if (!ws.every(w => t.includes(w))) return null; const nn = pnorm(o.n).replace(/^the /, ''), qq = q.replace(/^the /, ''); return { o, r: !q ? 3 : nn === qq ? 0 : nn.startsWith(qq) ? 1 : 2, z: /^d:/.test(o.v) ? 1 : 0 }; }).filter(Boolean).sort((a, b) => a.r - b.r || a.z - b.z || a.o.n.localeCompare(b.o.n)).slice(0, 50);
  inp._hits = hits.map(h => h.o); inp._sel = clamp(inp._sel || 0, 0, Math.max(0, hits.length - 1));
  box.innerHTML = hits.length ? hits.map((h, i) => '<div class="po' + (i === inp._sel ? ' on' : '') + '" data-pv="' + esc(h.o.v) + '">' + (h.o.img ? '<img alt="" src="' + h.o.img + '">' : '') + esc(h.o.n) + (h.o.sub ? ' <i>' + esc(h.o.sub) + '</i>' : '') + '</div>').join('') : '<div class="po none">No match</div>';
  box.hidden = false;
}
function pickTakeSt(inp, v) {
  const kind = inp.dataset.pick, q = curQ(), c = curC(); inp.value = ''; inp.nextElementSibling.hidden = true;
  if (kind === 'famwho') { const s = SC.id && scTouch(SC.id), r = s && s.fam.find(x => x.id === inp.dataset.row); if (r) { r.who = v; r.name = ''; castSave(true); } return; }
  if (kind === 'zone' && c) { c.zone = v; }
  else if (kind === 'where' && q) { q.q.where = v; q.q.at = null; }
  else if (kind === 'enemy' && c) { if (!c.enemies.includes(v)) c.enemies.push(v); }
  else if (kind === 'boss' && c) { c.boss = v; }
  else if (kind === 'cast' && q) { if (!q.q.cast.includes(v)) q.q.cast.push(v); }
  storySave();
}
function bindStory() {
  const root = $('story');
  root.addEventListener('click', e => {
    const t = e.target, b = t.closest('button, [data-ch], [data-q], [data-tq], [data-editch], .po[data-pv]'); if (!b) return;
    if (b.matches('.po[data-pv]')) { const inp = b.parentElement.previousElementSibling; pickTakeSt(inp, b.dataset.pv); return; }
    if (b.dataset.sttab) { ST.tab = b.dataset.sttab; S.ui.storyTab = ST.tab; saveLocalSoon(); storyRender(); return; }
    if (b.dataset.act === 'back') { storyOpen(false); return; }
    if (b.closest('#stLayer') && b.dataset.v) { ST.mapLayer = b.dataset.v; storyRender(); return; }
    if (b.dataset.addq) { addQuest(b.dataset.addq); return; }
    if (b.dataset.tq) { ST.sel = { kind: 'quest', id: b.dataset.tq }; storyRender(); return; }
    if (b.dataset.editch) { ST.sel = { kind: 'chapter', id: b.dataset.editch }; ST.tab = 'map'; storyRender(); return; }
    if (b.dataset.q && !t.closest('button')) { ST.sel = { kind: 'quest', id: b.dataset.q }; const p = qPoint(findQ(b.dataset.q).q); if (p) { MV.cx = p[0]; MV.cy = p[1]; } storyRender(); return; }
    if (b.dataset.ch && !t.closest('[data-q]') && !t.closest('button')) { ST.sel = { kind: 'chapter', id: b.dataset.ch }; storyRender(); return; }
    const c = curC(), fq = curQ(), P = plan();
    const sg = b.closest('[data-seg]'); if (sg && b.dataset.v != null) { const f = sg.dataset.seg, v = b.dataset.v; if (f === 'kind' && fq) fq.q.kind = v; else if (c) c[f] = c[f] === v ? '' : v; storySave(); return; }
    const sh = b.closest('[data-scenehow]'); if (sh && fq) { fq.q.scenes[+sh.dataset.scenehow].how = b.dataset.v; storySave(); return; }
    if (b.dataset.col != null && c) { c.col = +b.dataset.col; storySave(); return; }
    if (b.dataset.mech && c) { const m = b.dataset.mech; c.mech = c.mech.includes(m) ? c.mech.filter(x => x !== m) : c.mech.concat([m]); storySave(); return; }
    if (b.dataset.addenemy && c) { if (!c.enemies.includes(b.dataset.addenemy)) c.enemies.push(b.dataset.addenemy); storySave(); return; }
    if (b.dataset.unent) { const id = b.dataset.unent; if (c) c.enemies = c.enemies.filter(x => x !== id); if (fq) fq.q.cast = fq.q.cast.filter(x => x !== id); storySave(); return; }
    if (b.dataset.unboss && c) { c.boss = ''; storySave(); return; }
    if (b.dataset.delclue) { P.clues = P.clues.filter(k => k.id !== b.dataset.delclue); storySave(); return; }
    if (b.dataset.delstep && fq) { fq.q.steps = fq.q.steps.filter(s => s.id !== b.dataset.delstep); storySave(); return; }
    if (b.dataset.pickstep && fq) { ST.pick = { kind: 'step', q: fq.q.id, s: b.dataset.pickstep }; storyDrawMap(); return; }
    if (b.dataset.delscene != null && fq) { fq.q.scenes.splice(+b.dataset.delscene, 1); storySave(); return; }
    switch (b.dataset.act) {
      case 'addCh': addChapter(); break;
      case 'addClue': if (c) { P.clues.push({ id: uid('k'), text: '', plant: c.id, pay: '' }); storySave(); } break;
      case 'addStep': if (fq) { fq.q.steps.push({ id: uid('s'), text: '', at: null }); storySave(); setTimeout(() => { const l = [...$('stRight').querySelectorAll('[data-step]')].pop(); if (l) l.focus(); }, 0); } break;
      case 'addScene': if (fq) { fq.q.scenes.push({ n: '', how: 'cut' }); storySave(); } break;
      case 'pickZone': if (c) { ST.pick = { kind: 'zone', c: c.id }; storyDrawMap(); } break;
      case 'pickQ': if (fq) { ST.pick = { kind: 'quest', q: fq.q.id }; storyDrawMap(); } break;
      case 'unpinQ': if (fq) { fq.q.at = null; storySave(); } break;
      case 'selCh': if (fq) { ST.sel = { kind: 'chapter', id: fq.c.id }; storyRender(); } break;
      case 'chUp': case 'chDown': if (c) { const i = P.chapters.indexOf(c), j = i + (b.dataset.act === 'chUp' ? -1 : 1); if (j >= 0 && j < P.chapters.length) { P.chapters.splice(i, 1); P.chapters.splice(j, 0, c); storySave(); } } break;
      case 'delCh': if (c) confirmBox('Delete Ch ' + chNo(c.id) + (c.name ? ' · ' + c.name : '') + ' and its ' + c.quests.length + ' quests?', 'Delete chapter', () => { P.chapters = P.chapters.filter(x => x !== c); P.clues.forEach(k => { if (k.plant === c.id) k.plant = ''; if (k.pay === c.id) k.pay = ''; }); ST.sel = null; storySave(); }); break;
      case 'delQ': if (fq) confirmBox('Delete the quest ' + (fq.q.name || 'Untitled quest') + '?', 'Delete quest', () => { fq.c.quests = fq.c.quests.filter(x => x !== fq.q); ST.sel = { kind: 'chapter', id: fq.c.id }; storySave(); }); break;
      case 'export': storyExport(); break;
      case 'readerExport': readerExportBox(); break;
      case 'import': storyImport(); break;
      case 'mfit': mapFit(); storyDrawMap(); break;
      case 'min': case 'mout': { const f = b.dataset.act === 'min' ? 1.35 : 1 / 1.35; MV.k = clamp(MV.k * f, 3, 90); storyDrawMap(); } break;
    }
  });
  root.addEventListener('input', e => {
    const t = e.target, c = curC(), fq = curQ(), P = plan();
    if ((t.dataset.gstep || t.dataset.gq) && fq) { gqInput(fq.q, t); return; }
    if (t.dataset.pick) { t._sel = 0; pickShow(t); return; }
    if (t.dataset.f && c) { c[t.dataset.f] = t.dataset.f === 'step' ? +t.value : t.value; storySave(t.tagName === 'SELECT' ? false : true); return; }
    if (t.dataset.qf && fq) { fq.q[t.dataset.qf] = t.value; storySave(true); return; }
    if (t.dataset.step && fq) { const s = fq.q.steps.find(x => x.id === t.dataset.step); if (s) { s.text = t.value; storySave(true); } return; }
    if (t.dataset.scene != null && fq) { fq.q.scenes[+t.dataset.scene].n = t.value; storySave(true); return; }
    if (t.dataset.clue) { const k = P.clues.find(x => x.id === t.dataset.clue); if (k) { k.text = t.value; storySave(true); } return; }
    if (t.dataset.ans) { if (t.value) P.ans[t.dataset.ans] = t.value; else delete P.ans[t.dataset.ans]; root.querySelectorAll('[data-ans="' + t.dataset.ans + '"]').forEach(o => { if (o !== t) o.value = t.value; }); storySave(true); return; }
    if (t.dataset.band) { const x = P.bands[t.dataset.band] = P.bands[t.dataset.band] || {}; x[t.dataset.bf] = t.value; storySave(true); return; }
  });
  root.addEventListener('change', e => {
    const t = e.target, c = curC(), fq = curQ(), P = plan();
    if (t.id === 'stAt') { ST.at = +t.value; storyRender(); return; }
    if (t.dataset.cluepay) { const k = P.clues.find(x => x.id === t.dataset.cluepay); if (k) { k.pay = t.value; storySave(); } return; }
    if (t.dataset.act === 'squad' && c && t.value) { membersOf(t.value).filter(id => ENT[id]).forEach(id => { if (!c.enemies.includes(id)) c.enemies.push(id); }); storySave(); return; }
    if (t.dataset.act === 'moveQ' && fq) { const to = findC(t.value); if (to && to !== fq.c) { fq.c.quests = fq.c.quests.filter(x => x !== fq.q); to.quests.push(fq.q); storySave(); } return; }
    if (t.dataset.act === 'ug' && fq) { fq.q.ug = t.checked; storySave(); return; }
    if (t.dataset.act === 'fbq' && fq) { fq.q.fb = t.checked; storySave(); return; }
  });
  root.addEventListener('keydown', e => {
    const t = e.target;
    if (t.dataset.pick) { const n = (t._hits || []).length; if (e.key === 'ArrowDown') { e.preventDefault(); t._sel = Math.min(n - 1, (t._sel || 0) + 1); pickShow(t); } else if (e.key === 'ArrowUp') { e.preventDefault(); t._sel = Math.max(0, (t._sel || 0) - 1); pickShow(t); } else if (e.key === 'Enter' && n) { e.preventDefault(); pickTakeSt(t, t._hits[t._sel || 0].v); } else if (e.key === 'Escape') { t.nextElementSibling.hidden = true; t.blur(); } e.stopPropagation(); return; }
    if (t.dataset.act === 'mechAdd' && e.key === 'Enter') { const c = curC(), v = t.value.trim(); if (c && v && !c.mech.includes(v)) { c.mech.push(v); storySave(); } t.value = ''; return; }
  });
  root.addEventListener('focusin', e => { if (e.target.dataset.pick) { e.target._sel = 0; pickShow(e.target); } });
  root.addEventListener('focusout', e => { const t = e.target; if (t.dataset.pick) setTimeout(() => { if (document.activeElement !== t && t.nextElementSibling) t.nextElementSibling.hidden = true; }, 160); if (t.dataset.f || t.dataset.qf || t.dataset.step || t.dataset.clue) storyLight(); });
  /* drag a quest onto another quest or chapter: new order / new chapter; drag a chapter onto another: new order */
  let dragId = null;
  $('stLeft').addEventListener('dragstart', e => { const q = e.target.closest('[data-q]'), c = e.target.closest('[data-ch]'); dragId = q ? 'q:' + q.dataset.q : c ? 'c:' + c.dataset.ch : null; if (dragId) e.dataTransfer.setData('text/plain', dragId); e.stopPropagation(); });
  $('stLeft').addEventListener('dragover', e => { if (dragId) e.preventDefault(); });
  $('stLeft').addEventListener('drop', e => {
    e.preventDefault(); if (!dragId) return; const P = plan(), tq = e.target.closest('[data-q]'), tc = e.target.closest('[data-ch]');
    if (dragId.startsWith('q:')) { const f = findQ(dragId.slice(2)); if (!f || !tc) return; const to = findC(tc.dataset.ch); f.c.quests = f.c.quests.filter(x => x !== f.q); let i = to.quests.length; if (tq && tq.dataset.q !== f.q.id) { const j = to.quests.findIndex(x => x.id === tq.dataset.q); if (j >= 0) i = j; } to.quests.splice(i, 0, f.q); }
    else if (tc) { const a = findC(dragId.slice(2)), b2 = findC(tc.dataset.ch); if (a && b2 && a !== b2) { P.chapters = P.chapters.filter(x => x !== a); P.chapters.splice(P.chapters.indexOf(b2), 0, a); } }
    dragId = null; storySave();
  });
  /* the map: drag = pan, wheel = zoom, drag a pin = move it, click = pick */
  const cv = $('stMap'), pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { const [sx, sy] = pos(e), hit = ST.pick ? null : mapHit(sx, sy); MV.drag = { sx, sy, cx: MV.cx, cy: MV.cy, hit, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    const [sx, sy] = pos(e), d = MV.drag;
    if (!d) { const h = mapHit(sx, sy), was = MV.hover; MV.hover = h && h.kind === 'quest' ? h : null; cv.style.cursor = ST.pick ? 'crosshair' : h ? 'pointer' : 'grab'; if ((was && was.q) !== (MV.hover && MV.hover.q) || MV.hover) storyDrawMap(); return; }
    if (Math.hypot(sx - d.sx, sy - d.sy) > 4) d.moved = true; if (!d.moved) return;
    if (d.hit) { const [mx, my] = s2m(sx, sy), pt = { x: +mx.toFixed(2), y: +my.toFixed(2) }; if (d.hit.kind === 'quest') { const f = findQ(d.hit.q); if (f) f.q.at = pt; } else { const f = findQ(d.hit.q), s = f && f.q.steps.find(x => x.id === d.hit.s); if (s) s.at = pt; } storyDrawMap(); return; }
    MV.cx = d.cx - (sx - d.sx) / MV.k; MV.cy = d.cy - (sy - d.sy) / MV.k; storyDrawMap();
  });
  cv.addEventListener('pointerup', e => {
    const d = MV.drag; MV.drag = null; if (!d) return; const [sx, sy] = pos(e), [mx, my] = s2m(sx, sy), pt = { x: +mx.toFixed(2), y: +my.toFixed(2) };
    if (d.hit && d.moved) { if (d.hit.kind === 'quest') { const f = findQ(d.hit.q); if (f && !f.q.where) f.q.where = nearestPlace(mx, my) || ''; } storySave(); return; }
    if (d.moved) return;
    if (ST.pick) { const pk = ST.pick; ST.pick = null; const near = nearestPlace(mx, my);
      if (pk.kind === 'quest') { const f = findQ(pk.q); if (f) { f.q.at = pt; if (near) f.q.where = near; } }
      else if (pk.kind === 'step') { const f = findQ(pk.q), s = f && f.q.steps.find(x => x.id === pk.s); if (s) s.at = pt; }
      else if (pk.kind === 'zone') { const c = findC(pk.c); if (c && near) c.zone = 'z:' + zoneOfRef(near); }
      storySave(); return; }
    if (d.hit) { ST.sel = { kind: 'quest', id: d.hit.q }; storyRender(); }
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); const [sx, sy] = pos(e), [mx, my] = s2m(sx, sy), f = Math.exp(-e.deltaY * .0015); MV.k = clamp(MV.k * f, 3, 90); const [nx, ny] = s2m(sx, sy); MV.cx += mx - nx; MV.cy += my - ny; storyDrawMap(); }, { passive: false });
  window.addEventListener('resize', () => { if (ST.open) storyDrawMap(); });
  document.addEventListener('keydown', e => { if (!ST.open || !$('modal').hidden) return; if (e.key === 'Escape') { if (ST.pick) { ST.pick = null; storyDrawMap(); } else if (!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) { ST.sel = null; storyRender(); } } }, true);
}
/* ADD FROM A FILE (2026-11-24, mondo: "let's go ahead and add these to the story planner"): a file of chapters (the plan's own shape,
   `{ kind: 'entropy-wars-story-plan-add', chapters: [...], clues: [...] }`) is ADDED to his plan: nothing of his is changed, and a
   chapter, quest or clue whose id is already in the plan is skipped, so loading the same file twice adds nothing. A chapter that carries `was` (one copy, or a list of
   the copies earlier files added) replaces such a draft, only while his copy is untouched (storyAddJSON). */
function storyAddJSON(text) {
  let x; try { x = JSON.parse(text); } catch (e) { return { err: 'That is not valid JSON.' }; }
  const inc = x && Array.isArray(x.chapters) ? x.chapters : []; if (!inc.length) return { err: 'No chapters in that file.' };
  const P = plan(), haveQ = new Set(P.chapters.flatMap(c => c.quests.map(q => q.id)));
  /* THE REVISED DRAFT (2026-11-24): a file chapter may carry `was`, the copy an earlier file added. If his chapter is still exactly
     that copy (he has not touched it), the new version takes its place where it stands; if he changed anything, his chapter stays
     and only quests it does not have yet are added to it. A chapter with no copy in the plan is added as before. */
  const one = c => { const s = sanitizePlan({ chapters: [c], clues: [] }); return s && s.chapters[0]; };
  let nAdd = 0, nUpd = 0, nKept = 0, nq = 0; const room = () => Math.max(0, 60 - P.chapters.length);
  inc.forEach(c => {
    const now = one(c); if (!now) return;
    const at = P.chapters.findIndex(o => o.id === now.id);
    if (at < 0) { if (!room()) return; now.quests = now.quests.filter(q => !haveQ.has(q.id)); P.chapters.push(now); nAdd++; nq += now.quests.length; now.quests.forEach(q => haveQ.add(q.id)); return; }
    const mine = P.chapters[at], was = [].concat(c.was || []).map(one).find(w => w && JSON.stringify(w) === JSON.stringify(mine));
    const others = new Set(P.chapters.filter((o, i) => i !== at).flatMap(o => o.quests.map(q => q.id)));
    if (was) { now.quests = now.quests.filter(q => !others.has(q.id)); P.chapters[at] = now; nUpd++; return; }
    const add = now.quests.filter(q => !haveQ.has(q.id)); if (add.length) { mine.quests.push(...add); nq += add.length; add.forEach(q => haveQ.add(q.id)); } nKept++;
  });
  const ids = new Set(P.chapters.map(c => c.id));
  const raw = (Array.isArray(x.clues) ? x.clues : []).filter(k => k && k.id && !P.clues.some(o => o.id === k.id) && (!k.plant || ids.has(k.plant)) && (!k.pay || ids.has(k.pay)));
  const clues = raw.map(k => ({ id: String(k.id).slice(0, 40), text: String(k.text || '').slice(0, 300), plant: k.plant || '', pay: k.pay || '' }));
  if (!nAdd && !nUpd && !nq && !clues.length) return { err: 'Everything in that file is already in the plan.' };
  P.clues.push(...clues); storySave();
  const parts = [];
  if (nAdd) parts.push('added ' + nAdd + (nAdd === 1 ? ' chapter' : ' chapters'));
  if (nUpd) parts.push('updated ' + nUpd + ' of the draft chapters');
  if (nq) parts.push(nq + (nq === 1 ? ' new quest' : ' new quests'));
  if (clues.length) parts.push(clues.length + ' clues');
  if (nKept) parts.push('kept ' + nKept + ' you had changed');
  const m = parts.join(', '); return { msg: m.charAt(0).toUpperCase() + m.slice(1) };
}
function storyImport() {
  modal('<h2>Add from a file</h2><div class="prow"><button class="btn" data-x="pick">Choose a file…</button><span class="muted" id="mFile"></span></div><textarea class="inp code" id="mText" style="min-height:140px"></textarea><p class="muted" id="mErr"></p><div class="acts"><button class="btn" data-x="cancel">Cancel</button><button class="btn pri" data-x="add">Add to the plan</button></div>',
    d => d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'cancel') closeModal(); else if (x === 'pick') $('fileIn').click(); else if (x === 'add') { const r = storyAddJSON($('mText').value); if (r.err) $('mErr').textContent = r.err; else { closeModal(); toast(r.msg); } } }));
}
function storyExport() {
  const P = plan(), pl = r => { const p = placeOf(r); return p ? p.n : ''; };
  const out = { kind: 'entropy-wars-story-plan', v: 1, at: new Date().toISOString(), answers: Object.fromEntries(Object.entries(P.ans).map(([k, v]) => [k, { q: SPINE_BY[k][1], a: v }])), bands: P.bands,
    chapters: P.chapters.map((c, i) => ({ no: i + 1, id: c.id, name: c.name, band: c.band, step: c.step ? STEPS9[c.step - 1] : '', goal: c.goal, zone: c.zone, zoneName: pl(c.zone), enemies: c.enemies.map(id => ({ id, name: entName(id) })), mechanics: c.mech, newMechanics: newMech(i), boss: c.boss ? { id: c.boss, name: entName(c.boss) } : null, bossNote: c.bossText, reward: c.reward, trust: c.trust, lie: c.lie, notes: c.notes,
      quests: c.quests.map(q => ({ id: q.game || q.id, title: q.name, kind: q.kind, where: q.where, whereName: pl(q.where), at: q.at, underground: qUnder(q), summary: q.summary, stages: q.steps.map((s, j) => Object.assign({ id: 's' + (j + 1), objective: s.text, at: s.at }, gqStepOut(s))), game: gqOut(q), cast: q.cast.map(id => ({ id, name: entName(id) })), scenes: q.scenes, reward: q.reward, notes: q.notes, status: q.status || '', givenBy: q.giver ? { id: q.giver, name: entName(q.giver), at: q.giverAt } : null, level: q.lvl || 0, opensWhen: (q.open || []).map(c => Object.assign({ text: condText(c) }, c)), closesWhen: (q.close || []).map(c => Object.assign({ text: condText(c) }, c)), endings: (q.ends || []).map(e => ({ id: e.id, name: e.name, tone: e.tone, changes: e.sets.map(x => Object.assign({ text: setText(x) }, x)), dies: e.kills.map(entName), joins: e.joins.map(entName), opens: e.opens.map(placeName), reward: e.reward })) })), level: c.lv || 0, status: c.status || '' })),
    facts: (P.facts || []).map(f => ({ id: f.id, text: f.text, kind: f.kind, choices: f.opts, start: f.start, standing: f.fac || null })),
    clues: P.clues.map(k => ({ text: k.text, planted: chNo(k.plant) || null, paysOff: chNo(k.pay) || null })) };
  const txt = JSON.stringify(out, null, 2);
  modal('<h2>Export the story plan</h2><textarea class="inp code" readonly>' + esc(txt) + '</textarea><div class="acts"><button class="btn" data-x="copy">Copy</button><button class="btn" data-x="save">Save file</button><button class="btn pri" data-x="cancel">Done</button></div>', d => d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'copy') copyText(d.querySelector('textarea')); else if (x === 'save') saveFile('Entropy_Wars_Story_Plan_' + new Date().toISOString().slice(0, 10) + '.json', txt); else if (x === 'cancel') closeModal(); }));
}
bindStory();
$('btnStory').addEventListener('click', () => { if (ST.tab === 'chars') ST.tab = 'map'; storyOpen(true); });
/* ═════════ THE CHARACTER SHEETS (2026-11-25) ═════════
   mondo: "some sort of Character Sheet tool alongside the relationship web and story planner ... I want a full one that goes more in
   depth and has more structured and useful info", then "add a family section ... add the sheets for pretty much every character
   mentioned in the story ... ill go back in and give them specific names or delete them if its a group".
   A tab of the Story planner screen (and the web's toolbar button). ONE set of sheets for every board, saved as doc `story/cast`
   beside the boards and the plan (server /api/story-web, the same password, the same 10 s pull); each sheet keeps its own time
   stamp, so two computers editing two different sheets both keep their work.
   THE STORY CAST is worked out, not stored: every story character, every unit the plan or a timeline event names, every unit with
   a note or a story name on a board, every unit whose name appears in the board's notes, events or the plan's text, and every
   sheet he has typed in. Delete only hides a sheet (`del[id]` = time; a restore stores minus the time); its text is kept.
   The board's own facts are read live: the backstory IS the board note (the same field the side panel edits), the ties, groups and
   timeline events come from the board, the arc rows from the plan's chapters, the "in the game" block from data.js. */
const SC = { id: null, list: 'story', sort: 'az', q: '', hideEmpty: false };
const SC_SECS = [
  { k: 'overview', h: 'Overview', f: [['role', 'Role in the story'], ['status', 'Status (alive, dead, missing…)'], ['age', 'Age / born'], ['look', 'Look'], ['job', 'Job / title'], ['where', 'Where to find them']] },
  { k: 'inside', h: 'Inside', sub: 'want · need · fear · flaw', f: [['want', 'Wants (what they chase)'], ['need', 'Needs (what they don’t see)'], ['fear', 'Fears'], ['flaw', 'Flaw'], ['lie', 'Believes (the lie they live by)'], ['morals', 'Lines they won’t cross']] },
  { k: 'family', h: 'Family', sub: 'family + made-by ties from the board, and your own rows' },
  { k: 'secrets', h: 'Secrets', sub: 'who knows · when the player learns it' },
  { k: 'history', h: 'History', sub: 'backstory = the board’s note · events = the timeline' },
  { k: 'arc', h: 'Arc', sub: 'chapters come from the Story planner' },
  { k: 'ties', h: 'Ties', sub: 'from the board', f: [['you', 'What they think of you (the player)']] },
  { k: 'voice', h: 'Voice', sub: 'how they talk', f: [['speech', 'Way of speaking'], ['catch', 'Catchphrase']] },
  { k: 'game', h: 'In the game', sub: 'read from the game · not edited here' },
  { k: 'questions', h: 'Questions', sub: 'what the sheet noticed + your own', f: [['qs', 'Your open questions']] },
];
const SC_FKEYS = new Set(['pitch'].concat(...SC_SECS.map(s => (s.f || []).map(f => f[0]))));
const SC_CORE = ['pitch', 'role', 'status', 'look', 'want', 'need', 'fear', 'flaw', 'speech'];
const SC_REL = ['Mother', 'Father', 'Parent', 'Child', 'Son', 'Daughter', 'Brother', 'Sister', 'Sibling', 'Spouse', 'Partner', 'Grandparent', 'Uncle', 'Aunt', 'Cousin', 'Creator', 'Creation', 'Adopted', 'Ancestor', 'Descendant'];
const SC_MOODS = ['Calm', 'Angry', 'To the player'];

/* ── the store ── */
function sanitizeSheet(s) {
  if (!s || typeof s !== 'object') return null;
  const o = { t: num(s.t, 0), name: sStr(s.name, 60), f: {}, extra: [], fam: [], sec: [], arc: {}, voice: [] };
  Object.keys(s.f || {}).forEach(k => { if (SC_FKEYS.has(k) && s.f[k]) o.f[k] = sStr(s.f[k], 6000); });
  if (s.back) o.back = sStr(s.back, 12000);
  const secK = new Set(SC_SECS.map(x => x.k)), row = (a, n, fn) => (Array.isArray(a) ? a : []).slice(0, n).map(fn).filter(Boolean);
  o.extra = row(s.extra, 60, x => x && secK.has(x.sec) ? { id: sStr(x.id || uid('x'), 40), sec: x.sec, label: sStr(x.label, 80), text: sStr(x.text, 6000) } : null);
  o.fam = row(s.fam, 60, x => x ? { id: sStr(x.id || uid('f'), 40), rel: sStr(x.rel, 40), who: sStr(x.who, 80), name: sStr(x.name, 80), note: sStr(x.note, 600) } : null);
  o.sec = row(s.sec, 60, x => x ? { id: sStr(x.id || uid('k'), 40), text: sStr(x.text, 1000), who: sStr(x.who, 300), plant: sStr(x.plant, 60), reveal: sStr(x.reveal, 60), ...(x.k ? { k: sStr(x.k, 80) } : {}) } : null);
  Object.keys(s.arc || {}).slice(0, 80).forEach(k => { const a = s.arc[k]; if (a && (a.s || a.c)) o.arc[sStr(k, 40)] = { s: sStr(a.s, 1000), c: sStr(a.c, 1000) }; });
  o.voice = row(s.voice, 40, x => x ? { id: sStr(x.id || uid('v'), 40), mood: sStr(x.mood, 40), line: sStr(x.line, 600) } : null);
  return o;
}
function sanitizeCast(x) {
  if (!x || typeof x !== 'object') return null;
  const o = { v: 1, t: num(x.t, 0), sheets: {}, del: {} };
  Object.keys(x.sheets || {}).slice(0, 2000).forEach(id => { const s = sanitizeSheet(x.sheets[id]); if (s) o.sheets[sStr(id, 80)] = s; });
  Object.keys(x.del || {}).slice(0, 4000).forEach(id => { const v = num(x.del[id], 0); if (v) o.del[sStr(id, 80)] = v; });
  return o;
}
const castDoc = () => { if (!S.cast) S.cast = { v: 1, t: 0, sheets: {}, del: {} }; return S.cast; };
function castSave(rerender) { const C = castDoc(); C.t = Date.now(); cloud.cast = true; saveLocalSoon(); flushSoon(); if (rerender) sheetsRender(); }
/* the newest copy of each sheet wins; a delete or a restore wins by its time */
function mergeCast(rp) {
  if (!rp) { if (S.cast && S.cast.t > 0) cloud.cast = true; return; }
  const R = sanitizeCast(rp); if (!R) return;
  const L = castDoc(); let mine = false, theirs = false;
  new Set(Object.keys(L.sheets).concat(Object.keys(R.sheets))).forEach(id => { const a = L.sheets[id], b = R.sheets[id];
    if (b && (!a || b.t > a.t)) { L.sheets[id] = b; theirs = true; } else if (a && (!b || a.t > b.t)) mine = true; });
  new Set(Object.keys(L.del).concat(Object.keys(R.del))).forEach(id => { const a = L.del[id] || 0, b = R.del[id] || 0;
    if (Math.abs(b) > Math.abs(a)) { L.del[id] = b; theirs = true; } else if (Math.abs(a) > Math.abs(b)) mine = true; });
  L.t = Math.max(L.t || 0, R.t || 0);
  if (mine) cloud.cast = true;
  if (theirs) { saveLocal(); if (ST.open && ST.tab === 'chars') sheetsRender(); }
}
const scCustom = id => { if (!id || !S) return null; for (const k of S.order) { const n = S.boards[k] && S.boards[k].nodes[id]; if (n && n.kind === 'custom' && !isGrp(n) && n.shape !== 'org' && n.shape !== 'place') return n; } return null; };
const scSheet = id => castDoc().sheets[id] || null;
function scEnsure(id) { const C = castDoc(); if (!C.sheets[id]) C.sheets[id] = { t: 0, name: '', f: {}, extra: [], fam: [], sec: [], arc: {}, voice: [] }; return C.sheets[id]; }
const scTouch = id => { const s = scEnsure(id); s.t = Date.now(); return s; };
const scDeleted = id => (castDoc().del[id] || 0) > 0;
/* the board node of a sheet, on the open board (B) first */
const scNode = id => B.nodes[id] || null;
function scNick(id) { const n = B.nodes[id]; if (n && n.nick) return n.nick; for (const k of S.order) { const m = S.boards[k] && S.boards[k].nodes[id]; if (m && m.nick) return m.nick; } return ''; }
function scGame(id) { const e = ENT[id]; if (e) return e.kind === 'cast' ? e.c.n : e.n; const c = scCustom(id); return c ? c.name : id; }
const scName = id => { const s = scSheet(id); return (s && s.name) || scNick(id) || scGame(id); };
function scImg(id) { const e = ENT[id]; if (e) return { img: e.img, ip: e.ip, t: e.t || [] }; const c = scCustom(id); return c ? { img: c.race && RACE[c.race] ? RACE[c.race].img : '', t: c.faction ? [c.faction] : [] } : { img: '', t: [] }; }
function scPic(id, cls) { const o = scImg(id), c1 = 'var(--f-' + (o.t[0] || 'none') + ')'; return '<span class="scpic' + (cls ? ' ' + cls : '') + '" style="--c1:' + c1 + (o.img ? ';background-image:url(' + o.img + ')' : '') + (o.ip ? ';background-size:240%;background-position:50% 4%' : '') + '">' + (o.img ? '' : esc(initials(scName(id)))) + '</span>'; }

/* ── who is in the story ── */
function scTexts() {
  const out = [];
  S.order.forEach(k => { const b = S.boards[k]; if (!b || b.sample) return; Object.values(b.nodes).forEach(n => { if (n.note) out.push(n.note); }); Object.values(b.events || {}).forEach(ev => out.push(ev.title, ev.text)); Object.values(b.links).forEach(l => { if (l.label) out.push(l.label); }); });
  plan().chapters.forEach(c => { out.push(c.name, c.notes, c.reward, c.bossText, c.lie, c.trust); c.quests.forEach(q => { out.push(q.name, q.summary, q.notes, q.reward); q.steps.forEach(s => out.push(s.text)); q.scenes.forEach(s => out.push(s.n)); }); });
  plan().clues.forEach(k => out.push(k.text));
  return ' ' + out.filter(Boolean).join(' \n ').toLowerCase().replace(/[^a-z0-9']+/g, ' ') + ' ';
}
function storyCastIds() {
  const ids = new Set(), add = id => { if (id && (ENT[id] || scCustom(id))) ids.add(id); };
  (D.cast || []).forEach(c => add('s:' + c.id));
  plan().chapters.forEach(c => { c.enemies.forEach(add); add(c.boss); c.quests.forEach(q => q.cast.forEach(add)); });
  S.order.forEach(k => { const b = S.boards[k]; if (!b || b.sample) return;
    Object.values(b.events || {}).forEach(ev => (ev.refs || []).forEach(r => { const n = b.nodes[r]; if (n && !isGrp(n)) add(r); }));
    Object.values(b.nodes).forEach(n => { if (n.kind === 'note' || isGrp(n)) return; if (n.kind === 'custom' && (n.shape === 'org' || n.shape === 'place')) return; if (n.kind === 'custom' || (n.note && n.note.trim()) || n.nick) add(n.id); }); });
  /* a unit named in the story's text (the board's notes, events and the plan): its race, by the game name or a story name */
  const T = scTexts(), has = w => { w = String(w).toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim(); return w.length > 1 && (T.includes(' ' + w + ' ') || T.includes(' ' + w + 's ')); };
  D.races.forEach(r => { const vs = r.v.map(v => raceId(r.k, v.g)); if (vs.some(id => ids.has(id))) return; if (has(r.n) || has(r.k)) ids.add(raceId(r.k, r.dg)); });
  S.order.forEach(k => { const b = S.boards[k]; if (!b || b.sample) return; Object.values(b.nodes).forEach(n => { if (n.nick && has(n.nick)) add(n.id); }); });
  Object.keys(castDoc().sheets).forEach(id => { const s = castDoc().sheets[id]; if (s.t > 0) add(id); });
  return [...ids];
}

/* ── what the plan, the board and the game say about a character ── */
function scChapters(id) { return plan().chapters.map((c, i) => ({ c, i, qs: c.quests.filter(q => q.cast.includes(id)), foe: c.enemies.includes(id), boss: c.boss === id })).filter(x => x.qs.length || x.foe || x.boss); }
function scTies(id) { return Object.values(B.links).filter(l => (l.a === id || l.b === id) && l.type !== 'member'); }
function scFamTies(id) { return scTies(id).filter(l => l.type === 'family' || l.type === 'created'); }
function scBack(id) { const n = scNode(id); return n ? n.note || '' : (scSheet(id) || {}).back || ''; }
function scDone(id) {
  const s = scSheet(id), f = (s && s.f) || {}; let have = SC_CORE.filter(k => (f[k] || '').trim()).length + (scBack(id).trim() ? 1 : 0), all = SC_CORE.length + 1;
  const ch = scChapters(id); if (ch.length) { all += 1; if (ch.every(x => { const a = s && s.arc[x.c.id]; return a && (a.s || a.c); })) have += 1; }
  return Math.round(100 * have / all);
}
function scNoticed(id) {
  const s = scSheet(id) || { f: {}, sec: [], arc: {} }, out = [], nm0 = scName(id);
  const empty = [['want', 'Wants'], ['need', 'Needs'], ['fear', 'Fears'], ['flaw', 'Flaw']].filter(k => !(s.f[k[0]] || '').trim()).map(k => k[1]);
  if (empty.length) out.push(empty.join(', ') + (empty.length === 1 ? ' is' : ' are') + ' empty.');
  if (!scBack(id).trim()) out.push('No backstory yet.');
  const ch = scChapters(id), bare = ch.filter(x => { const a = s.arc[x.c.id]; return !a || !(a.s || a.c); });
  if (bare.length) out.push('In ' + bare.length + (bare.length === 1 ? ' chapter' : ' chapters') + ' with nothing on the arc row: ' + bare.map(x => 'Ch ' + (x.i + 1) + (x.c.name ? ' ' + x.c.name : '')).join(', ') + '.');
  if (!ch.length) out.push(nm0 + ' is in no chapter of the Story planner yet.');
  s.sec.filter(k => k.text.trim() && !k.reveal.trim()).forEach(k => out.push('A secret with no reveal: “' + k.text.trim().slice(0, 80) + '”.'));
  scTies(id).filter(l => l.secret).forEach(l => { if (!s.sec.some(k => k.text.toLowerCase().includes(scNameOnBoard(l.a === id ? l.b : l.a).toLowerCase()))) out.push('A secret tie on the board is not in Secrets: ' + sentence(l, scNameOnBoard, true) + '.'); });
  if (!scNode(id) && !ENT[id]) out.push('Not on this board.');
  return out;
}
const scNameOnBoard = id => B.nodes[id] ? (ENT[id] || scCustom(id) ? scName(id) : nm(id)) : scGame(id);

/* ── drawing ── */
const scF = (s, k) => (s && s.f && s.f[k]) || '';
function scField(id, s, k, label, big) {
  const v = scF(s, k); if (SC.hideEmpty && !v.trim()) return '';
  return '<label class="scf"><span>' + esc(label) + '</span><textarea class="stinp' + (big ? ' big' : '') + '" rows="' + (big ? 4 : 1) + '" data-scf="' + k + '">' + esc(v) + '</textarea></label>';
}
function scExtra(s, sec) {
  return (s ? s.extra.filter(x => x.sec === sec) : []).map(x => '<div class="scf scx"><div class="strow"><input class="stinp scxl" data-scxl="' + esc(x.id) + '" value="' + esc(x.label) + '" placeholder="Field name"><button class="stx" data-scxdel="' + esc(x.id) + '" aria-label="Remove this field">×</button></div><textarea class="stinp" rows="1" data-scxt="' + esc(x.id) + '">' + esc(x.text) + '</textarea></div>').join('')
    + '<button class="stadd" data-scxadd="' + sec + '">+ Add a field</button>';
}
function scGameBlock(id) {
  const e = ENT[id], rows = [], q = [];
  if (e && e.kind === 'race') { const r = e.r, v = e.v;
    rows.push(['Game name', v.n], ['Race key', r.k + (r.v.length > 1 ? ' · ' + v.g : '')], ['Kind', (r.t || []).map(x => FNAME[x] || x).join(', ')], ['Role', r.role || ''], ['Families', (r.fam || []).join(', ')], ['Biomes', (r.bio || []).map(pretty).join(', ')], ['Home', (r.home || '') + (r.also && r.also.length ? ', also ' + r.also.join(', ') : '')], ['Temper', r.tmp || '']);
    if (v.sp) rows.push(['Own spells', v.sp.join(', ')]);
    if (r.dos) q.push(r.dos); else if (r.cn) q.push('Customs: ' + r.cn + '.');
    (v.q || r.q || []).forEach(x => q.push(x)); if (r.fin) q.push('Finisher · ' + r.fin[0] + ': ' + r.fin[1]);
  } else if (e && e.kind === 'cast') { const c = e.c;
    rows.push(['Game name', c.n], ['Cast id', c.id], ['Title', c.title || ''], ['Department', c.dept || ''], ['Race', c.race && RACE[c.race] ? RACE[c.race].n : c.tmpl ? c.tmpl + ' (template)' : ''], ['In the HQ', c.hidden ? 'hidden' : (c.rooms || []).join(', ')]);
    if (c.desc) q.push(c.desc); (c.doing || []).forEach(x => q.push(x)); c.lines.concat((c.says || []).map(x => '“' + x + '”')).slice(0, 12).forEach(x => q.push(x));
  } else { const n = scCustom(id); if (n) rows.push(['On the board', 'a character you made (' + (n.shape === 'boss' ? 'boss' : 'character') + ')'], ['Role or title', n.sub || '']); }
  const ch = scChapters(id); rows.push(['Story planner', ch.length ? ch.length + (ch.length === 1 ? ' chapter' : ' chapters') + ', ' + ch.reduce((t, x) => t + x.qs.length, 0) + ' quests' : 'in no chapter']);
  return '<dl class="scdl">' + rows.filter(r => r[1]).map(r => '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('') + '</dl>' + (q.length ? '<div class="scquotes">' + q.map(x => '<p>' + esc(x) + '</p>').join('') + '</div>' : '');
}
function scList() {
  const C = castDoc(), story = storyCastIds(), all = ENTS.map(e => e.id).concat(...S.order.map(k => S.boards[k] && !S.boards[k].sample ? Object.values(S.boards[k].nodes).filter(n => scCustom(n.id) === n).map(n => n.id) : []));
  let ids = SC.list === 'del' ? Object.keys(C.del).filter(id => C.del[id] > 0 && (ENT[id] || scCustom(id))) : (SC.list === 'all' ? [...new Set(all)] : story).filter(id => !scDeleted(id));
  const q = pnorm(SC.q); if (q) { const ws = q.split(' '); ids = ids.filter(id => { const t = pnorm(scName(id) + ' ' + scGame(id) + ' ' + id); return ws.every(w => t.includes(w)); }); }
  const done = {}; ids.forEach(id => { done[id] = scDone(id); });
  ids.sort(SC.sort === 'least' ? (a, b) => done[a] - done[b] || scName(a).localeCompare(scName(b)) : (a, b) => scName(a).replace(/^the /i, '').localeCompare(scName(b).replace(/^the /i, '')));
  return { ids, done, story: story.filter(id => !scDeleted(id)).length, del: Object.keys(C.del).filter(id => C.del[id] > 0).length };
}
function scHomeLine(id) { const gs = groupsOf(id).map(g => B.nodes[g]).filter(isGrp); return gs.slice(0, 3).map(g => g.name).join(' · '); }
function sheetsLeft() {
  const L = scList();
  let h = '<input class="stinp" id="scFind" placeholder="Find a character: Dorian, Pope, Santa…" value="' + esc(SC.q) + '">'
    + '<div class="stseg scseg" data-scseg="list"><button data-v="story"' + (SC.list === 'story' ? ' class="on"' : '') + '>Story · ' + L.story + '</button><button data-v="all"' + (SC.list === 'all' ? ' class="on"' : '') + '>All units</button><button data-v="del"' + (SC.list === 'del' ? ' class="on"' : '') + '>Deleted · ' + L.del + '</button></div>'
    + '<div class="stseg scseg sm" data-scseg="sort"><button data-v="az"' + (SC.sort === 'az' ? ' class="on"' : '') + '>A–Z</button><button data-v="least"' + (SC.sort === 'least' ? ' class="on"' : '') + '>Least done</button></div>';
  h += '<div class="sclist">' + L.ids.map(id => '<div class="scli' + (id === SC.id ? ' on' : '') + '" data-scid="' + esc(id) + '">' + scPic(id) + '<span class="nm"><b>' + esc(scName(id)) + '</b><small>' + esc(scName(id) !== scGame(id) ? scGame(id) : scHomeLine(id)) + '</small></span><span class="scmeter"><i style="width:' + L.done[id] + '%"></i></span></div>').join('') + (L.ids.length ? '' : '<div class="stmuted">Nobody here.</div>') + '</div>';
  const el = $('scLeft'), list = el.querySelector('.sclist'), sc = list ? list.scrollTop : 0; el.innerHTML = h; const nl = el.querySelector('.sclist'); if (nl) nl.scrollTop = sc;
  return L;
}
function sheetsMain() {
  const el = $('scMain'), id = SC.id;
  if (!id) { el.innerHTML = '<div class="stmuted" style="padding:20px">Pick a character on the left.</div>'; $('scRight').innerHTML = ''; return; }
  const s = scSheet(id), n = scNode(id), e = ENT[id], nm0 = scName(id), gn = scGame(id), del = scDeleted(id);
  const gs = groupsOf(id).map(g => B.nodes[g]).filter(isGrp), gsec = new Set(Object.values(B.links).filter(l => l.type === 'member' && l.a === id && l.secret).map(l => l.b));
  let h = '<div class="schead" id="sc_top">' + scPic(id, 'big') + '<div class="schm"><div class="sckey">' + esc(e ? (e.kind === 'cast' ? 'DOOR_CAST.' + e.c.id + (e.c.title ? ' · ' + e.c.title : '') : 'race · ' + e.r.k + (e.r.v.length > 1 ? ' · ' + e.v.g : '')) : 'your character') + '</div>'
    + '<input class="stinp scname" data-scname="1" maxlength="60" value="' + esc(s && s.name || scNick(id)) + '" placeholder="' + esc(gn) + '">'
    + (nm0 !== gn ? '<div class="stmuted">In the game: ' + esc(gn) + '</div>' : '')
    + '<div class="scchips">' + (scF(s, 'status') ? '<span class="scchip">' + esc(scF(s, 'status')) + '</span>' : '') + gs.map(g => '<span class="scchip' + (gkOf(g) === 'faction' ? ' fac' : ' pl') + '" style="--gc:' + gcol(g) + '">' + (gsec.has(g.id) ? '<i>secretly</i> ' : '') + esc(g.name) + '</span>').join('') + ((e && e.t) || []).map(t => '<span class="scchip">' + esc(FNAME[t] || t) + '</span>').join('') + (n ? '' : '<span class="scchip warn">not on this board</span>') + '</div>'
    + '<textarea class="stinp scpitch" rows="1" data-scf="pitch" placeholder="One-line pitch">' + esc(scF(s, 'pitch')) + '</textarea></div>'
    + '<div class="schbtn">' + (n ? '<button class="stbtn sm" data-scact="board">Open on the board</button>' : '') + (del ? '<button class="stbtn sm g" data-scact="restore">Bring back</button>' : '<button class="stbtn sm r" data-scact="del">Delete sheet</button>') + '</div></div>';
  h += '<div class="scjump">' + SC_SECS.map(x => '<button class="stbtn sm" data-scjump="' + x.k + '">' + x.h + '</button>').join('') + '</div>';
  SC_SECS.forEach(sec => {
    h += '<section class="scsec" id="sc_' + sec.k + '"><h3>' + esc(sec.h) + (sec.sub ? ' <small>' + esc(sec.sub) + '</small>' : '') + '</h3>';
    if (sec.k === 'family') {
      const ft = scFamTies(id);
      if (ft.length) h += '<div class="stlbl">On the board</div><div class="scrows">' + ft.map(l => { const o = l.a === id ? l.b : l.a; return '<div class="scrow">' + (B.nodes[o] && !isGrp(B.nodes[o]) && (ENT[o] || scCustom(o)) ? '<button class="stlink" data-scid="' + esc(o) + '">' + esc(scName(o)) + '</button>' : '<b>' + esc(nm(o)) + '</b>') + ' <span class="stmuted">' + esc(sentence(l, scNameOnBoard, true)) + '</span></div>'; }).join('') + '</div>';
      const fam = s ? s.fam : [];
      h += (fam.length ? '<table class="sctbl"><tr><th style="width:130px">Relation</th><th>Who</th><th>Notes</th><th></th></tr>' + fam.map(r => '<tr><td><input class="stinp" list="scRelList" data-scfam="' + esc(r.id) + '" data-k="rel" value="' + esc(r.rel) + '" placeholder="Mother, brother…"></td><td>'
        + (r.who && (ENT[r.who] || scCustom(r.who)) ? '<span class="stchip">' + scPic(r.who, 'sm') + '<button class="stlink" data-scid="' + esc(r.who) + '">' + esc(scName(r.who)) + '</button><b data-scfamun="' + esc(r.id) + '" title="Not this one">×</b></span>'
          : '<div class="stpick"><input class="stinp" data-pick="famwho" data-row="' + esc(r.id) + '" autocomplete="off" placeholder="Pick a unit, or type a name" value="' + esc(r.name) + '"><div class="stpl" hidden></div></div>')
        + '</td><td><textarea class="stinp" rows="1" data-scfam="' + esc(r.id) + '" data-k="note">' + esc(r.note) + '</textarea></td><td><button class="stx" data-scfamdel="' + esc(r.id) + '" aria-label="Remove">×</button></td></tr>').join('') + '</table>' : (ft.length ? '' : '<div class="stmuted">No family on the board or here yet.</div>'))
        + '<button class="stadd" data-scact="famAdd">+ Add a family member</button>';
    } else if (sec.k === 'secrets') {
      const ks = s ? s.sec : [], chs = plan().chapters.map((c, i) => 'Ch ' + (i + 1) + (c.name ? ' ' + c.name : ''));
      h += ks.length ? '<table class="sctbl"><tr><th>Secret</th><th style="width:150px">Who knows</th><th style="width:150px">Planted</th><th style="width:150px">Revealed</th><th></th></tr>' + ks.map(k => '<tr><td><textarea class="stinp" rows="1" data-scsec="' + esc(k.id) + '" data-k="text">' + esc(k.text) + '</textarea></td><td><input class="stinp" data-scsec="' + esc(k.id) + '" data-k="who" value="' + esc(k.who) + '"></td>'
        + ['plant', 'reveal'].map(f => '<td><input class="stinp' + (f === 'reveal' && k.text.trim() && !k.reveal.trim() ? ' miss' : '') + '" list="scChList" data-scsec="' + esc(k.id) + '" data-k="' + f + '" value="' + esc(k[f]) + '" placeholder="' + (f === 'reveal' ? 'never set' : '') + '"></td>').join('') + '<td>' + (k.k && plan().clues.some(c => c.id === k.k) ? '<button class="stlink" data-kmgo="' + esc(k.k) + '">ledger</button>' : '') + '<button class="stx" data-scsecdel="' + esc(k.id) + '" aria-label="Remove">×</button></td></tr>').join('') + '</table>' : '<div class="stmuted">No secrets yet.</div>';
      h += '<datalist id="scChList">' + chs.map(c => '<option value="' + esc(c) + '">').join('') + '</datalist><button class="stadd" data-scact="secAdd">+ Add a secret</button>';
    } else if (sec.k === 'history') {
      h += '<label class="scf"><span>Backstory' + (n ? ' · the note on ' + esc(B.name) : '') + '</span><textarea class="stinp big" rows="6" data-scback="1">' + esc(scBack(id)) + '</textarea></label>';
      const es = n ? eventsOf(id) : [];
      h += '<div class="stlbl">On the timeline · ' + es.length + '</div>' + (es.length ? '<div class="scrows">' + es.map(ev => '<div class="scev"><b>' + esc(ev.when || '—') + '</b><span><i class="dot" style="background:' + GCOL[ev.col || 0] + '"></i> ' + esc(ev.title || 'Untitled') + (ev.text ? '<span class="stmuted"> · ' + esc(ev.text.slice(0, 160)) + (ev.text.length > 160 ? '…' : '') + '</span>' : '') + '</span></div>').join('') + '</div>' : '')
        + (n ? '<button class="stadd" data-scact="evNew">+ Event with ' + esc(nm0) + '</button>' : '');
    } else if (sec.k === 'arc') {
      const ch = scChapters(id), ar = (s && s.arc) || {};
      h += '<table class="sctbl"><tr><th style="width:170px">Chapter</th><th style="width:170px">In it as</th><th>Where they stand</th><th>What changes</th></tr>'
        + [{ k: '_start', n: 'Start', as: '' }].concat(ch.map(x => ({ k: x.c.id, n: 'Ch ' + (x.i + 1) + (x.c.name ? ' · ' + x.c.name : ''), col: CHCOL[x.c.col], as: x.qs.map(q => q.name || 'Untitled quest').concat(x.boss ? ['the boss'] : [], x.foe ? ['an enemy'] : []).join(', ') })), [{ k: '_end', n: 'End', as: '' }])
          .map(r => { const a = ar[r.k] || {}; return '<tr><td class="ch">' + (r.col ? '<i class="dot" style="background:' + r.col + '"></i> ' : '') + esc(r.n) + '</td><td>' + esc(r.as) + '</td><td><textarea class="stinp' + (r.col && !a.s && !a.c ? ' miss' : '') + '" rows="1" data-scarc="' + esc(r.k) + '" data-k="s">' + esc(a.s || '') + '</textarea></td><td><textarea class="stinp" rows="1" data-scarc="' + esc(r.k) + '" data-k="c">' + esc(a.c || '') + '</textarea></td></tr>'; }).join('') + '</table>'
        + (ch.length ? '' : '<div class="stmuted" style="margin-top:6px">Add ' + esc(nm0) + ' to a quest’s characters, a chapter’s enemies or its boss in the planner, and the chapter shows here.</div>');
    } else if (sec.k === 'ties') {
      const ts = scTies(id);
      h += ts.length ? '<div class="scrows">' + ts.map(l => { const o = l.a === id ? l.b : l.a, on = B.nodes[o]; return '<div class="scrow"><span class="sctie" style="--c:var(--t-' + (TYPE[l.type] ? l.type : 'other') + ')">' + esc((TYPE[l.type] || TYPE.other).n) + '</span>' + (l.secret ? '<span class="scsecret">secret</span>' : '') + ' ' + esc(sentence(l, scNameOnBoard, true)) + (on && !isGrp(on) && (ENT[o] || scCustom(o)) ? ' <button class="stlink" data-scid="' + esc(o) + '">sheet</button>' : '') + '</div>'; }).join('') + '</div>' : '<div class="stmuted">' + (n ? 'No ties on this board yet.' : 'Not on this board.') + '</div>';
      h += scField(id, s, 'you', 'What they think of you (the player)');
    } else if (sec.k === 'voice') {
      h += '<div class="scg2">' + scField(id, s, 'speech', 'Way of speaking') + scField(id, s, 'catch', 'Catchphrase') + '</div>';
      const vs = s && s.voice.length ? s.voice : SC_MOODS.map((m, i) => ({ id: 'd' + i, mood: m, line: '' }));
      h += '<table class="sctbl"><tr><th style="width:150px">Mood</th><th>Sample line</th><th></th></tr>' + vs.map(v => '<tr><td><input class="stinp" data-scv="' + esc(v.id) + '" data-k="mood" value="' + esc(v.mood) + '"></td><td><textarea class="stinp" rows="1" data-scv="' + esc(v.id) + '" data-k="line">' + esc(v.line) + '</textarea></td><td>' + (/^d\d$/.test(v.id) ? '' : '<button class="stx" data-scvdel="' + esc(v.id) + '" aria-label="Remove">×</button>') + '</td></tr>').join('') + '</table><button class="stadd" data-scact="vAdd">+ Add a line</button>';
    } else if (sec.k === 'game') {
      h += scGameBlock(id);
    } else if (sec.k === 'questions') {
      const nq = scNoticed(id); if (nq.length) h += '<div class="stflags"><b>THE SHEET NOTICED</b>' + nq.map(x => '<div>' + esc(x) + '</div>').join('') + '</div>';
      h += scField(id, s, 'qs', 'Your open questions', true);
    }
    if (sec.f && sec.k !== 'ties' && sec.k !== 'voice' && sec.k !== 'questions') h += '<div class="scg' + (sec.k === 'inside' ? '2' : '3') + '">' + sec.f.map(f => scField(id, s, f[0], f[1])).join('') + '</div>';
    if (sec.k !== 'game') h += '<div class="scg2">' + scExtra(s, sec.k) + '</div>';
    h += '</section>';
  });
  h += '<datalist id="scRelList">' + SC_REL.map(r => '<option value="' + r + '">').join('') + '</datalist>';
  const sc = el.scrollTop, same = el.dataset.id === id; el.innerHTML = h; el.dataset.id = id; el.scrollTop = same ? sc : 0;
  el.querySelectorAll('textarea.stinp').forEach(scGrow);
  const pc = scDone(id);
  $('scRight').innerHTML = '<div class="stlbl" style="margin-top:0">This sheet · ' + pc + '%</div><div class="scmeter big"><i style="width:' + pc + '%"></i></div>'
    + SC_SECS.map(x => '<button class="sctoc" data-scjump="' + x.k + '">' + esc(x.h) + '</button>').join('')
    + '<div class="stlbl">Sheets</div><button class="sctoc" data-scact="hide">' + (SC.hideEmpty ? 'Show empty fields' : 'Hide empty fields') + '</button><button class="sctoc" data-scact="export">Export sheets</button><button class="sctoc" data-scact="print">Print this sheet</button>';
}
const scGrow = t => { if (t.classList.contains('big') && t.rows > 1) { t.style.height = 'auto'; t.style.height = Math.max(110, t.scrollHeight + 4) + 'px'; return; } t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px'; };
function sheetsRender() {
  if (!ST.open || ST.tab !== 'chars') return;
  const L = sheetsLeft();
  if (!SC.id || (!ENT[SC.id] && !scCustom(SC.id))) { SC.id = L.ids[0] || null; if (SC.id) sheetsLeft(); }
  sheetsMain();
}
function sheetOpen(id) { SC.id = id; if (scDeleted(id)) SC.list = 'del'; else if (SC.list === 'del') SC.list = 'story'; ST.tab = 'chars'; S.ui.storyTab = 'chars'; if (!ST.open) storyOpen(true); else storyRender(); }
function sheetsExport() {
  const ids = storyCastIds().filter(id => !scDeleted(id)).concat(Object.keys(castDoc().sheets).filter(id => castDoc().sheets[id].t > 0)).filter((v, i, a) => a.indexOf(v) === i);
  const out = { kind: 'entropy-wars-character-sheets', v: 1, at: new Date().toISOString(), board: B.name, characters: ids.map(id => { const s = scSheet(id) || {}; return { id, name: scName(id), gameName: scGame(id), deleted: scDeleted(id) || undefined, fields: s.f || {}, backstory: scBack(id), extra: (s.extra || []).map(x => ({ section: x.sec, label: x.label, text: x.text })), family: scFamTies(id).map(l => sentence(l, scNameOnBoard, true)).concat((s.fam || []).map(r => (r.rel || 'Family') + ': ' + (r.who ? scName(r.who) : r.name) + (r.note ? ' (' + r.note + ')' : ''))), secrets: s.sec || [], arc: s.arc || {}, voice: s.voice || [], ties: scTies(id).map(l => sentence(l, scNameOnBoard, true)), chapters: scChapters(id).map(x => x.i + 1) }; }) };
  const txt = JSON.stringify(out, null, 2);
  modal('<h2>Export the character sheets</h2><textarea class="inp code" readonly>' + esc(txt) + '</textarea><div class="acts"><button class="btn" data-x="copy">Copy</button><button class="btn" data-x="save">Save file</button><button class="btn pri" data-x="close">Done</button></div>', d => d.addEventListener('click', e => { const x = e.target.dataset.x;
    if (x === 'close') closeModal(); else if (x === 'copy') { try { navigator.clipboard.writeText(txt); toast('Copied'); } catch (er) {} } else if (x === 'save') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'Entropy_Wars_Character_Sheets_' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); } }));
}
function bindSheets() {
  const root = $('st_chars');
  root.addEventListener('click', e => {
    const t = e.target, b = t.closest('button, [data-scid], .po[data-pv]'); if (!b) return;
    if (b.matches('.po[data-pv]')) return;   // the planner's picker handler takes it
    if (b.dataset.scid && !b.dataset.scfamun) { SC.id = b.dataset.scid; sheetsRender(); return; }
    const sg = b.closest('[data-scseg]'); if (sg && b.dataset.v) { SC[sg.dataset.scseg] = b.dataset.v; sheetsRender(); return; }
    if (b.dataset.scjump) { const s = $('sc_' + b.dataset.scjump); if (s) $('scMain').scrollTop = s.offsetTop - 8; return; }
    const id = SC.id; if (!id) return;
    if (b.dataset.scxadd) { scTouch(id).extra.push({ id: uid('x'), sec: b.dataset.scxadd, label: '', text: '' }); castSave(true); const l = [...root.querySelectorAll('[data-scxl]')].pop(); if (l) l.focus(); return; }
    if (b.dataset.scxdel) { const s = scTouch(id); s.extra = s.extra.filter(x => x.id !== b.dataset.scxdel); castSave(true); return; }
    if (b.dataset.scfamdel) { const s = scTouch(id); s.fam = s.fam.filter(x => x.id !== b.dataset.scfamdel); castSave(true); return; }
    if (b.dataset.scfamun) { const s = scTouch(id), r = s.fam.find(x => x.id === b.dataset.scfamun); if (r) { r.who = ''; } castSave(true); return; }
    if (b.dataset.scsecdel) { const s = scTouch(id); s.sec = s.sec.filter(x => x.id !== b.dataset.scsecdel); castSave(true); return; }
    if (b.dataset.scvdel) { const s = scTouch(id); s.voice = s.voice.filter(x => x.id !== b.dataset.scvdel); castSave(true); return; }
    switch (b.dataset.scact) {
      case 'famAdd': scTouch(id).fam.push({ id: uid('f'), rel: '', who: '', name: '', note: '' }); castSave(true); break;
      case 'secAdd': scTouch(id).sec.push({ id: uid('k'), text: '', who: '', plant: '', reveal: '' }); castSave(true); { const l = [...root.querySelectorAll('[data-scsec][data-k="text"]')].pop(); if (l) l.focus(); } break;
      case 'vAdd': { const s = scTouch(id); if (!s.voice.length) s.voice = SC_MOODS.map(m => ({ id: uid('v'), mood: m, line: '' })); s.voice.push({ id: uid('v'), mood: '', line: '' }); castSave(true); } break;
      case 'board': storyOpen(false); select({ kind: 'node', id }); if (!offK(B.nodes[id])) centreOn(id); break;
      case 'evNew': storyOpen(false); select({ kind: 'node', id }); newEvent([id]); break;
      case 'del': confirmBox('Delete the sheet for ' + scName(id) + '? It leaves the list; its text is kept under Deleted, and nothing on the board changes.', 'Delete sheet', () => { castDoc().del[id] = Date.now(); castSave(); const L = scList(); SC.id = L.ids[0] || null; sheetsRender(); }); break;
      case 'restore': castDoc().del[id] = -Date.now(); SC.list = 'story'; castSave(true); break;
      case 'hide': SC.hideEmpty = !SC.hideEmpty; sheetsRender(); break;
      case 'export': sheetsExport(); break;
      case 'print': { const w = window.open('', '_blank'); if (!w) break; w.document.write('<!doctype html><meta charset="utf-8"><title>' + esc(scName(id)) + '</title><style>body{font:13px system-ui;margin:24px;color:#000}textarea,input{border:0;font:inherit;width:100%;resize:none}button,.scjump{display:none}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px;text-align:left;vertical-align:top}h3{margin:18px 0 6px}.scpic{display:none}dt{font-weight:600}</style>' + $('scMain').innerHTML); w.document.querySelectorAll('textarea').forEach(x => { const d = w.document.createElement('div'); d.textContent = x.value; d.style.whiteSpace = 'pre-wrap'; x.replaceWith(d); }); w.document.close(); w.print(); } break;
    }
  });
  root.addEventListener('input', e => {
    const t = e.target, id = SC.id;
    if (t.id === 'scFind') { SC.q = t.value; sheetsLeft(); return; }
    if (t.dataset.pick === 'famwho' && id) { const r = scTouch(id).fam.find(q => q.id === t.dataset.row); if (r) { r.name = t.value; castSave(); } return; }
    if (t.dataset.pick || !id) return;
    if (t.tagName === 'TEXTAREA') scGrow(t);
    if (t.dataset.scback) { const n = scNode(id); if (n) { n.note = t.value; touch(); saveLocalSoon(); flushSoon(); } else { scTouch(id).back = t.value; castSave(); } return; }
    const s = scTouch(id);
    if (t.dataset.scf) { if (t.value) s.f[t.dataset.scf] = t.value; else delete s.f[t.dataset.scf]; }
    else if (t.dataset.scname) { s.name = t.value.trim(); }
    else if (t.dataset.scxl) { const x = s.extra.find(q => q.id === t.dataset.scxl); if (x) x.label = t.value; }
    else if (t.dataset.scxt) { const x = s.extra.find(q => q.id === t.dataset.scxt); if (x) x.text = t.value; }
    else if (t.dataset.scfam) { const r = s.fam.find(q => q.id === t.dataset.scfam); if (r) r[t.dataset.k] = t.value; }
    else if (t.dataset.scsec) { const r = s.sec.find(q => q.id === t.dataset.scsec); if (r) r[t.dataset.k] = t.value; }
    else if (t.dataset.scarc) { const a = s.arc[t.dataset.scarc] = s.arc[t.dataset.scarc] || { s: '', c: '' }; a[t.dataset.k] = t.value; }
    else if (t.dataset.scv) { if (/^d\d$/.test(t.dataset.scv) && !s.voice.length) { s.voice = SC_MOODS.map((m, i) => ({ id: uid('v'), mood: m, line: '' })); root.querySelectorAll('[data-scv]').forEach(o => { const i = +o.dataset.scv.slice(1); if (/^d\d$/.test(o.dataset.scv)) o.dataset.scv = s.voice[i].id; }); }
      const r = s.voice.find(q => q.id === t.dataset.scv); if (r) r[t.dataset.k] = t.value; }
    else return;
    castSave();
  });
  root.addEventListener('change', e => {
    const t = e.target, id = SC.id; if (!id || t.dataset.pick) return;
    if (t.dataset.scback) { if (scNode(id)) commit({ light: true }); return; }
    if (t.dataset.scname) { const n = scNode(id), v = t.value.trim(); if (n && n.kind !== 'custom') { if (v && v !== scGame(id)) n.nick = v; else delete n.nick; commit({ light: true }); } else if (n && v) { n.name = v; commit({ light: true }); } sheetsLeft(); return; }
    if (t.dataset.scf === 'status' || t.dataset.scf === 'pitch' || t.dataset.scsec || t.dataset.scarc) { sheetsLeft(); if (t.dataset.scf === 'status') sheetsMain(); }
  });
}
bindSheets();
$('btnSheets').addEventListener('click', () => { ST.tab = 'chars'; S.ui.storyTab = 'chars'; storyOpen(true); });
window.__ewStory = { ST, MV, plan, storyOpen, storyRender, noticed, SC, sheetOpen, storyCastIds, scNoticed, castDoc, mergeCast };

/* ═════════ THE STORY TOOLKIT (2026-11-25) ═════════
   mondo: "What other tools or features or ui would be nice to add ... to help me write the story and build the sidequests? How does a
   AAA game studio ... keep track of everything", then "Yeah yeah do all of that" (the plan: https://claude.ai/artifact/VATSqHLywWbGkeYfn4ANhz).
   Everything here lives in the plan doc (`story/plan`), so it saves, syncs and merges like the chapters do.
   - STORY FACTS (`P.facts`): what can be true in the world (Witcher 3's facts database, articy's global variables). A fact is a plain
     sentence; its id stays hidden. Kinds: yes/no, a number (a standing: `fac` = the faction's name), one of a few (`opts`).
   - GATES + ENDINGS on a quest: `open` (all must hold), `close` (any closes it), `lvl` (party level at least), `giver`, `status`,
     `ends` = the ways it can end, each with the facts it changes (`sets`), who dies (`kills`), who joins (`joins`), places it opens.
     A condition row = { t, a, op, v }: t = ch (chapter reached) | quest (finished, a = quest id, v = ending id or '') | fact
     (a = fact id, op is / not / >= / <= , v) | level (v) | place (a = place ref, visited) | alive | dead | joined (a = unit id).
   - THE CHECKS: one list of contradictions across the plan, the facts, the boards and the sheets; each one opens what it names. */
const FACT_KINDS = [['flag', 'Yes / no'], ['num', 'A number'], ['pick', 'One of a few']];
const COND_T = [['ch', 'Chapter reached'], ['quest', 'Quest finished'], ['fact', 'A fact'], ['level', 'Party level at least'], ['place', 'Has been to'], ['alive', 'Is alive'], ['dead', 'Is dead'], ['joined', 'Has joined you']];
const COND_N = Object.fromEntries(COND_T);
const QSTAT = [['idea', 'Idea'], ['draft', 'Draft'], ['locked', 'Locked'], ['game', 'In the game']];
const TONES = [['good', 'Good'], ['mid', 'Mixed'], ['bad', 'Bad']];
const STEP_HOW = [['seen', 'Seen without knowing'], ['hint', 'Hint'], ['suspect', 'Suspected'], ['reveal', 'Revealed']];
const LORE_K = [['object', 'Object'], ['idea', 'Idea'], ['group', 'Group'], ['event', 'Event'], ['word', 'Word']];
const sId = v => sStr(v, 80);
function sCond(c) {
  if (!c || !COND_N[c.t]) return null;
  return { t: c.t, a: sId(c.a), op: /^(is|not|>=|<=)$/.test(c.op) ? c.op : 'is', v: sStr(c.v, 60) };
}
const sConds = a => (Array.isArray(a) ? a : []).slice(0, 30).map(sCond).filter(Boolean);
const sSets = a => (Array.isArray(a) ? a : []).slice(0, 30).map(x => x && x.f ? { f: sId(x.f), op: x.op === 'add' ? 'add' : 'set', v: sStr(x.v, 60) } : null).filter(Boolean);
function kitSanitize(p, o) {
  const rawC = {}, rawQ = {}; (Array.isArray(p.chapters) ? p.chapters : []).forEach(c => { if (c && c.id) { rawC[c.id] = c; (Array.isArray(c.quests) ? c.quests : []).forEach(q => { if (q && q.id) rawQ[q.id] = q; }); } });
  o.chapters.forEach(ch => {
    const c = rawC[ch.id] || {};
    ch.lv = Number.isFinite(+c.lv) && +c.lv > 0 ? Math.round(+c.lv) : 0;
    ch.status = QSTAT.some(s => s[0] === c.status) ? c.status : '';
    ch.quests.forEach(q => {
      const r = rawQ[q.id] || {};
      q.open = sConds(r.open); q.close = sConds(r.close);
      q.lvl = Number.isFinite(+r.lvl) && +r.lvl > 0 ? Math.round(+r.lvl) : 0;
      q.giver = ENT[r.giver] ? r.giver : ''; q.giverAt = sStr(r.giverAt, 120);
      q.status = QSTAT.some(s => s[0] === r.status) ? r.status : '';
      q.gm = gqClean(r.gm);   // THE QUEST STATES (2026-12-02): how the game runs it
      q.ends = (Array.isArray(r.ends) ? r.ends : []).slice(0, 12).map(e => e && e.id ? { id: sId(e.id), name: sStr(e.name, 100), tone: TONES.some(t => t[0] === e.tone) ? e.tone : '', sets: sSets(e.sets), kills: sIds(e.kills), joins: sIds(e.joins), opens: (Array.isArray(e.opens) ? e.opens : []).map(sRef).filter(Boolean).slice(0, 10), reward: sStr(e.reward, 160), note: sStr(e.note, 2000) } : null).filter(Boolean);
      /* the scene rows keep their game scene (`id`), when they play and what they change */
      q.scenes.forEach((sc, i) => { const rs = (Array.isArray(r.scenes) ? r.scenes : [])[i] || {}; sc.id = sStr(rs.id, 60); sc.when = sConds(rs.when); sc.sets = sSets(rs.sets); });
    });
  });
  o.facts = (Array.isArray(p.facts) ? p.facts : []).slice(0, 2000).map(f => f && f.id ? { id: sId(f.id), text: sStr(f.text, 300), kind: FACT_KINDS.some(k => k[0] === f.kind) ? f.kind : 'flag', opts: (Array.isArray(f.opts) ? f.opts : []).map(x => sStr(x, 40)).filter(Boolean).slice(0, 12), start: sStr(f.start, 60), fac: sStr(f.fac, 80), note: sStr(f.note, 2000) } : null).filter(Boolean);
  /* a clue is a SECRET in the mystery ledger: plant / pay stay its first hint and its reveal; the rest is the ladder between */
  const rawK = {}; (Array.isArray(p.clues) ? p.clues : []).forEach(k => { if (k && k.id) rawK[k.id] = k; });
  const chIds = new Set(o.chapters.map(c => c.id));
  o.clues.forEach(k => { const r = rawK[k.id] || {};
    k.truth = sStr(r.truth, 3000); k.kind = r.kind === 'herring' ? 'herring' : 'secret'; k.about = sIds(r.about); k.words = sStr(r.words, 300); k.lore = (Array.isArray(r.lore) ? r.lore : []).map(sId).slice(0, 20); k.from = sStr(r.from, 80); k.fact = sId(r.fact);
    k.steps = (Array.isArray(r.steps) ? r.steps : []).slice(0, 40).map(s => s && chIds.has(s.ch) ? { id: sId(s.id || uid('h')), ch: s.ch, how: STEP_HOW.some(h => h[0] === s.how) ? s.how : 'hint', q: sId(s.q), where: sStr(s.where, 300), scene: sStr(s.scene, 60) } : null).filter(Boolean);
    k.knows = (Array.isArray(r.knows) ? r.knows : []).slice(0, 60).map(x => x && ENT[x.e] ? { e: x.e, ch: chIds.has(x.ch) ? x.ch : '' } : null).filter(Boolean);
  });
  o.lore = (Array.isArray(p.lore) ? p.lore : []).slice(0, 1000).map(l => l && l.id ? { id: sId(l.id), name: sStr(l.name, 100), kind: LORE_K.some(k => k[0] === l.kind) ? l.kind : 'object', aka: sStr(l.aka, 200), canon: sStr(l.canon, 6000), open: sStr(l.open, 3000), clue: sId(l.clue) } : null).filter(Boolean);
  o.pitches = (Array.isArray(p.pitches) ? p.pitches : []).slice(0, 1000).map(x => x && x.id ? { id: sId(x.id), text: sStr(x.text, 600), where: sRef(x.where), fac: sStr(x.fac, 80), lvl: Number.isFinite(+x.lvl) && +x.lvl > 0 ? Math.round(+x.lvl) : 0, mood: sStr(x.mood, 40), q: sId(x.q) } : null).filter(Boolean);
}
/* old rows made before the toolkit (a new chapter, a new quest) get the toolkit's fields on first touch */
function kq(q) { if (!q) return q; ['open', 'close', 'ends'].forEach(k => { if (!Array.isArray(q[k])) q[k] = []; }); if (q.lvl == null) q.lvl = 0; if (q.giver == null) q.giver = ''; if (q.giverAt == null) q.giverAt = ''; if (q.status == null) q.status = ''; q.scenes.forEach(s => { if (!Array.isArray(s.when)) s.when = []; if (!Array.isArray(s.sets)) s.sets = []; if (s.id == null) s.id = ''; }); return q; }
function kp() { const P = plan(); ['facts', 'lore', 'pitches'].forEach(k => { if (!Array.isArray(P[k])) P[k] = []; }); P.chapters.forEach(c => { if (c.lv == null) c.lv = 0; if (c.status == null) c.status = ''; c.quests.forEach(kq); }); P.clues.forEach(k => { ['steps', 'knows', 'about', 'lore'].forEach(f => { if (!Array.isArray(k[f])) k[f] = []; }); ['truth', 'words', 'from', 'fact'].forEach(f => { if (k[f] == null) k[f] = ''; }); if (!k.kind) k.kind = 'secret'; }); return P; }
const factById = id => kp().facts.find(f => f.id === id) || null;
const factText = id => { const f = factById(id); return f ? (f.text || 'An unnamed fact') : 'a deleted fact'; };
const questName = id => { const f = findQ(id); return f ? (f.q.name || 'Untitled quest') : 'a deleted quest'; };
const qNo = id => { const f = flatQuests().find(x => x.q.id === id); return f ? f.no : '?'; };
const endName = (qid, eid) => { const f = findQ(qid), e = f && (f.q.ends || []).find(x => x.id === eid); return e ? (e.name || 'an unnamed ending') : ''; };
const placeName = ref => { const p = placeOf(ref); return p ? p.n : 'a place'; };
/* a condition as a sentence */
function condText(c) {
  switch (c.t) {
    case 'ch': return 'Chapter ' + (chNo(c.a) || '?') + ' reached';
    case 'quest': return '“' + questName(c.a) + '” finished' + (c.v ? ' with “' + endName(c.a, c.v) + '”' : '');
    case 'fact': { const f = factById(c.a), t = '“' + factText(c.a) + '”'; if (!f || f.kind === 'flag') return c.op === 'not' ? t + ' is not true' : t; return t + ' ' + ({ is: 'is', not: 'is not', '>=': 'at least', '<=': 'at most' }[c.op]) + ' ' + (c.v || '?'); }
    case 'level': return 'Party level ' + (c.v || '?') + ' or more';
    case 'place': return 'Has been to ' + placeName(c.a);
    case 'alive': return entName(c.a) + ' is alive';
    case 'dead': return entName(c.a) + ' is dead';
    case 'joined': return entName(c.a) + ' has joined you';
  }
  return '';
}
function setText(s) { const f = factById(s.f), t = '“' + factText(s.f) + '”'; if (!f || f.kind === 'flag') return (s.v === 'no' ? t + ' becomes false' : t + ' becomes true'); return s.op === 'add' ? t + ' ' + (+s.v >= 0 ? '+' : '') + (s.v || 0) : t + ' = ' + (s.v || '?'); }

/* who sets and who checks each fact */
function factUses() {
  const P = kp(), set = {}, chk = {}, add = (m, id, x) => { (m[id] = m[id] || []).push(x); };
  flatQuests().forEach(({ c, q }) => {
    kq(q);
    q.open.forEach(cd => { if (cd.t === 'fact') add(chk, cd.a, { q: q.id, what: 'opens ' + qLabel(q.id) }); });
    q.close.forEach(cd => { if (cd.t === 'fact') add(chk, cd.a, { q: q.id, what: 'closes ' + qLabel(q.id) }); });
    q.ends.forEach(e => e.sets.forEach(s => add(set, s.f, { q: q.id, what: qLabel(q.id) + ' · ' + (e.name || 'an ending') })));
    q.scenes.forEach(sc => { sc.when.forEach(cd => { if (cd.t === 'fact') add(chk, cd.a, { q: q.id, what: 'scene “' + (sc.n || 'a scene') + '” in ' + qLabel(q.id) }); }); sc.sets.forEach(s => add(set, s.f, { q: q.id, what: 'scene “' + (sc.n || 'a scene') + '” in ' + qLabel(q.id) })); });
  });
  P.clues.forEach(k => { if (k.fact) add(set, k.fact, { clue: k.id, what: 'the reveal of “' + (k.text || 'a secret') + '”' }); });
  return { set, chk };
}
const qLabel = id => qNo(id) + ' “' + questName(id) + '”';

/* ── the world at a point in the story: run the chapters in order, every quest that opens takes the ending picked for it ── */
function simRun(upto, pick, opts) {
  const P = kp(), st = { ch: 0, done: {}, facts: {}, lvl: 0, seen: new Set(['hq']), dead: new Set(), joined: new Set(), opened: new Set(), closed: new Set(), skipped: new Set() };
  P.facts.forEach(f => { st.facts[f.id] = f.kind === 'flag' ? (f.start === 'yes') : f.kind === 'num' ? (+f.start || 0) : (f.start || ''); });
  const last = Math.min(upto == null ? P.chapters.length : upto, P.chapters.length);
  for (let ci = 0; ci < last; ci++) {
    const c = P.chapters[ci]; st.ch = ci + 1; if (c.lv) st.lvl = Math.max(st.lvl, c.lv);
    c.quests.forEach(q0 => {
      const q = kq(q0);
      if (!condsOk(q.open, st, q) || q.close.some(cd => condOk(cd, st, q))) { st.closed.add(q.id); return; }
      st.opened.add(q.id);
      const e = pick ? pick(q, st) : (q.ends[0] || null);
      if (e === 'skip') { st.skipped.add(q.id); return; }
      st.done[q.id] = e ? e.id : '';
      if (q.where) st.seen.add(q.where);
      if (e) { e.sets.forEach(s => applySet(s, st)); e.kills.forEach(id => { st.dead.add(id); st.joined.delete(id); }); e.joins.forEach(id => { if (!st.dead.has(id)) st.joined.add(id); }); e.opens.forEach(r => st.seen.add(r)); }
      q.scenes.forEach(sc => { if (condsOk(sc.when, st, q)) sc.sets.forEach(s => applySet(s, st)); });
    });
    P.clues.forEach(k => { if (k.fact && chNo(k.pay) === ci + 1) st.facts[k.fact] = true; });
  }
  return st;
}
function applySet(s, st) { const f = factById(s.f); if (!f) return; if (f.kind === 'flag') st.facts[s.f] = s.v !== 'no'; else if (f.kind === 'num') st.facts[s.f] = s.op === 'add' ? (+st.facts[s.f] || 0) + (+s.v || 0) : (+s.v || 0); else st.facts[s.f] = s.v; }
function condOk(c, st, q) {
  switch (c.t) {
    case 'ch': return st.ch >= chNo(c.a);
    case 'quest': return c.a in st.done && (!c.v || st.done[c.a] === c.v);
    case 'fact': { const f = factById(c.a), v = st.facts[c.a]; if (!f) return false; if (f.kind === 'flag') return c.op === 'not' ? !v : !!v; if (f.kind === 'num') { const n = +c.v || 0; return c.op === '>=' ? v >= n : c.op === '<=' ? v <= n : c.op === 'not' ? v !== n : v === n; } return c.op === 'not' ? v !== c.v : v === c.v; }
    case 'level': return !st.lvl || st.lvl >= (+c.v || 0);
    case 'place': return st.seen.has(c.a) || [...st.seen].some(r => r.startsWith(c.a.replace(/^z:/, 'd:') + ':'));
    case 'alive': return !st.dead.has(c.a);
    case 'dead': return st.dead.has(c.a);
    case 'joined': return st.joined.has(c.a);
  }
  return true;
}
const condsOk = (list, st, q) => list.every(c => condOk(c, st, q)) && (!q || !q.lvl || !st.lvl || st.lvl >= q.lvl);

/* ── THE CHECKS ── each = { lvl: 'p' (problem) | 'q' (question), text, go: { kind, id } } */
function storyChecks() {
  const P = kp(), out = [], add = (lvl, text, go) => out.push({ lvl, text, go });
  const U = factUses(), C = P.chapters, FQ = flatQuests(), qCh = {}; FQ.forEach(f => { qCh[f.q.id] = f.ci + 1; });
  const goQ = id => ({ kind: 'quest', id }), goC = id => ({ kind: 'chapter', id }), goF = id => ({ kind: 'fact', id });
  /* facts */
  P.facts.forEach(f => {
    const s = U.set[f.id] || [], k = U.chk[f.id] || [], name = '“' + (f.text || 'An unnamed fact') + '”';
    if (!f.text.trim()) add('p', 'A fact has no sentence.', goF(f.id));
    if (!s.length && k.length) add('p', name + ' is checked ' + k.length + (k.length === 1 ? ' time' : ' times') + ' but nothing ever changes it, so it always stays ' + (f.kind === 'flag' ? (f.start === 'yes' ? 'true' : 'false') : 'at its start (' + (f.start || 'empty') + ')') + '.', goF(f.id));
    if (s.length && !k.length) add('q', name + ' is changed by ' + s[0].what + (s.length > 1 ? ' and ' + (s.length - 1) + ' more' : '') + ', but nothing checks it yet: a choice with no consequence.', goF(f.id));
  });
  /* quests: gates and endings */
  const noGate = [];
  FQ.forEach(({ c, q, ci }) => {
    const my = ci + 1, lab = qLabel(q.id);
    q.open.concat(q.close).forEach(cd => {
      if (cd.t === 'quest') { if (!findQ(cd.a)) add('p', lab + ' needs a quest that was deleted.', goQ(q.id)); else if (qCh[cd.a] > my) add('p', lab + ' (Ch ' + my + ') needs ' + qLabel(cd.a) + ', which is only in Ch ' + qCh[cd.a] + '.', goQ(q.id)); else if (cd.a === q.id) add('p', lab + ' needs itself to be finished.', goQ(q.id)); else if (cd.v && !endName(cd.a, cd.v)) add('p', lab + ' needs an ending of ' + qLabel(cd.a) + ' that was deleted.', goQ(q.id)); }
      if (cd.t === 'ch' && chNo(cd.a) > my) add('p', lab + ' is in Ch ' + my + ' but waits for Ch ' + chNo(cd.a) + ' to be reached.', goQ(q.id));
      if (cd.t === 'ch' && !chNo(cd.a)) add('p', lab + ' waits for a chapter that was deleted.', goQ(q.id));
      if (cd.t === 'fact' && !factById(cd.a)) add('p', lab + ' checks a fact that was deleted.', goQ(q.id));
      if (cd.t === 'place') { const z = zoneOfRef(cd.a); if (z && !openZones(my).has(z)) add('q', lab + ' needs the player to have been to ' + placeName(cd.a) + ', but no chapter up to Ch ' + my + ' goes there.', goQ(q.id)); }
    });
    if (q.lvl && c.lv && (q.lvl > c.lv + 8)) add('q', lab + ' needs party level ' + q.lvl + ', but Ch ' + my + ' expects about level ' + c.lv + '.', goQ(q.id));
    if (q.lvl && !c.lv) add('q', lab + ' has a level gate (' + q.lvl + ') but Ch ' + my + ' has no expected party level to check it against.', goC(c.id));
    q.ends.forEach(e => e.sets.forEach(s => { if (!factById(s.f)) add('p', lab + ', ending “' + (e.name || '?') + '”, changes a fact that was deleted.', goQ(q.id)); }));
    if (q.kind === 'side' && q.open.length === 0 && my > 1) noGate.push(q);
    if (q.kind === 'main' && q.open.some(cd => cd.t === 'fact' || cd.t === 'joined' || cd.t === 'alive')) {
      const st = simRun(ci, null); if (!condsOk(q.open, st, q)) add('p', 'Main quest ' + lab + ' does not open on the first path through the story: ' + q.open.filter(cd => !condOk(cd, st, q)).map(condText).join('; ') + '.', goQ(q.id));
    }
    /* who can be dead by now */
    q.cast.concat(q.giver ? [q.giver] : []).forEach(id => { FQ.filter(o => o.ci < ci || (o.ci === ci && o.qi < FQ.find(z => z.q === q).qi)).forEach(o => { kq(o.q); const kill = o.q.ends.filter(e => e.kills.includes(id)); if (!kill.length) return; const all = o.q.ends.length && kill.length === o.q.ends.length; add(all ? 'p' : 'q', entName(id) + ' is in ' + lab + ', but ' + (all ? 'every' : 'the “' + kill.map(e => e.name || '?').join('” / “') + '”') + ' ending of ' + qLabel(o.q.id) + ' kills them' + (all ? '.' : ' first. Does this quest have a version without them?'), goQ(q.id)); }); });
  });
  if (noGate.length) add('q', noGate.length === 1 ? 'Side quest ' + qLabel(noGate[0].id) + ' has no gate: it is open from the start of its chapter.' : noGate.length + ' side quests have no gate, so each is open from the start of its chapter: ' + noGate.map(q => qNo(q.id)).join(', ') + '.', goQ(noGate[0].id));
  /* chapters */
  C.forEach((c, i) => {
    if (!c.zone) add('p', 'Ch ' + (i + 1) + (c.name ? ' “' + c.name + '”' : '') + ' has no zone.', goC(c.id));
    const mains = c.quests.filter(q => q.kind === 'main'), zc = zoneOfRef(c.zone);
    if (zc && mains.length && !mains.some(q => zoneOfRef(q.where) === zc)) add('q', 'Ch ' + (i + 1) + ' “' + (c.name || '') + '” is set in ' + placeName('z:' + zc) + ', but its main ' + (mains.length === 1 ? 'quest is' : 'quests are') + ' in ' + [...new Set(mains.map(q => q.where ? placeName(q.where) : 'no place'))].join(', ') + '.', goC(c.id));
  });
  const noLv = C.filter(c => !c.lv).length; if (C.length && noLv === C.length) add('q', 'No chapter has an expected party level yet, so level gates cannot be checked.', null);
  /* the timeline */
  const evs = Object.values(B.events || {}); if (evs.length) { const noCh = evs.filter(e => !e.ch).length; if (noCh) add('q', noCh + ' of ' + evs.length + ' timeline events on “' + B.name + '” say no chapter, so the checks cannot match the timeline to the story.', null);
    const ordered = evs.filter(e => e.ch && chNo(e.ch)).sort((a, b) => a.t - b.t); for (let i = 1; i < ordered.length; i++) if (chNo(ordered[i].ch) < chNo(ordered[i - 1].ch)) add('p', 'Timeline: “' + ordered[i].title + '” (Ch ' + chNo(ordered[i].ch) + ') comes after “' + ordered[i - 1].title + '” (Ch ' + chNo(ordered[i - 1].ch) + ') on the timeline, but earlier in the story.', { kind: 'event', id: ordered[i].id }); }
  /* the planner's own notices */
  const N0 = noticed(), mech = N0.map(t => /^Ch (\d+) and Ch (\d+) teach no new mechanic/.exec(t)).filter(Boolean);
  if (mech.length > 1) add('q', 'Ch ' + mech[0][1] + ' to Ch ' + mech[mech.length - 1][2] + ' teach no new mechanic (the beat chart wants something new every chapter or two).', null);
  N0.filter(t => (mech.length < 2 || !/teach no new mechanic/.test(t)) && !/before or where it is planted/.test(t)).forEach(t => add(/never pays|before or where|never planted|no main quest/.test(t) ? 'p' : 'q', t, null));
  /* names used twice */
  const seen = {}; FQ.forEach(f => { const n = (f.q.name || '').trim().toLowerCase(); if (!n) return; if (seen[n]) add('q', 'Two quests are called “' + f.q.name + '” (' + seen[n] + ' and ' + f.no + ').', goQ(f.q.id)); else seen[n] = f.no; });
  if (typeof kitChecksMore === 'function') kitChecksMore(out, add);
  return out.sort((a, b) => (a.lvl === 'p' ? 0 : 1) - (b.lvl === 'p' ? 0 : 1));
}

/* ── the quest card's new parts ── */
const opts = (list, cur, first) => (first ? '<option value="">' + esc(first) + '</option>' : '') + list.map(o => '<option value="' + esc(o[0]) + '"' + (String(cur) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
let castOptsMemo = null;
function castOpts() { if (castOptsMemo && Date.now() - castOptsMemo.t < 800) return castOptsMemo.v; const ids = new Set(storyCastIds()); const v = ENTS.filter(e => ids.has(e.id)).map(e => [e.id, entName(e.id)]).sort((a, b) => a[1].localeCompare(b[1])); castOptsMemo = { t: Date.now(), v }; return v; }
function factOpts() { return kp().facts.map(f => [f.id, f.text || 'An unnamed fact']).concat([['__new', '+ A new fact…']]); }
function condRow(list, i, c) {
  const P = kp(), k = 'data-cl="' + list + '" data-ci="' + i + '"';
  let h = '<div class="kcond"><select class="stinp" ' + k + ' data-ck="t">' + opts(COND_T, c.t) + '</select>';
  if (c.t === 'ch') h += '<select class="stinp" ' + k + ' data-ck="a">' + opts(P.chapters.map((x, j) => [x.id, 'Ch ' + (j + 1) + (x.name ? ' · ' + x.name : '')]), c.a, 'Pick a chapter…') + '</select>';
  else if (c.t === 'quest') { h += '<select class="stinp" ' + k + ' data-ck="a">' + opts(flatQuests().map(f => [f.q.id, f.no + ' ' + (f.q.name || 'Untitled')]), c.a, 'Pick a quest…') + '</select>'; const f = findQ(c.a); if (f && kq(f.q).ends.length) h += '<select class="stinp" ' + k + ' data-ck="v">' + opts(f.q.ends.map(e => [e.id, 'ending: ' + (e.name || '?')]), c.v, 'any ending') + '</select>'; }
  else if (c.t === 'fact') { const f = factById(c.a); h += '<select class="stinp" ' + k + ' data-ck="a">' + opts(factOpts(), c.a, 'Pick a fact…') + '</select>';
    if (f && f.kind === 'flag') h += '<select class="stinp sm" ' + k + ' data-ck="op">' + opts([['is', 'is true'], ['not', 'is false']], c.op) + '</select>';
    else if (f && f.kind === 'num') h += '<select class="stinp sm" ' + k + ' data-ck="op">' + opts([['>=', 'at least'], ['<=', 'at most'], ['is', 'exactly'], ['not', 'not']], c.op) + '</select><input class="stinp sm" type="number" ' + k + ' data-ck="v" value="' + esc(c.v) + '">';
    else if (f) h += '<select class="stinp sm" ' + k + ' data-ck="op">' + opts([['is', 'is'], ['not', 'is not']], c.op) + '</select><select class="stinp sm" ' + k + ' data-ck="v">' + opts(f.opts.map(o => [o, o]), c.v, '…') + '</select>'; }
  else if (c.t === 'level') h += '<input class="stinp sm" type="number" min="1" ' + k + ' data-ck="v" value="' + esc(c.v) + '" placeholder="level">';
  else if (c.t === 'place') h += '<select class="stinp" ' + k + ' data-ck="a">' + opts(PLACES.map(p => [p.ref, p.n]), c.a, 'Pick a place…') + '</select>';
  else h += '<select class="stinp" ' + k + ' data-ck="a">' + opts(castOpts(), c.a, 'Pick a character…') + '</select>';
  return h + '<button class="stx" data-cdel="' + list + '" data-ci="' + i + '" aria-label="Remove">×</button></div>';
}
function setRow(path, i, s) {
  const f = factById(s.f), k = 'data-sl="' + path + '" data-si="' + i + '"';
  let h = '<div class="kcond"><select class="stinp" ' + k + ' data-sk="f">' + opts(factOpts(), s.f, 'Pick a fact…') + '</select>';
  if (f && f.kind === 'flag') h += '<select class="stinp sm" ' + k + ' data-sk="v">' + opts([['yes', 'becomes true'], ['no', 'becomes false']], s.v || 'yes') + '</select>';
  else if (f && f.kind === 'num') h += '<select class="stinp sm" ' + k + ' data-sk="op">' + opts([['add', 'add'], ['set', 'set to']], s.op) + '</select><input class="stinp sm" type="number" ' + k + ' data-sk="v" value="' + esc(s.v) + '">';
  else if (f) h += '<span class="stmuted">becomes</span><select class="stinp sm" ' + k + ' data-sk="v">' + opts(f.opts.map(o => [o, o]), s.v, '…') + '</select>';
  return h + '<button class="stx" data-sdel="' + path + '" data-si="' + i + '" aria-label="Remove">×</button></div>';
}
function questKitForm(c, q) {
  kq(q); const P = kp();
  let h = fld('Status', seg('qstatus', QSTAT, q.status));
  h += fld('Given by', '<div class="strow"><select class="stinp" data-kq="giver">' + opts(castOpts(), q.giver, 'Nobody (found by walking in)') + '</select><input class="stinp" data-kq="giverAt" value="' + esc(q.giverAt) + '" placeholder="where they stand"></div>');
  h += fld('Opens when <span class="stmuted">(all of these)</span>', q.open.map((cd, i) => condRow('open', i, cd)).join('') + '<div class="strow"><button class="stadd" data-cadd="open">+ Condition</button><span class="stmuted">Party level at least</span><input class="stinp sm" type="number" min="0" data-kq="lvl" value="' + (q.lvl || '') + '" placeholder="any"></div>');
  h += fld('Closes when <span class="stmuted">(any of these: the quest is gone)</span>', q.close.map((cd, i) => condRow('close', i, cd)).join('') + '<button class="stadd" data-cadd="close">+ Condition</button>');
  h += fld('Endings <span class="stmuted">(the ways it can end; each changes the world)</span>', q.ends.map((e, i) => '<div class="kend t-' + (e.tone || 'x') + '"><div class="strow"><b>' + String.fromCharCode(65 + i) + '</b><input class="stinp" data-ke="' + i + '" data-kf="name" value="' + esc(e.name) + '" placeholder="How it ends">' + seg('tone' + i, TONES, e.tone) + '<button class="stx" data-edel="' + i + '" aria-label="Delete this ending">×</button></div>'
    + e.sets.map((s, j) => setRow('end:' + i, j, s)).join('') + '<button class="stadd" data-sadd="end:' + i + '">+ Changes a fact</button>'
    + '<div class="strow kmini"><span class="stmuted">Dies</span>' + e.kills.map(id => '<span class="stchip">' + esc(entName(id)) + '<b data-ekill="' + i + '" data-id="' + esc(id) + '">×</b></span>').join('') + '<select class="stinp sm" data-eadd="kills" data-ke="' + i + '">' + opts(castOpts(), '', '+ who dies') + '</select>'
    + '<span class="stmuted">Joins</span>' + e.joins.map(id => '<span class="stchip">' + esc(entName(id)) + '<b data-ejoin="' + i + '" data-id="' + esc(id) + '">×</b></span>').join('') + '<select class="stinp sm" data-eadd="joins" data-ke="' + i + '">' + opts(castOpts(), '', '+ who joins') + '</select></div>'
    + '<div class="strow kmini"><span class="stmuted">Opens</span>' + e.opens.map((r, j) => '<span class="stchip">' + esc(placeName(r)) + '<b data-eopen="' + i + '" data-j="' + j + '">×</b></span>').join('') + '<select class="stinp sm" data-eadd="opens" data-ke="' + i + '">' + opts(PLACES.map(p => [p.ref, p.n]), '', '+ a place it opens') + '</select></div>'
    + '<input class="stinp" data-ke="' + i + '" data-kf="reward" value="' + esc(e.reward) + '" placeholder="Reward for this ending"></div>').join('') + '<button class="stadd" data-act="addEnd">+ Ending</button>');
  return h;
}

/* ── THE FACTS tab ── */
const KF = { sel: null, show: 'all' };
function renderFacts() {
  const P = kp(), U = factUses(), rows = P.facts.filter(f => KF.show === 'all' || (KF.show === 'stand' ? f.fac : !(U.set[f.id] || []).length || !(U.chk[f.id] || []).length));
  let h = '<div class="sthd"><h3>STORY FACTS</h3><span class="stmuted">' + P.facts.length + ' · what can be true in the world</span><span class="sp"></span>' + seg('kfshow', [['all', 'All'], ['stand', 'Standings'], ['loose', 'Loose ends']], KF.show) + '<button class="stbtn g sm" data-act="addFact">+ Fact</button></div>';
  h += '<div class="sttbl"><table class="kfacts"><tr><th>Fact</th><th>Kind</th><th>At the start</th><th>Changed by</th><th>Checked by</th></tr>';
  rows.forEach(f => { const s = U.set[f.id] || [], k = U.chk[f.id] || [];
    h += '<tr data-kfsel="' + esc(f.id) + '"' + (KF.sel === f.id ? ' class="on"' : '') + '><td><input class="stinp" data-kft="' + esc(f.id) + '" value="' + esc(f.text) + '" placeholder="A plain sentence: Dorian has left DOOR">' + (f.fac ? '<span class="stmini kstand">standing · ' + esc(f.fac) + '</span>' : '') + '</td><td>' + esc((FACT_KINDS.find(x => x[0] === f.kind) || [])[1]) + '</td><td>' + esc(f.kind === 'flag' ? (f.start === 'yes' ? 'true' : 'false') : f.start || '—') + '</td>'
      + '<td>' + (s.length ? s.length : '<span class="stmiss">nothing</span>') + '</td><td>' + (k.length ? k.length : '<span class="stwarn">nothing</span>') + '</td></tr>'; });
  if (!rows.length) h += '<tr><td colspan="5" class="stmuted">' + (P.facts.length ? 'Nothing here.' : 'No facts yet. Add one here, or pick “+ A new fact…” in a quest’s gates or endings.') + '</td></tr>';
  h += '</table></div>';
  $('kfMain').innerHTML = h;
  const f = factById(KF.sel); let r = '';
  if (f) { const s = U.set[f.id] || [], k = U.chk[f.id] || [], facs = [...new Set(Object.values(B.nodes).filter(n => isGrp(n) && gkOf(n) === 'faction').map(n => n.name))].sort();
    r += '<h3>THE FACT</h3>' + fld('Sentence', '<textarea class="stinp" rows="2" data-kft="' + esc(f.id) + '">' + esc(f.text) + '</textarea>');
    r += fld('Kind', seg('kfkind', FACT_KINDS, f.kind));
    if (f.kind === 'pick') r += fld('Choices <span class="stmuted">(one a line)</span>', '<textarea class="stinp" rows="3" data-kfopts="' + esc(f.id) + '">' + esc(f.opts.join('\n')) + '</textarea>');
    r += fld('At the start of the game', f.kind === 'flag' ? seg('kfstart', [['no', 'False'], ['yes', 'True']], f.start === 'yes' ? 'yes' : 'no') : f.kind === 'num' ? '<input class="stinp" type="number" data-kfstart="' + esc(f.id) + '" value="' + esc(f.start) + '" placeholder="0">' : '<select class="stinp" data-kfstart="' + esc(f.id) + '">' + opts(f.opts.map(o => [o, o]), f.start, 'none yet') + '</select>');
    r += fld('A faction’s standing with you? <span class="stmuted">(numbers only)</span>', '<select class="stinp" data-kffac="' + esc(f.id) + '"' + (f.kind !== 'num' ? ' disabled' : '') + '>' + opts(facs.map(n => [n, n]), f.fac, 'Not a standing') + '</select>');
    r += fld('Changed by', s.length ? s.map(x => '<div class="kuse"' + (x.q ? ' data-kgo="' + esc(x.q) + '"' : '') + '>▸ ' + esc(x.what) + '</div>').join('') : '<div class="stmiss">Nothing changes it.</div>');
    r += fld('Checked by', k.length ? k.map(x => '<div class="kuse" data-kgo="' + esc(x.q) + '">▸ ' + esc(x.what) + '</div>').join('') : '<div class="stwarn">Nothing checks it.</div>');
    r += fld('Notes', '<textarea class="stinp" rows="3" data-kfnote="' + esc(f.id) + '">' + esc(f.note) + '</textarea>');
    r += '<div class="strow" style="margin-top:14px"><span class="sp"></span><button class="stbtn r" data-act="delFact">Delete fact</button></div>';
  } else r = '<h3>THE FACT</h3><div class="stmuted">Pick a fact to see what changes it and what checks it.</div>';
  const el = $('kfSide'), sc = el.scrollTop; el.innerHTML = r; el.scrollTop = sc;
}
function newFactBox(fn) {
  modal('<h2>A new story fact</h2><p class="muted">Write it as a plain sentence that can be true or false, or a number that can go up and down.</p><input class="inp" id="kNewFact" placeholder="Dorian has left DOOR"><div class="prow" id="kNewKind">' + FACT_KINDS.map((k, i) => '<button class="btn sm' + (i ? '' : ' on') + '" data-k="' + k[0] + '">' + k[1] + '</button>').join('') + '</div><div class="acts"><button class="btn" data-x="cancel">Cancel</button><button class="btn pri" data-x="ok">Add the fact</button></div>',
    d => { let kind = 'flag'; setTimeout(() => $('kNewFact').focus(), 0);
      const ok = () => { const t = $('kNewFact').value.trim(); if (!t) { $('kNewFact').focus(); return; } const f = { id: uid('f'), text: t, kind, opts: [], start: '', fac: '', note: '' }; kp().facts.push(f); closeModal(); fn(f); };
      d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { kind = b.dataset.k; d.querySelectorAll('#kNewKind button').forEach(x => x.classList.toggle('on', x === b)); } else if (b.dataset.x === 'cancel') closeModal(); else if (b.dataset.x === 'ok') ok(); });
      d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'kNewFact') ok(); }); });
}

/* ── THE CHECKS tab ── */
const KC = { show: 'all' };
function renderChecks() {
  const L = storyChecks(), nP = L.filter(x => x.lvl === 'p').length, rows = L.filter(x => KC.show === 'all' || (KC.show === 'p') === (x.lvl === 'p'));
  let h = '<div class="sthd"><h3>THE CHECKS</h3><span class="stmuted">' + nP + ' problems · ' + (L.length - nP) + ' questions · read from the plan, the facts, the board “' + esc(B.name) + '” and the sheets</span><span class="sp"></span>' + seg('kcshow', [['all', 'All'], ['p', 'Problems'], ['q', 'Questions']], KC.show) + '</div>';
  h += rows.length ? rows.map(x => '<div class="kchk"><span class="kpill ' + x.lvl + '">' + (x.lvl === 'p' ? 'PROBLEM' : 'QUESTION') + '</span><span class="kct">' + esc(x.text) + '</span>' + (x.go ? '<button class="stbtn g sm" data-kgoto="' + esc(x.go.kind) + '" data-id="' + esc(x.go.id) + '">Show</button>' : '') + '</div>').join('') : '<div class="stmuted">Nothing found.</div>';
  $('st_checks').innerHTML = h;
  kitTabCounts(L);
}
function kitTabCounts(L) { const b = $('story').querySelector('[data-sttab="checks"]'); if (b) { const n = (L || storyChecks()).filter(x => x.lvl === 'p').length; b.textContent = 'Checks' + (n ? ' · ' + n : ''); } }
function kitGo(kind, id) {
  if (kind === 'quest' && findQ(id)) { ST.sel = { kind: 'quest', id }; ST.tab = 'map'; }
  else if (kind === 'chapter' && findC(id)) { ST.sel = { kind: 'chapter', id }; ST.tab = 'map'; }
  else if (kind === 'fact') { KF.sel = id; ST.tab = 'facts'; }
  else if (kind === 'clue') { KM.sel = id; ST.tab = 'myst'; }
  else if (kind === 'myst') { ST.tab = 'myst'; }
  else if (kind === 'lore') { KL.sel = id; ST.tab = 'lore'; }
  else if (kind === 'event') { storyOpen(false); selectEvent(id); return; }
  S.ui.storyTab = ST.tab; storyRender();
}

/* ── the toolkit's clicks, typing and picks on the planner screen ── */
function bindKit() {
  const root = $('story');
  const cq = () => { const f = curQ(); return f ? kq(f.q) : null; };
  const condList = (l) => { const q = cq(); if (!q) return null; if (l === 'open' || l === 'close') return q[l]; const m = /^scene:(\d+)$/.exec(l); return m && q.scenes[+m[1]] ? q.scenes[+m[1]].when : null; };
  const setList = (l) => { const q = cq(); if (!q) return null; let m = /^end:(\d+)$/.exec(l); if (m) return q.ends[+m[1]] ? q.ends[+m[1]].sets : null; m = /^scene:(\d+)$/.exec(l); return m && q.scenes[+m[1]] ? q.scenes[+m[1]].sets : null; };
  root.addEventListener('click', e => {
    if (e.target.closest('#st_flow') && kitClickC(e)) { e.stopImmediatePropagation(); return; }
    if (e.target.closest('#st_play, #st_lore, #st_pitch') && kitClickD(e)) { e.stopImmediatePropagation(); return; }
    if (e.target.closest('#st_myst')) { if (kitMystClick(e, e.target.closest('button'))) { e.stopImmediatePropagation(); return; } }
    { const g = e.target.closest('[data-kmgo]'); if (g) { e.stopImmediatePropagation(); kitGo('clue', g.dataset.kmgo); return; } }
    const b = e.target.closest('button, [data-kfsel], [data-kgo], [data-kgoto]'); if (!b) return;
    const P = kp(), q = cq();
    if (b.dataset.kgoto) { e.stopImmediatePropagation(); kitGo(b.dataset.kgoto, b.dataset.id); return; }
    if (b.dataset.kgo) { e.stopImmediatePropagation(); kitGo('quest', b.dataset.kgo); return; }
    if (b.dataset.kfsel && !e.target.closest('input')) { KF.sel = b.dataset.kfsel; renderFacts(); return; }
    const sg = b.closest('[data-seg]');
    if (sg && b.dataset.v != null) {
      const f = sg.dataset.seg, v = b.dataset.v, F = factById(KF.sel);
      if (f === 'qstatus' && q) { e.stopImmediatePropagation(); q.status = q.status === v ? '' : v; storySave(); return; }
      if (f === 'cstatus') { const c = curC(); if (c) { e.stopImmediatePropagation(); c.status = c.status === v ? '' : v; storySave(); } return; }
      if (/^tone\d+$/.test(f) && q) { e.stopImmediatePropagation(); const en = q.ends[+f.slice(4)]; if (en) { en.tone = en.tone === v ? '' : v; storySave(); } return; }
      if (f === 'kfshow') { e.stopImmediatePropagation(); KF.show = v; renderFacts(); return; }
      if (f === 'kcshow') { e.stopImmediatePropagation(); KC.show = v; renderChecks(); return; }
      if (f === 'kfkind' && F) { e.stopImmediatePropagation(); F.kind = v; if (v !== 'num') F.fac = ''; F.start = ''; storySave(); return; }
      if (f === 'kfstart' && F) { e.stopImmediatePropagation(); F.start = v; storySave(); return; }
      if (typeof kitSegMore === 'function' && kitSegMore(f, v)) { e.stopImmediatePropagation(); return; }
      return;
    }
    if (b.dataset.cadd) { const L = condList(b.dataset.cadd); if (L) { e.stopImmediatePropagation(); L.push({ t: 'ch', a: '', op: 'is', v: '' }); storySave(); } return; }
    if (b.dataset.cdel) { const L = condList(b.dataset.cdel); if (L) { e.stopImmediatePropagation(); L.splice(+b.dataset.ci, 1); storySave(); } return; }
    if (b.dataset.sadd) { const L = setList(b.dataset.sadd); if (L) { e.stopImmediatePropagation(); L.push({ f: '', op: 'set', v: '' }); storySave(); } return; }
    if (b.dataset.sdel) { const L = setList(b.dataset.sdel); if (L) { e.stopImmediatePropagation(); L.splice(+b.dataset.si, 1); storySave(); } return; }
    if (b.dataset.edel != null && q) { e.stopImmediatePropagation(); const en = q.ends[+b.dataset.edel]; confirmBox('Delete the ending “' + ((en && en.name) || 'unnamed') + '”?', 'Delete ending', () => { q.ends.splice(+b.dataset.edel, 1); storySave(); }); return; }
    if (e.target.dataset.ekill != null && q) { e.stopImmediatePropagation(); const en = q.ends[+e.target.dataset.ekill]; en.kills = en.kills.filter(x => x !== e.target.dataset.id); storySave(); return; }
    if (e.target.dataset.ejoin != null && q) { e.stopImmediatePropagation(); const en = q.ends[+e.target.dataset.ejoin]; en.joins = en.joins.filter(x => x !== e.target.dataset.id); storySave(); return; }
    if (e.target.dataset.eopen != null && q) { e.stopImmediatePropagation(); const en = q.ends[+e.target.dataset.eopen]; en.opens.splice(+e.target.dataset.j, 1); storySave(); return; }
    switch (b.dataset.act) {
      case 'addEnd': if (q) { e.stopImmediatePropagation(); q.ends.push({ id: uid('e'), name: '', tone: '', sets: [], kills: [], joins: [], opens: [], reward: '', note: '' }); storySave(); } return;
      case 'addFact': e.stopImmediatePropagation(); newFactBox(f => { KF.sel = f.id; storySave(); }); return;
      case 'delFact': { e.stopImmediatePropagation(); const F = factById(KF.sel); if (F) confirmBox('Delete the fact “' + (F.text || 'unnamed') + '”? Gates and endings that use it will show in the checks.', 'Delete fact', () => { P.facts = P.facts.filter(x => x !== F); KF.sel = null; storySave(); }); return; }
    }
  }, true);
  /* a select that picks “+ A new fact…” opens the new-fact box first */
  const pickNewFact = (t, put) => { newFactBox(f => { put(f.id); storySave(); }); };
  root.addEventListener('change', e => {
    const t = e.target, q = cq(), F = factById(KF.sel);
    if (t.dataset.cl != null) { e.stopImmediatePropagation(); const L = condList(t.dataset.cl), c = L && L[+t.dataset.ci]; if (!c) return; const k = t.dataset.ck;
      if (k === 'a' && t.value === '__new') { pickNewFact(t, id => { c.a = id; c.op = 'is'; c.v = ''; }); return; }
      c[k] = t.value; if (k === 't') { c.a = ''; c.v = ''; c.op = c.t === 'fact' ? 'is' : 'is'; } if (k === 'a' && c.t === 'fact') { const f = factById(c.a); c.op = f && f.kind === 'num' ? '>=' : 'is'; c.v = ''; } if (k === 'a' && c.t === 'quest') c.v = '';
      storySave(); return; }
    if (t.dataset.sl != null) { e.stopImmediatePropagation(); const L = setList(t.dataset.sl), s = L && L[+t.dataset.si]; if (!s) return; const k = t.dataset.sk;
      if (k === 'f' && t.value === '__new') { pickNewFact(t, id => { s.f = id; s.op = factById(id).kind === 'num' ? 'add' : 'set'; s.v = factById(id).kind === 'flag' ? 'yes' : ''; }); return; }
      s[k] = t.value; if (k === 'f') { const f = factById(s.f); s.op = f && f.kind === 'num' ? 'add' : 'set'; s.v = f && f.kind === 'flag' ? 'yes' : ''; } storySave(); return; }
    if (t.dataset.eadd && q && t.value) { e.stopImmediatePropagation(); const en = q.ends[+t.dataset.ke], k = t.dataset.eadd; if (en && !en[k].includes(t.value)) en[k].push(t.value); storySave(); return; }
    if (t.dataset.kq && q) { e.stopImmediatePropagation(); const k = t.dataset.kq; q[k] = k === 'lvl' ? Math.max(0, Math.round(+t.value || 0)) : t.value; storySave(k === 'giverAt'); return; }
    if (t.dataset.kclv != null) { const c = curC(); if (c) { e.stopImmediatePropagation(); c.lv = Math.max(0, Math.round(+t.value || 0)); storySave(); } return; }
    if (t.dataset.kfstart && F) { e.stopImmediatePropagation(); F.start = t.value; storySave(); return; }
    if (t.dataset.kffac && F) { e.stopImmediatePropagation(); F.fac = t.value; storySave(); return; }
    if (t.dataset.kfopts && F) { e.stopImmediatePropagation(); F.opts = t.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12); storySave(); return; }
    if (typeof kitChangeMore === 'function' && kitChangeMore(e)) e.stopImmediatePropagation();
  }, true);
  root.addEventListener('input', e => {
    const t = e.target, q = cq();
    if (t.dataset.ke != null && t.dataset.kf && q) { e.stopImmediatePropagation(); const en = q.ends[+t.dataset.ke]; if (en) { en[t.dataset.kf] = t.value; storySave(true); } return; }
    if (t.dataset.kft) { e.stopImmediatePropagation(); const f = factById(t.dataset.kft); if (f) { f.text = t.value; root.querySelectorAll('[data-kft="' + t.dataset.kft + '"]').forEach(o => { if (o !== t) o.value = t.value; }); storySave(true); } return; }
    if (t.dataset.kfnote) { e.stopImmediatePropagation(); const f = factById(t.dataset.kfnote); if (f) { f.note = t.value; storySave(true); } return; }
    if (t.dataset.kq === 'giverAt' && q) { e.stopImmediatePropagation(); q.giverAt = t.value; storySave(true); return; }
    if (typeof kitInputMore === 'function' && kitInputMore(e)) e.stopImmediatePropagation();
  }, true);
}

/* ── THE MYSTERY LEDGER (step B): every secret (a plan clue) across the chapters. The ladder = the clue's plant (a hint), its own steps
   (seen without knowing / hint / suspected / revealed, each in a chapter, a quest, a scene), its pay (the reveal). The player's view
   or one character's: `knows` = who knows it, from which chapter (empty = before the game). A character sheet's secret can be
   tracked here (`Track`: a clue with `from` = the sheet, `about` = the character; the sheet row keeps `k` = the clue). ── */
const KM = { sel: null, who: '' };
const HOW_G = { seen: '◇', hint: '◐', suspect: '◑', reveal: '●' };
const HOW_N = Object.fromEntries(STEP_HOW);
function ladder(k) {
  const L = [];
  if (k.plant) L.push({ ch: k.plant, how: 'hint', src: 'plant' });
  (k.steps || []).forEach(s => L.push(Object.assign({ src: 'step' }, s)));
  if (k.pay) L.push({ ch: k.pay, how: 'reveal', src: 'pay' });
  return L.filter(s => chNo(s.ch)).sort((a, b) => chNo(a.ch) - chNo(b.ch) || ['seen', 'hint', 'suspect', 'reveal'].indexOf(a.how) - ['seen', 'hint', 'suspect', 'reveal'].indexOf(b.how));
}
const revealCh = k => { const r = ladder(k).find(s => s.how === 'reveal'); return r ? chNo(r.ch) : 0; };
const firstCh = k => { const L = ladder(k); return L.length ? chNo(L[0].ch) : 0; };
function sheetSecrets() { const out = []; Object.entries(castDoc().sheets).forEach(([id, s]) => { if (scDeleted(id)) return; (s.sec || []).forEach(x => { if (x.text && x.text.trim()) out.push({ id, s: x }); }); }); return out; }
const chFromText = t => { const m = /ch(?:apter)?\s*(\d+)/i.exec(t || ''); const P = plan(); if (m && P.chapters[+m[1] - 1]) return P.chapters[+m[1] - 1].id; const c = t && P.chapters.find(c => c.name && t.toLowerCase().includes(c.name.toLowerCase())); return c ? c.id : ''; };
function renderMyst() {
  const P = kp(), C = P.chapters, who = KM.who;
  const K = P.clues;
  let h = '<div class="sthd"><h3>THE MYSTERY LEDGER</h3><span class="stmuted">' + K.length + ' secrets · when the player (or a character) learns each one</span><span class="sp"></span><select class="stinp" id="kmWho" style="width:230px"><option value="">View: what the player knows</option>' + castOpts().map(o => '<option value="' + esc(o[0]) + '"' + (who === o[0] ? ' selected' : '') + '>View: what ' + esc(o[1]) + ' knows</option>').join('') + '</select><button class="stbtn g sm" data-act="addSecret">+ Secret</button></div>';
  h += '<div class="sttbl"><table class="kmyst"><tr><th>Secret</th>' + C.map((c, i) => '<th title="' + esc(c.name) + '">Ch ' + (i + 1) + '<small>' + esc((c.name || '').slice(0, 14)) + '</small></th>').join('') + '</tr>';
  K.forEach(k => {
    const L = ladder(k), rv = revealCh(k), first = firstCh(k), noHint = rv && !L.some(s => s.how !== 'reveal' && chNo(s.ch) < rv);
    h += '<tr' + (KM.sel === k.id ? ' class="on"' : '') + '><td class="kmname" data-kmsel="' + esc(k.id) + '">' + (k.kind === 'herring' ? '<span class="kherr">RED HERRING</span> ' : '') + esc(k.text || 'An unnamed secret') + (k.about.length ? '<small>' + esc(k.about.map(entName).join(', ')) + '</small>' : '') + '</td>';
    C.forEach((c, i) => {
      const n = i + 1, here = L.filter(s => chNo(s.ch) === n);
      let cell = '', cls = '';
      if (who) { const kn = k.knows.find(x => x.e === who); const from = kn ? (kn.ch ? chNo(kn.ch) : 0) : 99; if (n >= from) { cell = n === from ? '● learns' : '●'; cls = 'g'; } else cell = '·'; }
      else if (here.length) { const top = here[here.length - 1]; cell = here.map(s => HOW_G[s.how]).join('') + ' ' + (top.how === 'reveal' ? (noHint ? 'REVEAL, no hint' : 'REVEAL') : HOW_N[top.how].toLowerCase()); cls = top.how === 'reveal' ? (noHint ? 'r' : 'g') : top.how === 'seen' ? 'p' : 'a'; }
      else if (first && n > first && (!rv || n < rv)) cell = '·';
      else if (first && !rv && n > first) cell = '·';
      if (!who && !rv && first && n === C.length && !here.length) cell = '· open ▸';
      h += '<td class="kmc ' + cls + '" data-kmcell="' + esc(k.id) + '" data-ch="' + esc(c.id) + '">' + cell + '</td>';
    });
    h += '</tr>';
  });
  /* open at the end of each chapter, and reveals in it */
  const open = C.map((c, i) => K.filter(k => k.kind !== 'herring' && firstCh(k) && firstCh(k) <= i + 1 && (!revealCh(k) || revealCh(k) > i + 1)).length);
  const rev = C.map((c, i) => K.filter(k => revealCh(k) === i + 1).length);
  h += '<tr class="kmsum"><td>Open mysteries at the chapter’s end</td>' + open.map(n => '<td>' + n + '</td>').join('') + '</tr>';
  h += '<tr class="kmsum"><td>Revealed in the chapter</td>' + rev.map(n => '<td' + (n >= 3 ? ' class="r"' : '') + '>' + n + '</td>').join('') + '</tr></table></div>';
  h += '<div class="kmlegend"><span class="p">◇ seen without knowing</span><span class="a">◐ hint</span><span class="a">◑ suspected</span><span class="g">● revealed</span><span class="r">red: revealed with no hint before it, or 3+ reveals in one chapter</span><span class="stmuted">Click a square to add a step there.</span></div>';
  const loose = sheetSecrets().filter(x => !(x.s.k && P.clues.some(k => k.id === x.s.k)));
  if (loose.length) h += '<h3 style="margin-top:18px">ON THE CHARACTER SHEETS, NOT IN THE LEDGER YET</h3>' + loose.map(x => '<div class="kchk"><span class="kct"><b>' + esc(scName(x.id)) + ':</b> ' + esc(x.s.text) + (x.s.plant || x.s.reveal ? ' <span class="stmuted">(' + [x.s.plant && 'planted ' + x.s.plant, x.s.reveal && 'revealed ' + x.s.reveal].filter(Boolean).join(', ') + ')</span>' : '') + '</span><button class="stbtn g sm" data-kmtrack="' + esc(x.id) + '" data-row="' + esc(x.s.id) + '">Track it here</button></div>').join('');
  $('kmMain').innerHTML = h;
  renderMystSide();
}
function renderMystSide() {
  const P = kp(), k = P.clues.find(x => x.id === KM.sel), C = P.chapters, chO = (cur, first) => opts(C.map((c, i) => [c.id, 'Ch ' + (i + 1) + (c.name ? ' · ' + c.name : '')]), cur, first);
  let r = '';
  if (!k) r = '<h3>THE SECRET</h3><div class="stmuted">Pick a secret, or click a square in its row to add a step there.</div>';
  else {
    r += '<h3>THE SECRET</h3>' + fld('What the player may find out', '<textarea class="stinp" rows="2" data-kmf="text">' + esc(k.text) + '</textarea>');
    r += fld('The whole truth <span class="stmuted">(for you, never shown)</span>', '<textarea class="stinp" rows="3" data-kmf="truth">' + esc(k.truth) + '</textarea>');
    r += fld('Kind', seg('kmkind', [['secret', 'A real secret'], ['herring', 'A red herring']], k.kind));
    r += fld('About', '<div class="stchips">' + k.about.map(id => '<span class="stchip">' + esc(entName(id)) + '<b data-kmunabout="' + esc(id) + '">×</b></span>').join('') + '</div><select class="stinp" data-kmadd="about">' + opts(castOpts(), '', '+ a character it is about') + '</select>');
    r += fld('First hint', '<select class="stinp" data-kmf="plant">' + chO(k.plant, 'none') + '</select>') + fld('Revealed', '<select class="stinp" data-kmf="pay">' + chO(k.pay, 'not yet (stays open)') + '</select>');
    r += fld('The steps between <span class="stmuted">(each in a chapter, a quest, a scene)</span>', k.steps.map((s, i) => { const cq = (findC(s.ch) || { quests: [] }).quests; return '<div class="kstep"><div class="kcond"><select class="stinp" data-kms="' + i + '" data-k="ch">' + chO(s.ch) + '</select><select class="stinp sm" data-kms="' + i + '" data-k="how">' + opts(STEP_HOW, s.how) + '</select><button class="stx" data-kmsdel="' + i + '" aria-label="Remove">×</button></div><div class="kcond"><select class="stinp" data-kms="' + i + '" data-k="q">' + opts(cq.map(q => [q.id, qNo(q.id) + ' ' + (q.name || 'Untitled')]), s.q, 'in which quest…') + '</select></div><input class="stinp" data-kms="' + i + '" data-k="where" value="' + esc(s.where) + '" placeholder="How: a line, an object, a tape, a scene…"></div>'; }).join('') + '<button class="stadd" data-act="addStepK">+ Step</button>');
    r += fld('Who knows it, and from when', k.knows.map((x, i) => '<div class="kcond"><select class="stinp" data-kmk="' + i + '" data-k="e">' + opts(castOpts(), x.e) + '</select><select class="stinp" data-kmk="' + i + '" data-k="ch">' + chO(x.ch, 'before the game') + '</select><button class="stx" data-kmkdel="' + i + '" aria-label="Remove">×</button></div>').join('') + '<button class="stadd" data-act="addKnow">+ Someone who knows</button>');
    r += fld('Tell-tale words <span class="stmuted">(the checks warn when a quest or scene says them before the first hint)</span>', '<input class="stinp" data-kmf="words" value="' + esc(k.words) + '" placeholder="jellyfish oil, time travel">');
    r += fld('When it is revealed, this becomes true', '<select class="stinp" data-kmf="fact">' + opts(factOpts(), k.fact, 'no fact') + '</select>');
    if (k.from) r += '<div class="stsub">From the character sheet of ' + esc(scName(k.from)) + ' · <button class="stlink" data-kmsheet="' + esc(k.from) + '">open it</button></div>';
    r += '<div class="strow" style="margin-top:14px"><span class="sp"></span><button class="stbtn r" data-act="delSecret">Delete secret</button></div>';
  }
  const el = $('kmSide'), sc = el.scrollTop; el.innerHTML = r; el.scrollTop = sc;
}
function kitMystClick(e, b) {
  const P = kp(), k = P.clues.find(x => x.id === KM.sel);
  const t = e.target;
  if (t.closest('[data-kmsel]')) { KM.sel = t.closest('[data-kmsel]').dataset.kmsel; renderMyst(); return true; }
  const cell = t.closest('[data-kmcell]');
  if (cell) { const kk = P.clues.find(x => x.id === cell.dataset.kmcell); KM.sel = kk.id; if (!KM.who && !ladder(kk).some(s => s.ch === cell.dataset.ch)) kk.steps.push({ id: uid('h'), ch: cell.dataset.ch, how: !kk.plant && !ladder(kk).length ? 'hint' : 'hint', q: '', where: '', scene: '' }); storySave(); return true; }
  if (t.dataset.kmunabout && k) { k.about = k.about.filter(x => x !== t.dataset.kmunabout); storySave(); return true; }
  if (!b) return false;
  if (b.dataset.kmtrack) { const s = scSheet(b.dataset.kmtrack), row = s && s.sec.find(x => x.id === b.dataset.row); if (!row) return true; const nk = { id: uid('k'), text: row.text, plant: chFromText(row.plant), pay: chFromText(row.reveal), truth: '', kind: 'secret', about: ENT[b.dataset.kmtrack] ? [b.dataset.kmtrack] : [], words: '', lore: [], from: b.dataset.kmtrack, fact: '', steps: [], knows: [] }; P.clues.push(nk); row.k = nk.id; scTouch(b.dataset.kmtrack); castSave(); KM.sel = nk.id; storySave(); return true; }
  if (b.dataset.kmsheet) { sheetOpen(b.dataset.kmsheet); return true; }
  if (b.dataset.kmsdel != null && k) { k.steps.splice(+b.dataset.kmsdel, 1); storySave(); return true; }
  if (b.dataset.kmkdel != null && k) { k.knows.splice(+b.dataset.kmkdel, 1); storySave(); return true; }
  switch (b.dataset.act) {
    case 'addSecret': { const nk = { id: uid('k'), text: '', plant: '', pay: '', truth: '', kind: 'secret', about: [], words: '', lore: [], from: '', fact: '', steps: [], knows: [] }; P.clues.push(nk); KM.sel = nk.id; storySave(); setTimeout(() => { const i = $('kmSide').querySelector('[data-kmf="text"]'); if (i) i.focus(); }, 0); return true; }
    case 'addStepK': if (k) { k.steps.push({ id: uid('h'), ch: k.plant || (P.chapters[0] || {}).id || '', how: 'hint', q: '', where: '', scene: '' }); storySave(); } return true;
    case 'addKnow': if (k) { k.knows.push({ e: (castOpts()[0] || [''])[0], ch: '' }); storySave(); } return true;
    case 'delSecret': if (k) confirmBox('Delete the secret “' + (k.text || 'unnamed') + '”?', 'Delete secret', () => { P.clues = P.clues.filter(x => x !== k); KM.sel = null; storySave(); }); return true;
  }
  return false;
}
function kitMystChange(e) {
  const t = e.target, P = kp(), k = P.clues.find(x => x.id === KM.sel);
  if (t.id === 'kmWho') { KM.who = t.value; renderMyst(); return true; }
  if (!k) return false;
  if (t.dataset.kmf && t.tagName === 'SELECT') { if (t.dataset.kmf === 'fact' && t.value === '__new') { newFactBox(f => { k.fact = f.id; storySave(); }); return true; } k[t.dataset.kmf] = t.value; storySave(); return true; }
  if (t.dataset.kmadd === 'about' && t.value) { if (!k.about.includes(t.value)) k.about.push(t.value); storySave(); return true; }
  if (t.dataset.kms != null) { const s = k.steps[+t.dataset.kms]; if (s) { s[t.dataset.k] = t.value; if (t.dataset.k === 'ch') s.q = ''; storySave(); } return true; }
  if (t.dataset.kmk != null) { const x = k.knows[+t.dataset.kmk]; if (x) { x[t.dataset.k] = t.value; storySave(); } return true; }
  return false;
}
function kitMystInput(e) {
  const t = e.target, k = kp().clues.find(x => x.id === KM.sel); if (!k) return false;
  if (t.dataset.kmf && t.tagName !== 'SELECT') { k[t.dataset.kmf] = t.value; storySave(true); return true; }
  if (t.dataset.kms != null && t.dataset.k === 'where') { const s = k.steps[+t.dataset.kms]; if (s) { s.where = t.value; storySave(true); } return true; }
  return false;
}
/* the ledger's checks */
function kitChecksMyst(out, add) {
  const P = kp(), C = P.chapters, goK = id => ({ kind: 'clue', id });
  P.clues.forEach(k => {
    const L = ladder(k), rv = revealCh(k), name = '“' + (k.text || 'A secret') + '”';
    if (rv && k.kind !== 'herring' && !L.some(s => s.how !== 'reveal' && chNo(s.ch) < rv)) add('p', name + ' is revealed in Ch ' + rv + ' with no hint in any chapter before it.', goK(k.id));
    if (k.kind === 'herring' && rv) add('q', 'Red herring ' + name + ' has a reveal in Ch ' + rv + '. Is that where the player learns it was false?', goK(k.id));
    k.knows.forEach(x => { if (x.ch && rv && chNo(x.ch) > rv && k.about.includes(x.e)) add('q', entName(x.e) + ' learns ' + name + ' in Ch ' + chNo(x.ch) + ', after the player (Ch ' + rv + '), though it is about them.', goK(k.id)); });
    /* tell-tale words said before the first hint */
    const words = (k.words || '').split(',').map(w => w.trim().toLowerCase()).filter(w => w.length > 2), first = firstCh(k);
    if (words.length && first) C.slice(0, first - 1).forEach((c, i) => { const txt = [c.name, c.notes, c.reward, c.lie, c.trust].concat(...c.quests.map(q => [q.name, q.summary, q.notes, q.reward].concat(q.steps.map(s => s.text), q.scenes.map(s => s.n)))).filter(Boolean).join(' ').toLowerCase(); const hit = words.find(w => txt.includes(w)); if (hit) add('p', 'Ch ' + (i + 1) + ' says “' + hit + '”, a tell-tale word of ' + name + ', before its first hint in Ch ' + first + '.', goK(k.id)); });
  });
  C.forEach((c, i) => { const n = P.clues.filter(k => revealCh(k) === i + 1).length; if (n >= 3) add('q', 'Ch ' + (i + 1) + ' reveals ' + n + ' secrets at once. Can some of them wait for a later chapter?', { kind: 'chapter', id: c.id }); });
  const open = P.clues.filter(k => k.kind !== 'herring' && firstCh(k) && !revealCh(k)); if (open.length) add('q', open.length + ' secrets are hinted and never revealed: ' + open.map(k => '“' + (k.text || '?').slice(0, 40) + '”').slice(0, 4).join(', ') + (open.length > 4 ? '…' : '') + '. Mean to keep them open?', goK(open[0].id));
  const loose = sheetSecrets().filter(x => !(x.s.k && P.clues.some(k => k.id === x.s.k))).length; if (loose) add('q', loose + ' secrets on the character sheets are not in the mystery ledger yet.', { kind: 'myst', id: '' });
}

/* ── TIES OVER TIME (step B): a tie `from` a chapter `until` a chapter; the web's toolbar "Story at" shows the board at one chapter ── */
const tieOn = l => { const n = S.ui.storyAt ? chNo(S.ui.storyAt) : 0; if (!n) return true; const f = l.from ? chNo(l.from) : 0, u = l.until ? chNo(l.until) : 0; return (!f || f <= n) && (!u || n < u); };
function storyAtFill() { const el = $('storyAt'); if (!el) return; const C = S.story ? S.story.chapters : []; el.innerHTML = '<option value="">Story: every tie</option>' + C.map((c, i) => '<option value="' + esc(c.id) + '"' + (S.ui.storyAt === c.id ? ' selected' : '') + '>Story at Ch ' + (i + 1) + (c.name ? ' · ' + esc(c.name) : '') + '</option>').join(''); el.classList.toggle('on', !!S.ui.storyAt && C.some(c => c.id === S.ui.storyAt)); }

function kitChecksMore(out, add) { kitChecksMyst(out, add); if (typeof kitChecksMoreC === 'function') kitChecksMoreC(out, add); }
function kitSegMore(f, v) { const k = kp().clues.find(x => x.id === KM.sel); if (f === 'kmkind' && k) { k.kind = v; storySave(); return true; } if (typeof kitSegMoreC === 'function') return kitSegMoreC(f, v); return false; }
function kitChangeMore(e) { if (kitMystChange(e)) return true; if (typeof kitChangeMoreC === 'function') return kitChangeMoreC(e); return false; }
function kitInputMore(e) { if (kitMystInput(e)) return true; if (typeof kitInputMoreC === 'function') return kitInputMoreC(e); return false; }


/* ── THE WORLD GRID (step C): places down the side, chapters across. Places mode: each square = the quests there (main white, side
   pink), shaded while no chapter has gone to that zone yet; zones nothing uses stay at the bottom, greyed. Characters mode: one row
   a character (quest cast + givers), each square = where they are in that chapter; ✝ once an earlier ending kills them (✝? = only
   some endings do). ── */
const KW = { mode: 'places' };
function renderWorld() {
  const P = kp(), C = P.chapters, FQ = flatQuests();
  let h = '<div class="sthd"><h3>THE WORLD BY CHAPTER</h3><span class="stmuted">where the story is, chapter by chapter</span><span class="sp"></span>' + seg('kwmode', [['places', 'Places'], ['chars', 'Characters']], KW.mode) + '</div>';
  h += '<div class="sttbl"><table class="kworld"><tr><th>' + (KW.mode === 'places' ? 'Place' : 'Character') + '</th>' + C.map((c, i) => '<th>Ch ' + (i + 1) + '<small>' + esc((c.name || '').slice(0, 14)) + '</small></th>').join('') + '</tr>';
  const pill = f => '<span class="kwq' + (f.q.kind === 'side' ? ' side' : '') + '" data-kgo="' + esc(f.q.id) + '" title="' + esc(f.q.name) + '">' + f.no + ' ' + esc((f.q.name || 'Untitled').slice(0, 22)) + '</span>';
  if (KW.mode === 'places') {
    const zoneOrder = [], used = {};
    FQ.forEach(f => { const r = f.q.where || ''; if (!r) return; const z = zoneOfRef(r) || r; if (!used[z]) { used[z] = new Set(); zoneOrder.push(z); } used[z].add(r); });
    C.forEach(c => { const z = zoneOfRef(c.zone); if (z && !used[z]) { used[z] = new Set(); zoneOrder.push(z); } });
    const row = (ref, label, sub) => { h += '<tr><td class="kwp' + (sub ? ' sub' : '') + '">' + esc(label) + '</td>'; C.forEach((c, i) => { const here = FQ.filter(f => f.ci === i && f.q.where === ref); const z = ref === 'hq' ? 'hq' : zoneOfRef(ref) || ref, open = openZones(i + 1).has(z); h += '<td class="' + (here.length ? 'on' : open ? '' : 'shut') + '">' + (here.length ? here.map(pill).join('') : open ? '' : '░') + '</td>'; }); h += '</tr>'; };
    zoneOrder.forEach(z => { const zref = z === 'hq' ? 'hq' : 'z:' + z, refs = [...used[z]]; const zname = z === 'hq' ? 'DOOR HQ' : placeName(zref);
      if (refs.length <= 1 && (refs[0] === zref || !refs.length)) row(zref, zname, false); else { if (refs.includes(zref)) row(zref, zname, false); else h += '<tr><td class="kwp zh" colspan="' + (C.length + 1) + '">' + esc(zname) + '</td></tr>'; refs.filter(r => r !== zref).forEach(r => { const p = placeOf(r); row(r, p ? (p.short || p.n) : r, true); }); } });
    const unused = (PL.zones || []).filter(z => !used[z.k]); if (unused.length) h += '<tr><td class="kwp none" colspan="' + (C.length + 1) + '">Not in any chapter yet: ' + esc(unused.map(z => z.n).join(', ')) + '</td></tr>';
  } else {
    const ids = new Set(); FQ.forEach(f => { f.q.cast.forEach(id => ids.add(id)); if (kq(f.q).giver) ids.add(f.q.giver); });
    [...ids].sort((a, b) => entName(a).localeCompare(entName(b))).forEach(id => {
      h += '<tr><td class="kwp">' + esc(entName(id)) + '</td>';
      let dead = '';
      C.forEach((c, i) => { const here = FQ.filter(f => f.ci === i && (f.q.cast.includes(id) || f.q.giver === id));
        h += '<td class="' + (here.length ? 'on' : '') + (dead === 'p' && here.some(f => !f.q.fb) ? ' bad' : '') + '">' + (dead && !here.length ? '<span class="kwdead">✝' + (dead === 'q' ? '?' : '') + '</span>' : '') + here.map(f => '<span class="kwq' + (f.q.kind === 'side' ? ' side' : '') + '" data-kgo="' + esc(f.q.id) + '" title="' + esc(f.no + ' ' + f.q.name) + '">' + esc(f.q.where ? (placeOf(f.q.where) || {}).short || placeName(f.q.where) : 'no place') + '</span>').join('') + '</td>';
        here.forEach(f => { const k = f.q.ends.filter(e => e.kills.includes(id)); if (k.length) dead = k.length === f.q.ends.length ? 'p' : (dead || 'q'); }); });
      h += '</tr>';
    });
    if (!ids.size) h += '<tr><td class="stmuted" colspan="' + (C.length + 1) + '">No quest names a character yet.</td></tr>';
  }
  h += '</table></div><div class="kmlegend"><span>▮ main quest</span><span class="p">▮ side quest</span><span class="stmuted">░ no chapter has gone there yet</span>' + (KW.mode === 'chars' ? '<span class="r">✝ killed by an earlier ending · ✝? only by some endings</span>' : '') + '</div>';
  $('st_world').innerHTML = h;
}

/* ── THE FLOW CHART (step C): one quest as boxes and arrows (what opens it, its steps, its endings, what each ending changes and
   which quests that opens or closes), or the whole story: chapters as columns, an arrow from a quest to every quest whose gate it
   feeds (its ending, or a fact one of its endings changes); red dashed = it closes that quest. ── */
const KFL = { q: '' };
function feeds() {
  const FQ = flatQuests(), out = [];
  FQ.forEach(a => { kq(a.q); const sets = new Set(), ends = a.q.ends; ends.forEach(e => e.sets.forEach(s => sets.add(s.f)));
    FQ.forEach(b => { if (a === b) return; kq(b.q);
      const why = [], shut = [];
      b.q.open.forEach(cd => { if (cd.t === 'quest' && cd.a === a.q.id) why.push(cd.v ? 'ending ' + endName(a.q.id, cd.v) : 'finished'); if (cd.t === 'fact' && sets.has(cd.a)) why.push(factText(cd.a)); });
      b.q.close.forEach(cd => { if ((cd.t === 'quest' && cd.a === a.q.id) || (cd.t === 'fact' && sets.has(cd.a))) shut.push(cd.t === 'fact' ? factText(cd.a) : 'finished'); });
      if (why.length) out.push({ a, b, why, shut: false }); if (shut.length) out.push({ a, b, why: shut, shut: true }); }); });
  return out;
}
function renderFlow() {
  const FQ = flatQuests();
  let h = '<div class="sthd"><h3>THE FLOW CHART</h3><select class="stinp" id="kflQ" style="width:320px"><option value="">The whole story</option>' + FQ.map(f => '<option value="' + esc(f.q.id) + '"' + (KFL.q === f.q.id ? ' selected' : '') + '>' + esc(f.no + ' ' + (f.q.name || 'Untitled')) + '</option>').join('') + '</select><span class="sp"></span><span class="stmuted">click a box to open it</span></div>';
  h += '<div class="kflow">' + (KFL.q && findQ(KFL.q) ? flowQuest(findQ(KFL.q).q) : flowAll()) + '</div>';
  $('st_flow').innerHTML = h;
}
const svgT = (x, y, t, cls, max, nl) => { const s = String(t || ''), w = max || 30, n = nl || 2, lines = []; let cur = ''; s.split(/\s+/).forEach(word => { if (word.length > w) word = word.slice(0, w - 1) + '…'; if ((cur + ' ' + word).trim().length > w && cur) { lines.push(cur); cur = word; } else cur = (cur + ' ' + word).trim(); }); if (cur) lines.push(cur); return lines.slice(0, n).map((l, i) => { if (i === n - 1 && lines.length > n) l = (l.length > w - 1 ? l.slice(0, w - 1) : l) + '…'; return '<text x="' + x + '" y="' + (y + i * 14) + '" class="' + (cls || '') + '">' + esc(l) + '<title>' + esc(s) + '</title></text>'; }).join(''); };
function flowQuest(q) {
  kq(q); const W = 190, H = 66, gx = 40, F = feeds();
  const cols = []; let x = 10;
  const boxes = [], arrows = [];
  const box = (x, y, t, sub, cls, go) => { boxes.push('<g class="kfb ' + (cls || '') + '"' + (go ? ' data-kgo="' + esc(go) + '"' : '') + '><rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '"/>' + svgT(x + 8, y + 18, t, 'kt', 27, 2) + (sub ? svgT(x + 8, y + H - 9, sub, 'ks', 27, 1) : '') + '</g>'); return { x, y }; };
  const arrow = (a, b, cls) => arrows.push('<path class="kfa ' + (cls || '') + '" d="M' + (a.x + W) + ' ' + (a.y + H / 2) + ' C' + (a.x + W + gx / 2) + ' ' + (a.y + H / 2) + ' ' + (b.x - gx / 2) + ' ' + (b.y + H / 2) + ' ' + b.x + ' ' + (b.y + H / 2) + '"/>');
  /* column 0: what opens it */
  const ins = F.filter(f => f.b.q === q && !f.shut); let y = 10, col0 = [];
  if (q.open.length || ins.length) { ins.forEach(f => { col0.push(box(x, y, f.a.no + ' ' + f.a.q.name, f.why.join(', '), 'in', f.a.q.id)); y += H + 14; }); q.open.filter(cd => !(cd.t === 'quest' && ins.some(f => f.a.q.id === cd.a))).forEach(cd => { col0.push(box(x, y, condText(cd), 'opens it', 'cond')); y += H + 14; }); if (q.lvl) { col0.push(box(x, y, 'Party level ' + q.lvl + '+', 'opens it', 'cond')); y += H + 14; } x += W + gx; }
  const top = box(x, 10, qNo(q.id) + ' ' + (q.name || 'Untitled'), (q.kind === 'side' ? 'side quest' : 'main quest') + (q.where ? ' · ' + placeName(q.where) : ''), 'me'); col0.forEach(c => arrow(c, top)); let prev = top; x += W + gx;
  q.steps.forEach((s, i) => { const b = box(x, 10, (i + 1) + '. ' + (s.text || 'a step'), '', 'step'); arrow(prev, b); prev = b; x += W + gx; });
  const ends = q.ends.length ? q.ends : [null]; const ex = x; let ey = 10; const out = [];
  ends.forEach((e, i) => { const b = box(ex, ey, e ? String.fromCharCode(65 + i) + ' · ' + (e.name || 'an ending') : 'No endings yet', e ? [e.sets.map(setText).join(', '), e.kills.length ? 'dies: ' + e.kills.map(entName).join(', ') : '', e.joins.length ? 'joins: ' + e.joins.map(entName).join(', ') : ''].filter(Boolean).join(' · ') : 'add them on the quest card', 'end t-' + ((e && e.tone) || 'x')); arrow(prev, b); out.push({ e, b }); ey += H + 14; });
  /* what each ending feeds */
  let fy = 10; const fx = ex + W + gx; const seen = {};
  F.filter(f => f.a.q === q).forEach(f => { const k = f.b.q.id + (f.shut ? 'x' : ''); if (seen[k]) return; seen[k] = 1; const b = box(fx, fy, f.b.no + ' ' + f.b.q.name, (f.shut ? 'closes: ' : 'opens: ') + f.why.join(', '), f.shut ? 'shut' : 'out', f.b.q.id); fy += H + 14;
    out.forEach(o => { if (!o.e) return; const sets = new Set(o.e.sets.map(s => s.f)); if (f.b.q.open.concat(f.b.q.close).some(cd => (cd.t === 'quest' && cd.a === q.id && (!cd.v || cd.v === o.e.id)) || (cd.t === 'fact' && sets.has(cd.a)))) arrow(o.b, b, f.shut ? 'shut' : ''); }); });
  const Wd = (fy > 10 ? fx + W : ex + W) + 20, Hd = Math.max(ey, fy, y, H + 20) + 10;
  return '<svg class="kfsvg" viewBox="0 0 ' + Wd + ' ' + Hd + '" width="' + Wd + '" height="' + Hd + '">' + arrows.join('') + boxes.join('') + '</svg>';
}
function flowAll() {
  const C = kp().chapters, FQ = flatQuests(), W = 170, H = 54, gx = 70, pos = {};
  let maxY = 0; const boxes = [], heads = [];
  C.forEach((c, i) => { const x = 10 + i * (W + gx); heads.push('<text x="' + x + '" y="16" class="kh">Ch ' + (i + 1) + (c.name ? ' · ' + esc(c.name.slice(0, 18)) : '') + '</text>');
    FQ.filter(f => f.ci === i).forEach((f, j) => { const y = 28 + j * (H + 12); pos[f.q.id] = { x, y }; maxY = Math.max(maxY, y + H); const n = kq(f.q).ends.length;
      boxes.push('<g class="kfb ' + (f.q.kind === 'side' ? 'side' : 'me') + '" data-kflq="' + esc(f.q.id) + '"><rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '"/>' + svgT(x + 7, y + 17, f.no + ' ' + (f.q.name || 'Untitled'), 'kt', 24, 2) + '<text x="' + (x + 7) + '" y="' + (y + H - 7) + '" class="ks">' + (n ? n + (n === 1 ? ' ending' : ' endings') : 'no endings') + (f.q.open.length ? ' · ' + f.q.open.length + ' gate' + (f.q.open.length > 1 ? 's' : '') : '') + '</text></g>'); }); });
  const arrows = feeds().map(f => { const a = pos[f.a.q.id], b = pos[f.b.q.id]; if (!a || !b) return ''; const back = b.x <= a.x; const x1 = a.x + W, y1 = a.y + H / 2, x2 = back ? b.x + W : b.x, y2 = b.y + H / 2; return '<path class="kfa' + (f.shut ? ' shut' : '') + (back ? ' back' : '') + '" d="M' + x1 + ' ' + y1 + ' C' + (x1 + 40) + ' ' + y1 + ' ' + (back ? x2 + 40 : x2 - 40) + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"><title>' + esc(f.a.no + ' → ' + f.b.no + ': ' + f.why.join(', ')) + '</title></path>'; }).join('');
  const Wd = 20 + C.length * (W + gx), Hd = maxY + 20;
  const nEnd = FQ.reduce((m, f) => m * Math.max(1, kq(f.q).ends.length), 1);
  return '<div class="stmuted" style="margin:4px 0 8px">' + FQ.length + ' quests · ' + feeds().length + ' links between them · up to ' + (nEnd > 1e6 ? 'over a million' : nEnd.toLocaleString()) + ' different runs through the story by their endings. Arrows: a quest opens another (red dashed: closes it). Click a quest to see its own chart.</div><svg class="kfsvg" viewBox="0 0 ' + Wd + ' ' + Hd + '" width="' + Wd + '" height="' + Hd + '">' + heads.join('') + arrows + boxes.join('') + '</svg>';
}
function kitClickC(e) {
  const g = e.target.closest('[data-kflq]'); if (g) { KFL.q = g.dataset.kflq; renderFlow(); return true; }
  return false;
}
function kitSegMoreC(f, v) { if (f === 'kwmode') { KW.mode = v; renderWorld(); return true; } if (typeof kitSegMoreD === 'function') return kitSegMoreD(f, v); return false; }
function kitChangeMoreC(e) { if (e.target.id === 'kflQ') { KFL.q = e.target.value; renderFlow(); return true; } if (typeof kitChangeMoreD === 'function') return kitChangeMoreD(e); return false; }

/* ── PLAY IT THROUGH (step D): run the story on one path. Each quest that opens takes the ending picked for it (the first by default,
   or "skip it"); the side panel is the world at the end of the chosen chapter: who joined, who died, the facts, the faction
   standings chapter by chapter (a number fact with `fac`), what the player knows, the places reached. "Try every path" plays a few
   hundred random paths and reports quests no path opens and main quests some paths lock. The picks are not saved in the plan. ── */
const KPL = { upto: 0, picks: {}, rand: null };
const kplPick = (q) => { const v = KPL.picks[q.id]; if (v === 'skip') return 'skip'; return (v && q.ends.find(e => e.id === v)) || q.ends[0] || null; };
function lockWhy(q, st) {
  const why = q.open.filter(cd => !condOk(cd, st, q)).map(condText);
  if (q.lvl && st.lvl && st.lvl < q.lvl) why.push('party level ' + q.lvl + ' (the chapter expects ' + st.lvl + ')');
  q.close.filter(cd => condOk(cd, st, q)).forEach(cd => why.push('closed: ' + condText(cd)));
  return why;
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function randomPaths(n, seed) {
  const FQ = flatQuests(), r = mulberry(seed || 7), opened = {}, locked = {}, ends = new Set();
  for (let i = 0; i < n; i++) {
    const st = simRun(null, q => q.ends.length ? q.ends[Math.floor(r() * q.ends.length)] : null);
    FQ.forEach(f => { if (st.opened.has(f.q.id)) opened[f.q.id] = (opened[f.q.id] || 0) + 1; else locked[f.q.id] = (locked[f.q.id] || 0) + 1; });
    ends.add(JSON.stringify([st.facts, [...st.dead].sort(), [...st.joined].sort()]));
  }
  return { n, opened, locked, worlds: ends.size };
}
let _kplCache = null;
function pathReport() { const P = kp(); if (_kplCache && _kplCache.t === P.t) return _kplCache.r; const r = randomPaths(120, 11); _kplCache = { t: P.t, r }; return r; }
function standings(upto, pick) {
  const P = kp(), facs = P.facts.filter(f => f.kind === 'num' && f.fac);
  const cols = []; for (let i = 1; i <= upto; i++) { const st = simRun(i, pick); cols.push(facs.map(f => st.facts[f.id])); }
  return { facs, cols };
}
function renderPlay() {
  const P = kp(), C = P.chapters; if (!KPL.upto || KPL.upto > C.length) KPL.upto = C.length;
  const st = simRun(KPL.upto, (q) => kplPick(q));
  /* trace: run again chapter by chapter to see each quest at its own moment */
  const why = {};
  { C.slice(0, KPL.upto).forEach((c, ci) => { const pre = simRun(ci, q => kplPick(q)); pre.ch = ci + 1; if (c.lv) pre.lvl = Math.max(pre.lvl, c.lv); c.quests.forEach(q => { if (!st.opened.has(q.id)) { const w = lockWhy(kq(q), pre); why[q.id] = w.length ? w : ['a quest earlier in this chapter closes it']; } }); }); }
  let h = '<div class="sthd"><h3>PLAY IT THROUGH</h3><span class="stmuted">one path through the story, by the endings you pick</span><span class="sp"></span><span class="stmuted">stop after</span><select class="stinp" id="kplUpto" style="width:220px">' + C.map((c, i) => '<option value="' + (i + 1) + '"' + (KPL.upto === i + 1 ? ' selected' : '') + '>Ch ' + (i + 1) + ' · ' + esc(c.name || 'Untitled') + '</option>').join('') + '</select><button class="stbtn sm" data-act="kplReset">First endings</button><button class="stbtn g sm" data-act="kplRand">Try every path</button></div>';
  if (KPL.rand) { const R = KPL.rand, FQ = flatQuests(), never = FQ.filter(f => !R.opened[f.q.id]), some = FQ.filter(f => f.q.kind !== 'side' && R.opened[f.q.id] && R.locked[f.q.id]);
    h += '<div class="kplrand"><div><b>' + R.n + ' random paths</b> · ' + R.worlds + ' different ends of the world</div>' + (never.length ? '<div class="stmiss">No path opens: ' + never.map(f => '<span class="kplq" data-kgo="' + esc(f.q.id) + '">' + esc(f.no + ' ' + (f.q.name || 'Untitled')) + '</span>').join(', ') + '</div>' : '<div class="kok">Every quest opens on some path.</div>') + (some.length ? '<div class="stwarn">Main quests some paths lock (a dead end): ' + some.map(f => '<span class="kplq" data-kgo="' + esc(f.q.id) + '">' + esc(f.no + ' ' + (f.q.name || 'Untitled')) + '</span> (' + R.locked[f.q.id] + ' of ' + R.n + ')').join(', ') + '</div>' : '<div class="kok">No path locks a main quest.</div>') + '</div>'; }
  flatQuests().filter(f => f.ci < KPL.upto).forEach((f, i, a) => {
    if (!i || a[i - 1].ci !== f.ci) h += '<div class="kplch">Ch ' + (f.ci + 1) + ' · ' + esc(f.c.name || 'Untitled') + (f.c.lv ? ' <span class="stmuted">· level ' + f.c.lv + '</span>' : '') + '</div>';
    const q = f.q, on = st.opened.has(q.id), sk = st.skipped.has(q.id), e = on && !sk ? q.ends.find(x => x.id === st.done[q.id]) : null;
    h += '<div class="kplrow' + (on ? '' : ' off') + (q.kind === 'side' ? ' side' : '') + '"><span class="kplno">' + esc(f.no) + '</span><span class="kplq" data-kgo="' + esc(q.id) + '">' + esc(q.name || 'Untitled') + '</span>'
      + (on ? '<select class="stinp sm" data-kplpick="' + esc(q.id) + '">' + q.ends.map(x => '<option value="' + esc(x.id) + '"' + (e === x ? ' selected' : '') + '>' + esc(x.name || 'an ending') + '</option>').join('') + (q.ends.length ? '' : '<option value="">done (no endings yet)</option>') + '<option value="skip"' + (sk ? ' selected' : '') + '>Skip it</option></select>' : '<span class="kpill p">LOCKED</span>')
      + '</div>' + (on ? (e ? '<div class="kplwhy">' + esc([e.sets.map(setText).join(', '), e.kills.length ? 'dies: ' + e.kills.map(entName).join(', ') : '', e.joins.length ? 'joins: ' + e.joins.map(entName).join(', ') : ''].filter(Boolean).join(' · ')) + '</div>' : '') : '<div class="kplwhy r">' + esc((why[q.id] || []).join(' · ')) + '</div>');
  });
  $('kplMain').innerHTML = h;
  /* the side: the world at the end */
  const S2 = standings(KPL.upto, q => kplPick(q));
  let r = '<h3>THE WORLD AFTER CH ' + KPL.upto + '</h3>';
  r += fld('With you', st.joined.size ? [...st.joined].map(id => '<span class="stchip">' + esc(entName(id)) + '</span>').join('') : '<span class="stmuted">Nobody has joined.</span>');
  r += fld('Dead', st.dead.size ? [...st.dead].map(id => '<span class="stchip r">✝ ' + esc(entName(id)) + '</span>').join('') : '<span class="stmuted">Nobody.</span>');
  r += fld('Faction standing <span class="stmuted">(number facts marked as a standing)</span>', S2.facs.length ? '<div class="sttbl"><table class="kstand"><tr><th>Faction</th>' + S2.cols.map((c, i) => '<th>' + (i + 1) + '</th>').join('') + '</tr>' + S2.facs.map((f, j) => '<tr><td title="' + esc(f.text) + '">' + esc(f.fac) + '</td>' + S2.cols.map((c, i) => { const v = c[j], p = i ? S2.cols[i - 1][j] : (+f.start || 0); return '<td class="' + (v > 0 ? 'pos' : v < 0 ? 'neg' : '') + (v !== p ? ' ch' : '') + '">' + v + '</td>'; }).join('') + '</tr>').join('') + '</table></div>' : '<span class="stmuted">No standing yet: make a number fact on the Facts tab and pick its faction.</span>');
  r += fld('Facts now', P.facts.length ? P.facts.map(f => { const v = st.facts[f.id], s0 = f.kind === 'flag' ? f.start === 'yes' : f.kind === 'num' ? (+f.start || 0) : (f.start || ''); return '<div class="kplfact' + (v !== s0 ? ' ch' : '') + '"><span>' + esc(f.text || 'unnamed') + '</span><b>' + esc(f.kind === 'flag' ? (v ? 'true' : 'false') : String(v === '' ? '—' : v)) + '</b></div>'; }).join('') : '<span class="stmuted">No facts yet.</span>');
  const known = P.clues.filter(k => chNo(k.pay) && chNo(k.pay) <= KPL.upto), hinted = P.clues.filter(k => !known.includes(k) && ((chNo(k.plant) && chNo(k.plant) <= KPL.upto) || k.steps.some(s => chNo(s.ch) && chNo(s.ch) <= KPL.upto)));
  r += fld('The player knows', (known.length ? known.map(k => '<div class="kuse" data-kmgo="' + esc(k.id) + '">✓ ' + esc(k.text || 'a secret') + '</div>').join('') : '') + (hinted.length ? hinted.map(k => '<div class="kuse a" data-kmgo="' + esc(k.id) + '">? ' + esc(k.text || 'a secret') + ' <span class="stmuted">(hinted)</span></div>').join('') : '') + (!known.length && !hinted.length ? '<span class="stmuted">Nothing yet.</span>' : ''));
  r += fld('Places reached', [...st.seen].map(ref => '<span class="stchip">' + esc(ref === 'hq' ? 'DOOR HQ' : placeName(ref)) + '</span>').join(''));
  const el = $('kplSide'), sc = el.scrollTop; el.innerHTML = r; el.scrollTop = sc;
}

/* ── THE LORE GLOSSARY (step D): the world's things, ideas, groups, events and words (`P.lore`): what is canon, what is still open,
   other names, the secret it belongs to. "Mentioned in" is found by itself: the name and its other names in the chapters, quests,
   secrets and the open board's timeline. ── */
const KL = { sel: null, q: '' };
function loreCorpus() {
  const P = kp(), out = [];
  P.chapters.forEach((c, i) => out.push({ label: 'Ch ' + (i + 1) + ' “' + (c.name || 'Untitled') + '”', go: { kind: 'chapter', id: c.id }, text: [c.name, c.notes, c.lie, c.trust, c.bossText, c.reward].join('\n') }));
  flatQuests().forEach(f => { const q = kq(f.q); out.push({ label: qLabel(q.id), go: { kind: 'quest', id: q.id }, text: [q.name, q.summary, q.notes, q.reward].concat(q.steps.map(s => s.text), q.scenes.map(s => s.n), q.ends.map(e => e.name + ' ' + e.note + ' ' + e.reward), ...q.scenes.map(s => cutLines(s.id).map(l => l.text))).join('\n') }); });
  P.clues.forEach(k => out.push({ label: 'secret “' + (k.text || 'a secret') + '”', go: { kind: 'clue', id: k.id }, text: [k.text, k.truth].join('\n') }));
  Object.values(B.events || {}).forEach(ev => out.push({ label: 'event “' + (ev.title || 'untitled') + '”', go: { kind: 'event', id: ev.id }, text: [ev.title, ev.text].join('\n') }));
  return out;
}
const loreNames = l => [l.name].concat(String(l.aka || '').split(',')).map(s => s.trim()).filter(s => s.length > 1);
function loreMentions(l, corpus) {
  const names = loreNames(l); if (!names.length) return [];
  const re = new RegExp('(^|[^A-Za-z0-9])(' + names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![A-Za-z0-9])', 'i');
  return (corpus || loreCorpus()).filter(x => re.test(x.text));
}
function renderLore() {
  const P = kp(), corpus = loreCorpus(), qq = KL.q.trim().toLowerCase();
  const rows = P.lore.filter(l => !qq || (l.name + ' ' + l.aka + ' ' + l.canon).toLowerCase().includes(qq)).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  let h = '<div class="sthd"><h3>THE LORE</h3><span class="stmuted">' + P.lore.length + ' · the world’s things, ideas, groups, events and words</span><span class="sp"></span><input class="stinp" id="klQ" placeholder="Search" style="width:180px" value="' + esc(KL.q) + '"><button class="stbtn g sm" data-act="addLore">+ Entry</button></div>';
  h += '<div class="sttbl"><table class="kfacts klore"><tr><th>Name</th><th>Kind</th><th>Also called</th><th>Canon</th><th>Mentioned</th><th>Open</th></tr>';
  rows.forEach(l => { const m = loreMentions(l, corpus).length;
    h += '<tr data-klsel="' + esc(l.id) + '"' + (KL.sel === l.id ? ' class="on"' : '') + '><td><b>' + esc(l.name || 'Unnamed') + '</b></td><td>' + esc((LORE_K.find(k => k[0] === l.kind) || [])[1] || '') + '</td><td>' + esc(l.aka) + '</td><td>' + (l.canon ? esc(l.canon.slice(0, 70)) + (l.canon.length > 70 ? '…' : '') : '<span class="stwarn">not written</span>') + '</td><td>' + (m || '<span class="stmuted">0</span>') + '</td><td>' + (l.open ? '<span class="stwarn">yes</span>' : '') + '</td></tr>'; });
  if (!rows.length) h += '<tr><td colspan="6" class="stmuted">' + (P.lore.length ? 'Nothing matches.' : 'No entries yet. A glossary keeps the world’s names straight: the DOOR Gun, the Chronocult, Entropy… Add one with + Entry.') + '</td></tr>';
  h += '</table></div>';
  const mm = $('klMain'), ms = mm.scrollTop; mm.innerHTML = h; mm.scrollTop = ms;
  const l = P.lore.find(x => x.id === KL.sel); let r = '';
  if (l) { const m = loreMentions(l, corpus);
    r += '<h3>THE ENTRY</h3>' + fld('Name', '<input class="stinp" data-klf="name" value="' + esc(l.name) + '" placeholder="The DOOR Gun">') + fld('Kind', seg('klkind', LORE_K, l.kind));
    r += fld('Also called <span class="stmuted">(commas)</span>', '<input class="stinp" data-klf="aka" value="' + esc(l.aka) + '">');
    r += fld('Canon <span class="stmuted">(what is true and settled)</span>', '<textarea class="stinp" rows="6" data-klf="canon">' + esc(l.canon) + '</textarea>');
    r += fld('Still open <span class="stmuted">(questions not decided yet)</span>', '<textarea class="stinp" rows="3" data-klf="open">' + esc(l.open) + '</textarea>');
    r += fld('Part of a secret', '<select class="stinp" data-klf="clue">' + opts(P.clues.map(k => [k.id, k.text || 'a secret']), l.clue, 'No') + '</select>' + (l.clue ? '<div class="kuse" data-kmgo="' + esc(l.clue) + '">▸ open it in the ledger</div>' : ''));
    r += fld('Mentioned in <span class="stmuted">(found by its names)</span>', m.length ? m.map(x => '<div class="kuse" data-kgoto="' + esc(x.go.kind) + '" data-id="' + esc(x.go.id) + '">▸ ' + esc(x.label) + '</div>').join('') : '<div class="stmuted">Nowhere yet.</div>');
    r += '<div class="strow" style="margin-top:14px"><span class="sp"></span><button class="stbtn r" data-act="delLore">Delete entry</button></div>';
  } else r = '<h3>THE ENTRY</h3><div class="stmuted">Pick an entry to see and edit it.</div>';
  const el = $('klSide'), sc = el.scrollTop; el.innerHTML = r; el.scrollTop = sc;
}

/* ── SIDE QUEST PITCHES (step D): ideas before they are quests (`P.pitches`): the idea, where, which faction, level, mood.
   "Make it a quest" puts it in a chapter as a side quest (the idea becomes its summary) and the pitch keeps a link to it. ── */
const KPI = { show: 'open' };
function renderPitches() {
  const P = kp(), facs = [...new Set(Object.values(B.nodes).filter(n => isGrp(n) && gkOf(n) === 'faction').map(n => n.name))].sort();
  const rows = P.pitches.filter(x => KPI.show === 'all' || (KPI.show === 'open') === !(x.q && findQ(x.q)));
  let h = '<div class="sthd"><h3>SIDE QUEST PITCHES</h3><span class="stmuted">' + P.pitches.length + ' ideas · ' + P.pitches.filter(x => x.q && findQ(x.q)).length + ' made into quests</span><span class="sp"></span>' + seg('kpishow', [['open', 'Ideas'], ['made', 'Made'], ['all', 'All']], KPI.show) + '<button class="stbtn g sm" data-act="addPitch">+ Pitch</button></div>';
  h += '<div class="kpitches">' + rows.map(x => { const made = x.q && findQ(x.q);
    return '<div class="kpitch' + (made ? ' made' : '') + '" data-kpi="' + esc(x.id) + '"><textarea class="stinp" rows="3" data-kpif="text" placeholder="The idea in a sentence or two">' + esc(x.text) + '</textarea>'
      + '<div class="strow kmini"><select class="stinp sm" data-kpif="where">' + opts(PLACES.map(p => [p.ref, p.n]), x.where, 'Where?') + '</select><select class="stinp sm" data-kpif="fac">' + opts(facs.map(n => [n, n]), x.fac, 'Faction?') + '</select></div>'
      + '<div class="strow kmini"><span class="stmuted">Level</span><input class="stinp sm" type="number" min="0" style="width:64px" data-kpif="lvl" value="' + (x.lvl || '') + '"><input class="stinp sm" data-kpif="mood" placeholder="Mood: funny, dark, weird…" value="' + esc(x.mood) + '"></div>'
      + '<div class="strow kmini">' + (made ? '<span class="kok">Quest ' + esc(qNo(x.q)) + '</span><button class="stbtn sm" data-kgo="' + esc(x.q) + '">Open it</button>' : '<select class="stinp sm" data-kpimake="' + esc(x.id) + '">' + opts(P.chapters.map((c, i) => [c.id, 'Make it a side quest in Ch ' + (i + 1) + (c.lv ? ' (level ' + c.lv + ')' : '')]), '', 'Make it a quest in…') + '</select>') + '<button class="stbtn r sm" data-kpidel="' + esc(x.id) + '">×</button></div></div>'; }).join('') + '</div>';
  if (!rows.length) h += '<div class="stmuted" style="margin-top:8px">' + (P.pitches.length ? 'Nothing here.' : 'No pitches yet. Jot side quest ideas here before they have a chapter.') + '</div>';
  const el = $('st_pitch'), sc = el.scrollTop; el.innerHTML = h; el.scrollTop = sc;
}

/* checks from step D */
function kitChecksMoreC(out, add) {
  const P = kp(), corpus = loreCorpus();
  P.lore.forEach(l => { const m = loreMentions(l, corpus).length;
    if (!l.canon && m) add('q', 'Lore: “' + (l.name || 'unnamed') + '” is mentioned ' + m + ' time' + (m > 1 ? 's' : '') + ' but has no canon written.', { kind: 'lore', id: l.id });
    if (l.open) add('q', 'Lore: “' + (l.name || 'unnamed') + '” still has open questions.', { kind: 'lore', id: l.id }); });
  if (flatQuests().length && flatQuests().length <= 400) { const R = pathReport();
    flatQuests().forEach(f => { if (!R.opened[f.q.id]) add('p', 'No path through the story opens ' + f.no + ' “' + (f.q.name || 'Untitled') + '” (' + R.n + ' random paths tried).', { kind: 'quest', id: f.q.id });
      else if (f.q.kind !== 'side' && R.locked[f.q.id]) add('p', 'Main quest ' + f.no + ' “' + (f.q.name || 'Untitled') + '” is locked on ' + R.locked[f.q.id] + ' of ' + R.n + ' random paths: a dead end.', { kind: 'quest', id: f.q.id }); }); }
  kitChecksMoreE(out, add);
}
function kitClickD(e) {
  const t = e.target, b = t.closest('button, [data-klsel]'), P = kp(); if (!b) return false;
  if (b.dataset.klsel) { KL.sel = b.dataset.klsel; renderLore(); return true; }
  if (b.dataset.kpidel) { const x = P.pitches.find(p => p.id === b.dataset.kpidel); if (x) confirmBox('Delete this pitch?', 'Delete pitch', () => { P.pitches = P.pitches.filter(p => p !== x); storySave(); }); return true; }
  switch (b.dataset.act) {
    case 'kplReset': KPL.picks = {}; renderPlay(); return true;
    case 'kplRand': KPL.rand = randomPaths(400, Date.now() & 0xffff); renderPlay(); return true;
    case 'addLore': { const l = { id: uid('l'), name: '', kind: 'object', aka: '', canon: '', open: '', clue: '' }; P.lore.push(l); KL.sel = l.id; storySave(); setTimeout(() => { const i = $('klSide').querySelector('[data-klf="name"]'); if (i) i.focus(); }, 0); return true; }
    case 'delLore': { const l = P.lore.find(x => x.id === KL.sel); if (l) confirmBox('Delete the lore entry “' + (l.name || 'unnamed') + '”?', 'Delete entry', () => { P.lore = P.lore.filter(x => x !== l); KL.sel = null; storySave(); }); return true; }
    case 'addPitch': { P.pitches.unshift({ id: uid('p'), text: '', where: '', fac: '', lvl: 0, mood: '', q: '' }); KPI.show = 'open'; storySave(); setTimeout(() => { const i = $('st_pitch').querySelector('[data-kpif="text"]'); if (i) i.focus(); }, 0); return true; }
  }
  return false;
}
function kitSegMoreD(f, v) {
  if (f === 'klkind') { const l = kp().lore.find(x => x.id === KL.sel); if (l) { l.kind = v; storySave(); } return true; }
  if (f === 'kpishow') { KPI.show = v; renderPitches(); return true; }
  return false;
}
function kitChangeMoreD(e) {
  const t = e.target, P = kp();
  if (t.id === 'kplUpto') { KPL.upto = +t.value; renderPlay(); return true; }
  if (t.dataset.kplpick) { KPL.picks[t.dataset.kplpick] = t.value; renderPlay(); return true; }
  if (t.dataset.klf === 'clue') { const l = P.lore.find(x => x.id === KL.sel); if (l) { l.clue = t.value; storySave(); } return true; }
  if (t.dataset.kpimake && t.value) { const x = P.pitches.find(p => p.id === t.dataset.kpimake), c = findC(t.value); if (!x || !c) return true;
    const q = { id: uid('q'), name: (x.text.split(/[.!?\n]/)[0] || 'A side quest').slice(0, 60), kind: 'side', where: x.where || '', at: null, ug: false, summary: x.text + (x.fac ? '\nFaction: ' + x.fac : '') + (x.mood ? '\nMood: ' + x.mood : ''), game: '', steps: [], cast: [], scenes: [], reward: '', notes: '', open: [], close: [], ends: [], lvl: x.lvl || 0, giver: '', giverAt: '', status: 'idea' };
    c.quests.push(q); x.q = q.id; storySave(); return true; }
  if (t.closest && t.closest('[data-kpi]') && t.dataset.kpif && t.tagName === 'SELECT') { const x = P.pitches.find(p => p.id === t.closest('[data-kpi]').dataset.kpi); if (x) { x[t.dataset.kpif] = t.value; storySave(true); } return true; }
  if (kitChangeMoreE(e)) return true;
  return false;
}
function kitInputMoreC(e) {
  const t = e.target, P = kp();
  if (t.id === 'klQ') { KL.q = t.value; const pos = t.selectionStart; renderLore(); const n = $('klQ'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return true; }
  if (t.dataset.klf && t.dataset.klf !== 'clue') { const l = P.lore.find(x => x.id === KL.sel); if (l) { l[t.dataset.klf] = t.value; storySave(true); const row = $('klMain').querySelector('tr.on'); if (row && t.dataset.klf === 'name') row.cells[0].innerHTML = '<b>' + esc(l.name || 'Unnamed') + '</b>'; if (row && t.dataset.klf === 'aka') row.cells[2].textContent = l.aka; } return true; }
  if (t.dataset.kpif && t.tagName !== 'SELECT') { const x = P.pitches.find(p => p.id === t.closest('[data-kpi]').dataset.kpi); if (x) { x[t.dataset.kpif] = t.dataset.kpif === 'lvl' ? Math.max(0, Math.round(+t.value || 0)) : t.value; storySave(true); } return true; }
  return false;
}

/* ── THE CUTSCENE LINKS (2026-11-25): the in-game cutscene editor stays its own tool; the planner links to it by scene. build.js
   exports every game cutscene (`SD.cuts`: id, title, its spoken lines). A quest's scene row picks the game scene it is (`id`),
   when it plays (`when`, conditions) and the facts it changes (`sets`). mondo's edits from the cutscene editor (localStorage
   `ew_scene_editor_v1`, same site) are read on top: changed, cut and added lines. The checks read the lines: a dead character who
   still speaks, a tell-tale word said before a secret's first hint, a game scene no quest uses, a link to a scene that is gone. ── */
const CUTS = Object.fromEntries((SD.cuts || []).map(c => [c.id, c]));
function sceneEdits() { try { const o = JSON.parse(localStorage.getItem('ew_scene_editor_v1') || 'null'); return o && o.scenes && typeof o.scenes === 'object' ? o.scenes : {}; } catch (e) { return {}; } }
function cutLines(id, E) {
  const c = CUTS[id]; if (!c) return [];
  const ed = (E || sceneEdits())[id] || {}, L = ed.lines || {}, A = ed.adds || {}, out = [];
  c.lines.forEach(l => { const e = L[l.i]; if (e && e.was === l.text) { if (!e.cut) out.push({ who: l.who, text: e.text, ed: true }); } else out.push({ who: l.who, text: l.text }); const a = A[l.i]; if (a && Array.isArray(a.list)) a.list.forEach(x => out.push({ who: x.who || l.who, text: x.text || '', ed: true })); });
  return out;
}
const cutEdited = (id, E) => { const ed = (E || sceneEdits())[id]; return ed ? Object.keys(ed.lines || {}).length + Object.keys(ed.adds || {}).length : 0; };
/* the old rows: a scene named like a game scene is that scene */
function kitSceneAuto(q) { q.scenes.forEach(s => { if (!s.id && s.n) { const c = (SD.cuts || []).find(x => (x.title || '').toLowerCase() === s.n.toLowerCase()); if (c) s.id = c.id; } }); }
function sceneKit(q, i) {
  if (!i) kitSceneAuto(q);
  const s = q.scenes[i], c = s.id && CUTS[s.id], E = sceneEdits(), n = c ? cutLines(s.id, E).length : 0, ed = c ? cutEdited(s.id, E) : 0;
  return '<div class="kscene"><div class="strow"><select class="stinp sm" data-ksc="' + i + '">' + opts((SD.cuts || []).map(x => [x.id, x.title + ' (' + x.lines.length + ' lines)']), s.id, 'Not in the game yet') + '</select>'
    + (s.id && !c ? '<span class="stmiss">gone from the game</span>' : c ? '<span class="kok">in the game · ' + (n ? n + ' lines' : 'no spoken lines') + (ed ? ' · ' + ed + ' edited in the cutscene editor' : '') + '</span>' : '') + '</div>'
    + (c && n ? '<details class="klines"><summary>Read its lines</summary>' + cutLines(s.id, E).map(l => '<div' + (l.ed ? ' class="ed"' : '') + '><b>' + esc(l.who) + '</b> ' + esc(l.text) + '</div>').join('') + '</details>' : '')
    + s.when.map((cd, j) => condRow('scene:' + i, j, cd)).join('') + s.sets.map((x, j) => setRow('scene:' + i, j, x)).join('')
    + '<div class="strow kmini"><button class="stadd" data-cadd="scene:' + i + '">+ Plays when</button><button class="stadd" data-sadd="scene:' + i + '">+ Changes a fact</button></div></div>';
}
const whoIs = (who, id) => { const a = String(who || '').toLowerCase().replace(/[^a-z ]/g, '').trim(), b = entName(id).toLowerCase().replace(/[^a-z ]/g, '').trim(); return !!a && !!b && (a === b || a.split(' ').pop() === b.split(' ').pop() && b.split(' ').pop().length > 2); };
function kitChecksMoreE(out, add) {
  const P = kp(), FQ = flatQuests(), E = sceneEdits(), used = new Set();
  FQ.forEach(f => { const q = kq(f.q); kitSceneAuto(q); q.scenes.forEach(s => { if (!s.id) return; used.add(s.id); if (!CUTS[s.id]) add('p', f.no + ' “' + (q.name || 'Untitled') + '”: the scene “' + (s.n || s.id) + '” links to a game cutscene that is gone.', { kind: 'quest', id: q.id }); }); });
  /* a dead character still speaks (on the first-endings path) */
  FQ.forEach(f => { const q = f.q, lines = q.fb ? [] : [].concat(...q.scenes.filter(s => CUTS[s.id]).map(s => cutLines(s.id, E))); if (!lines.length) return;
    const st = simRun(f.ci, null); st.dead.forEach(id => { const l = lines.find(x => whoIs(x.who, id)); if (l) add('p', entName(id) + ' is dead by Ch ' + (f.ci + 1) + ' (an earlier ending kills them) but speaks in ' + f.no + ' “' + (q.name || 'Untitled') + '”: “' + l.text.slice(0, 60) + '”', { kind: 'quest', id: q.id }); }); });
  /* tell-tale words in the spoken lines before a secret's first hint */
  P.clues.forEach(k => { const words = (k.words || '').split(',').map(w => w.trim().toLowerCase()).filter(w => w.length > 2), first = firstCh(k); if (!words.length || !first) return;
    FQ.filter(f => f.ci < first - 1).forEach(f => f.q.scenes.filter(s => CUTS[s.id]).forEach(s => { const t = cutLines(s.id, E).map(l => l.text).join(' ').toLowerCase(), hit = words.find(w => t.includes(w)); if (hit) add('p', 'The scene “' + (CUTS[s.id].title) + '” in ' + f.no + ' says “' + hit + '”, a tell-tale word of “' + (k.text || 'a secret') + '”, before its first hint in Ch ' + first + '.', { kind: 'clue', id: k.id }); })); });
  const loose = (SD.cuts || []).filter(c => !used.has(c.id));
  if (loose.length) add('q', loose.length + ' game cutscene' + (loose.length > 1 ? 's are' : ' is') + ' in no quest of the plan: ' + loose.map(c => c.title).join(', ') + '.', null);
}
function kitChangeMoreE(e) {
  const t = e.target; if (t.dataset.ksc == null) return false;
  const f = curQ(); if (!f) return false; const s = kq(f.q).scenes[+t.dataset.ksc]; if (!s) return true;
  s.id = t.value; if (s.id && !s.n && CUTS[s.id]) s.n = CUTS[s.id].title; storySave(); return true;
}

/* ── EXPORT FOR A READER (2026-11-25, mondo: "an export button where it can export the story for a different ai to analyze the story
   from a writing/literature perspective"): the whole story as one plain Markdown text, nothing coded (no ids): a short note for the
   reader at the top, the spine answers, every chapter and quest in play order (gates and endings as sentences, the game scenes'
   spoken lines), the character sheets, the secrets, the world's facts, the lore, the timeline, the ties on the board, the pitches
   and the checks' open problems. The words are mondo's; this only lays them out. ── */
function readerExport() {
  const P = kp(), FQ = flatQuests(), E = sceneEdits(), L = [], o = s => L.push(s), t = s => String(s || '').trim();
  const para = (lab, v) => { v = t(v); if (v) o('**' + lab + ':** ' + v.replace(/\n+/g, ' ') + '\n'); };
  o('# ' + 'Entropy Wars: the story as planned');
  o('_Exported ' + new Date().toISOString().slice(0, 10) + ' from the story planner, board “' + B.name + '”._\n');
  o('## For the reader');
  o('This is the working story plan of Entropy Wars, a tactics RPG in the style of a PS1-era JRPG with online player-versus-player and a story mode. The world is a satirical parody of the real world. Everything below is the writer’s own plan, still in progress: some chapters are only outlines, some quests have no endings yet, and the open problems the planning tool found are listed at the end.\n');
  o('Please read it as a story editor would, from a writing and literature point of view: the structure and pacing of the chapters, each main character’s arc and motivation, the themes, the tone and humour, the mysteries (what is hinted, when, and whether each reveal is earned), the side quests, and anything that contradicts itself or does not yet make emotional or logical sense. Point out what works, what is missing, and ask the questions a writer would need to answer.\n');
  /* the spine */
  const ans = Object.entries(P.ans || {}).filter(([k, v]) => t(v) && SPINE_BY[k]);
  if (ans.length) { o('## The big questions, answered'); ans.forEach(([k, v]) => o('- **' + SPINE_BY[k][1] + '** ' + t(v))); o(''); }
  /* the chapters */
  o('## The story, chapter by chapter');
  P.chapters.forEach((c, ci) => {
    o('### Chapter ' + (ci + 1) + (c.name ? ': ' + c.name : ''));
    const meta = [c.band ? 'band ' + c.band : '', c.step ? 'story step ' + STEPS9[c.step - 1] : '', c.goal ? 'goal: ' + ((GOALS.find(g => g[0] === c.goal) || [])[1] || c.goal) : '', c.zone ? 'set in ' + placeName(c.zone) : '', c.lv ? 'party level about ' + c.lv : ''].filter(Boolean);
    if (meta.length) o('_' + meta.join(' · ') + '_\n');
    para('What DOOR trusts you with', c.trust); para('The lie', c.lie);
    if (c.boss || c.bossText) para('Boss', [c.boss ? entName(c.boss) : '', c.bossText].filter(Boolean).join(', '));
    if (c.enemies.length) para('New enemies', c.enemies.map(entName).join(', '));
    para('Reward', c.reward); para('Notes', c.notes);
    FQ.filter(f => f.ci === ci).forEach(f => { const q = kq(f.q);
      o('#### ' + f.no + ' ' + (q.name || 'Untitled') + ' (' + (q.kind === 'side' ? 'side quest' : 'main quest') + ')');
      const m = [q.where ? 'at ' + placeName(q.where) : '', q.giver ? 'given by ' + entName(q.giver) + (q.giverAt ? ' (' + q.giverAt + ')' : '') : '', q.status ? 'status: ' + ((QSTAT.find(x => x[0] === q.status) || [])[1] || q.status) : ''].filter(Boolean);
      if (m.length) o('_' + m.join(' · ') + '_\n');
      para('Summary', q.summary);
      if (q.cast.length) para('Characters', q.cast.map(entName).join(', '));
      if (q.open.length || q.lvl) para('Opens when', q.open.map(condText).concat(q.lvl ? ['party level ' + q.lvl + ' or more'] : []).join('; '));
      if (q.close.length) para('Closes for good when', q.close.map(condText).join('; '));
      if (q.steps.length) { o('**Steps:**'); q.steps.forEach((s, i) => o((i + 1) + '. ' + t(s.text))); o(''); }
      q.scenes.forEach(s => { const c2 = s.id && CUTS[s.id], lines = c2 ? cutLines(s.id, E) : [];
        o('**Scene: ' + t(s.n || (c2 && c2.title) || 'a scene') + '** (' + (s.how === 'played' ? 'played through' : 'cutscene') + (s.when.length ? '; plays when ' + s.when.map(condText).join(', ') : '') + (s.sets.length ? '; afterwards ' + s.sets.map(setText).join(', ') : '') + ')' + (lines.length ? '' : '\n'));
        if (lines.length) { o(''); lines.forEach(l => o('> **' + t(l.who) + ':** ' + t(l.text) + '  ')); o(''); } });
      if (q.ends.length) { o('**How it can end:**'); q.ends.forEach((e, i) => o('- ' + String.fromCharCode(65 + i) + '. ' + (t(e.name) || 'an ending') + (e.tone ? ' (' + ((TONES.find(x => x[0] === e.tone) || [])[1] || '').toLowerCase() + ')' : '') + [e.sets.length ? ' ' + e.sets.map(setText).join(', ') + '.' : '', e.kills.length ? ' Dies: ' + e.kills.map(entName).join(', ') + '.' : '', e.joins.length ? ' Joins you: ' + e.joins.map(entName).join(', ') + '.' : '', e.opens.length ? ' Opens: ' + e.opens.map(placeName).join(', ') + '.' : '', t(e.reward) ? ' Reward: ' + t(e.reward) + '.' : '', t(e.note) ? ' ' + t(e.note) : ''].join(''))); o(''); }
      para('Reward', q.reward); para('Notes', q.notes);
    });
  });
  /* the characters */
  const ids = storyCastIds().filter(id => !scDeleted(id)).concat(Object.keys(castDoc().sheets).filter(id => castDoc().sheets[id].t > 0 && !scDeleted(id))).filter((v, i, a) => a.indexOf(v) === i);
  if (ids.length) { o('## The characters');
    ids.forEach(id => { const s = scSheet(id) || { f: {}, extra: [], fam: [], sec: [], arc: {}, voice: [] }, f = s.f || {};
      const at = L.length;
      o('### ' + scName(id) + (scName(id) !== scGame(id) ? ' (' + scGame(id) + ')' : ''));
      para('In one line', f.pitch);
      SC_SECS.forEach(sec => (sec.f || []).forEach(([k, lab]) => para(lab, f[k])));
      (s.extra || []).forEach(x => para(x.label || 'Note', x.text));
      para('Backstory', scBack(id));
      const fam = scFamTies(id).map(l => sentence(l, scNameOnBoard, true)).concat((s.fam || []).map(r => (r.rel || 'Family') + ': ' + (r.who ? scName(r.who) : r.name) + (r.note ? ' (' + r.note + ')' : '')));
      if (fam.length) para('Family', fam.join('; '));
      (s.sec || []).forEach(x => para('Secret', t(x.text) + [x.who ? ' Who knows: ' + x.who + '.' : '', x.plant ? ' First hinted: ' + x.plant + '.' : '', x.reveal ? ' Revealed: ' + x.reveal + '.' : ''].join('')));
      const arc = [['_start', 'At the start']].concat(scChapters(id).map(x => [x.c.id, 'Chapter ' + (x.i + 1)]), [['_end', 'At the end']]).map(([k, n]) => { const a = (s.arc || {})[k]; return a && (a.s || a.c) ? n + ': ' + [t(a.s), t(a.c) ? 'changes: ' + t(a.c) : ''].filter(Boolean).join('; ') : ''; }).filter(Boolean);
      if (arc.length) { o('**Arc:**'); arc.forEach(x => o('- ' + x)); o(''); }
      if ((s.voice || []).length) { o('**Voice:**'); s.voice.forEach(v => o('- ' + (v.mood ? '(' + v.mood + ') ' : '') + '“' + t(v.line) + '”')); o(''); }
      const ties = scTies(id).filter(l => l.type !== 'family' && l.type !== 'created').map(l => sentence(l, scNameOnBoard, true));
      if (ties.length) para('Ties', ties.join('; '));
      const ch = scChapters(id); if (L.length === at + 1) { L.pop(); return; } if (ch.length) para('Appears in', ch.map(x => 'Chapter ' + (x.i + 1)).join(', '));
    }); }
  /* the secrets */
  if (P.clues.length) { o('## The mysteries and secrets');
    P.clues.forEach(k => { o('### ' + (t(k.text) || 'A secret') + (k.kind === 'herring' ? ' (a red herring)' : ''));
      para('The whole truth', k.truth);
      const lad = ladder(k); if (lad.length) { o('**How the player learns it:**'); lad.forEach(s => o('- Chapter ' + (chNo(s.ch) || '?') + ', ' + ((STEP_HOW.find(x => x[0] === s.how) || [])[1] || s.how).toLowerCase() + (s.where ? ': ' + t(s.where) : '') + (s.q && findQ(s.q) ? ' (in “' + questName(s.q) + '”)' : ''))); o(''); }
      if (k.about.length) para('About', k.about.map(entName).join(', '));
      if (k.knows.length) para('Who knows', k.knows.map(x => entName(x.e) + (x.ch ? ' from chapter ' + chNo(x.ch) : ' from before the game')).join('; '));
    }); }
  /* the facts */
  if (P.facts.length) { o('## What can be true in the world'); P.facts.forEach(f => o('- ' + t(f.text) + (f.fac ? ' (the ' + f.fac + ' standing with you)' : '') + (f.kind === 'pick' && f.opts.length ? ' (one of: ' + f.opts.join(', ') + ')' : '') + (t(f.note) ? ': ' + t(f.note) : ''))); o(''); }
  /* the lore */
  if (P.lore.length) { o('## The lore'); P.lore.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '')).forEach(l => { o('### ' + (t(l.name) || 'Unnamed') + (l.aka ? ' (also: ' + t(l.aka) + ')' : '')); para('Canon', l.canon); para('Still open', l.open); }); }
  /* the timeline */
  const evs = evList(); if (evs.length) { o('## The timeline'); evs.forEach(ev => o('- ' + (ev.when ? '**' + t(ev.when) + '**: ' : '') + (t(ev.title) || 'Untitled') + (ev.ch && chNo(ev.ch) ? ' (story chapter ' + chNo(ev.ch) + ')' : '') + (t(ev.text) ? '. ' + t(ev.text).replace(/\n+/g, ' ') : '') + (evRefs(ev).length ? ' [' + evRefs(ev).map(nm).join(', ') + ']' : ''))); o(''); }
  /* the board: groups, ties, notes */
  const groups = Object.values(B.nodes).filter(isGrp);
  if (groups.length) { o('## The factions and places on the board'); groups.forEach(g => { const m = membersOf(g.id).map(nm); o('- **' + t(g.name) + '** (' + gkOf(g) + ')' + (m.length ? ': ' + m.join(', ') : '') + (t(g.note) ? '. ' + t(g.note).replace(/\n+/g, ' ') : '')); }); o(''); }
  const ties = Object.values(B.links).filter(l => l.type !== 'member' && B.nodes[l.a] && B.nodes[l.b]);
  if (ties.length) { o('## Who is tied to whom'); ties.forEach(l => o('- ' + sentence(l, scNameOnBoard, true) + (l.from || l.until ? ' (' + [l.from ? 'from chapter ' + chNo(l.from) : '', l.until ? 'until chapter ' + chNo(l.until) : ''].filter(Boolean).join(', ') + ')' : ''))); o(''); }
  const notes = Object.values(B.nodes).filter(n => !isGrp(n) && t(n.note) && !ids.includes(n.id));
  if (notes.length) { o('## Notes on everyone else'); notes.forEach(n => o('- **' + nm(n.id) + ':** ' + t(n.note).replace(/\n+/g, ' '))); o(''); }
  /* the pitches */
  const pit = P.pitches.filter(x => t(x.text) && !(x.q && findQ(x.q)));
  if (pit.length) { o('## Side quest ideas not yet placed'); pit.forEach(x => o('- ' + t(x.text) + [x.where ? ' At ' + placeName(x.where) + '.' : '', x.fac ? ' Faction: ' + x.fac + '.' : '', x.mood ? ' Mood: ' + x.mood + '.' : ''].join(''))); o(''); }
  /* the checks */
  const ck = storyChecks(); if (ck.length) { o('## Open problems the planning tool found'); ck.forEach(x => o('- ' + (x.lvl === 'p' ? 'Problem: ' : 'Question: ') + x.text)); o(''); }
  return L.join('\n').replace(/\n{3,}/g, '\n\n');
}
function readerExportBox() {
  const txt = readerExport(), name = 'Entropy_Wars_Story_for_a_reader_' + new Date().toISOString().slice(0, 10) + '.md';
  modal('<h2>Export the story for a reader</h2><p class="muted">The whole story as plain text for another AI (or a person) to read and critique as writing. ' + Math.round(txt.length / 1000) + ' KB, about ' + Math.round(txt.split(/\s+/).length / 100) / 10 + 'k words.</p><textarea class="inp code" readonly>' + esc(txt) + '</textarea><div class="acts"><button class="btn" data-x="copy">Copy</button><button class="btn" data-x="save">Save file</button><button class="btn pri" data-x="cancel">Done</button></div>',
    d => d.addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'copy') copyText(d.querySelector('textarea')); else if (x === 'save') saveFile(name, txt); else if (x === 'cancel') closeModal(); }));
}

Object.assign(KIT_RENDER, { facts: renderFacts, checks: renderChecks, myst: renderMyst, world: renderWorld, flow: renderFlow, play: renderPlay, lore: renderLore, pitch: renderPitches });
bindKit();

/* ═════════ THE FLOW BOARDS (2026-11-28) ═════════
   mondo: "a new board ... make ties for sequential order, like i am making groups and making them the things that happen in the story
   and putting the characters in the group, and i want it to look like the chain of command like a flow chart, and to be able to place
   down factions that i've already made on the main board ... make a tab to switch between units, places, and factions".
   A board with `flow: 1` draws its EVENT groups (gk 'event') as boxes holding what is in them (units, places, factions as chips, and
   events inside events as smaller boxes), laid out by the THEN ties (type 'next', event to event) like an org chart: a box's next ones
   sit under it (or beside it at the top level, `flowDir: 'across'`), joined by elbow lines. Nothing is placed by hand: the order of
   boxes in one row follows where they were dropped. Membership is the usual member tie (anything -> event). */
const FC = { pad: 12, head: 34, note: 20, cw: 84, ch: 90, gx: 40, gy: 62, ph: 28, pg: 6, minW: 210 };
const isEv = n => isGrp(n) && n.gk === 'event';
const flowOn = () => !!(B && B.flow) && !VIEW;
let FLW = null;
const pillW = s => clamp(Math.round(String(s).length * 7.2 + 30), 64, 186);
/* THE OLD AUTO LAYOUT, kept for TIDY and for the one-time move to free boxes: every box laid in rows by the THEN ties.
   `dirAll` lays the boxes inside boxes the same way (Tidy across); a tie between boxes in different boxes counts for the boxes
   that hold them (12-01), so a chain that runs from one chapter into the next orders the chapters too. */
function flowAuto(dirAll) {
  const N = B.nodes, L = Object.values(B.links), par = {}, kids = {}, items = {}, inside = new Set();
  L.forEach(l => { if (l.type !== 'member') return; const a = N[l.a], b = N[l.b]; if (!a || !isEv(b) || a.kind === 'note') return;
    if (isEv(a)) { if (!par[l.a]) par[l.a] = l.b; } else { if (!(items[l.b] = items[l.b] || []).some(q => q.a === l.a)) items[l.b].push(l); inside.add(l.a); } });
  Object.keys(par).forEach(id => { const seen = new Set([id]); let p = par[id]; while (p) { if (seen.has(p)) { delete par[id]; break; } seen.add(p); p = par[p]; } });
  const evs = Object.values(N).filter(isEv); evs.forEach(e => { inside.add(e.id); const p = par[e.id]; if (p) (kids[p] = kids[p] || []).push(e.id); });
  const nx = L.filter(l => l.type === 'next' && isEv(N[l.a]) && isEv(N[l.b])), M = {}, dirTop = dirAll || (B.flowDir === 'across' ? 'across' : 'down');
  /* LANES (12-01): chains that do not touch each other are laid out on their own, side by side (Down) or one under the other
     (Across), so a short chain beside a long one starts at the top, not under the longest box of the board */
  function setLayout(ids, dir) {
    const S0 = new Set(ids), up = id => { let k = id, s = 0; while (k && !S0.has(k) && s++ < 40) k = par[k]; return S0.has(k) ? k : null; }, root = {};
    const find = k => { while (root[k] !== k) { root[k] = root[root[k]]; k = root[k]; } return k; }; ids.forEach(id => { root[id] = id; });
    nx.forEach(l => { const at = actorTarget(l), a0 = up(at[0]), b0 = up(at[1]); if (a0 && b0 && a0 !== b0) root[find(a0)] = find(b0); });
    const comp = {}; ids.forEach(id => { (comp[find(id)] = comp[find(id)] || []).push(id); });
    const C = Object.values(comp); if (C.length < 2) return layOne(ids, dir);
    const hint = g => g.reduce((t, id) => t + (dir === 'across' ? N[id].y : N[id].x), 0) / g.length;
    C.sort((p, q) => hint(p) - hint(q));
    const pos = {}; let W = 0, H = 0, off = 0, gap = FC.gy * 1.2;
    C.forEach(g => { const T0 = layOne(g, dir); Object.entries(T0.pos).forEach(([k, q]) => { pos[k] = dir === 'across' ? { x: q.x, y: q.y + off } : { x: q.x + off, y: q.y }; });
      if (dir === 'across') { off += T0.h + gap; W = Math.max(W, T0.w); } else { off += T0.w + gap; H = Math.max(H, T0.h); } });
    if (dir === 'across') H = off - gap; else W = off - gap;
    return { pos, w: W, h: H };
  }
  function layOne(ids, dir) {
    ids.forEach(measure);
    const S0 = new Set(ids), pre = {}, lay = {}; ids.forEach(id => { pre[id] = []; lay[id] = 0; });
    const up = id => { let k = id, s = 0; while (k && !S0.has(k) && s++ < 40) k = par[k]; return S0.has(k) ? k : null; };
    nx.forEach(l => { const at = actorTarget(l), a0 = up(at[0]), b0 = up(at[1]); if (a0 && b0 && a0 !== b0 && !pre[b0].includes(a0)) pre[b0].push(a0); });
    for (let it = 0; it < ids.length; it++) { let ch = false; ids.forEach(id => pre[id].forEach(p => { if (lay[p] + 1 > lay[id] && lay[p] + 1 < ids.length) { lay[id] = lay[p] + 1; ch = true; } })); if (!ch) break; }
    const hint = id => dir === 'across' ? N[id].y : N[id].x, rows = [], idx = {};
    ids.forEach(id => { (rows[lay[id]] = rows[lay[id]] || []).push(id); });
    const R = rows.filter(Boolean);
    R.forEach(row => { const bary = id => { const q = pre[id].filter(p => idx[p] != null); return q.length ? q.reduce((t, p) => t + idx[p], 0) / q.length : 1e9; };
      row.sort((a, b) => (bary(a) - bary(b)) || (hint(a) - hint(b)) || (a < b ? -1 : 1)); row.forEach((id, i) => { idx[id] = i; }); });
    const pos = {}; let W = 0, H = 0;
    if (dir === 'down') { const rw = R.map(r => r.reduce((t, id) => t + M[id].w, 0) + FC.gx * (r.length - 1)); W = Math.max(0, ...rw); let y = 0;
      R.forEach((r, ri) => { let x = (W - rw[ri]) / 2, rh = 0; r.forEach(id => { pos[id] = { x, y }; x += M[id].w + FC.gx; rh = Math.max(rh, M[id].h); }); y += rh + FC.gy; }); H = Math.max(0, y - FC.gy); }
    else { const gc = FC.gy * 1.3; let x = 0; R.forEach(r => { let y = 0, cw = 0; r.forEach(id => { pos[id] = { x, y }; y += M[id].h + FC.gx; cw = Math.max(cw, M[id].w); H = Math.max(H, y - FC.gx); }); x += cw + gc; }); W = Math.max(0, x - gc); }
    return { pos, w: W, h: H };
  }
  function measure(id) {
    if (M[id]) return M[id]; const n = N[id], its = items[id] || [];
    M[id] = { w: FC.minW, h: FC.head + 40, P: [], U: [] };
    if (n.fold) { const d = deep(id); return (M[id] = { w: Math.max(FC.minW, Math.min(420, Math.round(String(n.name).length * 9 + 60))), h: FC.head + 30, P: [], U: [], fold: d }); }
    const gl = its.filter(l => isGrp(N[l.a])), ul = its.filter(l => !isGrp(N[l.a])), ks = kids[id] || [], sub = ks.length ? setLayout(ks, n.kdir || dirAll || 'down') : null;
    const cols = ul.length ? Math.max(Math.min(ul.length, Math.ceil(Math.sqrt(ul.length * 1.8))), Math.min(ul.length, Math.floor((sub ? sub.w : 0) / FC.cw))) : 0;
    const iw = Math.max(FC.minW - FC.pad * 2, Math.min(420, Math.round(String(n.name).length * 9 + 4)), sub ? sub.w : 0, cols * FC.cw), P = [], U = [];
    const nt = (n.note || '').trim(), cpl = Math.max(20, Math.floor(iw / 5.9)), nl = nt ? Math.min(5, nt.split('\n').reduce((t, q) => t + Math.max(1, Math.ceil(q.length / cpl)), 0)) : 0;
    let y = FC.head + (nl ? nl * 15 + 7 : 0) + FC.pad, px = 0, py = 0;
    gl.forEach(l => { const w = Math.min(pillW(N[l.a].name), iw); if (px && px + w > iw) { px = 0; py += FC.ph + FC.pg; } P.push({ l, x: FC.pad + px, y: y + py, w }); px += w + FC.pg; });
    if (gl.length) y += py + FC.ph + (ul.length ? 10 : 0);
    if (ul.length) { const ux = FC.pad + (iw - cols * FC.cw) / 2; ul.forEach((l, i) => U.push({ l, x: ux + (i % cols) * FC.cw + FC.cw / 2, y: y + Math.floor(i / cols) * FC.ch })); y += Math.ceil(ul.length / cols) * FC.ch; }
    let so = null; if (sub) { if (its.length) y += 14; so = { x: FC.pad + (iw - sub.w) / 2, y }; y += sub.h; }
    if (!its.length && !sub) y += 34;
    return (M[id] = { w: iw + FC.pad * 2, h: y + FC.pad, P, U, sub, so, nl });
  }
  function deep(id) { const u = new Set(), q = [id]; let e = -1; while (q.length) { const k = q.shift(); e++; (items[k] || []).forEach(l => { if (!isGrp(N[l.a])) u.add(l.a); }); (kids[k] || []).forEach(c => q.push(c)); } return { u: u.size, e }; }
  const top = evs.filter(e => !par[e.id]).map(e => e.id), T = setLayout(top, dirTop), R = {}, chips = [];
  function place(id, x, y, depth, anc) { const m = M[id], a2 = anc.concat(id); R[id] = { x, y, w: m.w, h: m.h, depth, anc };
    m.P.forEach(p => chips.push({ g: 1, l: p.l, id: p.l.a, ev: id, x: x + p.x, y: y + p.y, w: p.w, anc: a2 }));
    m.U.forEach(u => chips.push({ g: 0, l: u.l, id: u.l.a, ev: id, x: x + u.x, y: y + u.y, anc: a2 }));
    if (m.sub) Object.entries(m.sub.pos).forEach(([k, q]) => place(k, x + m.so.x + q.x, y + m.so.y + q.y, depth + 1, a2)); }
  Object.entries(T.pos).forEach(([k, q]) => place(k, q.x, q.y, 0, []));
  /* each box's centre goes back on its node: the order in a row follows it, and the rest of the board (fit, centre on, ties) reads it */
  Object.entries(R).forEach(([id, r]) => { N[id].x = Math.round(r.x + r.w / 2); N[id].y = Math.round(r.y + r.h / 2); });
  /* the story's order (a chapter, then what is in it, then the next) and what comes after what (through the THEN ties, a box counting for its boxes inside) */
  const chain = id => { const o = [id]; let p = par[id]; while (p) { o.push(p); p = par[p]; } return o; }, adj = {}, rc = {}, order = [];
  nx.forEach(l => { const at = actorTarget(l); (adj[at[0]] = adj[at[0]] || []).push(at[1]); });
  const reach = a => { if (rc[a]) return rc[a]; const st = new Set(), q = [a]; while (q.length) (adj[q.shift()] || []).forEach(b => { if (!st.has(b)) { st.add(b); q.push(b); } }); return (rc[a] = st); };
  const after = (a, b) => { const cb = chain(b); return chain(a).some(x => cb.some(y => x !== y && reach(x).has(y))); };
  (function walk(ids, dir) { const S0 = new Set(ids), lay = {}; ids.forEach(id => { lay[id] = 0; });
    for (let it = 0; it < ids.length; it++) { let ch = false; nx.forEach(l => { const at = actorTarget(l); if (S0.has(at[0]) && S0.has(at[1]) && lay[at[0]] + 1 > lay[at[1]] && lay[at[0]] + 1 < ids.length) { lay[at[1]] = lay[at[0]] + 1; ch = true; } }); if (!ch) break; }
    ids.slice().sort((a, b) => lay[a] - lay[b] || (dir === 'across' ? N[a].y - N[b].y : N[a].x - N[b].x)).forEach(id => { order.push(id); walk(kids[id] || [], 'down'); }); })(top, dirTop);
  FLW = { board: B.id, R, chips, inside, par, dirTop, items, kids, order, after, M };
  return FLW;
}
/* ═════════ FREE BOXES (2026-12-01) ═════════
   mondo: "if i have an event and then try to connect it to another event inside a group, it will draw its connecting line straight
   down the middle of the box ... I need this thing to work for parallel things happening and causing each other, not just one long
   big sequence ... it will just randomly place a group way down at the bottom ... i cant move them around afterwards bc the lines
   stay in place ... Just make it entirely better".
   A box now stands where he puts it: `fx, fy` = its top-left, inside the box that holds it (from the top-left of that box's inside)
   or on the board for a box in no box. A box grows to hold what is in it. Boxes that would overlap are pushed down, nothing else
   moves by itself. A board made before this keeps the picture it had: the old layout runs once and is written down (`B.free`).
   Tidy (Down / Across on the bar) lays the whole board out again in lanes: parallel chains side by side. THEN lines run from the
   exact box to the exact box, at any depth, from the side that faces the other box, and follow a box while it is dragged. */
const FREE_KEYS = ['fx', 'fy'];
function flowFreeze(dirAll, only) {
  /* the picture as it is drawn (folded boxes shut), and once more with every box open for what is inside the folded ones */
  const N = B.nodes, folds = Object.values(N).filter(n => isEv(n) && n.fold), put = (A, id) => { if (only && !only.has(id)) return; const r = A.R[id], n = N[id], p = A.par[id], P = p && A.R[p];
    if (P) { n.fx = Math.round(r.x - P.x - FC.pad); n.fy = Math.round(r.y - P.y - (A.M[p].so ? A.M[p].so.y : FC.head)); } else { n.fx = Math.round(r.x); n.fy = Math.round(r.y); } };
  const A1 = flowAuto(dirAll), seen = new Set(Object.keys(A1.R)); seen.forEach(id => put(A1, id));
  if (folds.length) { folds.forEach(n => { delete n.fold; }); const A2 = flowAuto(dirAll); folds.forEach(n => { n.fold = 1; }); Object.keys(A2.R).forEach(id => { if (!seen.has(id)) put(A2, id); }); }
  B.free = 1;
}
function flowCalc() {
  const N = B.nodes; if (!B.free) flowFreeze();
  const L = Object.values(B.links), par = {}, kids = {}, items = {}, inside = new Set();
  L.forEach(l => { if (l.type !== 'member') return; const a = N[l.a], b = N[l.b]; if (!a || !isEv(b) || a.kind === 'note') return;
    if (isEv(a)) { if (!par[l.a]) par[l.a] = l.b; } else { if (!(items[l.b] = items[l.b] || []).some(q => q.a === l.a)) items[l.b].push(l); inside.add(l.a); } });
  Object.keys(par).forEach(id => { const seen = new Set([id]); let p = par[id]; while (p) { if (seen.has(p)) { delete par[id]; break; } seen.add(p); p = par[p]; } });
  const evs = Object.values(N).filter(isEv); evs.forEach(e => { inside.add(e.id); const p = par[e.id]; if (p) (kids[p] = kids[p] || []).push(e.id); });
  const nx = L.filter(l => l.type === 'next' && isEv(N[l.a]) && isEv(N[l.b])), M = {}, dirTop = B.flowDir === 'across' ? 'across' : 'down';
  const top = evs.filter(e => !par[e.id]).map(e => e.id);
  /* a box with no place yet (new from the planner, or made before it had one): beside what leads to it, else after the rest */
  function settle(ids, isTop, acr) {
    const S0 = new Set(ids), up = id => { let k = id, s = 0; while (k && !S0.has(k) && s++ < 40) k = par[k]; return S0.has(k) ? k : null; };
    const okP = id => Number.isFinite(N[id].fx) && Number.isFinite(N[id].fy), done = ids.filter(okP), hit = (x, y, w, h, not) => done.find(k => k !== not && x < N[k].fx + M[k].w + 8 && x + w + 8 > N[k].fx && y < N[k].fy + M[k].h + 8 && y + h + 8 > N[k].fy);
    ids.filter(id => !okP(id)).forEach(id => {
      const m = M[id], pre = nx.map(l => actorTarget(l)).filter(at => up(at[1]) === id && up(at[0]) && up(at[0]) !== id && okP(up(at[0]))).map(at => up(at[0]));
      let x, y; const a = pre[0];
      if (a) { if (acr) { x = N[a].fx + M[a].w + FC.gy; y = N[a].fy; } else { x = N[a].fx; y = N[a].fy + M[a].h + FC.gy; } }
      else if (done.length) { if (acr) { x = Math.max(...done.map(k => N[k].fx + M[k].w)) + FC.gy; y = Math.min(...done.map(k => N[k].fy)); } else { x = Math.min(...done.map(k => N[k].fx)); y = Math.max(...done.map(k => N[k].fy + M[k].h)) + FC.gy; } }
      else { x = 0; y = 0; }
      for (let s = 0, o; s < 200 && (o = hit(x, y, m.w, m.h)); s++) { if (acr) y = N[o].fy + M[o].h + FC.gx; else x = N[o].fx + M[o].w + FC.gx; }
      N[id].fx = Math.round(x); N[id].fy = Math.round(y); done.push(id); });
    /* grown boxes push the ones they now cover down (only down: what he placed keeps its side-to-side spot) */
    const so = ids.slice().sort((p, q) => N[p].fy - N[q].fy || N[p].fx - N[q].fx), st = [];
    so.forEach(id => { for (let s = 0; s < 60; s++) { const o = st.find(k => N[id].fx < N[k].fx + M[k].w && N[id].fx + M[id].w > N[k].fx && N[id].fy < N[k].fy + M[k].h && N[id].fy + M[id].h > N[k].fy); if (!o) break; N[id].fy = N[o].fy + M[o].h + 24; } st.push(id); });
    if (!isTop && ids.length) { const mx = Math.min(...ids.map(k => N[k].fx)), my = Math.min(...ids.map(k => N[k].fy)); ids.forEach(k => { N[k].fx -= mx; N[k].fy -= my; }); }
  }
  function measure(id) {
    if (M[id]) return M[id]; const n = N[id], its = items[id] || [];
    M[id] = { w: FC.minW, h: FC.head + 40, P: [], U: [] };
    if (n.fold) { const d = deep(id); return (M[id] = { w: Math.max(FC.minW, Math.min(420, Math.round(String(n.name).length * 9 + 60))), h: FC.head + 30, P: [], U: [], fold: d, ct: FC.head }); }
    const ks = kids[id] || []; ks.forEach(measure); settle(ks, false, n.kdir === 'across');
    let kw = 0, kh = 0; ks.forEach(k => { kw = Math.max(kw, N[k].fx + M[k].w); kh = Math.max(kh, N[k].fy + M[k].h); });
    const gl = its.filter(l => isGrp(N[l.a])), ul = its.filter(l => !isGrp(N[l.a]));
    const cols = ul.length ? Math.max(Math.min(ul.length, Math.ceil(Math.sqrt(ul.length * 1.8))), Math.min(ul.length, Math.floor(kw / FC.cw))) : 0;
    const iw = Math.max(FC.minW - FC.pad * 2, Math.min(420, Math.round(String(n.name).length * 9 + 4)), kw, cols * FC.cw), P = [], U = [];
    const nt = (n.note || '').trim(), cpl = Math.max(20, Math.floor(iw / 5.9)), nl = nt ? Math.min(5, nt.split('\n').reduce((t, q) => t + Math.max(1, Math.ceil(q.length / cpl)), 0)) : 0;
    let y = FC.head + (nl ? nl * 15 + 7 : 0) + FC.pad, px = 0, py = 0;
    gl.forEach(l => { const w = Math.min(pillW(N[l.a].name), iw); if (px && px + w > iw) { px = 0; py += FC.ph + FC.pg; } P.push({ l, x: FC.pad + px, y: y + py, w }); px += w + FC.pg; });
    if (gl.length) y += py + FC.ph + (ul.length ? 10 : 0);
    if (ul.length) { const ux = FC.pad + (iw - cols * FC.cw) / 2; ul.forEach((l, i) => U.push({ l, x: ux + (i % cols) * FC.cw + FC.cw / 2, y: y + Math.floor(i / cols) * FC.ch })); y += Math.ceil(ul.length / cols) * FC.ch; }
    if (ks.length && its.length) y += 14; const ct = y; y += kh;
    if (!its.length && !ks.length) y += 34;
    return (M[id] = { w: iw + FC.pad * 2, h: y + FC.pad, P, U, ks, ct, nl });
  }
  function deep(id) { const u = new Set(), q = [id]; let e = -1; while (q.length) { const k = q.shift(); e++; (items[k] || []).forEach(l => { if (!isGrp(N[l.a])) u.add(l.a); }); (kids[k] || []).forEach(c => q.push(c)); } return { u: u.size, e }; }
  top.forEach(measure); settle(top, true, dirTop === 'across');
  const R = {}, chips = [];
  function place(id, x, y, depth, anc) { const m = M[id], a2 = anc.concat(id); R[id] = { x, y, w: m.w, h: m.h, depth, anc, ct: m.ct };
    m.P.forEach(p => chips.push({ g: 1, l: p.l, id: p.l.a, ev: id, x: x + p.x, y: y + p.y, w: p.w, anc: a2 }));
    m.U.forEach(u => chips.push({ g: 0, l: u.l, id: u.l.a, ev: id, x: x + u.x, y: y + u.y, anc: a2 }));
    (m.ks || []).forEach(k => place(k, x + FC.pad + N[k].fx, y + m.ct + N[k].fy, depth + 1, a2)); }
  top.forEach(id => place(id, N[id].fx, N[id].fy, 0, []));
  Object.entries(R).forEach(([id, r]) => { N[id].x = Math.round(r.x + r.w / 2); N[id].y = Math.round(r.y + r.h / 2); });
  /* the story's order (a chapter, then what is in it, then the next) and what comes after what (through the THEN ties, a box counting for its boxes inside) */
  const chain = id => { const o = [id]; let p = par[id]; while (p) { o.push(p); p = par[p]; } return o; }, adj = {}, rc = {}, order = [];
  nx.forEach(l => { const at = actorTarget(l); (adj[at[0]] = adj[at[0]] || []).push(at[1]); });
  const reach = a => { if (rc[a]) return rc[a]; const st = new Set(), q = [a]; while (q.length) (adj[q.shift()] || []).forEach(b => { if (!st.has(b)) { st.add(b); q.push(b); } }); return (rc[a] = st); };
  const after = (a, b) => { const cb = chain(b); return chain(a).some(x => cb.some(y => x !== y && reach(x).has(y))); };
  (function walk(ids) { const S0 = new Set(ids), lay = {}; ids.forEach(id => { lay[id] = 0; });
    for (let it = 0; it < ids.length; it++) { let ch = false; nx.forEach(l => { const at = actorTarget(l); if (S0.has(at[0]) && S0.has(at[1]) && lay[at[0]] + 1 > lay[at[1]] && lay[at[0]] + 1 < ids.length) { lay[at[1]] = lay[at[0]] + 1; ch = true; } }); if (!ch) break; }
    ids.slice().sort((a, b) => lay[a] - lay[b] || (N[a].fy - N[b].fy) || (N[a].fx - N[b].fx)).forEach(id => { order.push(id); walk(kids[id] || []); }); })(top);
  FLW = { board: B.id, R, chips, inside, par, dirTop, items, kids, order, after, M, drag: null };
  return FLW;
}
/* INSIDE ↓ / → (12-01, mondo: "stack events vertically, but events inside events i want horizontally"): a box's own way for what
   is in it (`kdir: 'across'`). Picking it lays out again only what is inside that box; Tidy and new events follow it. */
function flowKdir(id, kd) {
  const n = B.nodes[id]; if (!n) return; if (kd === 'across') n.kdir = 'across'; else delete n.kdir;
  if (flowOn()) { flowCalc(); const d = new Set(), q = [id]; while (q.length) (FLW.kids[q.shift()] || []).forEach(k => { if (!d.has(k)) { d.add(k); q.push(k); } }); if (d.size) flowFreeze(null, d); }
  commit();
}
/* TIDY: lay the whole board out again (Down = time runs down, chains that run side by side stand in columns; Across = time runs
   right, chains in rows). Undo (Ctrl+Z) brings his own places back. */
function flowTidy(dir) {
  if (dir === 'across') B.flowDir = 'across'; else delete B.flowDir;
  flowFreeze(dir === 'across' ? 'across' : 'down'); commit(); fit(); toast('Laid out again in lanes. Ctrl+Z puts the boxes back where they were.');
}
/* where a box is drawn now (the box itself, or the box it is folded into), moved with a drag in progress */
function flowRectOf(id) {
  let e = id, s = 0; while (e && !FLW.R[e] && s++ < 40) e = FLW.par[e]; if (!e || !FLW.R[e]) return null;
  const r = FLW.R[e], d = FLW.drag; return { id: e, hid: e !== id, x: r.x + (d && d.ids.has(e) ? d.dx : 0), y: r.y + (d && d.ids.has(e) ? d.dy : 0), w: r.w, h: r.h };
}
/* a free spot for a new box in the box `pid` (or on the board): tries (x, y), then steps right (or down) past what is there */
function flowFreeSpot(pid, x, y, w, h, stepDown) {
  const sib = Object.values(B.nodes).filter(n => isEv(n) && (FLW.par[n.id] || null) === (pid || null) && Number.isFinite(n.fx) && FLW.M[n.id]);
  for (let s = 0; s < 200; s++) { const o = sib.find(n => x < n.fx + FLW.M[n.id].w + 16 && x + w + 16 > n.fx && y < n.fy + FLW.M[n.id].h + 16 && y + h + 16 > n.fy); if (!o) break; if (stepDown) y = o.fy + FLW.M[o.id].h + FC.gx; else x = o.fx + FLW.M[o.id].w + FC.gx; }
  return { x: Math.round(x), y: Math.round(y) };
}
const flowDesc = id => Object.keys(FLW ? FLW.R : {}).filter(k => FLW.R[k].anc.includes(id));
function flowHit(p, ex) { if (!FLW) return null; let best = null, bd = -1; Object.entries(FLW.R).forEach(([id, r]) => { if (ex && ex.has(id)) return; if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h && r.depth > bd) { bd = r.depth; best = id; } }); return best; }
/* a spot for something on a flow board that is in no box: a column left of the chart */
function flowSpot() {
  const R = FLW ? Object.values(FLW.R) : [], x = (R.length ? Math.min(...R.map(r => r.x)) : 0) - 170;
  const taken = Object.values(B.nodes).filter(n => n.kind !== 'note' && !(FLW && FLW.inside.has(n.id)));
  let y = (R.length ? Math.min(...R.map(r => r.y)) : 0) + 40; while (taken.some(n => Math.abs(n.x - x) < 120 && Math.abs(n.y - y) < 110)) y += 120;
  return { x, y };
}
function flowRestack(ids) { if (!flowOn()) return; flowCalc(); ids = ids.filter(id => B.nodes[id] && !FLW.inside.has(id) && B.nodes[id].kind !== 'note'); ids.forEach(id => { B.nodes[id].x = 1e7; }); ids.forEach(id => { const p = flowSpot(); B.nodes[id].x = p.x; B.nodes[id].y = p.y; }); }
/* A FLASHBACK (fb): an event box shown in the order it is told; who is in it may be dead by then, so no ✝? there */
function flowFb(id) { let n = B.nodes[id], s = 0; while (n && s++ < 40) { if (n.fb) return true; n = FLW && FLW.par[n.id] ? B.nodes[FLW.par[n.id]] : null; } return false; }
function planFb(n) { const m = /^plan:[^:]+:(.+)$/.exec(n.src || ''), f = m && flatQuests().find(z => z.q.id === m[1]); if (!f || !!f.q.fb === !!n.fb) return; f.q.fb = !!n.fb; storySave(true); }
/* FOLLOW A CHARACTER: the events a unit is in, in story order; `dead` = it is there after an event where it dies */
function flowStory(uid0) {
  if (!FLW) return []; const out = [], died = [];
  FLW.order.forEach(ev => { const l = (FLW.items[ev] || []).find(q => q.a === uid0); if (l) { out.push({ ev, l }); if (l.role === 'dies') died.push(ev); } });
  out.forEach(o => { o.fb = flowFb(o.ev); o.dead = !o.fb && died.some(d => d !== o.ev && FLW.after(d, o.ev)); });
  return out;
}
function flowHTML() {
  let h = ''; const sid = sel && sel.kind === 'node' ? sel.id : null, arrow = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6h8M6.5 2.5 10 6l-3.500 3.500"/></svg>';
  const fol = sid && B.nodes[sid] && !isGrp(B.nodes[sid]) && B.nodes[sid].kind !== 'note' ? flowStory(sid) : [], lit = fol.length ? new Set() : null, ghost = {};
  fol.forEach(o => { let p = o.ev; while (p) { lit.add(p); p = FLW.par[p]; } });
  FLW.chips.forEach(c => { if (!c.g && ghost[c.id] === undefined) { const st = flowStory(c.id); ghost[c.id] = st.some(o => o.dead) ? new Set(st.filter(o => o.dead).map(o => o.ev)) : null; } });
  Object.entries(FLW.R).sort((a, b) => a[1].depth - b[1].depth).forEach(([id, r]) => { const n = B.nodes[id], m = FLW.M[id], nt = (n.note || '').trim(), can = (FLW.items[id] || []).length || (FLW.kids[id] || []).length;
    h += '<div class="fcard' + (sid === id ? ' sel' : '') + (pendingSrc === id ? ' src' : '') + (r.depth ? ' inner' : '') + (n.side ? ' side' : '') + (n.fb ? ' fb' : '') + (lit && !lit.has(id) ? ' dim' : '') + '" data-fe="' + esc(id) + '" data-anc="' + esc(r.anc.join(' ')) + '" style="left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;--gc:' + gcol(n) + '"><div class="fhead">' + (can ? '<button class="ffold" data-ffold="' + esc(id) + '" aria-label="' + (n.fold ? 'Open' : 'Fold') + '">' + (n.fold ? '\u25b8' : '\u25be') + '</button>' : '') + '<span>' + esc(n.name) + '</span>' + (n.fb ? '<em class="ffb">Flashback</em>' : '') + '</div>'
      + (m.fold ? '<div class="fcount">' + [m.fold.e ? m.fold.e + (m.fold.e === 1 ? ' event' : ' events') : '', m.fold.u ? m.fold.u + (m.fold.u === 1 ? ' unit' : ' units') : ''].filter(Boolean).join(' · ') + '</div>' : nt && m.nl ? '<div class="fnote" style="-webkit-line-clamp:' + m.nl + ';max-height:' + (m.nl * 15 + 5) + 'px">' + esc(nt) + '</div>' : '') + '<div class="handle">' + arrow + '</div></div>'; });
  FLW.chips.forEach(c => { const n = B.nodes[c.id]; if (!n) return; const on = (sid === c.id ? ' sel' : '') + (lit && sid !== c.id ? ' dim' : ''), a = '" data-fn="' + esc(c.id) + '" data-fl="' + esc(c.l.id) + '" data-anc="' + esc(c.anc.join(' ')) + '" style="left:' + c.x + 'px;top:' + c.y + 'px;';
    if (c.g) h += '<div class="fchip fpill' + (gkOf(n) === 'faction' ? ' fac' : '') + on + a + 'width:' + c.w + 'px;--gc:' + gcol(n) + '">' + esc(n.name) + '</div>';
    else { const o = info(n), ro = FROLE[c.l.role], gh = ghost[c.id] && ghost[c.id].has(c.ev); h += '<div class="fchip funit' + on + (gh ? ' ghost' : '') + a + '"' + (gh ? ' title="Here after dying"' : '') + '>' + picHTML(o) + (ro ? '<span class="frole" style="--rc:' + ro[1] + '">' + ro[0] + '</span>' : '') + (gh ? '<span class="fdead">✝?</span>' : '') + '<div class="nm">' + esc(o.name) + '</div></div>'; } });
  return h;
}
/* the picked unit's way through the story: a numbered line from box to box */
function flowTrail() {
  const sid = sel && sel.kind === 'node' ? sel.id : null, n = sid && B.nodes[sid]; if (!n || isGrp(n) || n.kind === 'note') return '';
  const pts = []; flowStory(sid).forEach(o => { const c = FLW.chips.find(q => q.id === sid && q.ev === o.ev); let p = null;
    if (c) p = { x: c.x, y: c.y + 26 }; else { let e = o.ev; while (e && !FLW.R[e]) e = FLW.par[e]; if (e) { const r = FLW.R[e]; p = { x: r.x + r.w / 2, y: r.y + FC.head + 14 }; } }
    if (p && !(pts.length && pts[pts.length - 1].x === p.x && pts[pts.length - 1].y === p.y)) pts.push(p); });
  if (pts.length < 2) return '';
  return '<g class="ftrail"><path d="M' + pts.map(p => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L') + '"/>' + pts.map((p, i) => '<circle cx="' + (p.x + 22) + '" cy="' + (p.y - 22) + '" r="10"/><text x="' + (p.x + 22) + '" y="' + (p.y - 18) + '">' + (i + 1) + '</text>').join('') + '</g>';
}
/* THE THEN LINES (12-01): from the exact box to the exact box, whatever box holds either. Two boxes side by side in the same box (or
   both on the board): a curve from the side that faces the other box; several lines on one side spread along it, so each ends on its
   own spot. A line that has to leave a box (a chapter) or go into one runs round it: out of the event's side, along the outside of
   the chapter, and in at the side of the event it leads to, never through the boxes in between. A box folded away: the line goes to
   the box it is folded into, dashed. */
function flowPorts() {
  const out = {}, side = {}, push = (id, s, o) => { const k = id + '|' + s; (side[k] = side[k] || []).push(o); }, lanes = {};
  const chainOf = r => (FLW.R[r.id] ? FLW.R[r.id].anc : []).concat(r.id), ctr = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  Object.values(B.links).forEach(l => { if (l.type !== 'next' || !isEv(B.nodes[l.a]) || !isEv(B.nodes[l.b])) return; const at = actorTarget(l), A = flowRectOf(at[0]), Q = flowRectOf(at[1]); if (!A || !Q || A.id === Q.id) return;
    const ca = chainOf(A), cq = chainOf(Q); let k = 0; while (k < ca.length && k < cq.length && ca[k] === cq[k]) k++;
    if (k < ca.length && k < cq.length && (ca[k] !== A.id || cq[k] !== Q.id)) {   // round the outside of the boxes they are in
      const XA = flowRectOf(ca[k]), XQ = flowRectOf(cq[k]), o = { l, A, Q, XA, XQ, gut: 1 };
      const sa = A.id !== XA.id ? (ctr(Q).x >= ctr(XA).x ? 'r' : 'l') : null, sq = Q.id !== XQ.id ? (ctr(A).x >= ctr(XQ).x ? 'r' : 'l') : null;
      const lane = key => (lanes[key] = (lanes[key] || 0) + 1) - 1;
      o.sa = sa; o.sq = sq; o.la = sa ? lane(XA.id + sa) : 0; o.lq = sq ? lane(XQ.id + sq + 'in') : 0; o.pa0 = sa ? lane(A.id + sa + 'p') : 0; o.pq0 = sq ? lane(Q.id + sq + 'q') : 0;
      out[l.id] = o; if (!sa) push(A.id, 'b', { o, end: 'a', other: Q }); if (!sq) push(Q.id, 't', { o, end: 'q', other: A }); return; }
    const g = { b: Q.y - (A.y + A.h), r: Q.x - (A.x + A.w), l: A.x - (Q.x + Q.w), t: A.y - (Q.y + Q.h) };
    let sa = 'b'; if (g.r > g.b && g.r >= g.l && g.r >= g.t) sa = 'r'; else if (g.l > g.b && g.l > g.t) sa = 'l'; else if (g.t > g.b) sa = 't';
    let sq = { b: 't', r: 'l', l: 'r', t: 'b' }[sa];
    if (Math.max(g.b, g.r, g.l, g.t) < 0) { sa = 'r'; sq = 'r'; }   // one box in the other: round the right side
    const o = { l, A, Q, sa, sq }; out[l.id] = o; push(A.id, sa, { o, end: 'a', other: Q }); push(Q.id, sq, { o, end: 'q', other: A }); });
  Object.entries(side).forEach(([k, arr]) => { const s = k.slice(k.lastIndexOf('|') + 1), hor = s === 'b' || s === 't';
    arr.sort((p, q) => hor ? (p.other.x + p.other.w / 2) - (q.other.x + q.other.w / 2) : (p.other.y + p.other.h / 2) - (q.other.y + q.other.h / 2));
    arr.forEach((it, i) => { const r = it.end === 'a' ? it.o.A : it.o.Q, f = (i + 1) / (arr.length + 1), span = Math.min(r.w, Math.max(80, arr.length * 46));
      const p = hor ? { x: r.x + span * f + (r.w - span) / 2, y: s === 'b' ? r.y + r.h : r.y }
        : { x: s === 'r' ? r.x + r.w : r.x, y: r.y + 10 + Math.min(r.h - 20, Math.max(FC.head, arr.length * 26)) * f };
      it.o[it.end === 'a' ? 'pa' : 'pq'] = p; }); });
  return out;
}
/* a line through corner points, the corners rounded */
function roundPath(P, rad) {
  let d = 'M' + P[0].x.toFixed(1) + ' ' + P[0].y.toFixed(1);
  for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1], l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(c.x - b.x, c.y - b.y), r = Math.min(rad, l1 / 2, l2 / 2);
    if (r < .5) { d += 'L' + b.x.toFixed(1) + ' ' + b.y.toFixed(1); continue; }
    const p1 = { x: b.x + (a.x - b.x) / l1 * r, y: b.y + (a.y - b.y) / l1 * r }, p2 = { x: b.x + (c.x - b.x) / l2 * r, y: b.y + (c.y - b.y) / l2 * r };
    d += 'L' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + 'Q' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1); }
  const z = P[P.length - 1]; return d + 'L' + z.x.toFixed(1) + ' ' + z.y.toFixed(1);
}
function flowGutter(o, al) {
  const { A, Q, XA, XQ } = o, hy = r => r.y + FC.head / 2;
  /* boxes the line must not run through: every drawn box but the two ends and the boxes holding them */
  const skip = new Set([A.id, Q.id].concat(FLW.R[A.id] ? FLW.R[A.id].anc : [], FLW.R[Q.id] ? FLW.R[Q.id].anc : [])), obs = Object.keys(FLW.R).filter(k => !skip.has(k)).map(flowRectOf).filter(Boolean);
  const hits = P => { let n = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y); obs.forEach(r => { if (x1 > r.x + 2 && x0 < r.x + r.w - 2 && y1 > r.y + 2 && y0 < r.y + r.h - 2) n++; }); } return n; };
  const build = (exitLow, enterTop) => { const P = []; let cur;
    if (o.sa) { const gx = o.sa === 'r' ? XA.x + XA.w + 18 + o.la * 9 : XA.x - 18 - o.la * 9;
      if (exitLow) { const p = { x: A.x + A.w / 2 + (o.pa0 - .5) * 10 * (o.pa0 ? 1 : 0), y: A.y + A.h }; P.push(p); P.push({ x: p.x, y: p.y + 14 + o.pa0 * 6 }); cur = { x: gx, y: p.y + 14 + o.pa0 * 6 }; P.push(cur); }
      else { const y = hy(A) + o.pa0 * 8; P.push({ x: o.sa === 'r' ? A.x + A.w : A.x, y }); cur = { x: gx, y }; P.push(cur); } }
    else { const p = o.pa || { x: A.x + A.w / 2, y: A.y + A.h }; P.push(p); cur = { x: p.x, y: p.y + 22 }; P.push(cur); }
    let end, dir;
    if (o.sq) { const gx = o.sq === 'r' ? XQ.x + XQ.w + 18 + o.lq * 9 : XQ.x - 18 - o.lq * 9, aLow = o.sa ? XA.y + XA.h : cur.y;
      if (Math.abs(gx - cur.x) > 1) { const my = XQ.y > aLow ? (aLow + XQ.y) / 2 : (o.sa && XA.y > XQ.y + XQ.h) ? (XQ.y + XQ.h + XA.y) / 2 : Math.min(XQ.y, o.sa ? XA.y : cur.y) - 30;
        P.push({ x: cur.x, y: my }); P.push({ x: gx, y: my }); }
      if (enterTop) { const yT = Q.y - 14 - o.pq0 * 6, x = Q.x + Q.w / 2 + o.pq0 * 10; P.push({ x: gx, y: yT }); P.push({ x, y: yT }); end = { x, y: Q.y }; dir = [0, 1]; }
      else { const y = hy(Q) + o.pq0 * 8; P.push({ x: gx, y }); end = { x: o.sq === 'r' ? Q.x + Q.w : Q.x, y }; dir = o.sq === 'r' ? [-1, 0] : [1, 0]; } }
    else { const p = o.pq || { x: Q.x + Q.w / 2, y: Q.y }, yT = p.y - 24; P.push({ x: cur.x, y: yT }); P.push({ x: p.x, y: yT }); end = p; dir = [0, 1]; }
    P.push({ x: end.x - dir[0] * al, y: end.y - dir[1] * al }); return { P, end, dir }; };
  let best = null; [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([e, t]) => { if ((e && !o.sa) || (t && !o.sq)) return; const c = build(e, t), h = hits(c.P) * 10 + e + t; if (!best || h < best.h) best = Object.assign(c, { h }); });
  const { P, end, dir } = best;
  let bl = 0, m = P[0]; for (let i = 1; i < P.length; i++) { const L0 = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); if (L0 > bl) { bl = L0; m = { x: (P[i].x + P[i - 1].x) / 2, y: (P[i].y + P[i - 1].y) / 2 }; } }
  return { d: roundPath(P, 12), P0: P[0], P3: end, E: P[P.length - 1], nq: [-dir[0], -dir[1]], m };
}
function flowElbow(l, isSel) {
  const o = FLW.pp && FLW.pp[l.id]; if (!o) return null;
  const nv = { b: [0, 1], t: [0, -1], r: [1, 0], l: [-1, 0] }, al = 11, w = al * .5; let d, P0, P3, E, nq, m;
  if (o.gut) ({ d, P0, P3, E, nq, m } = flowGutter(o, al));
  else { if (!o.pa || !o.pq) return null; const na = nv[o.sa]; nq = nv[o.sq]; P0 = o.pa; P3 = o.pq;
    const dist = Math.hypot(P3.x - P0.x, P3.y - P0.y), k = clamp(dist * .45, 34, 220);
    E = { x: P3.x + nq[0] * al, y: P3.y + nq[1] * al }; const C1 = { x: P0.x + na[0] * k, y: P0.y + na[1] * k }, C2 = { x: E.x + nq[0] * k, y: E.y + nq[1] * k };
    d = 'M' + P0.x.toFixed(1) + ' ' + P0.y.toFixed(1) + 'C' + C1.x.toFixed(1) + ' ' + C1.y.toFixed(1) + ' ' + C2.x.toFixed(1) + ' ' + C2.y.toFixed(1) + ' ' + E.x.toFixed(1) + ' ' + E.y.toFixed(1);
    m = { x: .125 * P0.x + .375 * C1.x + .375 * C2.x + .125 * E.x, y: .125 * P0.y + .375 * C1.y + .375 * C2.y + .125 * E.y }; }
  const hd = 'M' + P3.x.toFixed(1) + ' ' + P3.y.toFixed(1) + 'L' + (E.x - nq[1] * w).toFixed(1) + ' ' + (E.y + nq[0] * w).toFixed(1) + 'L' + (E.x + nq[1] * w).toFixed(1) + ' ' + (E.y - nq[0] * w).toFixed(1) + 'Z';
  G[l.id] = { m, tw: 200, path: d, sw: 2.4, heads: hd, T: TYPE.next };
  const sid = sel && sel.kind === 'node' && isEv(B.nodes[sel.id]) ? sel.id : null, at = actorTarget(l), hot = sid && (at[0] === sid || at[1] === sid), dim = sid && !hot && !isSel;
  const c = l.choice ? GCOL[l.col || 0] : 'var(--t-next)', sw = (l.choice ? 3 : 2.4) + (hot ? 1.2 : 0), hid = o.A.hid || o.Q.hid;
  return { svg: '<g class="edge fedge' + (isSel ? ' sel' : '') + (hot ? ' hot' : '') + '" data-id="' + esc(l.id) + '"' + (dim ? ' opacity=".4"' : '') + '><path class="hit" d="' + d + '"/>' + (isSel ? '<path class="halo" d="' + d + '" stroke-width="11"/>' : '') + '<path class="case" d="' + d + '" stroke-width="' + (sw + 3) + '"/><path class="ln" d="' + d + '" stroke="' + c + '" stroke-width="' + sw + '" stroke-linejoin="round"' + (l.choice || hid ? ' stroke-dasharray="9 6"' : '') + '/><circle class="fport" cx="' + P0.x.toFixed(1) + '" cy="' + P0.y.toFixed(1) + '" r="4" fill="' + c + '"/><path class="ah" d="' + hd + '" fill="' + c + '"/></g>',
    tag: l.label ? '<div class="tag' + (l.choice ? ' fch' : '') + (isSel ? ' sel' : '') + '" data-id="' + esc(l.id) + '" style="left:' + m.x.toFixed(1) + 'px;top:' + m.y.toFixed(1) + 'px;max-width:200px;--c:' + c + (editing === l.id ? ';visibility:hidden' : '') + '">' + esc(l.label) + '</div>' : '' };
}
function flowDropCard(id, dx, dy, p) {
  const ex = new Set([id].concat(flowDesc(id))), T = flowHit(p, ex), cur = FLW.par[id] || null, n = B.nodes[id], r = FLW.R[id]; if (!r) return renderNodes();
  if (T !== cur) { Object.values(B.links).forEach(l => { if (l.type === 'member' && l.a === id && isEv(B.nodes[l.b])) delete B.links[l.id]; }); if (T) { joinGroup(id, T); delete B.nodes[T].fold; } }
  const ax = r.x + dx, ay = r.y + dy;
  if (T) { const P = FLW.R[T]; n.fx = Math.max(0, Math.round(ax - P.x - FC.pad)); n.fy = Math.max(0, Math.round(ay - P.y - (P.ct || FC.head))); }
  else { n.fx = Math.round(ax); n.fy = Math.round(ay); }
  sel = { kind: 'node', id }; commit();
  if (T !== cur) toast(T ? n.name + ' is inside ' + B.nodes[T].name + ' now' : n.name + ' is out on the board now');
}
function flowDropChip(d, p, copy) {
  const l = B.links[d.lid]; if (!l) return renderNodes(); const T = flowHit(p);
  if (T === l.b) return renderNodes();
  if (T) { if (!copy) delete B.links[l.id]; joinGroup(d.nid, T); }
  else { if (copy) return renderNodes(); delete B.links[l.id]; const n = B.nodes[d.nid]; if (!Object.values(B.links).some(q => q.type === 'member' && q.a === d.nid && isEv(B.nodes[q.b]))) { n.x = Math.round(p.x); n.y = Math.round(p.y); } }
  sel = { kind: 'node', id: d.nid }; commit();
}
/* a roster unit on the board (made if it is not there yet) */
function ensureEnt(id, at) {
  if (B.nodes[id] || !ENT[id]) return B.nodes[id] ? id : null; const e = ENT[id], p = at || (flowOn() ? flowSpot() : freeSpot(viewCentre(), takenList()));
  B.nodes[id] = e.kind === 'cast' ? { id, kind: 'cast', cast: e.c.id, x: Math.round(p.x), y: Math.round(p.y), note: '' } : Object.assign({ id, kind: 'race', race: e.r.k, x: Math.round(p.x), y: Math.round(p.y), note: '' }, e.r.v.length > 1 ? { g: e.v.g } : {});
  return id;
}
function flowPut(id, T) { if (!id || !B.nodes[T]) return; const fresh0 = !B.nodes[id]; if (fresh0 && flowOn()) flowCalc(); id = ensureEnt(id) || id; if (!B.nodes[id]) return; joinGroup(id, T); commit(); toast(nm(id) + ' is in ' + B.nodes[T].name + ' now'); }
/* a new event: `after` = THEN, right under it (beside what is already under it: a branch); `with` = MEANWHILE, beside it at the same
   time, caused by the same events; `inside` = in that box, under what is in it; `at` = where the red handle was let go */
function flowNew(after, inside, mode, at) {
  if (flowOn()) flowCalc(); const id = uid('c'), A = after && B.nodes[after], par = A && FLW ? (FLW.par[after] || null) : inside || null, Pn = par && B.nodes[par];
  B.nodes[id] = { id, kind: 'custom', name: 'New event', sub: '', shape: 'group', col: A ? (A.col || 0) : Pn ? ((Pn.col || 0) + 1) % GCOL.length : Object.values(B.nodes).filter(isGrp).length % GCOL.length, gk: 'event', faction: '', x: 0, y: 0, note: '' };
  const n = B.nodes[id], w = FC.minW, h = FC.head + 74, across = par ? !!(Pn && Pn.kdir === 'across') : B.flowDir === 'across'; let q;
  if (FLW && at) { const T = flowHit(at); if (T) { joinGroup(id, T); const P = FLW.R[T]; delete B.nodes[T].fold; q = { x: Math.max(0, at.x - P.x - FC.pad - 20), y: Math.max(0, at.y - P.y - (P.ct || FC.head) - 14) }; } else q = { x: Math.round(at.x - 20), y: Math.round(at.y - 14) }; }
  else if (FLW && A && Number.isFinite(A.fx) && FLW.M[after]) { const m = FLW.M[after];
    if (mode === 'with') q = flowFreeSpot(par, across ? A.fx : A.fx + m.w + FC.gx, across ? A.fy + m.h + FC.gx : A.fy, w, h, across);
    else q = flowFreeSpot(par, across ? A.fx + m.w + FC.gy : A.fx, across ? A.fy : A.fy + m.h + FC.gy, w, h, across); }
  else if (FLW && par && FLW.M[par]) { const ks = FLW.kids[par] || []; q = flowFreeSpot(par, 0, ks.length ? Math.max(...ks.map(k => B.nodes[k].fy + (FLW.M[k] ? FLW.M[k].h : 0))) + FC.gy : 0, w, h, false); }
  else { const c = viewCentre(); q = FLW ? flowFreeSpot(null, c.x - w / 2, c.y - h / 2, w, h, false) : { x: c.x, y: c.y }; }
  if (q) { n.fx = Math.round(q.x); n.fy = Math.round(q.y); }
  if (par && !at) { joinGroup(id, par); delete Pn.fold; }
  const tie = (a, b) => { const lid = uid('l'); B.links[lid] = { id: lid, a, b, type: 'next', dir: 'ab', label: '', s: 2 }; };
  if (A && mode === 'with') Object.values(B.links).filter(l => l.type === 'next' && actorTarget(l)[1] === after).forEach(l => tie(actorTarget(l)[0], id));
  else if (A) tie(after, id);
  sel = { kind: 'node', id }; commit(); setTimeout(() => { const i = $('cName'); if (i) { i.focus(); i.select(); } }, 0);
}
function flowToggle() {
  if (VIEW) closeView();
  if (!B.flow) { B.flow = 1; delete B.free; Object.values(B.nodes).forEach(n => { if (isGrp(n) && gkOf(n) === 'place' && !n.src) n.gk = 'event'; }); flowRestack(Object.keys(B.nodes)); }
  else { delete B.flow; delete B.flowDir; Object.values(B.nodes).forEach(n => { if (isEv(n)) n.gk = 'place'; }); }
  sel = null; commit(); fit();
}

/* ───────── THE PANEL TABS: Units | Places | Factions (2026-11-28) ─────────
   Places and Factions list every place / faction made on any board (the main board's first), places also every zone and district of
   the game's map. Click: onto this board (into the picked box on a flow board); drag: onto the board or into a box. The same name on
   this board is reused, so a faction is one faction everywhere. */
const gkey = s => String(s || '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9+]+/g, ' ').trim();
let GI = new Map();
function gpanelItems(kind) {
  const out = new Map(), ord = S.order.filter(id => S.boards[id] && !S.boards[id].sample);
  ord.sort((a, b) => (a === 'main' ? -1 : b === 'main' ? 1 : 0));
  ord.forEach(bid => { const b = S.boards[bid]; Object.values(b.nodes).forEach(n => { if (!isGrp(n) || gkOf(n) !== kind) return; const k = gkey(n.name); if (!k || out.has(k)) return;
    let top = n; const seen = new Set(); while (top.parent && b.nodes[top.parent] && !seen.has(top.id)) { seen.add(top.id); top = b.nodes[top.parent]; }
    out.set(k, { k, name: n.name, col: n.col || 0, hex: n.hex || '', src: n.src || '', gk: kind, top: top === n ? '' : top.name }); }); });
  if (kind === 'place') PL.zones.forEach(z => { const add = (name, src, top) => { const k = gkey(name); if (k && !out.has(k)) out.set(k, { k, name, col: 0, hex: z.c || '', src, gk: 'place', top }); };
    add(z.n, placeSrc(z), ''); z.d.forEach(d => add(d.n, placeSrc(z, d.k), z.n)); });
  return [...out.values()];
}
function renderGList() {
  const kind = S.ui.rtab === 'factions' ? 'faction' : 'place', q = ($('gq').value || '').trim().toLowerCase(), all = gpanelItems(kind);
  const onB = new Set(Object.values(B.nodes).filter(n => isGrp(n) && gkOf(n) === kind).map(n => gkey(n.name)));
  const hit = all.filter(it => !q || q.split(/\s+/).every(w => (it.name + ' ' + it.top).toLowerCase().includes(w)));
  GI = new Map(all.map(it => [it.k, it]));
  const pale = c => { const v = parseInt(c.slice(1), 16); return ((v >> 16) * .299 + ((v >> 8) & 255) * .587 + (v & 255) * .114) > 165; };
  const pill = it => { const c = /^#[0-9a-f]{6}$/i.test(it.hex) ? it.hex : GCOL[it.col] || GCOL[0]; return '<button class="gpill' + (kind === 'faction' ? ' fac' : pale(c) ? ' pale' : '') + (onB.has(it.k) ? ' onb' : '') + '" data-pg="' + esc(it.k) + '" style="--gc:' + c + '">' + esc(it.name) + '</button>'; };
  let h = '';
  if (kind === 'faction') h = '<div class="gpills">' + hit.slice().sort((a, b) => a.name.localeCompare(b.name)).map(pill).join('') + '</div>';
  else { const tops = new Set(all.map(it => it.top).filter(Boolean)), sec = new Map(); hit.forEach(it => { const s = it.top || (tops.has(it.name) ? it.name : ''); if (!sec.has(s)) sec.set(s, []); sec.get(s).push(it); });
    [...sec.keys()].sort((a, b) => (!a) - (!b) || a.localeCompare(b)).forEach(s => { const L = sec.get(s).sort((a, b) => (b.name === s) - (a.name === s) || a.name.localeCompare(b.name));
      h += '<div class="ghead"><h3>' + esc(s || 'Other') + ' <span>' + L.length + '</span></h3></div><div class="gpills">' + L.map(pill).join('') + '</div>'; }); }
  $('glist').innerHTML = hit.length ? h : '<p class="empty">Nothing matches.</p>';
}
function ensureGroup(it, at) {
  const have = Object.values(B.nodes).find(n => isGrp(n) && gkOf(n) === it.gk && gkey(n.name) === it.k); if (have) return have.id;
  if (flowOn() && !at) flowCalc();
  const id = uid('c'), p = at || (flowOn() ? flowSpot() : freeSpot(viewCentre(), takenList()));
  B.nodes[id] = { id, kind: 'custom', name: it.name, sub: '', shape: 'group', col: it.col || 0, gk: it.gk, faction: '', x: Math.round(p.x), y: Math.round(p.y), note: '' };
  if (/^#[0-9a-f]{6}$/i.test(it.hex)) B.nodes[id].hex = it.hex; if (it.src) B.nodes[id].src = it.src;
  return id;
}
function gpanelPut(it, at) {
  const T = flowOn() ? (at ? flowHit(at) : sel && sel.kind === 'node' && isEv(B.nodes[sel.id]) ? sel.id : null) : null, had = Object.values(B.nodes).some(n => isGrp(n) && gkOf(n) === it.gk && gkey(n.name) === it.k);
  const id = ensureGroup(it, T ? null : at);
  if (T) { joinGroup(id, T); commit(); toast(B.nodes[id].name + ' is in ' + B.nodes[T].name + ' now'); return; }
  if (!had) sel = { kind: 'node', id }; commit();
  if (had) { select({ kind: 'node', id }); centreOn(id); }
  if (!flowOn() && it.gk !== orgK()) toast(B.nodes[id].name + ': on the board under ' + (it.gk === 'faction' ? 'Factions' : 'Places'));
}
function setRtab(t) { S.ui.rtab = t === 'places' || t === 'factions' ? t : 'units'; saveLocalSoon(); renderRoster(); }
$('rtabs').addEventListener('click', e => { const b = e.target.closest('[data-rt]'); if (b) setRtab(b.dataset.rt); });
$('gq').addEventListener('input', () => renderGList());
$('glist').addEventListener('pointerdown', e => { const t = e.target.closest('[data-pg]'); if (!t || e.pointerType === 'touch' || e.button !== 0) return; rdrag = { gi: GI.get(t.dataset.pg), sx: e.clientX, sy: e.clientY, on: false }; });
$('glist').addEventListener('click', e => { if (swallow) return; const t = e.target.closest('[data-pg]'), it = t && GI.get(t.dataset.pg); if (it) gpanelPut(it); });
$('flowSeg').addEventListener('click', e => { const b = e.target.closest('[data-fdir]'); if (!b || !B.flow) return; flowTidy(b.dataset.fdir); });

/* ───────── THE STORY PLAN AS A FLOW BOARD (2026-11-28, mondo's pick 1) ─────────
   Boards > Board: the story plan makes (or brings up to date) board `story_flow` from the Story planner: a box a chapter, in it a box a
   quest (side quests dashed) holding its cast and giver; the chapter's boss and enemies sit in the chapter's box with their role; who an
   ending kills or brings in wears Dies / Joins. Chapters and main quests are chained in order. What the tool made carries `src: plan:…`
   (boxes) and `auto` (ties): asked again, or opened after the plan changed, those follow the plan; what he added by hand stays. */
const PLAN_BOARD = 'story_flow';
function planBoard(quiet) {
  const P = S.story; let b = S.boards[PLAN_BOARD];
  if (quiet && (!b || !P || (b.plan || 0) >= (P.t || 0))) return;
  if (!P || !P.chapters.length) return toast('No chapters in the Story planner yet');
  if (!b) { b = S.boards[PLAN_BOARD] = { id: PLAN_BOARD, name: 'Story plan', t: 0, nodes: {}, links: {}, view: null, flow: 1, fresh: 1 }; if (!S.order.includes(PLAN_BOARD)) S.order.push(PLAN_BOARD); delete S.deleted[PLAN_BOARD]; cloud.dels.delete(PLAN_BOARD); cloud.idx = true; }
  const N = b.nodes, L = b.links, wantN = new Set(), wantL = new Set(); let k = 0;
  const box = (id, name, col, src, note, side) => { let n = N[id]; if (!n) n = N[id] = { id, kind: 'custom', name, sub: '', shape: 'group', col, gk: 'event', faction: '', x: k * 10, y: k * 10, note: '' }; k++;
    n.name = String(name).slice(0, 60); n.shape = 'group'; n.gk = 'event'; n.src = src; if (note) n.note = note; if (side) n.side = 1; else delete n.side; wantN.add(id); return id; };
  const unit = id => { const e = ENT[id]; if (!e) return null; if (!N[id]) N[id] = e.kind === 'cast' ? { id, kind: 'cast', cast: e.c.id, x: 0, y: 0, note: '' } : Object.assign({ id, kind: 'race', race: e.r.k, x: 0, y: 0, note: '' }, e.r.v.length > 1 ? { g: e.v.g } : {}); return id; };
  const tie = (a, b2, type, role) => { if (!a || !b2 || a === b2) return; const have = Object.values(L).find(l => l.type === type && l.a === a && l.b === b2);
    if (have) { if (have.auto) wantL.add(have.id); return; } const id = uid('l') + (k++); L[id] = { id, a, b: b2, type, dir: 'ab', label: '', s: type === 'next' ? 2 : 1, auto: 1 }; if (role) L[id].role = role; wantL.add(id); };
  let prevC = null;
  P.chapters.forEach((c, i) => {
    const cid = box('pc_' + c.id, 'Ch ' + (i + 1) + (c.name ? ' · ' + c.name : ''), i % GCOL.length, 'plan:' + c.id, '', false);
    if (prevC) tie(prevC, cid, 'next'); prevC = cid;
    if (c.boss) tie(unit(c.boss), cid, 'member', 'boss'); (c.enemies || []).forEach(u => { if (u !== c.boss) tie(unit(u), cid, 'member', 'enemy'); });
    let prevQ = null;
    c.quests.forEach(q => { const qid = box('pq_' + q.id, q.name || 'Untitled quest', i % GCOL.length, 'plan:' + c.id + ':' + q.id, q.summary || '', q.kind === 'side');
      if (q.fb) N[qid].fb = 1; else delete N[qid].fb;
      tie(qid, cid, 'member'); if (q.kind !== 'side') { if (prevQ) tie(prevQ, qid, 'next'); prevQ = qid; }
      const kills = new Set(), joins = new Set(), all = (st, f, u) => st.has(u) && (q.ends || []).every(e => (e[f] || []).includes(u));   // a role only when every ending agrees
 (q.ends || []).forEach(e => { (e.kills || []).forEach(u => kills.add(u)); (e.joins || []).forEach(u => joins.add(u)); });
      [...new Set([].concat(q.giver || [], q.cast || [], [...kills], [...joins]))].forEach(u => tie(unit(u), qid, 'member', all(kills, 'kills', u) ? 'dies' : all(joins, 'joins', u) ? 'joins' : '')); });
  });
  Object.values(N).forEach(n => { if (/^plan:/.test(n.src || '') && !wantN.has(n.id)) { delete N[n.id]; Object.values(L).forEach(l => { if (l.a === n.id || l.b === n.id) delete L[l.id]; }); } });
  Object.values(L).forEach(l => { if (l.auto && !wantL.has(l.id)) delete L[l.id]; });
  if (b.fresh) { delete b.fresh; P.chapters.forEach(c => { if (N['pc_' + c.id]) N['pc_' + c.id].fold = 1; }); }   // a new one starts with its chapters folded
  b.flow = 1; b.plan = P.t || 1; b.t = Date.now(); cloud.dirty.add(PLAN_BOARD);
  if (quiet) { saveLocal(); flushSoon(); return; }
  S.active = PLAN_BOARD; B = b; sel = null; multi.clear(); VIEW = null; ensureView(); commit({ index: true }); fit();
}
$('btnFold').addEventListener('click', () => { const ev = Object.values(B.nodes).filter(isEv), open = ev.some(n => !n.fold && membersOf(n.id).length); if (flowOn()) flowCalc(); ev.forEach(n => { if (open && FLW && !FLW.par[n.id] && membersOf(n.id).length) n.fold = 1; else delete n.fold; }); commit(); fit(); });

/* ───────── boot ───────── */
S = loadLocal(); B = S.boards[S.active];
initWhere();
$('legend').open = S.ui.legend === true && !window.matchMedia('(max-width: 860px)').matches;
ensureView(); fit(true); pushHist(); renderAll(); setSave();
requestAnimationFrame(() => { if (!drag) fit(); });
if (S.ui.story) { ST.tab = STORY_TABS.includes(S.ui.storyTab) ? S.ui.storyTab : 'map'; storyOpen(true); }
storyAtFill(); $('storyAt').addEventListener('focus', storyAtFill); $('storyAt').addEventListener('change', e => { if (e.target.value) S.ui.storyAt = e.target.value; else delete S.ui.storyAt; saveLocalSoon(); storyAtFill(); drawEdges(); });
cloudInit();
window.__ewWeb = { get state() { return S; }, gameExport, defence, hooks, cloud };
})();
