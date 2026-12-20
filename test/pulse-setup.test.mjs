import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { selectMemberAction, parseMemberInvite, showPhone, phoneMatrixText } from '../member.mjs';
import { encodeInviteUri, decodeInviteInput } from '../packages/core/src/invite.mjs';
import { createApp } from '../packages/server-core/src/index.mjs';
import { createSqliteAdapter } from '../packages/server-node/src/db-sqlite.mjs';
import { pulseHtml } from '../packages/server-core/src/pulse-page.mjs';
import { pulseScript } from '../packages/server-core/src/pulse-client.mjs';
import worker from '../packages/worker/src/index.mjs';

const board = 'https://family.example.test';
const example = (url = board, props = {}) => encodeInviteUri({
  url, token:'agf_' + 'a'.repeat(48), memberName:'Seat', expectedEmailHash:'b'.repeat(64), ...props,
});
async function run(...inputs) {
  const output = [], prompts = [];
  const args = await selectMemberAction(async (label,secret=false) => {
    prompts.push(secret);
    return inputs.shift();
  }, s => output.push(s));
  return { args, log:output.join('\n'), prompts };
}

test('member helper accepts a real board invite and masks its secret during confirmation',async t=>{
  const db=createSqliteAdapter(':memory:');
  t.after(()=>db.close());
  const app=createApp({db,adminKey:'fixture-only',runtime:'node-sqlite',publicBaseUrl:board});
  const result=await app(new Request(board+'/api/admin/members',{
    method:'POST',headers:{'content-type':'application/json','x-admin-key':'fixture-only'},
    body:JSON.stringify({name:'测试成员',email:'test@example.invalid'}),
  }));
  assert.equal(result.status,201);
  const { inviteUri,token }=await result.json();
  for(const id of ['1','5']) {
    const {args,log,prompts}=await run(id,inviteUri,'YES');
    assert.deepEqual(prompts,[false,true,false]);
    assert.ok(log.includes(board) && log.includes('测试成员') && log.includes('已指定家庭账号'));
    assert.ok(!log.includes(token) && !log.includes(inviteUri));
    assert.equal(args[0],'join');
    assert.equal(decodeInviteInput(args[1]).token,token);
    assert.equal(args.includes('--no-hook'),id==='5');
    assert.ok(!args.includes('--force'));
  }
});

test('join requires deliberate consent and never treats pasted flags as a command',async()=>{
  for(const input of ['','no','0','Y','cancel']) assert.deepEqual((await run('1',example(),input)).args,[]);
  for(const v of ['--force','join '+example(),example()+' --force',example()+'&x=1','agyfam://join?d=abc','']) {
    await assert.rejects(()=>run('1',v,'YES'));
  }
  const clean=parseMemberInvite(example(board,{memberName:'test\u001b[2J\u202e'}));
  assert.doesNotMatch(clean.member,/[\u001b\u202e]/);
});

test('remote joining uses HTTPS, while a same-computer board works over loopback',()=>{
  for(const blocked of ['http://remote.example.test','https://family.example.test/path']) {
    assert.throws(()=>parseMemberInvite(example(blocked)));
  }
  for(const allowed of ['http://127.0.0.1:8787','http://[::1]:8787',board]) {
    assert.equal(parseMemberInvite(example(allowed)).origin,allowed);
  }
});

test('quick actions use a read-only phone login, refresh and offline diagnostics',async()=>{
  assert.deepEqual((await run('3')).args,['phone']);
  assert.deepEqual((await run('2')).args,['sync','--refresh-quota']);
  assert.deepEqual((await run('4')).args,['doctor','--offline']);
  assert.deepEqual((await run('0')).args,[]);
  assert.deepEqual((await run('6')).args,['ls']);
  await assert.rejects(()=>run('8'));
});

test('the complete public Pages payload is a deterministic fixture without a client or user input',()=>{
  const dir=new URL('../docs/',import.meta.url);
  assert.deepEqual(readdirSync(dir),['index.html']);
  const file=readFileSync(new URL('index.html',dir),'utf8').replaceAll('\r\n','\n').trimEnd();
  assert.equal(file,pulseHtml({demo:true,standalone:pulseScript(true)}).replaceAll('\r\n','\n').trimEnd());
  assert.match(file,/connect-src 'none'/);
  assert.doesNotMatch(file,/\/api\/|\/auth\/|<input|<form|<script src=|fetch\(|localStorage|WebSocket/);
});

test('Worker preflight never grants cross-site access to Pulse or touches D1',async()=>{
  for (const p of ['/api/pulse','/api/pulse/']) {
    const res=await worker.fetch(new Request(board+p,{method:'OPTIONS',headers:{origin:'https://external.example'}}),{});
    assert.equal(res.status,204);
    assert.equal(res.headers.get('access-control-allow-origin'),null);
  }
});

test('on fresh hosted boards the release feed also needs authentication',async t=>{
  for(const runtime of ['cloudflare-workers','node-sqlite']) {
    const db=createSqliteAdapter(':memory:');
    t.after(()=>db.close());
    let checks=0;
    const app=createApp({db,runtime,adminKey:'fixture-only',fetchFn:async()=>{checks++;return Response.json({});}});
    assert.equal((await app(new Request(board+'/api/release/latest'))).status,401);
    assert.equal(checks,0);
  }
});

test('a local QR represents only the short-lived read-only ticket, never a member token',async()=>{
  const token='agf_'+'a'.repeat(48), ticket='agt_'+'b'.repeat(48);
  const enterUrl=board+'/auth/enter?t='+ticket;
  const opts={ memberships:[{url:board,token}],request:async options=>{
    assert.deepEqual(options,{url:board,token,readonly:true,ttlSec:300});
    return {ticket,scope:'member',enterUrl};
  }};
  const rows=[];
  await showPhone(()=>assert.fail(),v=>rows.push(v),opts);
  const qr=phoneMatrixText(enterUrl);
  assert.ok(qr.includes('█') && qr.includes('▀') && qr.includes('▄'));
  assert.ok(rows.includes(qr));
  assert.ok(rows.includes(enterUrl));
  assert.ok(!rows.join('').includes(token));
  const narrow=[];
  await showPhone(()=>assert.fail(),v=>narrow.push(v),{...opts,columns:20});
  assert.ok(narrow.includes(enterUrl) && !narrow.includes(qr));
});

test('a QR cannot point to a different site, use plain remote HTTP or encode an admin session',async()=>{
  const ticket='agt_'+'a'.repeat(48), token='agf_'+'a'.repeat(48);
  const enterUrl=board+'/auth/enter?t='+ticket;
  for(const [url,scope,target] of [[board,'admin',enterUrl],[board,'member',enterUrl+'#secret'],
      [board,'member',enterUrl.replace('family.','other.')],['http://family.example.test','member',enterUrl]]) {
    const opts={memberships:[{url,token}],request:async()=>({scope,ticket,enterUrl:target})};
    await assert.rejects(()=>showPhone(()=>assert.fail(),()=>assert.fail(),opts));
  }
});

test('people with multiple boards choose a destination before any login ticket is requested',async()=>{
  const target='https://two.example.test';
  const memberships=[{url:board,token:'one'},{url:target,token:'two'}];
  let count=0;
  const request=async options=>{
    count++;
    assert.equal(options.url,target);
    assert.equal(options.token,'two');
    const ticket='agt_'+'e'.repeat(48);
    return {scope:'member',ticket,enterUrl:target+'/auth/enter?t='+ticket};
  };
  await showPhone(async()=>'',()=>{},{memberships,request});
  assert.equal(count,0);
  await showPhone(async()=>'2',()=>{},{memberships,request});
  assert.equal(count,1);
});
