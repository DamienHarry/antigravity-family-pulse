// Family Pulse · read-only projection. Never spread a board, a raw row or a viewer
// into the response. In particular, device/account metadata stays on the server.
import { normalizeModelName } from '../../core/src/protobuf.mjs';
import { QUOTA_STALE_MS } from '../../core/src/quota-windows.mjs';
import { classifyQuotaPoolForModel } from './stats/quota-reconcile.mjs';
import { computeBucketCostParts, HOUR_MS } from './stats/pricing-format.mjs';

const groups = [['gemini', 'gemini'], ['thirdParty', '3p']];
const array = x => Array.isArray(x) ? x : [];
const num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
const ts = x => num(x) && x <= 8.64e15 ? x : null;
const pct = v => num(v) !== null && v <= 100 ? v : null;
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const oneOf = (s, values, fallback) => values.includes(s) ? s : fallback;
const sum = values => values.reduce((a, b) => a + b, 0);

function label(value, fallback) {
  const s = String(value || '').replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  return !s || /@|:\/\/|(?:\d{1,3}\.){3}\d{1,3}|\b(?:agt|ags|adm)_/i.test(s)
    ? fallback : [...s].slice(0, 36).join('');
}

function snapshot(q, info, key, family, field, now) {
  const raw = q.configured ? q[family] : null;
  const left = q.windowExpired?.[key] ? null : pct(raw?.[field + 'Pct']);
  const observed = ts(q.windowObservedAt?.[key] ?? q.observedAt);
  const reset = ts(raw?.[field + 'ResetAt']);
  const stale = q.windowStale?.[key] ?? q.stale;
  const state = q.windowExpired?.[key] ? 'expired' : left == null ? 'missing'
    : reset && reset <= now ? 'expired'
    : !observed || observed > now + 60000 || q.windowVerified?.[key] === false ? 'unverified'
    : stale || now - observed > QUOTA_STALE_MS ? 'stale' : 'ok';
  const provider = q.windowSource?.[key] || q.source;
  const source = provider === 'manual' ? 'manual'
    : ['agy-usage', 'agy-profile-usage'].includes(provider) ? 'cli'
    : ['agy-family-statusline', 'agy-profile-statusline'].includes(provider) ? 'status' : 'sync';
  return {
    left, observed, reset, state, source,
    covered: count(info?.coveredMembers), expected: count(info?.memberCount),
    reason: oneOf(info?.reason, ['coverage', 'no-matching-usage', 'unverified-quota', 'stale-quota'], null),
    unassigned: pct(info?.unattributedPct), awaiting: pct(info?.pendingCoveragePct),
    warning: Boolean(info?.unattributedSuspected),
  };
}

// A bucket intersecting either edge may contribute anything between zero and
// its full weight. These are bounds on a proportional *estimate*, not a
// confidence interval for Google's private accounting. Round outwards.
export function weightBounds(weights, consumed) {
  if (pct(consumed) == null || !Array.isArray(weights) || !weights.length ||
      weights.some(w => !w || num(w.min) == null || num(w.max) == null || w.min > w.max)) return null;
  const totalMax = sum(weights.map(w => w.max));
  if (!consumed) return weights.map(() => [0, 0]);
  if (!Number.isFinite(totalMax) || totalMax <= 0) return null;
  return weights.map((w, i) => {
    if (!w.max) return [0, 0];
    const other = weights.filter((_, j) => j !== i);
    const lo = w.min ? consumed * (w.min / (w.min + sum(other.map(x => x.max)))) : 0;
    const hi = consumed * (w.max / (w.max + sum(other.map(x => x.min))));
    return [Math.max(0, Math.floor(lo * 10 + 1e-9) / 10),
      Math.min(100, Math.ceil(hi * 10 - 1e-9) / 10)];
  });
}

function shortWindow(members, raw, group, info, snap, weekly, now) {
  const unavailable = why => ({ why, bounds: null });
  if (!members.length) return unavailable('coverage');
  if (snap.state !== 'ok') return unavailable(snap.state);
  if (weekly.state === 'ok' && weekly.left === 0) return unavailable('weekly-empty');
  if (snap.left === 100) return { why: null, bounds: members.map(() => [0, 0]) };
  if (!snap.reset) return unavailable('no-reset');
  if (!info || info.status !== 'ready' || info.reason || !snap.expected ||
      snap.covered < snap.expected || info.remainingPct !== snap.left ||
      info.resetAt !== snap.reset) return unavailable(snap.reason || 'coverage');
  const end = ts(info.observedAt);
  const start = snap.reset - 5 * HOUR_MS;
  if (!end || end < start || end > now + 60000 || end > snap.observed + 60000 ||
      !raw.bucketsRange || raw.bucketsRange.startMs > start ||
      raw.bucketsRange.endMs < end) return unavailable('no-range');
  const map = new Map(members.map(m => [m.id, { min: 0, max: 0 }]));
  for (const row of array(raw.buckets)) {
    const hour = ts(row.bucket_hour_ms);
    if (!hour || hour + HOUR_MS <= start || hour > end) continue;
    if (!(row.input_tokens || row.output_tokens || row.cache_read_tokens || row.steps)) continue;
    const family = classifyQuotaPoolForModel(normalizeModelName(row.model));
    if (!family) return unavailable('unknown-model');
    if (family !== group) continue;
    const w = map.get(row.member_id);
    if (!w) return unavailable('coverage');
    const cost = computeBucketCostParts(row, raw.settings);
    if (!num(cost.rawQuotaWeightUsd) || cost.rate?.isEstimated) return unavailable('unknown-model');
    w.max += cost.rawQuotaWeightUsd;
    if (hour >= start && hour + HOUR_MS <= end) w.min += cost.rawQuotaWeightUsd;
  }
  const bounds = weightBounds([...map.values()], 100 - snap.left);
  return bounds ? { why: null, bounds } : unavailable('no-matching-usage');
}

function weekUsage(m, group, win) {
  const p = m.subscriptionUsage?.[group];
  const usable = p?.available && p.status !== 'pending' && win.state === 'ok' &&
    !p.quotaStale && p.quotaVerified !== false && win.reason !== 'no-matching-usage';
  const used = usable && (m.lastSeenAt || p.memberTokens > 0) ? pct(p.memberPoolPct) : null;
  const cap = p?.unlimited ? null : pct(p?.quotaPct ?? m.quotaPct);
  const provisional = Boolean(p?.provisional || win.reason || win.warning || win.awaiting);
  return {
    used, cap, unlimited: Boolean(p?.unlimited), provisional,
    status: used == null ? 'pending' : provisional ? 'provisional' : p.unlimited ? 'unlimited'
      : p.status === 'over' ? 'over' : cap > 0 && p.quotaUsedPct === 100 ? 'full'
      : p.status === 'warn' ? 'warn' : 'ok',
  };
}

export function projectPulse(board, raw = {}, viewer = {}) {
  const now = ts(board.generatedAt);
  if (!now) throw new TypeError('A server timestamp is required');
  const quota = board.masterSubscriptionQuota || {};
  const windows = new Map(array(board.summary?.quotaWindows).map(w => [w.pool, w]));
  const members = array(board.members);
  const pools = {};
  const rows = members.map((m, i) => {
    // Consistent seat numbers across sorts and period switches within this family.
    const seat = array(raw.membersRaw).findIndex(r => r.id === m.id) + 1 || i + 1;
    const history = array(board.dailyTrend).slice(-7).map(day => {
      const item = array(day.byMember).find(row => row.id === m.id);
      return count(item?.tokens);
    });
    return {
      seat, name: label(m.name, '成员 ' + seat),
      me: Boolean(viewer.memberId && viewer.memberId === m.id),
      manager: m.role === 'manager', seen: ts(m.lastSeenAt),
      account: oneOf(m.accountStatus, ['verified', 'mismatch', 'unbound'], 'unknown'),
      presence: oneOf(m.presence, ['online', 'idle'], 'offline'),
      devices: count(m.deviceCount), locked: Boolean(m.lock?.locked),
      tokens: count(m.usedTokens), steps: count(m.steps),
      input: count(m.inputTokens), output: count(m.outputTokens), cache: count(m.cacheReadTokens),
      history, models: array(m.topModels).slice(0, 4).map(x => label(x.model, '未识别模型')),
      pools: {},
    };
  });
  for (const [key, id] of groups) {
    const wk = id + '-weekly', short = id + '-5h';
    const info = windows.get(short);
    const weekly = snapshot(quota, windows.get(wk), wk, key, 'weekly', now);
    const five = snapshot(quota, info, short, key, 'fiveHour', now);
    const { bounds, why } = shortWindow(members, raw, key, info, five, weekly, now);
    pools[key] = { weekly, five, why };
    members.forEach((m, i) => {
      rows[i].pools[key] = {
        ...weekUsage(m, key, weekly), range: m.lastSeenAt ? bounds?.[i] || null : null,
        behind: array(windows.get(wk)?.uncoveredMemberIds).includes(m.id),
        shortBehind: array(info?.uncoveredMemberIds).includes(m.id),
      };
    });
  }
  return {
    version: 1, at: now, staleMs: QUOTA_STALE_MS,
    period: oneOf(board.period, ['today', '7d', '30d'], 'today'),
    dates: array(board.dailyTrend).slice(-7).map(day => /^\d\d-\d\d$/.test(day.label) ? day.label : '—'),
    mode: oneOf(board.summary?.quotaMode, ['subscription', 'pool'], 'relative'),
    access: oneOf(viewer.authMode, ['cli-only', 'view-key'], 'public'),
    logged: viewer.authenticated === true,
    pools, members: rows,
  };
}
