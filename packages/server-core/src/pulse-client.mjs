// External scripts keep the live shell compatible with script-src 'self'.
// The sample contains the same rendering logic, without the live networking code.
const render = String.raw`
'use strict';
const $ = id => document.getElementById(id);
const names = { gemini: 'Gemini', thirdParty: 'Claude / GPT' };
const periods = { today:'今天', '7d':'近 7 天', '30d':'近 30 天' };
const reasons = {
  coverage:'设备尚未同步齐', 'no-matching-usage':'暂无对应上报记录', missing:'暂无读数',
  expired:'已到重置时间，待刷新', unverified:'来源待核对', 'unverified-quota':'来源待核对',
  stale:'读数已过期', 'stale-quota':'读数已过期', 'no-reset':'缺少重置时间',
  'no-range':'记录范围不足', 'unknown-model':'模型或权重未识别', 'weekly-empty':'本周额度已用完',
};
const origins = { manual:'手工录入', cli:'官方 CLI', status:'官方状态栏', sync:'同步读数' };
let data = null, metric = 'week', period = 'today', masked = false, issues = false;
let localAt = 0, selected = 'seat', paused = false;
const text = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[c]);
const nice = n => Number(n.toFixed(1)).toString();
const pc = n => n == null ? '—' : nice(n) + '%';
const width = n => Math.max(0, Math.min(100, Number(n) || 0));
const tokens = n => n >= 1e9 ? nice(n / 1e9) + 'B' : n >= 1e6 ? nice(n / 1e6) + 'M' : n >= 1000 ? nice(n / 1000) + 'K' : String(n);
const serverTime = () => data.at + Math.max(0, Date.now() - localAt);
const pill = (value, mode = '') => '<span class="pill ' + mode + '">' + text(value) + '</span>';
const who = m => masked ? '成员 ' + m.seat : m.name;
const human = t => new Date(t).toLocaleString('zh-CN', { month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false });
function duration(ms) {
  const min = Math.ceil(ms / 60000);
  if (min < 1) return '不足 1 分钟';
  if (min < 60) return min + ' 分钟';
  const hours = Math.floor(min / 60);
  return hours >= 24 ? Math.floor(hours / 24) + ' 天 ' + hours % 24 + ' 时' : hours + ' 时 ' + min % 60 + ' 分';
}
function ago(time) {
  if (!time) return '尚未同步';
  const elapsed = serverTime() - time;
  return elapsed < 60000 ? '刚刚' : duration(elapsed) + '前';
}
function status(win) {
  if (win.state !== 'ok') return win.state;
  if (win.reset && win.reset <= serverTime()) return 'expired';
  return serverTime() - win.observed > data.staleMs ? 'stale' : 'ok';
}
const available = win => status(win) === 'ok';
const weeklyOut = pool => available(pool.weekly) && pool.weekly.left === 0;
function rangeLabel(r) {
  return !r ? '—' : r[0] === r[1] ? pc(r[0]) : nice(r[0]) + '–' + pc(r[1]);
}
function bar(value, high, danger) {
  if (value == null) return '<div class="track empty" aria-hidden="true"></div>';
  const rest = width(high) - width(value);
  return '<div class="track" aria-hidden="true"><i class="' + (danger ? 'danger' : '') + '" style="width:' +
    width(value) + '%"></i>' + (rest > 0 ? '<i class="hatch" style="width:' + rest + '%"></i>' : '') + '</div>';
}
function slot(w, label, blocked) {
  const fresh = available(w), usable = fresh && !blocked;
  const low = usable && w.left <= 20;
  const line = blocked ? '周额度已用完' : !fresh ? reasons[status(w)] :
    w.reset ? duration(w.reset - serverTime()) + '后重置' : '暂无重置时间';
  return '<div class="window"><div class="sub">' + label + '剩余</div><strong class="metric' +
    (low ? ' low' : '') + '">' + (usable ? nice(w.left) + '<small>%</small>' : '—') + '</strong>' +
    bar(usable ? w.left : null, null, low) + '<div class="mini">' + text(line) + '</div></div>';
}
function reading(w, label) {
  const note = [];
  if (w.left != null) note.push(pc(w.left) + ' · ' + origins[w.source]);
  if (w.observed && w.left != null) note.push(human(w.observed) + ' 采集');
  if (w.reset) note.push(human(w.reset) + ' 重置');
  if (w.expected) note.push('同步覆盖 ' + w.covered + '/' + w.expected);
  if (!available(w)) note.push(reasons[status(w)]);
  if (w.reason && available(w)) note.push(reasons[w.reason]);
  if (w.unassigned) note.push(pc(w.unassigned) + ' 尚未归属');
  if (w.awaiting) note.push(pc(w.awaiting) + ' 等待补传');
  return '<p><b>' + label + '</b>　' + text(note.join(' · ')) + '</p>';
}
function poolCard(key) {
  const p = data.pools[key], w = p.weekly, f = p.five;
  const ok = [w, f].filter(available);
  const low = ok.some(v => v.left <= 20), empty = ok.some(v => v.left === 0);
  const limited = !ok.length ? pill('待同步') : empty ? pill('已用完', 'bad') :
    low ? pill('余额较低', 'warn') : ok.length === 1 ? pill('部分读数') : pill('读数有效','good');
  const manual = ok.some(v => v.source === 'manual');
  const freshness = ok.length ? (manual ? '含手工读数 · ' : '') + '采集于 ' +
    ago(Math.min(...ok.map(v => v.observed))) + ' · 详情' : '查看同步原因';
  return '<section class="pool ' + (key === 'gemini' ? '' : 'third') + '"><div class="spread">' +
    '<h2 class="row pool-title"><i class="model-symbol" aria-hidden="true"></i>' + names[key] + '</h2>' + limited + '</div>' +
    '<div class="windows">' + slot(w, '本周', false) + slot(f, '5 小时', weeklyOut(p)) + '</div>' +
    '<details data-id="' + key + '"><summary>' + text(freshness) + '</summary><div class="diagnosis">' +
    reading(w, '周池') + reading(f, '5 小时') + '</div></details></section>';
}
function memberIssue(m) {
  if (m.account === 'mismatch') return '账号不符';
  if (m.locked) return '已限制';
  if (!m.seen) return '待接入';
  for (const k of Object.keys(names)) {
    const p = m.pools[k];
    if (available(data.pools[k].weekly) && p.status === 'over') return '超出约定';
  }
  if (Object.values(m.pools).some(p => p.behind || p.shortBehind)) return '待补传';
  if (m.presence === 'offline') return '长时间未同步';
  if (m.account === 'unknown') return '账号待核对';
  if (m.account === 'unbound') return '未绑定账号';
  return '';
}
function usage(m, k) {
  const p = m.pools[k], pool = data.pools[k];
  const used = available(pool.weekly) ? p.used : null;
  const range = available(pool.five) && !weeklyOut(pool) ? p.range : null;
  return { used, range };
}
function meter(m, key) {
  const p = m.pools[key], pool = data.pools[key], five = metric === 'five';
  const { used, range } = usage(m, key);
  let label, value, upper, note;
  const over = !five && used != null && p.status === 'over';
  if (five) {
    label = rangeLabel(range); value = range?.[0]; upper = range?.[1];
    note = range ? (range[0] === range[1] ? '占 5 小时池' : '估计区间') :
      !m.seen ? '尚未接入' : !available(pool.five) ? reasons[status(pool.five)] : reasons[pool.why] || '待核对';
  } else {
    value = used; label = pc(used);
    note = used == null ? (!m.seen ? '尚未接入' : !available(pool.weekly) ? reasons[status(pool.weekly)] : '待核对') :
      p.unlimited ? '不设上限' : p.cap == null ? '占周池' :
        (p.provisional ? '暂估' : over ? '超出' : p.status === 'full' ? '已达' : '约定') + ' · ' + pc(p.cap);
  }
  return '<div class="meter ' + (key === 'gemini' ? '' : 'third') + '"><div class="meter-label"><span>' + names[key] +
    '</span><strong>' + label + '</strong></div>' + bar(value, upper, over) + '<span class="mini tag' +
    (over ? ' exceed' : '') + '">' + text(note) + '</span></div>';
}
function numberCell(title, stat, share) {
  return '<div class="meter"><div class="meter-label"><span>' + title + '</span><strong>' + text(stat) +
    '</strong></div>' + bar(share) + '<span class="mini">' + (share == null ? '暂无占比' : '占上报量 ' + pc(share)) + '</span></div>';
}
function member(m, total, steps) {
  const issue = memberIssue(m);
  const id = 'seat-' + m.seat;
  const badge = issue ? pill(issue, issue === '超出约定' ? 'bad' : 'warn') :
    pill(m.presence === 'online' ? '近期同步' : '空闲', m.presence === 'online' ? 'good' : '');
  const dayMax = Math.max(1, ...m.history);
  const chart = m.history.map((v, i) => '<div aria-label="' + text(data.dates[i]) + ' ' + v + ' Token"><small>' +
    tokens(v) + '</small><i style="height:' + Math.max(1, Math.round(63 * v / dayMax)) + 'px"></i><small>' +
    text(data.dates[i].slice(-2)) + '</small></div>').join('');
  const showTokens = metric === 'tokens';
  const meters = showTokens ?
    numberCell(periods[data.period] + ' Token', tokens(m.tokens), total > 0 ? m.tokens * 100 / total : null) +
    numberCell('交互轮数', m.steps.toLocaleString(), steps > 0 ? m.steps * 100 / steps : null) :
    meter(m, 'gemini') + meter(m, 'thirdParty');
  const detail = Object.keys(names).map(k => {
    const p = m.pools[k], u = usage(m, k);
    const ratio = p.cap && !p.unlimited && u.used != null ? u.used * 100 / p.cap : null;
    const tags = [names[k] + (p.provisional ? ' 暂估' : ''), '占周池 ' + pc(u.used)];
    if (ratio != null) tags.push('占个人约定 ' + pc(ratio));
    if (p.cap === 0) tags.push('未分配周份额');
    tags.push('5 小时 ' + rangeLabel(u.range));
    if (p.behind || p.shortBehind) tags.push('等待设备补传');
    return '<p class="sub">' + text(tags.join(' · ')) + '</p>';
  }).join('');
  const account = { verified:'已核对', mismatch:'账号不符，请切回家庭账号', unknown:'待核对账号', unbound:'未绑定账号，切号可能混算' };
  const trend = data.dates.length ? text(data.dates[0] + ' 至 ' + data.dates[data.dates.length - 1]) : '';
  return '<details class="member" data-id="' + id + '"><summary><div class="person">' +
    '<span class="avatar a' + m.seat + '">' + String(m.seat).padStart(2,'0') + '</span>' +
    '<div><b>' + text(who(m)) + (m.me && !masked ? ' · 我' : '') + '</b><div class="mini">' + badge +
    '</div></div></div>' + meters + '<div class="tok"><b>' + (showTokens ? m.devices + ' 台' : tokens(m.tokens)) +
    '</b><small>' + (showTokens ? '已接入' : periods[data.period] + ' Token') + '</small></div></summary>' +
    '<div class="drill"><div class="subcard"><h3>用量明细</h3>' +
    '<p class="sub">' + (!masked && m.manager ? '组长 · ' : '') + text(account[m.account]) + ' · ' + m.devices + ' 台 · ' + text(ago(m.seen)) + '</p>' + detail +
    '<p class="mini">' + periods[data.period] + ' · ' + m.tokens.toLocaleString() + ' Token · ' + m.steps.toLocaleString() + ' 轮</p>' +
    '<div class="stats">' + [['输入',m.input],['输出',m.output],['缓存读取',m.cache]].map(([k,v]) =>
      '<div><small>' + k + '</small><br><b>' + v.toLocaleString() + '</b></div>').join('') + '</div>' +
    (m.models.length && !masked ? '<p class="mini">主要模型　' + m.models.map(text).join(' · ') + '</p>' : '') + '</div>' +
    '<div class="subcard"><h3>近七天上报的 Token</h3><p class="mini">' + trend + ' · 按看板时区</p>' +
    (chart ? '<div class="chart">' + chart + '</div>' : '<p class="sub">暂无趋势</p>') + '</div></div></details>';
}
function noticeLine() {
  const notes = [];
  if (data.access === 'public') notes.push('当前部署允许匿名查看。建议组长改为仅限登录访问。');
  if (!data.members.length) notes.push('还没有成员。请在完整看板添加自己的席位，再逐个邀请家人。');
  if (data.mode !== 'subscription') notes.push('尚未取得可分摊的周额度。可先选 Token 查看上报记录。');
  for (const k of Object.keys(names)) {
    const p = data.pools[k], w = p.weekly;
    if (metric === 'five') {
      const why = weeklyOut(p) ? 'weekly-empty' : !available(p.five) ? status(p.five) : p.why;
      if (why) notes.push(names[k] + ' · ' + (reasons[why] || '待核对') + '。');
    } else if (metric === 'week') {
      if (w.unassigned || w.awaiting || w.warning) {
        const gap = [w.unassigned && pc(w.unassigned) + ' 未归属', w.awaiting && pc(w.awaiting) + ' 待补传'].filter(Boolean);
        notes.push(names[k] + ' · ' + (gap.join('，') || '部分消耗归属不明') + '。');
      } else if (w.reason && available(w)) notes.push(names[k] + ' · ' + reasons[w.reason] + '。');
    }
  }
  const n = data.members.filter(m => (m.pools.gemini.behind || m.pools.thirdParty.behind)).length;
  if (n && metric === 'week') notes.push('还有 ' + n + ' 人未同步齐，暂估结果可能变化。');
  return notes.length ? '<div class="note warn">' + notes.map(text).join(' ') + '</div>' : '';
}
function updateList(root, html) {
  const expanded = new Set([...root.querySelectorAll('details[open]')].map(e => e.dataset.id));
  const focusID = root.contains(document.activeElement) && document.activeElement.closest('details')?.dataset.id;
  root.innerHTML = html;
  root.querySelectorAll('details').forEach(d => {
    if (expanded.has(d.dataset.id)) d.open = true;
    if (focusID === d.dataset.id) d.querySelector('summary').focus({ preventScroll:true });
  });
}
function toggleBtn(id, value, title) {
  const b = $(id);
  b.setAttribute('aria-pressed', String(value));
  b.classList.toggle('on', value);
  b.textContent = title;
}
function groupButtons(id, attr, value) {
  $(id).querySelectorAll('button').forEach(el => el.setAttribute('aria-pressed', String(el.dataset[attr] === value)));
}
function ordering(a,b) {
  if (selected === 'seat') return a.seat - b.seat;
  if (selected === 'tokens') return b.tokens - a.tokens || a.seat - b.seat;
  if (selected === 'sync') return (a.seen || 0) - (b.seen || 0) || a.seat - b.seat;
  const score = m => {
    const u = usage(m,selected);
    return (metric === 'five' ? u.range?.[1] : u.used) ?? -1;
  };
  return score(b) - score(a) || a.seat - b.seat;
}
function render() {
  if (!data) return;
  $('board').hidden = false;
  $('mask').hidden = false;
  $('updated').textContent = demo ? '仅供演示 · 模拟数据' : '看板更新于 ' + human(data.at);
  updateList($('cards'), Object.keys(names).map(poolCard).join(''));
  const total = data.members.reduce((n,m) => m.tokens + n,0);
  const steps = data.members.reduce((n,m) => m.steps + n,0);
  const visible = data.members.filter(m => !issues || memberIssue(m)).sort(ordering);
  const cnt = data.members.filter(memberIssue).length;
  const online = data.members.filter(m => m.presence === 'online').length;
  $('memberTitle').textContent = '成员用量 · ' + data.members.length + ' 人';
  $('caption').textContent = metric === 'week' ? '估计占整个周池的比例 · 横条按全池 100% 显示' :
    metric === 'five' ? '占 5 小时池的估计范围 · 斜纹为不确定部分' :
    '仅含已接入设备的上报记录，按看板时区汇总';
  $('activity').textContent = tokens(total) + ' Token · ' + steps.toLocaleString() + ' 轮 · ' + online + ' 人近期同步';
  $('info').innerHTML = noticeLine();
  $('tokenPeriod').hidden = metric !== 'tokens';
  groupButtons('tabs','metric',metric);
  groupButtons('period','period',data.period);
  toggleBtn('mask',masked, masked ? '显示姓名' : '隐去姓名');
  toggleBtn('issues',issues, issues ? '显示全部' : '只看提醒 ' + cnt);
  $('issues').disabled = !cnt && !issues;
  $('issues').title = issues ? '显示所有成员' : '只看需要关注的成员';
  $('sort').value = selected;
  for (const opt of $('sort').options) {
    if (names[opt.value]) {
      opt.disabled = metric === 'tokens';
      opt.textContent = (opt.value === 'gemini' ? 'Gemini' : '第三方') + (metric === 'five' ? '上界降序' : '降序');
    }
  }
  $('report').disabled = visible.length === 0;
  updateList($('list'), visible.length ? visible.map(m => member(m,total,steps)).join('') :
    '<p class="panel sub">' + (issues ? '当前没有符合筛选的成员。' : '等待第一位成员加入。') + '</p>');
}
function safeCell(value) {
  let s = String(value ?? '').replace(/[\r\n\t]/g, ' ');
  if (/^[\s\u200B-\u200F\uFEFF]*[=+\-@＝＋－＠]/u.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g,'""') + '"';
}
function makeCsv() {
  const table = [['看板更新 UTC','成员','时段','Token','轮数','最近同步 UTC','模型池','周池剩余 %','周占用估计 %','约定 %','状态','5h 剩余 %','5h 下界 %','5h 上界 %','5h 说明']];
  for (const m of data.members.filter(m => !issues || memberIssue(m)).sort(ordering)) {
    for (const k of Object.keys(names)) {
      const p = data.pools[k], item = m.pools[k], u = usage(m,k);
      table.push([new Date(data.at).toISOString(),who(m),periods[data.period],m.tokens,m.steps,
        m.seen ? new Date(m.seen).toISOString() : '',names[k],available(p.weekly) ? p.weekly.left : '',u.used,item.cap,
        u.used == null ? '待核对' : item.provisional ? '暂估' : '估算',
        available(p.five) && !weeklyOut(p) ? p.five.left : '',u.range?.[0],u.range?.[1],
        u.range ? '估算' : reasons[p.why] || '待核对']);
    }
  }
  return '\uFEFF' + table.map(row => row.map(safeCell).join(',')).join('\r\n');
}
$('report').onclick = () => {
  if (!data) return;
  const url = URL.createObjectURL(new Blob([makeCsv()], {type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'family-pulse-' + (demo ? 'demo-' : '') + data.period + '.csv';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url),30000);
};
$('mask').onclick = () => { masked = !masked; render(); };
$('issues').onclick = () => { issues = !issues; render(); };
$('sort').onchange = e => { selected = e.target.value; render(); };
$('tabs').onclick = e => {
  if (!e.target.dataset.metric) return;
  metric = e.target.dataset.metric;
  if (metric === 'tokens' && names[selected]) selected = 'tokens';
  render();
};
$('period').onclick = e => {
  if (!e.target.dataset.period || period === e.target.dataset.period) return;
  period = e.target.dataset.period;
  load();
};
function message(value, cls='warn') {
  $('message').hidden = !value;
  $('message').textContent = value;
  $('message').className = 'note ' + cls;
}
`;

const live = String.raw`
let key = '', accessMode = '', pending = null, seq = 0, failures = 0, timer = 0;
function cancel() {
  ++seq;
  clearTimeout(timer);
  pending?.abort();
  pending = null;
}
function forget() {
  cancel();
  data = null; key = ''; failures = 0;
  $('board').hidden = $('mask').hidden = true;
  $('access').value = '';
  for (const id of ['list','cards','info','activity','updated','memberTitle']) $(id).textContent = '';
}
function gate(mode, err = '') {
  forget();
  accessMode = mode;
  const password = mode === 'view-key';
  $('intro').textContent = password ? '向组长索取看板的查看密码。密码只保留在当前页面内存中。' :
    '在已接入的电脑上打开成员助手（Member-Windows.cmd 或 node member.mjs），选 3。用手机相机扫码，或把本人一次性链接粘贴到这里。';
  $('keyLabel').textContent = password ? '看板查看密码' : '一次性登录链接';
  $('gate').hidden = false;
  $('refresh').hidden = false;
  $('refresh').disabled = false;
  message(err);
}
function http(ms=14000) {
  const c = new AbortController();
  const id = setTimeout(() => c.abort(), ms);
  return { signal:c.signal, abort:() => c.abort(), finish:() => clearTimeout(id) };
}
function schedule() {
  clearTimeout(timer);
  if (data && !paused && !document.hidden && !pending) {
    timer = setTimeout(load, Math.min(300000, 60000 * 2 ** Math.min(failures,3)));
  }
}
function valid(d) {
  return d && d.version === 1 && Number.isFinite(d.at) && d.period === period &&
    Array.isArray(d.members) && d.members.length <= 6 && Array.isArray(d.dates) &&
    ['gemini','thirdParty'].every(k => d.pools?.[k]?.weekly && d.pools?.[k]?.five) &&
    d.members.every(m => Number.isSafeInteger(m.seat) && m.pools?.gemini && m.pools.thirdParty &&
      Array.isArray(m.history) && Array.isArray(m.models));
}
async function load() {
  cancel();
  const active = seq, ctrl = http();
  pending = ctrl;
  $('refresh').hidden = false;
  $('refresh').disabled = true;
  $('refresh').textContent = '读取中';
  try {
    const response = await fetch('/api/pulse?period=' + encodeURIComponent(period), {
      method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',
      signal:ctrl.signal,headers:key ? {'X-View-Key':key} : {},
    });
    const result = await response.json().catch(() => null);
    if (active !== seq) return;
    if (response.status === 401 || response.status === 403) {
      const reason = key ? '查看密码未通过，请核对后重试。' : data ? '会话已结束，请重新登录。' : '';
      gate(result?.authMode || 'cli-only',reason); return;
    }
    if (response.status === 429) {
      gate(result?.authMode || accessMode,'请求过于频繁，请稍后重试。'); return;
    }
    if (!response.ok || !valid(result)) throw new Error('Unavailable');
    failures = 0;
    if (!data && result.mode !== 'subscription') metric = 'tokens';
    data = result;
    localAt = Date.now();
    $('exit').hidden = !data.logged && !key;
    $('gate').hidden = true;
    message('');
    render();
  } catch {
    if (active !== seq) return;
    failures++;
    if (data && Date.now() - localAt < 15 * 60000) {
      period = data.period;
      message('连接中断，保留的是上次成功读取的数据。请联网后刷新。');
      render();
    } else {
      forget();
      message('暂时无法连接看板。请检查网址、网络与服务器，再点刷新。');
    }
  } finally {
    ctrl.finish();
    if (active === seq) { pending = null; schedule(); }
    if (!pending) { $('refresh').disabled = false; $('refresh').textContent = '刷新'; }
  }
}
function ownTicket(value) {
  const url = new URL(value);
  const t = url.searchParams.get('t') || '';
  if (url.origin !== location.origin || url.pathname !== '/auth/enter' || url.username || url.password ||
      url.hash || [...url.searchParams].length !== 1 || !/^agt_[a-f0-9]{32,96}$/.test(t)) throw new Error('Invalid link');
  return '/auth/enter?t=' + encodeURIComponent(t);
}
$('signIn').onsubmit = async e => {
  e.preventDefault();
  if ($('login').disabled) return;
  const value = $('access').value.trim();
  $('access').value = '';
  if (!value) return;
  $('login').disabled = true;
  const ctrl = http();
  try {
    if (accessMode === 'view-key') key = value;
    else {
      const r = await fetch(ownTicket(value),{cache:'no-store',mode:'same-origin',credentials:'same-origin',
        referrerPolicy:'no-referrer',signal:ctrl.signal});
      if (!r.ok || !r.redirected) throw new Error('Ticket unavailable');
    }
    await load();
  } catch {
    message('链接无效、已过期或来自其他看板。请在已接入的电脑上重新生成。');
  } finally {
    ctrl.finish();
    $('login').disabled = false;
  }
};
$('exit').onclick = async () => {
  const session = data?.logged;
  forget();
  $('refresh').hidden = true;
  const ctrl = http();
  try {
    if (session) {
      const r = await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin',redirect:'error',
        signal:ctrl.signal,headers:{'X-Requested-With':'agy-family'}});
      if (!r.ok) throw new Error('Logout failed');
    }
    message('已退出，点刷新可重新登录。','good');
  } catch {
    message('页面已清空，但未确认服务端退出。请联网刷新后再次退出，或清除此网站的数据。');
  } finally {
    ctrl.finish();
    $('refresh').hidden = false;
  }
};
$('auto').onclick = () => {
  paused = !paused;
  $('auto').textContent = paused ? '自动刷新已暂停' : '自动刷新 · 60 秒';
  $('auto').setAttribute('aria-pressed', String(!paused));
  schedule();
};
$('refresh').onclick = load;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { clearTimeout(timer); return; }
  if (!data || pending) return;
  if (Date.now() - localAt >= 15 * 60000) forget();
  if (!paused || !data) load();
  else render();
});
window.addEventListener('pagehide',forget);
window.addEventListener('pageshow',e => { if (e.persisted) load(); });
setInterval(() => {
  if (!data || document.hidden) return;
  if (Date.now() - localAt >= 15 * 60000 && !pending) {
    forget();
    message('超过 15 分钟没有新数据，已隐藏看板。点刷新可重新查看。');
  } else render();
}, 30000);
load();
`;

const sample = String.raw`
// No credentials, storage, HTTP client or live endpoints are included here.
function load() {
  const at = Date.now(), h = 3600000;
  const dates = Array.from({length:7}, (_,i) => new Date(at+(i-6)*24*h).toISOString().slice(5,10));
  const w = (left,delay,age,missing=0) => ({
    left,reset:at+delay*h,observed:at-age*60000,source:'cli',state:'ok',covered:6-missing,expected:6,
    reason:missing?'coverage':null,unassigned:null,awaiting:missing?3:null,warning:false,
  });
  const pools = {
    gemini:{weekly:w(59,69,7),five:w(74,2.2,4),why:null},
    thirdParty:{weekly:w(18,43,9,1),five:w(46,1.5,6,1),why:'coverage'},
  };
  const members = ['云杉','青禾','小满','月白','南星','海盐'].map((name,i) => {
    const history = [2,5,3,6,4,2,7].map((n,j) => (1 + (n * (i+2) + j * 3) % 13) * (6-i) * 5760);
    const total = history.reduce((a,b) => a+b,0);
    const n = period === 'today' ? history[6] : period === '7d' ? total : total*4;
    const use = (used,cap,range,other=false) => ({
      used, cap, range, provisional:other, behind:other && i===4, shortBehind:other && i===4,
      status:other?'provisional':used>cap?'over':'ok', unlimited:false,
    });
    return {
      seat:i+1,name,manager:i===0,me:i===1,seen:at-[3,5,8,2,2900,4][i]*60000,account:'verified',
      presence:i===4?'offline':'online',devices:i===1?2:1,locked:false,tokens:n,input:n/2,output:n/4,cache:n/4,
      steps:Math.ceil(n/9600),history,models:['Gemini','Claude'],
      pools:{
        gemini:use([13.2,11.8,6,4,3.5,2.5][i],[20,10,20,15,20,15][i],[[8.4,10.1],[5,8],[3.2,4],[2,3.5],[1,2],[1.5,2]][i]),
        thirdParty:use([18,16.5,15,12.5,9,8][i],[20,20,15,15,15,15][i],null,true),
      },
    };
  });
  data = {version:1,mode:'subscription',staleMs:2*h,at,period,dates,pools,members,access:'cli-only',logged:false};
  localAt = at;
  $('onlineTools').hidden = true;
  $('notice').hidden = false;
  $('notice').textContent = '交互演示 · 下方为 6 位虚构成员，所有数值均为示例。可切换指标、展开姓名或导出示例。';
  message('');
  render();
}
load();
`;

export function pulseScript(demo = false) {
  return `(() => {\n'use strict';\nconst demo = ${Boolean(demo)};\n${render}\n${demo ? sample : live}\n})();`;
}
