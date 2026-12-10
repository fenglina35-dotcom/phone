import { DurableObject } from 'cloudflare:workers';

const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type' } });
async function validToken(request, hash) {
    if (!/^[a-f0-9]{64}$/.test(String(hash || ''))) return false;
    const header = request.headers.get('authorization') || '';
    if (!header.startsWith('Bearer ')) return false;
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(header.slice(7))));
    let different = 0;
    for (let i = 0; i < 32; i++) different |= digest[i] ^ parseInt(hash.slice(i * 2, i * 2 + 2), 16);
    return different === 0;
}
async function internalAuth(request, secret) {
    if (!secret) return false;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
    return validToken(request, Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join(''));
}

async function scopedForegroundToken(secret) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const token = await crypto.subtle.sign('HMAC', key, encoder.encode('smallphone-netease:foreground:v1'));
    return Array.from(new Uint8Array(token), byte => byte.toString(16).padStart(2, '0')).join('');
}

export class NeteaseListenContainer extends DurableObject {
    constructor(ctx, env) {
        super(ctx, env); this.starting = null;
        if (ctx.container?.running) ctx.blockConcurrencyWhile(() => ctx.container.setInactivityTimeout(90000));
    }
    async fetch(request) {
        const url = new URL(request.url);
        if (url.pathname === '/__runtime') {
            if (!await internalAuth(request, this.env.STATE_TOKEN)) return json({ ok: false }, 401);
            if (request.method !== 'GET' && request.method !== 'POST') return json({ ok: false }, 405);
            if (request.method === 'POST') {
                if (this.starting) return json({ ok: false, error: 'container_already_starting' }, 409);
                this.starting = this.refreshRuntime(url.origin).finally(() => { this.starting = null; });
                await this.starting;
            }
            const container = this.ctx.container;
            const live = (await container.inspect())?.image || null;
            const expected = container.images.base;
            return json({ ok: true, running: container.running, live, expected, current: !!live && live === expected });
        }
        if (url.pathname === '/__state' || url.pathname === '/__lease') {
            if (!await internalAuth(request, this.env.STATE_TOKEN)) return json({ ok: false }, 401);
            if (url.pathname === '/__lease') return json({ ok: this.ctx.container?.running === true });
            if (request.method === 'GET') {
                const meta = await this.ctx.storage.get('state-meta');
                if (!meta) return json(null);
                const keys = Array.from({ length: meta.chunks }, (_, i) => 'state:' + i);
                const chunks = await this.ctx.storage.get(keys);
                if (keys.some(key => !chunks.has(key))) return json({ error: 'state_integrity_failed' }, 503);
                return new Response(keys.map(key => chunks.get(key)).join(''), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
            }
            if (request.method === 'PUT') {
                const text = await request.text();
                if (text.length > 5000000) return json({ ok: false }, 413);
                const value = JSON.parse(text);
                if (value?.version !== 1 || !value.iv || !value.tag || !value.data) return json({ ok: false }, 400);
                const alarmAt = value.alarmAt ?? null;
                if (alarmAt !== null && (!Number.isSafeInteger(alarmAt) || alarmAt <= 0)) return json({ ok: false }, 400);
                await this.ctx.storage.transaction(async transaction => {
                    const old = await transaction.get('state-meta');
                    const count = Math.ceil(text.length / 60000);
                    for (let i = 0; i < count; i++) await transaction.put('state:' + i, text.slice(i * 60000, (i + 1) * 60000));
                    for (let i = count; i < (old?.chunks || 0); i++) await transaction.delete('state:' + i);
                    if (alarmAt !== (old?.alarmAt ?? null)) {
                        if (alarmAt) await transaction.setAlarm(alarmAt);
                        else await transaction.deleteAlarm();
                    }
                    await transaction.put('state-meta', { chunks: count, alarmAt, ...(alarmAt ? { alarmOrigin: url.origin } : {}) });
                });
                return json({ ok: true });
            }
            return json({ ok: false }, 405);
        }
        if (url.pathname === '/api/foreground') {
            if (request.method !== 'POST') return json({ ok: false }, 405);
            if (!this.env.STATE_TOKEN || !await internalAuth(request, await scopedForegroundToken(this.env.STATE_TOKEN))) {
                return json({ ok: false, error: 'authentication_required' }, 401);
            }
            if (!this.ctx.container?.running) return json({ ok: true, active: false });
        } else if (!await validToken(request, this.env.PHONE_TOKEN_SHA256)) {
            return json({ ok: false, error: 'authentication_required' }, 401);
        }
        if (!this.env.STATE_KEY || !this.env.STATE_TOKEN) return json({ ok: false, error: 'state_key_not_configured' }, 503);
        this.starting ||= this.startAndWait(url.origin).finally(() => { this.starting = null; });
        await this.starting;
        url.protocol = 'http:'; url.host = 'container';
        const forwarded = new Request(url, request); forwarded.headers.delete('host');
        // Submit once only. A missing reply must never trigger a second start/stop/model operation.
        return this.ctx.container.getTcpPort(8080).fetch(forwarded);
    }
    async alarm() {
        const schedule = await this.ctx.storage.get('state-meta');
        if (!schedule?.alarmAt || schedule.alarmAt > Date.now()) return;
        this.starting ||= this.startAndWait(schedule.alarmOrigin).finally(() => { this.starting = null; });
        await this.starting;
        const response = await this.ctx.container.getTcpPort(8080).fetch('http://container/__sleep-timer', {
            method: 'POST', headers: { Authorization: 'Bearer ' + this.env.STATE_TOKEN }
        });
        await response.body?.cancel();
        if (!response.ok) throw new Error('sleep_timer_check_failed');
    }
    async refreshRuntime(origin) {
        const container = this.ctx.container;
        const current = (await container.inspect())?.image;
        if (container.running && !current) throw Error('container_image_unavailable');
        if (container.running && current !== container.images.base) {
            let deadline;
            container.signal(15);
            try {
                await Promise.race([container.monitor().catch(() => {}), new Promise(resolve => { deadline = setTimeout(resolve, 15000); })]);
            } finally { clearTimeout(deadline); }
            if (container.running) throw Error('container_drain_incomplete');
        }
        await this.startAndWait(origin);
    }
    async startAndWait(origin) {
        const container = this.ctx.container;
        // Two Node processes already use about 216 MiB before a real NIM login; keep memory headroom.
        if (!container.running) container.start({ image: container.images.base, instance: 'basic', enableInternet: true,
            env: { PORT: '8080', PHONE_TOKEN_SHA256: this.env.PHONE_TOKEN_SHA256, STATE_KEY: this.env.STATE_KEY,
                STATE_TOKEN: this.env.STATE_TOKEN, STATE_URL: origin + '/__state', LEASE_URL: origin + '/__lease',
                NETEASE_COOKIE: this.env.NETEASE_COOKIE || '', NETEASE_INVITER_UID: this.env.NETEASE_INVITER_UID || '',
                NETEASE_SHARED_PLAYLIST_ID: this.env.NETEASE_SHARED_PLAYLIST_ID || '', NETEASE_MUSIC_REQUESTS: this.env.NETEASE_MUSIC_REQUESTS || '',
                NETEASE_DAILY_NOTE: this.env.NETEASE_DAILY_NOTE || '',
                MODEL_ALLOWED_ORIGINS: this.env.MODEL_ALLOWED_ORIGINS || '' } });
        await container.setInactivityTimeout(90000);
        const port = container.getTcpPort(8080);
        for (let attempt = 0; attempt < 80; attempt++) {
            try { const response = await port.fetch('http://container/health', { signal: AbortSignal.timeout(1000) }); await response.body?.cancel(); if (response.ok) return; } catch (_) {}
            await new Promise(resolve => setTimeout(resolve, 250));
        }
        throw Error('container_not_ready');
    }
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type' } });
        if (url.pathname === '/health') return json({ ok: true, service: 'smallphone-netease', protocol: 1, configured: !!(env.PHONE_TOKEN_SHA256 && env.STATE_KEY && env.STATE_TOKEN) });
        if (!['/__state', '/__lease', '/__runtime'].includes(url.pathname) && !/^\/api\/(capabilities|start|recover|sync|update|ack|stop|sleep-timer|triggers|foreground|account\/(status|qr|check|inviter))$/.test(url.pathname)) return json({ ok: false }, 404);
        const id = env.NETEASE.idFromName('owner');
        try { return await env.NETEASE.get(id).fetch(request); }
        catch { return json({ ok: false, error: 'backend_not_ready' }, 503); }
    }
};
