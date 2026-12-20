#!/usr/bin/env node
// This is the only file deployed to GitHub Pages. Keep it disconnected.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pulseHtml } from './packages/server-core/src/pulse-page.mjs';
import { pulseScript } from './packages/server-core/src/pulse-client.mjs';

const html = pulseHtml({ demo:true, standalone:pulseScript(true) }).trimEnd() + '\n';
assert.match(html, /connect-src 'none'/);
assert.match(html, /仅供演示 · 模拟数据/);
assert.doesNotMatch(html, /<form\b|<input\b|\bsrc\s*=|\/api\/|\/auth\/|agyfam:|(?:agt|agf|adm|ags)_[a-z0-9]+|\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource|localStorage|sessionStorage|indexedDB)\b/i);
const dir = new URL('./docs/',import.meta.url);
const file = new URL('index.html',dir);
if (process.argv.includes('--check')) {
  assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n').trimEnd(), html.trimEnd(),
    'Run npm run build:demo to update the static preview');
} else {
  mkdirSync(dir,{recursive:true});
  writeFileSync(file, html);
}
assert.deepEqual(readdirSync(dir),['index.html'],'Only the synthetic preview belongs in docs/');
console.log('Verified a self-contained demonstration, with no data endpoint or sign-in form.');
