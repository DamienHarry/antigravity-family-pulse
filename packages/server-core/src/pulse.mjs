// Shared Worker / Node routes. No database writes or new authentication scheme.
import { adminJsonRes, htmlRes } from './http-utils.mjs';
import { buildBoardPayload, loadSettings } from './stats.mjs';
import { projectPulse } from './pulse-data.mjs';
import { iconBytes, manifest, pulseCss, pulseHtml } from './pulse-page.mjs';
import { pulseScript } from './pulse-client.mjs';

function asset(type, body) {
  return new Response(body, { headers: {
    'Content-Type': type, 'Cache-Control': 'no-cache',
    'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  } });
}

export function pulseAsset(path) {
  switch (path) {
    case '/pulse':
    case '/pulse/demo':
      return htmlRes(pulseHtml({ demo: path.endsWith('/demo') }), 200, { externalAssets:true });
    case '/pulse/app.js':
    case '/pulse/sample.js':
      return asset('application/javascript; charset=utf-8', pulseScript(path.endsWith('/sample.js')));
    case '/pulse/style.css': return asset('text/css; charset=utf-8', pulseCss);
    case '/pulse/icon.png': return asset('image/png', iconBytes());
    case '/pulse/manifest.webmanifest': return asset('application/manifest+json', JSON.stringify(manifest));
    default: return adminJsonRes({ error:'Not found' }, 404);
  }
}

export async function pulseApi({ request, url, ctx, now }) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return adminJsonRes({ error:'Use the same origin.' }, 403);
  }
  const period = url.searchParams.get('period') || 'today';
  if (!['today','7d','30d'].includes(period) || [...url.searchParams.keys()].some(k => k !== 'period')) {
    return adminJsonRes({ error:'Expected only period=today, 7d or 30d.' }, 400);
  }
  const { db, envDefaults, auth } = ctx;
  const settings = await loadSettings(db, envDefaults);
  // An unauthenticated page load is not a bad-password attempt.
  if (settings.boardAccessMode !== 'cli-only' && settings.boardViewKey &&
      !request.headers.has('x-view-key') && !request.headers.has('cookie') &&
      !request.headers.has('authorization') && !request.headers.has('x-admin-key')) {
    return adminJsonRes({ authMode:'view-key' }, 401);
  }
  const access = await auth.requireBoardAccess(request, url, settings, now);
  if (!access.ok) {
    const res = access.response;
    const mode = settings.boardAccessMode === 'cli-only' ? 'cli-only' : 'view-key';
    const retry = res.headers.get('Retry-After');
    return adminJsonRes({ authMode:mode }, res.status, retry ? { 'Retry-After':retry } : {});
  }
  const outRaw = {};
  const board = await buildBoardPayload(db, {
    period, source:'all', envDefaults, now, preloadedSettings:settings, outRaw,
  });
  return adminJsonRes(projectPulse(board, outRaw, access.viewer), 200, {
    'Cache-Control':'private, no-store', 'Cross-Origin-Resource-Policy':'same-origin',
  });
}
