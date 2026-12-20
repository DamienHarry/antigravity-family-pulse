#!/usr/bin/env node
// Single-computer launcher. Remote groups should use the HTTPS deployment guide.
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { randomBytes } from 'node:crypto';

const [major,minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error('需要 Node.js 22.13 或更新版本。推荐安装 Node.js 24 LTS。');
  process.exit(1);
}
const args = process.argv.slice(2);
if (args.some(x => x !== '--demo')) {
  console.error('用法  node start.mjs [--demo]');
  process.exit(2);
}
const demo = args.includes('--demo');
const { startNodeServer } = await import('./packages/server-node/src/server.mjs');
const dbPath = demo ? ':memory:' : join(homedir(), '.antigravity-family-pulse', 'board.db');
const port = Number(process.env.PULSE_PORT || 8787);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PULSE_PORT 必须为有效端口。');

const server = await startNodeServer({
  host:'127.0.0.1', port, dbPath, publicBaseUrl:'', trustProxy:false,
  adminKey:randomBytes(32).toString('hex'), installSignalHandlers:true,
  envDefaults:{boardAccessMode:'cli-only',disableUpdateCheck:true},
  disableBackgroundJobs:demo,
}).catch(error => {
  console.error(error.code === 'EADDRINUSE' ? '端口已被占用。请关闭旧窗口或更改 PULSE_PORT。' :
    '启动失败，请检查 Node.js 版本与个人目录写入权限。');
  process.exit(1);
});
const base = 'http://127.0.0.1:' + server.port;
async function loginLink() {
  // Only an interactive local terminal should ever see a one-use administrator link.
  if (!process.stdin.isTTY || !process.stdout.isTTY || demo) return;
  try {
    const response = await fetch(base + '/api/auth/ticket', {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(10000),
      headers:{'X-Admin-Key':server.adminKey,'Content-Type':'application/json'},
      body:JSON.stringify({ttlSec:300}),
    });
    if (!response.ok) throw new Error();
    const { ticket } = await response.json();
    if (!/^agt_[a-f0-9]{32,96}$/.test(ticket)) throw new Error();
    console.log('\n请在本机浏览器打开下面的一次性管理链接，5 分钟内有效。请勿转发或截图。');
    console.log(base + '/auth/enter?t=' + ticket);
  } catch {
    console.error('暂时无法生成链接。按回车重试。');
  }
}
console.log('\n星衡 · Antigravity Family Pulse');
console.log('模拟演示  ' + base + '/pulse/demo');
if (!demo) {
  await loginLink();
  console.log('\n登录后打开  ' + base + '/pulse');
  console.log('仅限本机使用。多人跨网络访问请按 README 的 HTTPS 部署步骤操作。');
  if (process.stdin.isTTY && process.stdout.isTTY) {
    console.log('按回车可重新生成一次性管理链接。');
    const ui = createInterface({input:process.stdin,terminal:false});
    ui.on('line',loginLink);
  }
}
console.log('保持窗口开启，按 Ctrl+C 停止。');
