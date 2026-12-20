# Antigravity Family Pulse · 星衡

[简体中文](./README.md) · [Try the six-person demo](https://damienharry.github.io/antigravity-family-pulse/) · [Download the source ZIP](https://github.com/DamienHarry/antigravity-family-pulse/archive/refs/heads/main.zip)

[![Synthetic weekly and five-hour balances, with a QR link to the public demo](./pulse-cover.svg)](https://damienharry.github.io/antigravity-family-pulse/)

A self-hosted dashboard for a Google AI Ultra or Pro family sharing Antigravity. The mobile view and setup assistant use Chinese labels. The full console also supports English.

Google reports shared quota readings. Pulse **estimates each member's share** from consenting devices. It cannot retrieve a per-person bill through a family manager's login. The public demo is entirely synthetic and has no account input or live data connection.

## Get started

Install [Node.js](https://nodejs.org/) 22.13+ on the computers running Antigravity. Node 24 LTS is recommended. Extract the full ZIP into a permanent directory. Local startup and member enrollment need no package installation.

| Goal | Windows | Other platforms |
| --- | --- | --- |
| Try the demo locally | Open `docs/index.html` | Open `docs/index.html` |
| Start a private, single-computer server | `Start-Windows.cmd` | `node start.mjs` |
| Deploy one HTTPS board for your family | `Deploy-Windows.cmd` | `npm run deploy:guided` |
| Enroll, sync or sign in on a phone | `Member-Windows.cmd` | `node member.mjs` |

### Manager

1. Start the guided deployment from this repository. Review the selected Cloudflare account, plan and existing resource names. It uses Wrangler to create or update `antigravity-family-pulse` and its D1 database. Choose the manager account you use in Antigravity. Store your administrator secret privately. The command `npm run deploy:guided -- --dry-run` previews resource names without provisioning them.
2. Alternatively, [deploy with Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/DamienHarry/antigravity-family-pulse). Configure a D1 binding named `DB` and a strong secret named `AGY_FAMILY_ADMIN_KEY`. The web option does not enroll a computer. To self-host with Docker, copy `.env.example` to `.env`, set the admin secret and public URL, then run `docker compose up --build -d`. Terminate HTTPS at a trusted reverse proxy. Keep your data volume.
3. Open your own `/?classic=1` console. Use the emergency manager unlock if needed. Create one seat per person, including yourself if the wizard did not already enroll you. Consider binding the family Google address to avoid mixing accounts. Choose the option to count from now for new members. Send each `agyfam://join?d=…` invite privately to its intended recipient.
4. Keep access set to members only. Fresh hosted deployments default to signed-in access. Existing databases retain saved settings. Check that an anonymous browser gets HTTP 401 at `/api/pulse`.

The local launcher binds only to `127.0.0.1`. Its five-minute admin link works only once. Press Enter to get another one. Restarting rotates the temporary key. The local database lives at `~/.antigravity-family-pulse/board.db`. Use a separate HTTPS deployment for phones or remote members.

### Members

Open the member assistant on each computer. The first prompt expects a number. Reopen the assistant for each new action.

| Key | Action |
| --- | --- |
| **1** | Paste your own invite into the hidden prompt. Verify the board address and name, then enter `YES`. This installs Antigravity hooks and status-line integration. Keep the directory in place and restart Antigravity. |
| **2** | Sync usage and request a fresh quota reading for all enrolled boards and bound managers. |
| **3** | Choose a board if prompted. Scan the local QR code or paste the link into your own `/pulse` sign-in form. Read-only, single use, valid for five minutes. |
| **4** | Diagnose the installation offline. |
| **5** | Join for manual sync without installing new hooks. Existing hooks are left in place. |
| **6** | List enrolled boards. |

On iPhone, use Safari → Share → Add to Home Screen. If the home-screen app needs its own login, generate a fresh link. The default session lasts seven days, with manual logout. Pulse imposes no static IP, shared network or VPN requirement. Your provider, host and Google's availability rules still apply. Phones display the board. Enrolled computers collect usage.

### Understand the readings

- The top cards show the family balance for two model pools with independent weekly and five-hour reset times. Expand each card to check the observation time, source, pending coverage and reset. Manual inputs are labeled.
- Member percentages are fractions of the whole pool. For example, 8% used against a 20% allocation means 40% of that allocation. Weekly attribution uses the server's model and token weights. When data is incomplete the calculated value can be provisional.
- The five-hour range accounts for partially overlapping hourly buckets. It bounds a proportional estimate under that model. Endpoints are not additive. Missing coverage, unknown weights, stale readings or insufficient history can leave a value blank. A dash signifies unavailable information.
- Today, 7-day and 30-day Token views use the board time zone. Reset times use the viewing device's time zone. A CSV contains a row per pool per person. Token totals repeat across the two rows. Filtering and name masking apply to the export.
- Foreground refresh normally runs every 60 seconds against your server. Quota samples age out after two hours or at reset. The page hides old data after a prolonged disconnect. If only tokens appear, check the official `agy usage --json` command with your family login, use action 2 and verify the manager binding. Official CLI 1.5.22+ is required for that command. Gemini API-key sign-in does not provide it.

### Privacy and development

Obtain consent before enrollment. The full server stores membership and device metadata, model names, time buckets, usage and potentially emails, IP addresses and audit history. Members can see one another's usage. The Pulse projection excludes email, IP, device IDs and raw credentials. Avoid sensitive display names. Managers can configure optional restrictions through hooks. Start with reminders.

Inspect the last reported payload locally with `node packages/cli/bin/agy-family.mjs audit`. Keep the output private. To leave, run `node packages/cli/bin/agy-family.mjs uninstall` and ask the manager to revoke the invitation and handle historical data separately. Back up your database before upgrades. Use this repository to update the server. The upstream npm release does not include this fork's mobile features.

```sh
npm run test:pulse
npm test
npm run check:demo
```

Use `npm run build:demo` after interface changes. Only the generated `docs/index.html` belongs on GitHub Pages. Keep all databases, secrets and real exports out of the repository. Tests use synthetic data and local fixtures.

Independent community fork of [xy-tuoren/agy-family](https://github.com/xy-tuoren/agy-family) 0.7.22 under [MIT](./LICENSE). Added a private mobile read API, five-hour interval estimates, member assistant, local QR sign-in, Windows launchers and a disconnected public preview. The [QR encoder](./qr.mjs) includes its original notices. No affiliation with Google.

[Family sharing](https://support.google.com/googleone/answer/9004015) · [Official quota command](https://antigravity.google/docs/cli/commands/usage/) · [Family breakdown discussion](https://discuss.ai.google.dev/t/feature-request-family-manager-controls-per-member-quota-allocation-usage-breakdown-google-ai-pro-ultra-google-one/209311)
