import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createApp } from '../packages/server-core/src/index.mjs';
import { createSqliteAdapter } from '../packages/server-node/src/db-sqlite.mjs';
import { startNodeServer } from '../packages/server-node/src/server.mjs';
import { projectPulse, weightBounds } from '../packages/server-core/src/pulse-data.mjs';
import { pulseScript } from '../packages/server-core/src/pulse-client.mjs';
import { pulseHtml } from '../packages/server-core/src/pulse-page.mjs';
import { sha256Hex } from '../packages/server-core/src/crypto.mjs';
import { SERVER_VERSION } from '../packages/server-core/src/http-utils.mjs';

const H = 3600000, epoch = Date.UTC(2026, 10, 16, 7, 30);
const origin = 'https://board.test';
const admin = { 'x-admin-key': 'test-only-synthetic-key' };
const auth = token => ({ authorization:'Bearer ' + token });
function fixture(t, envDefaults = {}, runtime = 'node-sqlite') {
  const db = createSqliteAdapter(':memory:');
  t.after(() => db.close());
  let now = epoch;
  const app = createApp({ db, adminKey:admin['x-admin-key'], nowFn:() => now,
    runtime, envDefaults, fetchFn:async () => { throw new Error('No external network in tests'); } });
  const req = (path, headers={}, body, method = body ? 'POST' : 'GET') =>
    app(new Request(new URL(path, origin),{method, headers:body ? {'content-type':'application/json',...headers} : headers,
      body:body ? JSON.stringify(body) : undefined}));
  async function json(path, headers=admin, body, status=200) {
    const r = await req(path,headers,body);
    const value = await r.json();
    assert.equal(r.status,status,value.error || path);
    return value;
  }
  async function join(i) {
    const email = 'member' + i + '@example.invalid';
    const r = await json('/api/admin/members',admin,
      { name:'Seat ' + i,email,role:i===1?'manager':'member' },201);
    return { token:r.token, emailHash:await sha256Hex(email), id:r.member.id };
  }
  function sync(who,i,opts={}) {
    const b = { hourMs:now-2*H, source:'cli',model:'Gemini 4 Hydrogen',
      inputTokens:100000*i,outputTokens:1000*i,cacheReadTokens:2000*i,steps:i };
    return json('/api/sync',auth(who.token),{
      deviceId:'do-not-return-device-'+i, syncedAt:now, usageThroughAt:now, lookbackDays:7,
      client:{kind:'cli',version:SERVER_VERSION,platform:'darwin'},
      account:{status:'verified',emailHash:who.emailHash},
      buckets:[b],odometer:{dbFiles:1,allTimeSteps:i,allTimeTokens:103000*i}, ...opts,
    });
  }
  const quota = overrides => json('/api/admin/master-quota',admin,{
    source:'manual',planTier:'Ultra',observedAt:now-1000,
    gemini5hPct:58,gemini5hResetAt:now+H,geminiWeeklyPct:79,geminiWeeklyResetAt:now+60*H,
    thirdParty5hPct:99,thirdParty5hResetAt:now+2*H,
    thirdPartyWeeklyPct:0,thirdPartyWeeklyResetAt:now+80*H,...overrides,
  });
  return {db,req,json,join,sync,quota,move:n=>{now+=n;}};
}

test('six enrolled accounts, real sync, idempotent replay, server projections and privacy', async t => {
  const f = fixture(t), seats = [];
  for(let i=1;i<=6;i++) seats.push(await f.join(i));
  for(const [i,s] of seats.entries()) await f.sync(s,i+1);
  await f.sync(seats[0],1);
  await f.quota();
  const d = await f.json('/api/pulse?period=7d',auth(seats[0].token));
  assert.equal(d.members.length,6);
  assert.equal(d.members.reduce((s,m)=>s+m.tokens,0),103000*21);
  assert.equal(d.members.filter(m=>m.me).length,1);
  assert.equal(d.members.find(m=>m.me).account,'verified');
  assert.equal(d.pools.gemini.weekly.left,79);
  assert.equal(d.pools.gemini.weekly.source,'manual');
  assert.equal(d.pools.gemini.five.covered,6);
  assert.equal(d.pools.thirdParty.why,'weekly-empty');
  for (const m of d.members) {
    assert.equal(m.history.length,7);
    assert.equal(m.history.at(-1),m.tokens);
    assert.equal(m.pools.gemini.used,m.seat);
    assert.deepEqual(m.pools.gemini.range,[2*m.seat,2*m.seat]);
    assert.equal(m.pools.thirdParty.range,null);
    assert.equal(m.pools.thirdParty.used,null);
  }
  const out = JSON.stringify(d);
  assert.doesNotMatch(out,/@|token_hash|do-not-return|email|deviceId|lastIp|lastCountry|accountLabel|\.invalid|memberId|userAgent/i);
  for(const s of seats) for (const id of [s.id,s.emailHash,s.token]) assert.ok(!out.includes(id));
});

test('a real second device adds activity, a different account is excluded', async t => {
  const f = fixture(t), a = await f.join(1);
  await f.sync(a,1);
  await f.sync(a,2);
  await f.sync(a,5,{account:{status:'mismatch',emailHash:'a'.repeat(64)}});
  const d = await f.json('/api/pulse');
  assert.equal(d.members[0].tokens,309000);
  assert.equal(d.members[0].account,'mismatch');
  assert.equal(d.members[0].pools.gemini.used,null);
  assert.equal(d.pools.gemini.five.state,'missing');
});

test('empty and partial sync never assigns the whole short-window spend to the first reporter',async t => {
  const f = fixture(t);
  const a=await f.join(1), b=await f.join(2);
  await f.sync(a,1); await f.quota();
  let d=await f.json('/api/pulse');
  assert.equal(d.pools.gemini.why,'coverage');
  assert.ok(d.members.every(m=>m.pools.gemini.range === null));
  assert.equal(d.members.find(m=>!m.seen).pools.gemini.used,null);
  assert.equal(d.members.find(m=>!m.seen).pools.gemini.behind,true);
  await f.sync(b,2);
  d=await f.json('/api/pulse');
  assert.equal(d.pools.gemini.why,null);
  assert.deepEqual(d.members.find(m=>m.seat===2).pools.gemini.range,[28,28]);
});

test('only a genuinely current full reading is displayed as 100%', async t => {
  const f=fixture(t);
  await f.quota({geminiWeeklyPct:100,geminiWeeklyResetAt:null});
  f.move(H+1);
  let d=await f.json('/api/pulse');
  assert.equal(d.pools.gemini.five.state,'expired');
  assert.equal(d.pools.gemini.five.left,null);
  assert.equal(d.pools.gemini.weekly.left,100);
  assert.equal(d.pools.gemini.weekly.state,'ok');
  f.move(H+1);
  d=await f.json('/api/pulse');
  assert.equal(d.pools.gemini.weekly.state,'stale');
});

test('time zone boundaries follow board days and durations use UTC epoch milliseconds',async t=>{
  const f=fixture(t,{timezoneOffsetMin:480});
  const a=await f.join(1);
  f.move(9*H); // 00:30 on the next Asia/Shanghai day.
  await f.sync(a,1);
  assert.equal((await f.json('/api/pulse')).members[0].tokens,0);
  const d=await f.json('/api/pulse?period=30d');
  assert.equal(d.members[0].tokens,103000);
  assert.equal(d.members[0].history.at(-2),103000);
  assert.equal(d.dates.at(-1),'11-17');
});

test('unknown model or absent reset time withholds the 5h calculation',async t=>{
  const f=fixture(t),a=await f.join(1);
  await f.sync(a,1,{buckets:[{source:'cli',model:'Gemini 4 Hydrogen',hourMs:epoch-H,inputTokens:10000,steps:1},
    {source:'cli',model:'New model',hourMs:epoch-H,inputTokens:10000,steps:1}]});
  await f.quota();
  assert.equal((await f.json('/api/pulse')).pools.gemini.why,'unknown-model');
  await f.quota({gemini5hResetAt:null});
  assert.equal((await f.json('/api/pulse')).pools.gemini.why,'no-reset');
});

test('hour boundaries give conservative outward bounds including all endpoint choices',()=>{
  assert.equal(weightBounds([{min:0,max:0}],10),null);
  assert.equal(weightBounds([{min:2,max:1}],10),null);
  assert.equal(weightBounds([{min:1,max:NaN}],20),null);
  assert.deepEqual(weightBounds([{min:1,max:3},{min:1,max:1}],50),[[25,37.5],[12.5,25]]);
  for (let n=1;n<=6;n++) {
    const w=Array.from({length:n},(_,i)=>({min:i%3,max:i+2}));
    const bounds=weightBounds(w,37.3);
    for (let mask=0;mask<(1<<n);mask++) {
      const x=w.map((pair,i)=>mask&(1<<i)?pair.min:pair.max), sum=x.reduce((a,b)=>a+b);
      if (!sum) continue;
      x.forEach((v,i)=>{
        const pct=37.3*v/sum;
        assert.ok(pct>=bounds[i][0]-1e-9 && pct<=bounds[i][1]+1e-9);
      });
    }
  }
});

test('one-time phone ticket works after changing IP, logout invalidates the session',async t=>{
  const f=fixture(t);
  const a=await f.join(1);
  const ticket=await f.json('/api/auth/ticket',{...auth(a.token),'x-real-ip':'192.0.2.1'},{ttlSec:300});
  const path=new URL(ticket.enterUrl).pathname+new URL(ticket.enterUrl).search;
  const r=await f.req(path,{'x-real-ip':'203.0.113.7'});
  assert.equal(r.status,302);
  assert.match(r.headers.get('set-cookie'),/HttpOnly/i);
  const cookie=r.headers.get('set-cookie').split(';')[0];
  assert.equal((await f.req(path)).status,401);
  const b=await f.json('/api/pulse',{cookie,'x-real-ip':'198.51.100.4'});
  assert.equal(b.members[0].me,true);
  assert.equal((await f.req('/api/auth/logout',{cookie,'x-requested-with':'agy-family'},{})).status,200);
  assert.equal((await f.req('/api/pulse',{cookie})).status,401);
});

test('view passwords work only via header in Pulse and are never embedded in the document',async t=>{
  const f=fixture(t,{boardViewKey:'fixture-only-value'});
  for(let i=0;i<7;i++) assert.equal((await f.req('/api/pulse')).status,401);
  assert.equal((await f.req('/api/pulse?key=fixture-only-value')).status,400);
  const d=await f.json('/api/pulse',{'x-view-key':'fixture-only-value'});
  assert.equal(d.access,'view-key');
  assert.doesNotMatch(await (await f.req('/pulse')).text(), /fixture-only-value/);
});

test('projections preserve real zero, never substitute missing values and hide account-like names',()=>{
  const d=projectPulse({generatedAt:epoch,members:[{name:'person@example.invalid',lastSeenAt:epoch}],
    masterSubscriptionQuota:{configured:true,observedAt:epoch,gemini:{weeklyPct:0,fiveHourPct:97},
      thirdParty:{weeklyPct:-1,fiveHourPct:42},windowVerified:{'3p-5h':false}}});
  assert.equal(d.pools.gemini.weekly.left,0);
  assert.equal(d.pools.gemini.why,'weekly-empty');
  assert.equal(d.pools.thirdParty.weekly.left,null);
  assert.equal(d.pools.thirdParty.five.state,'unverified');
  assert.equal(d.members[0].name,'成员 1');
});

for(const runtime of ['node-sqlite','cloudflare-workers']) {
  test(runtime + ' default access is private, anonymous data and cross-site reads denied',async t=>{
    const f=fixture(t,{},runtime);
    for(const p of ['/api/board','/api/board/export.csv','/api/pulse']) {
      assert.equal((await f.req(p)).status,401);
    }
    assert.equal((await f.req('/api/pulse',{...admin,'sec-fetch-site':'cross-site'})).status,403);
    assert.equal((await f.req('/api/pulse?period=other',admin)).status,400);
    assert.equal((await f.req('/api/pulse',admin,{})).status,405);
    const r=await f.req('/api/pulse',admin);
    assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal(r.headers.get('access-control-allow-origin'),null);
    assert.equal((await f.req('/api/pulse',admin,undefined,'HEAD')).body,null);
    await f.db.run("INSERT OR REPLACE INTO settings(key,value,updated_at) VALUES ('boardAccessMode',?,?)",[JSON.stringify('public'),epoch]);
    assert.equal((await f.json('/api/pulse',{})).access,'public');
  });
}

test('real loopback HTTP server, phone navigation, manifest, PNG, CSP, demo isolation',async t=>{
  const s=await startNodeServer({dbPath:':memory:',host:'127.0.0.1',port:0});
  t.after(()=>s.close());
  const get=path=>fetch('http://127.0.0.1:'+s.port+path,{redirect:'manual',headers:{'user-agent':'iPhone Mobile Safari'}});
  assert.equal((await get('/')).headers.get('location'),'/pulse');
  assert.match(await (await get('/?classic=1')).text(),/href="\/pulse"/);
  const r=await get('/pulse');
  assert.match(r.headers.get('content-security-policy'),/script-src 'self';/);
  assert.match(await r.text(),/pulse\/app.js/);
  assert.equal((await (await get('/pulse/manifest.webmanifest')).json()).start_url,'/pulse');
  assert.deepEqual([...new Uint8Array(await (await get('/pulse/icon.png')).arrayBuffer()).slice(0,4)],[137,80,78,71]);
  for (const path of ['/pulse/app.js','/pulse/sample.js']) new vm.Script(await (await get(path)).text());
  const sample=pulseHtml({demo:true,standalone:pulseScript(true)});
  assert.doesNotMatch(sample,/fetch\(|\/api\/|<input|<form|localStorage|sessionStorage|<script src/);
  assert.match(sample,/connect-src 'none'/);
  assert.equal((await get('/api/pulse')).status,401);
});

// Execute the production client program with a tiny, deterministic view adapter.
// This checks event logic and data flows. Physical Safari checks remain separate.
function ui(demo, fetcher) {
  const events = {}, nodes = new Map();
  const element = id => {
    if(!nodes.has(id)) nodes.set(id,{
      id, options:[], dataset:{}, hidden:false, innerHTML:'', _value:'',
      get textContent(){return this._value;}, set textContent(v){this._value=v;this.innerHTML='';},
      classList:{toggle() {}}, querySelectorAll:()=>[], contains:()=>false,
      setAttribute(k,v){ this[k]=v; },
    });
    return nodes.get(id);
  };
  const addEventListener = (type,fn) => { events[type]=fn; };
  const ctx=vm.createContext({document:{getElementById:element,addEventListener,hidden:false},
    window:{addEventListener},location:{origin}, URL, AbortController,fetch:fetcher,
    setTimeout:()=>0,clearTimeout(){},setInterval(){},
  });
  const src = pulseScript(demo).replace(/\}\)\(\);$/, `
    window.inspect = { load, makeCsv, safeCell, render, setClock:ms=>{localAt-=ms;}, get:()=>data,
      ownTicket:typeof ownTicket==='function'?ownTicket:null };
  })();`);
  vm.runInContext(src,ctx,{timeout:2000});
  return {el:element,events,api:ctx.window.inspect};
}

test('offline sample can switch windows, filter, export masked CSV and escape text',()=>{
  const {el,api}=ui(true);
  const hit=(id,data)=>el(id).onclick({target:{dataset:data}});
  assert.equal(api.get().members.length,6);
  assert.match(el('list').innerHTML,/云杉/);
  hit('tabs',{metric:'five'});
  assert.match(el('list').innerHTML,/8.4–10.1%/);
  assert.match(el('info').innerHTML,/设备尚未同步齐/);
  hit('tabs',{metric:'tokens'}); hit('period',{period:'7d'});
  assert.match(el('activity').textContent,/Token/);
  hit('issues'); assert.doesNotMatch(el('list').innerHTML,/云杉/);
  hit('issues'); hit('mask');
  assert.doesNotMatch(el('list').innerHTML,/青禾|云杉|海盐|月白|小满|南星/);
  assert.doesNotMatch(api.makeCsv(),/青禾|云杉/);
  assert.equal(api.makeCsv().split('\r\n').length,13);
  hit('mask'); api.get().members[0].name='<script>alert(1)</script>';
  api.render();
  assert.doesNotMatch(el('list').innerHTML,/<script>/);
  assert.match(el('list').innerHTML,/&lt;script&gt;/);
  for(const s of ['=1+1','+123','-50','@SUM(A1)',' \t=1','\u200b=1']) assert.ok(api.safeCell(s).startsWith('"\''));
  api.get().members[0].name='=1+1';
  assert.match(api.makeCsv(),/"'=1\+1"/);
});

const flush = () => new Promise(done=>setImmediate(done));
test('same-origin one-time link validation and no stale data after session expiry',async()=>{
  let mode='ok';
  const sample=JSON.stringify(ui(true).api.get());
  const {api,el}=ui(false,async()=> {
    if(mode==='error') throw Error('offline');
    if(mode==='out') return Response.json({authMode:'cli-only'},{status:401});
    return Response.json(JSON.parse(sample));
  });
  await flush();
  assert.match(el('list').innerHTML,/云杉/);
  const key='agt_'+'0'.repeat(48), path='/auth/enter?t='+key;
  assert.equal(api.ownTicket(origin+path),path);
  for(const url of ['https://else.test'+path,origin+path+'&next=evil',origin+'/other?t='+key,origin+path+'#anything'])
    assert.throws(()=>api.ownTicket(url));
  mode='error';await api.load();
  assert.match(el('message').textContent,/连接中断/);
  assert.equal(api.get().members.length,6);
  api.setClock(16*60000);await api.load();
  assert.equal(api.get(),null);
  assert.equal(el('list').innerHTML,''); // real DOM textContent also removes children
  mode='ok';await api.load();
  mode='out';await api.load();
  assert.equal(api.get(),null);
  assert.equal(el('gate').hidden,false);
  assert.equal(el('board').hidden,true);
});

test('an older network response cannot replace a newer period',async()=>{
  const requests=[];
  const {api,el}=ui(false,()=>new Promise(r=>requests.push(r)));
  const sample=JSON.stringify(ui(true).api.get());
  el('period').onclick({target:{dataset:{period:'30d'}}});
  requests[1](Response.json({...JSON.parse(sample),period:'30d'}));await flush();
  requests[0](Response.json(JSON.parse(sample)));await flush();
  assert.equal(api.get().period,'30d');
});
