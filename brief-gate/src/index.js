const WORKER_VERSION = '2026-12-18-gas-secret';
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ALLOWED_BUDGETS = new Set(['до 15 000 ₽', '15-50 тыс', '50-100 тыс', 'не знаю', '']);
const MAX_CONTACT_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 4000;

function jsonResponse(body, status, origin) {
  const headers = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  if (origin) {
    headers.set('access-control-allow-origin', origin);
    headers.set('vary', 'Origin');
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function preflightResponse(origin) {
  return new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400',
      vary: 'Origin',
    },
  });
}

function normalizeText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLength);
}

async function hashText(encoder, text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 24);
}

function isContactValid(contact) {
  if (contact.length < 3 || contact.length > MAX_CONTACT_LENGTH) return false;
  if (contact.startsWith('@')) return /^@[a-zA-Z0-9_]{3,32}$/.test(contact);
  const digits = contact.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((item) => item.trim()).filter(Boolean);
    const originAllowed = allowedOrigins.includes(origin);

    if (url.pathname === '/health') {
      return new Response('ok ' + WORKER_VERSION + ' gas=' + (env.GAS_URL ? 'set' : 'missing'), { status: 200, headers: { 'content-type': 'text/plain' } });
    }

    if (request.method === 'OPTIONS') {
      if (!originAllowed) return new Response(null, { status: 403 });
      return preflightResponse(origin);
    }

    if (request.method !== 'POST' || url.pathname !== '/') {
      return jsonResponse({ success: false, error: 'not_found' }, 404, originAllowed ? origin : '');
    }

    if (!originAllowed) {
      return jsonResponse({ success: false, error: 'origin' }, 403, '');
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ success: false, error: 'invalid_json' }, 400, origin);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonResponse({ success: false, error: 'invalid_json' }, 400, origin);
    }

    if (typeof body.company === 'string' && body.company.trim().length > 0) {
      return jsonResponse({ success: true }, 200, origin);
    }

    const contact = normalizeText(body.contact, MAX_CONTACT_LENGTH);
    const message = normalizeText(body.message, MAX_MESSAGE_LENGTH);
    const budget = normalizeText(body.budget, 40);

    if (!isContactValid(contact) || !ALLOWED_BUDGETS.has(budget)) {
      return jsonResponse({ success: false, error: 'validation' }, 400, origin);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rate = await env.BRIEF_RATE_LIMIT.limit({ key: clientIp });
    if (!rate.success) {
      return jsonResponse({ success: false, error: 'rate' }, 429, origin);
    }

    const token = typeof body.turnstileToken === 'string' ? body.turnstileToken.trim() : '';
    if (token.length === 0 || token.length > 2048) {
      return jsonResponse({ success: false, error: 'captcha' }, 403, origin);
    }

    const allowedHostnames = env.TURNSTILE_HOSTNAMES.split(',').map((item) => item.trim()).filter(Boolean);
    let verification;
    try {
      const verifyResponse = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET,
          response: token,
          remoteip: clientIp,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!verifyResponse.ok) throw new Error('siteverify status ' + verifyResponse.status);
      verification = await verifyResponse.json();
    } catch (error) {
      console.log('brief_captcha_verify_error', String(error).slice(0, 120));
      return jsonResponse({ success: false, error: 'captcha' }, 403, origin);
    }

    if (
      verification.success !== true ||
      verification.action !== 'brief' ||
      !allowedHostnames.includes(verification.hostname)
    ) {
      console.log('brief_captcha_rejected', JSON.stringify(verification['error-codes'] || []).slice(0, 120));
      return jsonResponse({ success: false, error: 'captcha' }, 403, origin);
    }

    let leadResponse;
    try {
      leadResponse = await fetch(env.GAS_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Без имени',
          phone: contact,
          type: 'Не указан',
          budget: budget || 'Не указан',
          message: message || 'Не указано',
          deadline: 'Не указан',
        }),
        signal: AbortSignal.timeout(20000),
      });
    } catch (error) {
      console.log('brief_forward_error', String(error).slice(0, 120));
      return jsonResponse({ success: false, error: 'send_failed' }, 502, origin);
    }

    let leadResult = null;
    try {
      leadResult = await leadResponse.json();
    } catch {
      leadResult = null;
    }

    if (!leadResult || leadResult.success !== true) {
      console.log('brief_forward_failed', leadResponse.status);
      return jsonResponse({ success: false, error: 'send_failed' }, 502, origin);
    }

    try {
      const encoder = new TextEncoder();
      await env.BRIEF_LOG.put('lead:' + Date.now(), JSON.stringify({
        at: new Date().toISOString(),
        contactHash: await hashText(encoder, contact.toLowerCase()),
        messageHash: await hashText(encoder, message),
      }));
    } catch (error) {
      console.log('brief_log_error', String(error).slice(0, 120));
    }

    console.log('brief_accepted');
    return jsonResponse({ success: true }, 200, origin);
  },
};