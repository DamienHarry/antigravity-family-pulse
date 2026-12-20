// Static mobile shell. It is safe to serve before authentication. No board data
// or secrets are interpolated. Real and demo modes load separate programs.
export const manifest = {
  id: '/pulse', name: '星衡 · Antigravity Family Pulse', short_name: '星衡',
  lang: 'zh-CN', display: 'standalone', scope: '/', start_url: '/pulse',
  background_color: '#f2f5f4', theme_color: '#102d35',
  icons: [{ src: '/pulse/icon.png', sizes: '192x192', type: 'image/png' }],
};

// Indexed PNG of the orbit mark below, so home-screen icons need no CDN.
const iconBase64 =
  'iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAMAAABlApw1AAADAFBMVEVw5MURLjYVNz0TMjkRLzcUMDhv48QQLTX//fP3umwqXlxs3b/+/fL1uWtp17' +
  'sTMzofS0zss2lkzbMWMjr9+/Fn07gfOkEXO0AcREfo6OBu4cMqREorYF1ew6tEWl749+3t7eWXo6D8/PIWOD68w71TrZoqPTs5fHNr2r4QLjZbbnBt' +
  '38EhPEKGlJMwamVGlYbv7+dWs55AiX1gxq4xbGZXtqFPp5Xj5Nxlz7Vq2Lxn1bkZP0MlVlUsRkxjdnhKYGNNoZAgTU4xSk8mWFcjUVFt4MHh49wvaG' +
  'RHXWEnQkgeSEry8em1klx4h4jUpWNzak1OYmZm0raeqKYZPUKcp6QSMDhRqpdOpJL08+oaQET5+O7X2tPr7OM3d29ygoNCjYAdOT9tfn5XWEaUoJ2i' +
  'rapIl4hKnY3Z3NVbvqdQZGgkU1O4wLs3UFRSq5g9hHo1TlNq2rxneHr7+/BCWV1VaW3b3tcybmiosq58i4s7gHYlP0W/xsBTZmrQ1M5JnIyOmpkmOz' +
  'p1hYbw8OeapaIaNj0sZGAXNDtPpZNgxa0oWlliy7Fbu6VhyK+QnZwpXFrf4do8gXc1dWxauaOyurZZuKN7iops3sFCjIAjPUSrtLBEkoQ/VlrHzMe8' +
  'xL4nWVjm59+fqqddwKmB58s4enErY1+vuLQ0cmtXtJ+lr6wuZ2MvSE0zcGqAjo1hx64bQ0ZYa26Kl5YmQUf19OtVsZ2Aj46ttrLu7uZqe3w9gnhy5M' +
  'aJ6c3E8+Czu7edg1c7U1dvf4Dd39jqsmlxaExDj4I0cWpgcnTLz8rV2NGDkZD6+e8iUFC2vrny++/4/PHp+ezT1tB85snQ9eRDj4M+hntUrpvEycTL' +
  '0MrAx8E0TFE5UVbzuGuu79na9+ej7dV25cfj+Oqb7NPH9OLu+e3O0szA8t9buqSP6s/CyMO98t6jhlhfcXRWsp648dzU2dLd5t1SVUWqi1pvZ0szYm' +
  'CaglaZgVWTfVRDhXyOop6F6MwpTE7d7uK24tGx79qgtq87cmyGwLE8mVMZAAAACXBIWXMAAAsTAAALEwEAmpwYAAAOAklEQVR4nOWdd3wWRRrH503e' +
  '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';
export const iconBytes = () => Uint8Array.from(atob(iconBase64), c => c.charCodeAt(0));

export const pulseCss = `
:root {
  color-scheme:light; --bg:#f2f5f4; --card:#fff; --ink:#142f37; --soft:#526970; --border:#dce6e3;
  --muted:#edf2f1; --accent:#016b59; --positive:#067461; --good:#dcf4e9; --aman:#8b4b0f;
  --warn:#fff1da; --red:#ac3c31; --bad:#ffece7; --purple:#6553af; --mint:#daefe9; --iris:#eeebff;
  --ring:#119b85; --shadow:0 4px 20px #16332c04; --focus:#0c67b3; --track:#e4ecea;
}
@media(prefers-color-scheme:dark) {
  :root{color-scheme:dark;--bg:#091b20;--card:#122a31;--ink:#ebf4f3;--soft:#afc4c7;--border:#2b464b;
  --muted:#1a353b;--accent:#76ebcc;--positive:#82ebd0;--good:#174439;--aman:#f6c482;--warn:#433326;
  --red:#ffad9f;--bad:#512e2c;--purple:#c3b3ff;--mint:#1a433e;--iris:#312e51;--ring:#54c9b2;
  --track:#25434b;--focus:#8fc7fa;--shadow:none}
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;-webkit-text-size-adjust:100%;overflow-wrap:anywhere}
main,header,footer{max-width:1120px;margin:auto;padding-inline:clamp(14px,4vw,42px)}
main{min-height:56vh}header,.row,.tools,.spread,.brand,.person,.cluster,.stats,.meter-label{display:flex;align-items:center;gap:10px}
header,.spread,.meter-label{justify-content:space-between}
header{padding-top:max(20px,env(safe-area-inset-top));padding-bottom:22px}
footer{padding-top:24px;padding-bottom:max(36px,env(safe-area-inset-bottom));color:var(--soft);font-size:13px}
h1,h2,h3,p{margin:0}h1{font-weight:700;font-size:24px;line-height:1.22;letter-spacing:-.5px}h2{font-size:19px;letter-spacing:-.3px}h3{font-size:16px}
a{color:var(--accent);text-underline-offset:4px}button,select,input,summary,a.btn{font:inherit;color:inherit;touch-action:manipulation}
button,select,.btn,summary{cursor:pointer;-webkit-tap-highlight-color:transparent}
button,select,.btn,input{border:1px solid var(--border);border-radius:12px;min-height:44px;padding:0 14px;background:var(--card);font-weight:600}
button,.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;text-decoration:none}
button:disabled{cursor:default;opacity:.55}button:active,.btn:active{transform:translateY(1px)}
:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
[hidden]{display:none!important}
input{font-size:16px;font-weight:400;width:100%;padding:10px 12px}
section{min-width:0}
summary{min-height:44px;list-style:none}summary::-webkit-details-marker{display:none}
summary::after{content:'›';color:var(--soft);font-size:21px;line-height:1;align-self:center;justify-self:end}
details[open]>summary::after{transform:rotate(90deg)}
.brand img,.brand svg{width:44px;height:44px;border-radius:13px;flex:none}
.brand b{display:block;letter-spacing:-.3px;font-size:18px}
.brand small{display:block;font-size:11px;color:var(--soft);letter-spacing:.35px}
.tools,.cluster{gap:7px;flex-wrap:wrap}.tools{justify-content:flex-end}
.tools button,.tools .btn,.compact{font-size:14px;padding:0 12px}
.primary,button.on{background:#123b42;color:#fff;border-color:#123b42}
@media(prefers-color-scheme:dark){.primary,button.on{background:#94ead5;color:#102f36;border-color:#94ead5}}
.mini,.sub,small{color:var(--soft);font-size:13px}.mini{font-size:12px}
.pill{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;font-size:12px;line-height:1.4;font-weight:600;color:var(--soft);background:var(--muted)}
.good{background:var(--good);color:var(--positive)}.warn{background:var(--warn);color:var(--aman)}.bad{background:var(--bad);color:var(--red)}
.note{padding:12px 15px;border-radius:14px;margin:12px 0;font-size:14px}
.note a{color:inherit}.sub a,.mini a{font-weight:600}
.panel,.pool{background:var(--card);border-radius:21px;border:1px solid var(--border);box-shadow:var(--shadow)}
.panel{padding:19px}.section-head{margin:24px 0 12px;gap:8px;flex-wrap:wrap}
.overview{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:15px}
.pool,.person{min-width:0}.pool{padding:18px;--tone:var(--accent);--tint:var(--mint)}
.third{--tone:var(--purple);--tint:var(--iris)}
.pool h2{color:var(--tone);font-size:18px}
.pool-title{gap:8px}.model-symbol{width:14px;height:14px;border:3px solid var(--tone);border-radius:50%;display:inline-block;flex:none}
.third .model-symbol{border-radius:4px;transform:rotate(45deg)}
.windows{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:16px 0 12px}
.window{min-width:0}.metric{font-size:clamp(26px,4vw,39px);font-weight:680;letter-spacing:-1.2px;line-height:1.4;display:block}
.metric small{font-size:.58em;margin-left:2px;color:inherit}.low{color:var(--red)}
.track{height:7px;background:var(--track);border-radius:7px;position:relative;margin:6px 0;display:flex}
.track i,.chart i{display:block;background:var(--tone,var(--ring));border-radius:6px}
.track .danger{background:var(--red)}.track .hatch{background:repeating-linear-gradient(120deg,var(--tone) 0 2px,var(--tint) 2px 5px);opacity:.75}
.track.empty{background:repeating-linear-gradient(120deg,var(--track) 0 4px,transparent 4px 7px)}
.pool details{border-top:1px solid var(--border);margin-bottom:-8px}
.pool summary,.help summary{font-weight:600;font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:7px;color:var(--soft)}
.diagnosis{padding:5px 0 10px;font-size:13px}.diagnosis p+p,.help p+p{margin-top:8px}
.switch{display:flex;gap:3px;background:var(--muted);padding:3px;border-radius:14px;max-width:100%}
.switch button{background:none;border-color:transparent;color:var(--soft);font-size:14px;font-weight:600;padding:0 15px;flex:auto;min-height:44px}
.switch button[aria-pressed=true]{background:var(--card);color:var(--ink);border-color:var(--border);box-shadow:0 1px 3px #0f272609}
.list{padding:0;overflow:hidden}
.list-top{padding:15px 18px 12px;gap:10px;flex-wrap:wrap}.list-top select{font-size:14px;max-width:100%;padding:0 9px}
.list-top .mini{flex:1;min-width:140px}
.member{border-top:1px solid var(--border);--tone:var(--accent);--tint:var(--mint)}
.member summary{display:grid;grid-template-columns:minmax(135px,1.05fr) repeat(2,minmax(104px,1fr)) minmax(80px,.58fr) 14px;align-items:center;padding:16px 18px;gap:20px}
.member[open] summary{background:var(--muted)}
.person>div,.meter{min-width:0}
.person b{display:block;font-size:16px;line-height:1.45}.person .mini{margin-top:3px}
.avatar{display:flex;align-items:center;justify-content:center;flex:none;width:39px;height:39px;background:var(--mint);color:var(--accent);border-radius:13px;font-size:16px;font-weight:700}
.a2,.a5{background:var(--iris);color:var(--purple)}.a3,.a6{background:var(--warn);color:var(--aman)}
.meter-label{font-size:12px;gap:6px;color:var(--soft);flex-wrap:wrap}
.meter-label strong{font-size:16px;color:var(--ink);letter-spacing:-.2px}
.meter .track{height:6px}
.meter .mini{display:block;color:var(--soft)}
.meter .tag{color:var(--tone);font-weight:600}
.meter .tag.exceed{color:var(--red)}
.tok{justify-self:end;text-align:right}.tok b{display:block}.drill{padding:17px 20px 22px;background:var(--muted);display:grid;grid-template-columns:1fr 1fr;gap:20px}
.subcard{padding:15px;background:var(--card);border-radius:15px;min-width:0}
.subcard p,.subcard .stats{margin-top:7px}.stats{gap:8px;align-items:flex-start;flex-wrap:wrap}.stats div{flex:1;min-width:70px}
.chart{display:grid;grid-template-columns:repeat(7,1fr);height:112px;align-items:end;gap:5px;margin-top:12px}
.chart div{display:grid;justify-items:center;gap:4px}
.chart small{font-size:11px}.chart i{width:65%;max-width:26px;background:var(--ring);border-radius:5px 5px 1px 1px}
.help{padding:8px 17px;margin-top:16px}.help p,.help ol{font-size:14px;color:var(--soft)}.help ol{padding-left:20px}
.help li+li{margin-top:9px}.help details+details{border-top:1px solid var(--border)}.help details[open]{padding-bottom:16px}
.gate{margin:32px auto 20px;max-width:570px;padding:26px}.gate p,.gate label,.gate .cluster,.gate .primary{margin-top:14px}
.gate label{display:block;font-weight:600;margin-bottom:6px}.gate code,code{font:13px/1.6 ui-monospace,Consolas,monospace;background:var(--muted);border-radius:5px;padding:2px 5px}
.gate button.primary{width:100%;min-height:48px}a.btn{color:var(--accent)}
.filters{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between}
#activity{font-weight:600;color:var(--soft);font-size:13px}
#info{margin-top:12px}#tokenPeriod{margin-bottom:10px}
#message{font-size:13px}
@media(hover:hover){summary:hover,button:not(.primary,.on):not(:disabled):hover,.btn:hover{background:var(--muted)}}
@media(max-width:840px){
 .overview{gap:10px}.pool{padding:14px}.windows{gap:11px}
 .member summary{grid-template-columns:minmax(128px,1fr) 1fr 1fr 12px;gap:13px}.tok{display:none}
 .drill{gap:12px}.list-top .mini{flex-basis:100%}
}
@media(max-width:700px){
 header{padding-bottom:16px;gap:5px}.brand{gap:8px}.brand b{font-size:16px}.brand small{font-size:10px}.brand img,.brand svg{width:36px;height:36px}
 h1{font-size:21px}.overview{grid-template-columns:1fr;gap:11px;margin-top:12px}
 .pool{padding:14px 16px;border-radius:18px}.pool h2{font-size:16px}
 .windows{gap:18px;padding:10px 0}.metric{font-size:30px}.section-head{margin-top:20px}
 .pool summary{min-height:44px}
 .member summary{padding:15px;grid-template-columns:1fr 1fr;gap:11px 18px;position:relative}
 .person{grid-column:1/3;padding-right:80px}.member summary::after{position:absolute;top:23px;right:16px}
 .tok{display:block;position:absolute;top:15px;right:36px}
 .person b{font-size:15px}.drill{grid-template-columns:1fr;padding:0 12px 14px}
 .list-top{padding:12px 14px;gap:9px}.list-top select{font-size:16px;max-width:55%}.list-top .compact{padding-inline:10px}
 .switch{width:100%}.switch button{padding:0 9px}
 .meter-label{display:block}.meter-label strong{display:block;font-size:18px}
 .gate{padding:19px;margin-top:12px}
 .tools{gap:5px}.tools button,.tools .btn{padding-inline:10px;font-size:13px}
 .chart small{font-size:10px}.subcard{padding:13px}
 footer .spread{flex-wrap:wrap}.mini{line-height:1.45}.btn{font-size:14px}
}
@media(max-width:370px){
 .brand small{display:none}.pool{padding:12px}.person{gap:7px}.person b{font-size:14px}.avatar{width:32px;height:35px}
 .member summary{padding-inline:12px;column-gap:10px}.list-top .compact{padding:0 8px}
 .chart{gap:1px}.subcard{padding:11px}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
@media print{header .tools,footer,.help,.gate,.filters,button,select{display:none!important}body{background:white;color:black}.member,.pool{break-inside:avoid}}
`;

const content = `<header>
  <div class="brand">
    <svg viewBox="0 0 192 192" aria-hidden="true"><rect width="192" height="192" fill="#102d35"/><g fill="none" stroke-width="10" transform="rotate(-32 96 96)"><ellipse cx="96" cy="96" rx="72" ry="33" stroke="#70e4c5"/><path stroke="#fffdf3" d="M64 87a33 70 0 1 1 63 25M119 143a33 70 0 0 1-51-9" stroke-linecap="round"/></g><circle cx="96" cy="96" r="12" fill="#f7ba6c"/></svg>
    <div><b>星衡</b><small>Family Pulse</small></div>
  </div>
  <div class="tools">
    <button id="mask" hidden aria-pressed="false">隐去姓名</button>
    <button id="refresh" class="primary" hidden>刷新</button>
  </div>
</header>
<main>
  <noscript><p class="note warn">请启用 JavaScript 来查看看板。</p></noscript>
  <div id="notice" class="note warn" hidden role="status"></div>
  <div id="message" class="note" role="status" aria-live="polite">正在读取看板…</div>
  <section id="gate" class="gate panel" hidden>
    <h1>在这台设备上查看</h1>
    <p id="intro" class="sub"></p>
    <form id="signIn" autocomplete="off">
      <label id="keyLabel" for="access">一次性登录链接</label>
      <input id="access" type="password" maxlength="1800" required autocomplete="off" autocapitalize="none" spellcheck="false">
      <button type="submit" class="primary" id="login">打开我的看板</button>
    </form>
    <p class="mini">只接受本看板的凭据。请勿输入 Google 密码、验证码、管理员密钥或邀请口令。</p>
    <div class="cluster"><a class="btn" href="/pulse/demo">先看演示</a><a class="btn" href="/?classic=1">管理入口</a></div>
  </section>
  <div id="board" hidden>
    <div class="spread" style="flex-wrap:wrap">
      <h1>家庭共享额度</h1><span class="sub" id="updated"></span>
    </div>
    <div id="cards" class="overview"></div>
    <div id="info"></div>
    <div class="spread section-head">
      <h2 id="memberTitle">成员用量</h2>
      <div class="switch" role="group" aria-label="成员用量指标" id="tabs">
        <button data-metric="week" aria-pressed="true">本轮周池</button>
        <button data-metric="five" aria-pressed="false">5 小时</button>
        <button data-metric="tokens" aria-pressed="false">Token</button>
      </div>
    </div>
    <div class="filters" id="tokenPeriod" hidden>
      <div class="switch" role="group" aria-label="本机上报统计时段" id="period">
        <button data-period="today" aria-pressed="true">今天</button>
        <button data-period="7d" aria-pressed="false">近 7 天</button>
        <button data-period="30d" aria-pressed="false">近 30 天</button>
      </div>
      <span id="activity"></span>
    </div>
    <section class="panel list">
      <div class="spread list-top">
        <span class="mini" id="caption"></span>
        <select id="sort" aria-label="成员排序">
          <option value="seat">成员顺序</option><option value="gemini">Gemini 优先</option>
          <option value="thirdParty">第三方优先</option><option value="tokens">Token 降序</option><option value="sync">最久未同步</option>
        </select>
        <button id="issues" class="compact" aria-pressed="false">只看提醒</button>
      </div>
      <div id="list"></div>
    </section>
    <div class="spread section-head">
      <button class="compact" id="report">导出 CSV</button>
      <div class="cluster" id="onlineTools">
        <button id="auto" class="compact" aria-pressed="true">自动刷新 · 60 秒</button>
        <button id="exit" class="compact">退出</button>
      </div>
    </div>
  </div>
  <section class="panel help">
    <details><summary>这些百分比是怎么算的？</summary>
      <p>顶部显示全家还剩多少。成员行显示估计用了整个池的多少。例如约定份额 20%，已用 8%，相当于用掉个人约定的 40%。Gemini 和第三方的额度独立核算。</p>
      <p>周池沿用服务端按模型与用量权重估算的结果。部分设备未同步时会标为暂估。无法归属的下降单独提示。每个池的重置时间可能不同。</p>
      <p>5 小时估算把完整小时的用量计入，跨边界的小时按可能计入的最小值和最大值给出区间。缺重置时间、设备未齐或模型无法识别时保留空缺。区间端点不能相加。</p>
      <p>Token 包含输入、输出及缓存读取。未接入的设备无法统计。统计天数按看板时区，重置时刻按本机时区。Google One 额外 AI 积分另行核算。</p>
    </details>
    <details><summary>如何接入家庭成员、恢复同步？</summary>
      <ol>
        <li>组长先在完整看板里添加成员，每人一个席位，建议绑定本人家庭账号。</li>
        <li>经成员同意，在每台使用 Antigravity 的电脑上用对应邀请加入。不要把邀请或登录链接发到公开仓库。</li>
        <li>Windows 双击 <code>Member-Windows.cmd</code>，其他系统运行 <code>node member.mjs</code>。选 1 自动同步或选 5 手动加入，选 2 立即同步。页面刷新只拉取已上报的数据。</li>
        <li>成员助手选 3，用手机扫码查看。iPhone 可在 Safari 选“共享” → “添加到主屏幕”。若主屏幕应用需要重新登录，选 3 生成新链接并粘贴到自己的看板。</li>
      </ol>
    </details>
  </section>
</main>
<footer>
  <div class="spread"><span>Family Pulse · 独立社区项目</span>@@FOOT@@</div>
</footer>`;

export function pulseHtml({ demo = false, standalone = '' } = {}) {
  if (standalone && !demo) throw new Error('Only a sample can be exported.');
  const footer = demo
    ? '<a href="https://github.com/DamienHarry/antigravity-family-pulse" rel="noreferrer">查看项目与安装方法</a>'
    : '<div class="cluster"><a class="btn" href="/pulse/demo">演示</a><a class="btn" href="/?classic=1">完整看板</a></div>';
  const body = content.replace('@@FOOT@@', footer);
  const shell = demo ? body.replace(/<section id="gate"[\s\S]*?<\/section>/, '') : body;
  const metadata = demo
    ? '<meta name="robots" content="noindex"><meta name="theme-color" content="#102d35">'
    : `<link rel="manifest" href="/pulse/manifest.webmanifest">
<link rel="apple-touch-icon" href="/pulse/icon.png">
<link rel="icon" href="/pulse/icon.png" type="image/png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="星衡">
<meta name="theme-color" media="(prefers-color-scheme:light)" content="#f2f5f4">
<meta name="theme-color" media="(prefers-color-scheme:dark)" content="#091b20">`;
  const assets = standalone
    ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'"><style>${pulseCss}</style>`
    : '<link rel="stylesheet" href="/pulse/style.css">';
  const program = standalone
    ? `<script>${standalone}</script>`
    : `<script src="/pulse/${demo ? 'sample' : 'app'}.js" defer></script>`;
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<title>${demo ? '演示 · ' : ''}星衡 · Antigravity Family Pulse</title>
${metadata}
${assets}
</head>
<body>
${shell}
${program}
</body>
</html>`;
}
