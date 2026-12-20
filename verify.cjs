#!/usr/bin/env node
'use strict';
// Keep local tests away from real member profiles. This process guard only
// applies to the test suite and inherited Node subprocesses. It is not an OS
// sandbox. Continue to review untrusted changes before running their tests.
const { join, dirname, delimiter } = require('node:path');
const { tmpdir } = require('node:os');
const { mkdirSync, mkdtempSync, rmSync, readdirSync } = require('node:fs');
const { spawnSync } = require('node:child_process');

function installTestGuard() {
  const net = require('node:net');
  const tls = require('node:tls');
  const local = h => ['127.0.0.1','::1','[::1]'].includes(h);
  function denied() {
    return Object.assign(new Error('External network disabled for tests'),{code:'ENETUNREACH'});
  }
  const http = globalThis.fetch;
  globalThis.fetch = async (target,init) => {
    const url = new URL(target instanceof Request ? target.url : String(target));
    if (url.protocol !== 'http:' || !local(url.hostname)) throw denied();
    return http(target,init);
  };
  const connect = net.Socket.prototype.connect;
  net.Socket.prototype.connect = function (...args) {
    const conf = Array.isArray(args[0]) ? args[0][0] : args[0];
    const host = typeof conf === 'object' ? conf?.host : args[1];
    if (!local(host)) throw denied();
    return connect.apply(this,args);
  };
  tls.connect = function () { throw denied(); };
  require('node:module').syncBuiltinESMExports();
}

function verify() {
  const pulse = process.argv.includes('--pulse');
  const tests = readdirSync(join(__dirname,'test'))
    .filter(f => f.endsWith('.test.mjs') && (!pulse || f.startsWith('pulse')))
    .sort().map(f => join('test',f));
  if (tests.length < 2) throw Error('Missing test files. Extract the entire project before running tests.');
  // The POSIX simulation of Windows .cmd launchers needs an ASCII base
  // for its fallback directory. The fixture itself still exercises spaces
  // and Unicode, as does the repository path when extracted there.
  const base = tmpdir();
  const testRoot = process.platform !== 'win32' && /[^A-Za-z0-9_./-]/.test(base) ? '/tmp' : base;
  const scratch = mkdtempSync(join(testRoot,'family-pulse-tests-'));
  try {
    const home = join(scratch,'home');
    const temp = join(scratch,'tmp');
    const roaming = join(home,'AppData','Roaming');
    const appLocal = join(home,'AppData','Local');
    for (const dir of [home,temp,roaming,appLocal]) mkdirSync(dir,{recursive:true});
    const env = {
      HOME:home, USERPROFILE:home, APPDATA:roaming, LOCALAPPDATA:appLocal,
      TMPDIR:temp, TEMP:temp, TMP:temp, TZ:'UTC', LANG:'C.UTF-8',
      PATH:[dirname(process.execPath),process.env.PATH].filter(Boolean).join(delimiter),
      NODE_OPTIONS:'--require="' + __filename.replaceAll('\\','/') + '"',
    };
    for (const k of ['SystemRoot','WINDIR','ComSpec','PATHEXT']) {
      if (process.env[k]) env[k] = process.env[k];
    }
    const run = spawnSync(process.execPath,['--test','--test-concurrency=3',...tests],
      {cwd:__dirname,env,stdio:'inherit'});
    if (run.error) throw run.error;
    return run.status ?? 1;
  } finally {
    rmSync(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:150});
  }
}
if (require.main === module) process.exitCode = verify();
else installTestGuard();
