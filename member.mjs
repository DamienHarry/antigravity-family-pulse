#!/usr/bin/env node
// Interactive wrapper around the included client. No global npm install needed.
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { decodeInviteInput, encodeInviteUri } from './packages/core/src/invite.mjs';
import { withNodeEnvProxy } from './packages/cli/src/pending-sync.mjs';

const entry = fileURLToPath(import.meta.url);
const client = new URL('./packages/cli/bin/agy-family.mjs',import.meta.url);
const label = text => String(text).replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,36);
const menu = [
  '星衡 · 成员助手',
  '1   加入家庭组，按对话自动同步',
  '2   立即同步用量并刷新额度（所有已加入的组和已绑定主号）',
  '3   生成手机查看链接（已加入的组，单次有效，5 分钟）',
  '4   离线检查安装与自动同步',
  '5   加入家庭组，手动同步（不安装新钩子）',
  '6   查看本机已加入的组',
  '0   退出',
].join('\n');

export function parseMemberInvite(text) {
  // Do not interpret pasted commands, flags or terminal control sequences.
  const value = String(text).trim();
  if (!/^agyfam:\/\/join\?d=[\w-]{1,8192}$/.test(value)) throw Error('请只粘贴 agyfam://join?d= 开头的完整邀请码。');
  let info;
  try {
    info = decodeInviteInput(value);
    const u = new URL(info.url);
    if (u.pathname !== '/' || !/^agf_[a-f0-9]{48}$/.test(info.token) ||
        /[\x00-\x1f\x7f-\x9f]/.test(info.viewKey || '')) throw Error();
    if (u.protocol !== 'https:' && !['127.0.0.1','localhost','[::1]'].includes(u.hostname)) {
      throw Error();
    }
  } catch {
    throw Error('邀请格式或地址不正确。远程看板需要 HTTPS，请联系组长重新生成。');
  }
  const clean = { ...info, boardTitle:label(info.boardTitle), memberName:label(info.memberName) };
  return {
    origin: new URL(info.url).origin,
    member: clean.memberName || '未指定昵称',
    bound: Boolean(info.expectedEmailHash),
    invite: encodeInviteUri(clean),
  };
}

export async function selectMemberAction(ask, show) {
  show(menu);
  const choice = (await ask('\n输入编号后按回车  ')).trim();
  switch (choice) {
    case '': case '0': return [];
    case '2': return ['sync','--refresh-quota'];
    case '3':
      show('链接只供本人使用。请直接在手机打开，或粘贴到自己站点的 /pulse 登录框。不要发到群里。');
      return ['open','--joined','--readonly','--link'];
    case '4': return ['doctor','--offline'];
    case '6': return ['ls'];
    case '1': case '5': break;
    default: throw Error('编号无效，请重新运行并选择 0 至 6。');
  }
  const target = parseMemberInvite(await ask('粘贴本人邀请码后回车（输入不会显示）  ',true));
  show('\n请和组长核对看板网址  ' + target.origin);
  show('成员  ' + target.member + (target.bound ? ' · 已指定家庭账号' : ' · 未绑定邮箱，切换账号可能混算'));
  show('加入后会在本机保存凭据，并向上面的网站提交用量、账号核对状态与设备信息。');
  show('获准查看的成员能看到彼此的用量。只在你信任这个看板并同意共享时加入。');
  if (choice === '1') show('将配置本机 Antigravity 钩子和状态栏。组长启用限制时，钩子可暂停超额请求。请保留此目录。');
  else show('请用选项 2 定期手动同步。已安装的钩子仍会保留。');
  if (!/^yes$/i.test((await ask('确认加入请输入 YES，直接回车取消  ')).trim())) {
    show('已取消，尚未加入。');
    return [];
  }
  return ['join',target.invite,...(choice === '5' ? ['--no-hook'] : [])];
}

async function main() {
  if (process.argv.includes('--help')) { console.log(menu); return; }
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error('请从电脑的交互式终端运行 node member.mjs。');
  // Initialize proxy support before asking for an invite so the operating
  // system never gets an invite in the command line of a new process.
  const env = withNodeEnvProxy();
  if (env !== process.env && !process.execArgv.includes('--use-env-proxy')) {
    const child = spawnSync(process.execPath,[...process.execArgv,entry],{stdio:'inherit',env});
    process.exitCode = child.status ?? 1;
    return;
  }
  let muted = false;
  const output = new Writable({write(chunk,_,done) { if (!muted) process.stdout.write(chunk); done(); }});
  const ui = createInterface({input:process.stdin,output,terminal:true,historySize:0});
  ui.on('SIGINT', () => { ui.close(); process.exitCode = 130; });
  const ask = async (prompt, secret=false) => {
    if (!secret) return ui.question(prompt);
    process.stdout.write(prompt);
    muted = true;
    try { return await ui.question(''); }
    finally { muted = false; process.stdout.write('\n'); }
  };
  let args;
  try { args = await selectMemberAction(ask, line => console.log(line)); }
  finally { ui.close(); }
  if (args.length) {
    process.argv = [process.execPath,fileURLToPath(client),...args];
    await import(client.href);
  }
}
if (process.argv[1] && resolve(process.argv[1]) === entry) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
