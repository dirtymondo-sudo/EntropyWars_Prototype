#!/usr/bin/env node
// sprite-ai.js — Sprite AI (sprite-ai.art) from a cloud thread, on the JOBS route (2026-12-08).
//
// Sprite AI closed its per-tool routes on 2026-12-08 (POST /api/sprites, /api/sprites/import, /api/animations,
// /api/restyles, ... now answer 410 route_closed). Every tool now starts with POST /api/jobs/{kind} (202 + an id)
// and its result is read with GET /api/jobs/{id} (poll while status is "processing", Retry-After seconds apart).
// The request bodies did not change. Docs: https://sprite-ai.art/docs/api-reference
//
// Auth: the cloud proxy injects mondo's key for host `sprite-ai.art` (NOT `www.`), so no key is sent from here.
// Outside the cloud set SPRITE_AI_KEY=sai_sk_... (never commit it).
//
// Usage:
//   node sprite-ai.js balance
//   node sprite-ai.js import <in.png> [title]                 -> prints the new sprite id (free)
//   node sprite-ai.js run <kind> '<json body>' [out.png]       -> starts a job, waits, saves the PNG / sheet
//        kinds: image-gen import animate restyle combine touch-up rotate normal-map bg-remove-standard bg-remove-refined
//   node sprite-ai.js job <id> [out.png]                       -> reads one job (and saves its PNG when done)
//   node sprite-ai.js download <sprite id> <out.png>           -> GET /api/sprites/{id}/download (no key)
// Example (the race-sprite recipe, docs/notes/models-assets.md "THE PIXEL SPRITES FROM SPRITE AI"):
//   id=$(node sprite-ai.js import cut128.png "my unit")
//   node sprite-ai.js run restyle '{"source_generation_id":"'$id'","mode":"restyle","tier":"normal",
//        "palette_extras":4,"custom_prompt":"..."}' out.png
// The MCP server (https://sprite-ai.art/api/mcp, tools sprite_import / sprite_restyle / ...) stays open too.
'use strict';
const fs = require('fs');
const crypto = require('crypto');

const BASE = process.env.SPRITE_AI_BASE || 'https://sprite-ai.art';
const KEY = process.env.SPRITE_AI_KEY || '';

// curl, not fetch: Node's fetch skips the cloud proxy, and the proxy is what adds the key.
async function api(method, path, body, extraHeaders) {
  const { execFileSync } = require('child_process');
  const args = ['-sS', '-X', method, BASE + path, '-H', 'Content-Type: application/json', '-D', '-', '--max-time', '120'];
  for (const [k, v] of Object.entries(extraHeaders || {})) args.push('-H', k + ': ' + v);
  if (KEY) args.push('-H', 'Authorization: Bearer ' + KEY);
  if (body) args.push('--data-binary', '@-');
  const out = execFileSync('curl', args, { input: body ? JSON.stringify(body) : '', maxBuffer: 256 << 20 }).toString();
  const cut = out.search(/\r?\n\r?\n(?!HTTP\/)/);
  const head = cut >= 0 ? out.slice(0, cut) : out;
  const text = cut >= 0 ? out.slice(cut).trim() : '';
  const codes = [...head.matchAll(/^HTTP\/[\d.]+ (\d+)/gm)];
  const status = codes.length ? Number(codes[codes.length - 1][1]) : 0;
  const ra = /^retry-after:\s*(\d+)/im.exec(head);
  let json; try { json = JSON.parse(text); } catch (e) { json = { raw: text.slice(0, 400) }; }
  return { status, json, retryAfter: ra ? Number(ra[1]) : 0 };
}

const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

// Start any tool as a job; one Idempotency-Key per start so a retried start never charges twice.
async function start(kind, body) {
  const key = crypto.randomUUID();
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await api('POST', '/api/jobs/' + kind, body, { 'Idempotency-Key': key });
    if (r.status === 202 || r.status === 200) return r.json.id;
    if (r.status >= 500 || r.status === 429) { await sleep(2 + attempt * 3); continue; }
    throw new Error(`start ${kind}: HTTP ${r.status} ${JSON.stringify(r.json).slice(0, 400)}`);
  }
  throw new Error(`start ${kind}: gave up after retries`);
}

async function wait(id, firstWait) {
  let w = firstWait || 4;
  for (let i = 0; i < 200; i++) {
    await sleep(w);
    const r = await api('GET', '/api/jobs/' + id);
    if (r.status === 404) throw new Error('job ' + id + ' not found');
    if (r.status >= 500 || r.status === 429) { w = 5; continue; }
    if (r.json.status !== 'processing' && r.json.status !== 'queued' && r.json.status !== 'running') return r.json;
    w = r.retryAfter || 4;
  }
  throw new Error('job ' + id + ' still running after the wait');
}

function savePng(job, out) {
  if (!out || !job.image) return false;
  const b64 = job.image.pngBase64 || job.image.spritesheetBase64;
  if (!b64) return false;
  fs.writeFileSync(out, Buffer.from(b64, 'base64'));
  return true;
}

async function main() {
  const [cmd, a, b, c] = process.argv.slice(2);
  if (cmd === 'balance') { console.log(JSON.stringify((await api('GET', '/api/balance')).json)); return; }
  if (cmd === 'import') {
    const img = fs.readFileSync(a).toString('base64');
    const id = await start('import', { image: 'data:image/png;base64,' + img, title: b || 'Imported sprite', asset_type: 'character' });
    const job = await wait(id, 2);
    if (job.status !== 'completed') throw new Error('import failed: ' + JSON.stringify(job));
    console.log(job.id || id); return;
  }
  if (cmd === 'run') {
    const id = await start(a, JSON.parse(b));
    console.error('job ' + id + ' started (' + a + ')');
    const job = await wait(id, a === 'animate' ? 6 : 4);
    if (job.status !== 'completed') { console.error(JSON.stringify(job)); process.exit(2); }
    const saved = savePng(job, c);
    const meta = Object.assign({}, job); delete meta.image;
    console.log(JSON.stringify(meta) + (saved ? '  -> ' + c : '')); return;
  }
  if (cmd === 'job') {
    const r = await api('GET', '/api/jobs/' + a);
    const saved = r.json.status === 'completed' && savePng(r.json, b);
    const meta = Object.assign({}, r.json); delete meta.image;
    console.log(JSON.stringify(meta) + (saved ? '  -> ' + b : '')); return;
  }
  if (cmd === 'download') {
    require('child_process').execFileSync('curl', ['-sSf', '-o', b, BASE + '/api/sprites/' + a + '/download']);
    console.log(b); return;
  }
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n'));
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
