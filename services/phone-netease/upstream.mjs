import { ListenError } from './core.mjs';

export function splitBubbles(text) {
    const parts = Array.from(String(text).trim()), result = [];
    if (!parts.length || parts.length > 2500) throw new ListenError('reply_exceeds_room_limit');
    while (parts.length) result.push(parts.splice(0, 500).join(''));
    return result;
}

/* The upstream is private to this process/container. It must never be a general URL proxy. */
export class NcmUpstream {
    constructor(url, { fetcher = fetch } = {}) {
        const target = new URL(url);
        if (!['127.0.0.1', '[::1]', 'localhost'].includes(target.hostname) || target.protocol !== 'http:' ||
            target.username || target.password || target.search || target.hash || !['/mcp', '/mcp/music'].includes(target.pathname)) throw new ListenError('invalid_upstream_url');
        this.url = target.href; this.fetcher = fetcher; this.id = 0; this.ready = null; this.startedAt = Date.now();
    }
    async rpc(method, params = {}, notification = false) {
        const id = ++this.id, body = { jsonrpc: '2.0', method, params, ...(notification ? {} : { id }) };
        let response;
        try {
            response = await this.fetcher(this.url, { method: 'POST', redirect: 'error',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-11-25' },
                body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
            if (!response.ok) throw new Error();
            if (notification) return {};
            const raw = await response.text();
            if (Buffer.byteLength(raw) > 2000000) throw new Error();
            let reply;
            if (/event-stream/i.test(response.headers.get('content-type') || '')) {
                for (const block of raw.split(/\r?\n\r?\n/)) {
                    const payload = block.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
                    if (!payload) continue;
                    const parsed = JSON.parse(payload);
                    if (parsed.id === id) reply = parsed;
                }
            } else reply = JSON.parse(raw);
            if (!reply || reply.jsonrpc !== '2.0' || reply.id !== id || reply.error || !reply.result || reply.result.isError) throw new Error();
            return reply.result;
        } catch { throw new ListenError('upstream_request_failed', 502); }
    }
    async connect() {
        if (!this.ready) this.ready = (async () => {
            const result = await this.rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'SmallPhoneListen', version: '1' } });
            if (!['2025-03-26', '2025-06-18', '2025-11-25'].includes(result.protocolVersion)) throw new ListenError('upstream_protocol_unsupported');
            await this.rpc('notifications/initialized', {}, true);
        })().catch(error => { this.ready = null; throw error; });
        return this.ready;
    }
    async tool(name, args = {}) { await this.connect(); return this.rpc('tools/call', { name, arguments: args }); }
    async now() {
        const result = (await this.tool('netease_together_now')).structuredContent;
        if (!result?.inRoom && Date.now() - this.startedAt < 15000) throw new ListenError('upstream_warming', 503);
        if (result?.inRoom && (!Number.isFinite(Date.parse(result.observedAt)) || Date.now() - Date.parse(result.observedAt) > 60000)) throw new ListenError('upstream_state_stale', 503);
        return result;
    }
    async sync() {
        const out = await this.tool('ncm_resonance_sync');
        return { ...out.structuredContent, event: out._meta?.event };
    }
    async ack(eventId) {
        if ((await this.tool('ncm_resonance_delivered', { eventId })).structuredContent?.delivered !== true) throw new ListenError('upstream_ack_failed', 502);
    }
    async dismiss(eventId) {
        if ((await this.tool('ncm_resonance_dismissed', { eventId })).structuredContent?.dismissed !== true) throw new ListenError('upstream_dismiss_failed', 502);
    }
    async reply(eventId, text) {
        return (await this.tool('ncm_resonance_reply', { eventId, messages: splitBubbles(text) })).structuredContent;
    }
    async say(text) {
        for (const bubble of splitBubbles(text)) {
            const result = (await this.tool('netease_together_send_message', { text: bubble })).structuredContent;
            if (!result?.ok || !result.messageId) throw new ListenError('delivery_result_unknown', 409);
        }
        return { completed: true };
    }
    async leave() { return (await this.tool('netease_together_leave')).structuredContent; }
}
