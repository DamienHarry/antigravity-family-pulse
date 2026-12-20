# 星衡 · Antigravity Family Pulse

**Google AI Ultra / Pro 家庭组用量看板**　｜　[English](./README.en.md)　·　[手机演示](https://damienharry.github.io/antigravity-family-pulse/)　·　[下载 ZIP](https://github.com/DamienHarry/antigravity-family-pulse/archive/refs/heads/main.zip)

[![星衡模拟看板，点击或扫码体验六人家庭组](./pulse-cover.svg)](https://damienharry.github.io/antigravity-family-pulse/)

家里还剩多少额度，谁最近用得多，哪些设备还没同步？在一页里看 Gemini 与 Claude / GPT 两个池，展开成员可查看七天趋势、模型、Token 和最近同步时间。

> **公开链接只有模拟数据。** 实际使用需要部署一份自己的看板，并让同意共享的成员接入。Google 提供共享池的余额和重置时间，成员占用按已接入设备的记录估算。组长无法仅凭一个 Google 账号取得所有人的逐人账单。

| 想做什么 | 最快入口 |
| --- | --- |
| 先在手机看效果 | [打开交互演示](https://damienharry.github.io/antigravity-family-pulse/)，试试「5 小时」「只看提醒」和「隐去姓名」 |
| 在一台 Windows 电脑上试用 | 安装 [Node.js](https://nodejs.org/)，解压整个 ZIP，双击 [Start-Windows.cmd](./Start-Windows.cmd) |
| 让全家在不同网络查看 | 组长部署一次 HTTPS 看板。Windows 可双击 [Deploy-Windows.cmd](./Deploy-Windows.cmd) |
| 已收到组长的邀请 | 双击 [Member-Windows.cmd](./Member-Windows.cmd)，或运行 `node member.mjs` |
| iPhone / Android 查看 | 已接入的电脑打开成员助手，选 **3**，用手机相机扫描本人的一次性二维码 |

## 全家接入

电脑需要 Node.js 22.13 或更新版本，推荐 24 LTS。**下载后解压到固定目录**，运行时无需在项目目录安装第三方包。自动同步会使用这个目录下的程序，请保留它。云端部署向导会另行调用 Cloudflare Wrangler。

### 1　组长部署一次

**推荐使用本分支的向导。** 在准备绑定主号的电脑上登录自己的 Antigravity。Windows 双击 `Deploy-Windows.cmd` 并按 `Y` 继续，macOS / Linux 在解压后的目录运行

```sh
npm run deploy:guided
```

跟随提示选择家庭主号、确认昵称和 Cloudflare 账号。向导会创建或更新 `antigravity-family-pulse` 和对应的 D1 数据库，生成或沿用管理员密钥。先核对同名资源和云服务费用。把返回的 **Board URL** 与 **Admin Key** 分开保存。已有自己的席位就不用重复添加。

<details>
<summary>也可用网页部署、Docker 或只在本机试用</summary>

**Cloudflare 网页部署**

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/DamienHarry/antigravity-family-pulse)

在自己的 Cloudflare 账号下确认创建独立 Worker，绑定名为 `DB` 的 D1 数据库，并以机密变量配置 `AGY_FAMILY_ADMIN_KEY`。建议用密码管理器生成随机值。网页部署不会自动把你的电脑加入看板。部署成功后，在浏览器打开站点的 `/?classic=1`，通过「管理员应急密钥解锁」进入。

**Docker Compose**

把 `.env.example` 复制为 `.env`，填入强随机 `AGY_FAMILY_ADMIN_KEY`，设置外部根地址 `PUBLIC_BASE_URL`。确认反向代理会覆盖转发头后再启用 `TRUST_PROXY`。运行

```sh
docker compose up --build -d
```

默认端口绑定 `127.0.0.1:8787`。跨设备时在前面配置 HTTPS 反向代理，保留数据卷。使用本仓库构建的镜像。旧的上游镜像不含星衡手机界面。

**单机**

```sh
node start.mjs
```

在同一台电脑上打开终端打印的一次性管理链接。链接 5 分钟内有效，回车可重新生成。数据库保存在用户主目录的 `.antigravity-family-pulse/board.db`，重启会更换临时管理密钥。本机地址只供这台电脑访问。只看虚构数据可以运行 `node start.mjs --demo`，也可离线打开 [docs/index.html](./docs/index.html) 的本地副本。

</details>

### 2　按人发邀请

1. 电脑打开自己的站点，进入「家庭组管理」→「添加家庭成员」。每人建一个席位，包含使用 Antigravity 的组长本人。多人共用一个邀请会混算。
2. 设置昵称，建议绑定本人的家庭 Google 邮箱，便于换号时区分用量。新入组可勾选「仅从现在开始统计」。份额留空可自动均分。
3. 点「创建成员并生成邀请码」，把 `agyfam://join?d=…` 开头的完整邀请**私下**交给本人。同一成员有多台电脑时，各台使用他的邀请。请勿把邀请码、管理密钥或登录链接粘到公开帖子、问题区或 AI 聊天中。

### 3　成员在自己的电脑加入

解压同一个 ZIP。Windows 双击 `Member-Windows.cmd`，macOS / Linux 打开终端运行

```sh
node member.mjs
```

| 编号 | 用途 |
| --- | --- |
| **1** | 粘贴邀请，核对站点和昵称，输入 `YES` 加入。安装本机自动同步钩子和状态栏集成 |
| **2** | 立即同步用量，尝试刷新所有已接入组和已绑定主号的额度 |
| **3** | 为已加入的组生成本人手机查看二维码及链接。加入多个组时先选一个 |
| **4** | 离线检查安装、自动同步与本地记录 |
| **5** | 手动同步模式加入，不新增自动钩子。已存在的钩子仍会保留 |
| **6** | 查看本机已加入的家庭组 |

邀请码输入时隐藏。成员助手每次完成一项操作后退出。首次加入会尝试同步，之后可重新打开选 **2**。自动模式下重启 Antigravity 使集成生效。默认只提醒，组长可在完整看板修改策略。建议先核对覆盖情况再考虑任何限制。

### 4　手机扫码查看

- 电脑选 **3**，在本人手机上扫码。二维码在电脑本地生成，只包含一次性成员登录链接，5 分钟内有效。终端太窄时复制下方链接。请勿转发、投屏或截图。
- 也可直接打开 **自己的 HTTPS 网址加 `/pulse`**，粘贴一次性链接。请核对域名。手机上无需安装 Node.js 或提供 Google 密码。
- iPhone 在 Safari 选择「共享」→「添加到主屏幕」。若主屏幕应用要求登录，在电脑生成一条新链接。默认会话有效期 7 天，退出可提前结束。
- 看板不要求固定 IP、同一 Wi-Fi 或特定 VPN。只要能访问部署站点即可查看。Google 服务、网络运营商和托管平台自身的可用性仍会影响同步。手机负责查看，未接入电脑的用量无法直接采集。

## 如何读数

| 指标 | 来源与含义 |
| --- | --- |
| 顶部剩余 | 共享池的 5 小时 / 周余额，分别显示采集时间、来源和重置时间。手工输入会标明来源 |
| 本轮周池 | 按模型、输入输出与缓存等权重估算成员占整个池的比例。已用 8%、约定 20% 表示使用了个人约定份额的 40% |
| 5 小时 | 将完整小时计入，跨边界的小时分别按最少、最多可能计入量计算范围。上下界不直接相加，范围只描述分配模型的误差 |
| Token | 今天 / 近 7 天 / 近 30 天的本机上报量，可展开查看七日趋势。按看板时区分日，重置时刻按查看设备的时区显示 |
| 未归属 / 待补传 | 设备缺报、账号不符或额度读数未核实时保留缺口。周池可能暂估，短窗口不满足条件时会留空。横线表示没有可靠读数 |

手机看板在前台通常每 60 秒读取一次服务器，可暂停。它不会每分钟向 Google 发请求。读数超过 2 小时或已到重置时间时会提示刷新，长时间断网会隐藏旧看板。导出 CSV 遵守当前的成员筛选和隐名设置，两个模型池各占一行，切勿把同一个人的 Token 总量重复相加。

**三个常见问题**

- **只有 Token，没有额度。** 核对官方 `agy` 登录账号。在本机执行 `agy usage --json` 检查余额和重置时间。此命令要求官方 CLI 1.5.22+，用 Gemini API 密钥登录时不可用。然后在成员助手选 2。组长用向导绑定主号，或在完整管理界面的「主号订阅」核实数据源。配置了独立积分池时，成员周占比可能不可用。
- **5 小时栏为空。** 先展开顶部读数检查覆盖人数、来源和重置时间。让缺报的设备补传。遇到未识别模型、没有完整时间范围或周池用尽时，界面会显示具体原因。
- **链接打不开。** 确认部署的是本分支的服务器、地址有 HTTPS、未使用 `127.0.0.1`，然后重新生成链接。聊天软件的链接预览可能提前使用一次性票据。演示网址只展示虚构数据。

## 隐私与维护

- 代码仓库公开。新部署的 Node / Workers 看板默认要求成员登录。旧数据库保留原有设置，迁移后在「配额与规则」确认选择「仅限成员登录」。请用无痕窗口检查 `/api/pulse` 未登录时返回 `401`。
- 接入前须征得成员同意。服务器处理成员和设备标识、账号核对状态、模型、时间与用量等数据，管理端还可能持有绑定邮箱、IP 和审计记录。成员能看到彼此的用量。手机接口通过字段白名单排除邮箱、IP、设备标识和原始凭据。隐名模式方便截图，无法防止用量模式被认出。
- 用量采集不需要把 Google 密码、会话 Cookie 或对话内容提交给组长。可运行 `node packages/cli/bin/agy-family.mjs audit` 在本机检查最近一次上报，输出可能包含个人信息。离开时可运行 `node packages/cli/bin/agy-family.mjs uninstall` 移除本机集成和凭据，另请管理员撤销邀请并按需清理服务器历史。
- 服务器升级前备份数据。使用本仓库更新，避免用上游 npm 的部署或更新命令覆盖星衡。`agy-family` 是兼容的客户端命令，协议版本沿用上游。此分支没有发布同名 npm 包。

<details>
<summary>开发与验收</summary>

```sh
npm run test:pulse
npm test
npm run check:demo
npm run deploy:guided -- --dry-run
```

- [数据计算](./packages/server-core/src/pulse-data.mjs) · [只读接口](./packages/server-core/src/pulse.mjs) · [界面](./packages/server-core/src/pulse-page.mjs) · [交互](./packages/server-core/src/pulse-client.mjs)
- [六人同步与时窗测试](./test/pulse.test.mjs) · [邀请、二维码与发布隔离](./test/pulse-setup.test.mjs)
- `GET /api/pulse?period=today` 也接受 `7d` 和 `30d`。同源认证，响应禁止缓存。静态预览不包含真实接口调用和登录表单。
- 修改界面后运行 `npm run build:demo`。GitHub Pages 仅发布 `main` 的 `/docs`，应当只包含生成的 `index.html`。严禁放入数据库、备份、环境变量、真实截图或用量导出。
- 测试使用合成记录和模拟服务。云账号、真实 Google 套餐和 iOS 真机需要单独验证。

</details>

## 来源

独立社区项目，与 Google 无隶属关系。基于 [xy-tuoren/agy-family](https://github.com/xy-tuoren/agy-family) 的 MIT 许可版本 0.7.22 开发，保留原始 [LICENSE](./LICENSE)。本分支加入手机看板、短窗口估算、扫码接入、默认私密访问、Windows 启动器和可交互的公开示例。[二维码编码器](./qr.mjs) 来自 qrcode-terminal 的 QRCode for JavaScript，文件内保留授权信息。

[Google 家庭共享说明](https://support.google.com/googleone/answer/9004015) · [Antigravity 官方用量命令](https://antigravity.google/docs/cli/commands/usage/) · [Google 开发者论坛关于逐人明细的答复](https://discuss.ai.google.dev/t/feature-request-family-manager-controls-per-member-quota-allocation-usage-breakdown-google-ai-pro-ultra-google-one/209311) · [Google One AI 积分](https://support.google.com/googleone/answer/16287445)
