import { setTimeout as wait } from 'node:timers/promises';
import { ListenError } from './core.mjs';

export function splitBubbles(text) {
    const remaining = Array.from(String(text).trim()), result = [];
    if (!remaining.length || remaining.length > 2500) throw new ListenError('reply_exceeds_room_limit');
    while (remaining.length) {
        const slots = 5 - result.length;
        const minimum = Math.max(1, remaining.length - (slots - 1) * 500);
        const target = Math.min(remaining.length, Math.max(Math.ceil(remaining.length / slots), 42));
        const punctuation = /[。！？!?；;\n]/;
        const boundary = remaining.slice(0, target).findIndex((char, index) =>
            index + 1 >= minimum && (punctuation.test(char) && !punctuation.test(remaining[index + 1] || '') ||
                char === '.' && /^(?:\s|$)/.test(remaining[index + 1] || '')));
        const length = slots === 1 ? remaining.length : boundary >= 0 ? boundary + 1 : Math.max(minimum, target);
        const bubble = remaining.splice(0, length).join('').trim();
        if (bubble) result.push(bubble);
    }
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
                body: JSON.stringify(body), signal: AbortSignal.timeout(params.name === 'ncm_resonance_reply' ? 45000 : 20000) });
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
    async realtimeRoom() {
        const state = (await this.tool('netease_together_realtime_status')).structuredContent;
        return { connected: state?.connected === true, roomId: state?.roomId, chatRoomId: state?.chatRoomId };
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
    async say(text, { single = false, maxBubbles = 5, beforeBubble } = {}) {
        const bubbles = single ? [text] : splitBubbles(text).slice(0, maxBubbles);
        const sent = [];
        for (const [index, bubble] of bubbles.entries()) {
            if (index) await wait(2000);
            if (beforeBubble && !await beforeBubble(index)) break;
            const result = (await this.tool('netease_together_send_message', { text: bubble })).structuredContent;
            if (!result?.ok || !result.messageId) throw new ListenError('delivery_result_unknown', 409);
            sent.push(bubble);
        }
        return { completed: true, sentBubbles: sent };
    }
    async searchSongs(query) {
        return (await this.tool('netease_search_songs', { query, limit: 15 })).structuredContent?.songs;
    }
    async enqueueNext(songId, roomId, currentSongId) {
        const result = (await this.tool('netease_together_enqueue_next', {
            songId, expectedRoomId: roomId, expectedCurrentSongId: currentSongId
        })).structuredContent;
        return result?.ok === true && result.confirmed === true && result.action === 'ENQUEUE_NEXT' &&
            result.roomId === roomId && result.songId === songId && result.afterSongId === currentSongId;
    }
    async playSong(songId, roomId, currentSongId) {
        const result = (await this.tool('netease_together_goto', {
            songId, expectedRoomId: roomId, expectedCurrentSongId: currentSongId
        })).structuredContent;
        return result?.ok === true && result.confirmed === true && result.commandType === 'GOTO' &&
            result.roomId === roomId && result.songId === songId && result.playStatus === 'PLAY';
    }
    async leave(expectedRoomId) {
        return (await this.tool('netease_together_leave', expectedRoomId ? { expectedRoomId } : {})).structuredContent;
    }
}
