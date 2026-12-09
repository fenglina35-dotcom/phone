import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
const require = createRequire(import.meta.url);
export const Data = require('../../native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-netease-data.js');
const copy = value => JSON.parse(JSON.stringify(value));
export class ListenError extends Error {
    constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

export function validateSnapshot(value) {
    if (!value || typeof value !== 'object') throw new ListenError('invalid_snapshot');
    for (const key of ['accountId', 'roleId', 'roleName', 'persona']) {
        if (typeof value[key] !== 'string' || !value[key].trim()) throw new ListenError('invalid_snapshot');
    }
    if (value.accountId.length > 160 || value.roleId.length > 160 || value.roleName.length > 200 || value.persona.length > 100000 ||
        !Number.isInteger(value.historyRounds) || value.historyRounds < 1 || value.historyRounds > 100 ||
        !Array.isArray(value.history) || value.history.length > 1200) throw new ListenError('invalid_snapshot');
    for (const row of value.history) if (!row || !['user', 'assistant'].includes(row.role) ||
        typeof row.text !== 'string' || typeof row.id !== 'string' || row.id.length > 200 ||
        row.time !== null && (!Number.isSafeInteger(row.time) || row.time <= 0)) throw new ListenError('invalid_history');
    if (Buffer.byteLength(JSON.stringify(value)) > 2000000) throw new ListenError('snapshot_too_large', 413);
    return copy(value);
}

/* All external work is injected. Ticks observe state; only text or a settled song can call model. */
export class ListenSession {
    constructor({ upstream, model, save = () => {}, load = () => null, now = Date.now, songCommentsAllowed = () => false }) {
        this.upstream = upstream; this.model = model; this.save = save; this.now = now; this.songCommentsAllowed = songCommentsAllowed;
        this.session = load(); this.polling = false; this.generating = false; this.upstreamTail = Promise.resolve();
        if (this.session) {
            if (this.session.operation && !(this.session.operation.stage === 'generated' && this.session.operation.waitingForRoom === true)) { this.session.paused = true; this.session.error = 'operation_result_unknown'; }
            this.session.listening.lastPlayingAt = null;
            this.session.listening.playedMs = 0;
            this.session.listening.checkedAt = null;
        }
    }

    async persist() { await this.save(this.session ? copy(this.session) : null); }
    async exclusive(work) {
        const previous = this.upstreamTail;
        let release;
        this.upstreamTail = new Promise(resolve => { release = resolve; });
        await previous;
        try { return await work(); } finally { release(); }
    }
    assert(accountId, roleId, sessionId) {
        const s = this.session;
        if (!s || s.snapshot.accountId !== accountId || s.snapshot.roleId !== roleId || s.id !== sessionId) throw new ListenError('session_changed', 409);
        return s;
    }
    async start(value) {
        const snapshot = validateSnapshot(value), previous = this.session;
        if (previous && !previous.closed) {
            if (previous.snapshot.accountId !== snapshot.accountId || previous.snapshot.roleId !== snapshot.roleId) throw new ListenError('another_role_is_listening', 409);
            throw new ListenError('session_already_exists', 409);
        }
        if (previous && previous.ackCursor !== previous.sequence) throw new ListenError('unsynced_history', 409);
        const next = { id: randomUUID(), snapshot, listening: Data.createListening(), rows: [], seen: [],
            pending: [], sequence: 0, operation: null, paused: false, error: '', closed: false, revision: 1,
            modelCalls: 0, ackCursor: 0, createdAt: this.now() };
        // Publish only a durable session. A rejected start must never keep running behind the phone's error.
        await this.save(copy(next));
        this.session = next;
        return this.status(snapshot.accountId, snapshot.roleId, this.session.id);
    }
    async update(value, sessionId) {
        const snapshot = validateSnapshot(value), s = this.assert(snapshot.accountId, snapshot.roleId, sessionId);
        if (s.closed || this.generating) throw new ListenError('session_busy_or_closed', 409);
        // Keep delivery history here; the phone may not have imported these rows yet.
        s.snapshot = snapshot; s.revision++; await this.persist();
        return this.status(snapshot.accountId, snapshot.roleId, sessionId);
    }
    status(accountId, roleId, sessionId, after = 0) {
        const s = this.assert(accountId, roleId, sessionId);
        if (!Number.isSafeInteger(after) || after < 0 || after > s.sequence) throw new ListenError('invalid_cursor');
        return { ok: true, sessionId: s.id, accountId, roleId, revision: s.revision,
            listening: copy(s.listening), paused: s.paused, error: s.error, closed: s.closed,
            cursor: s.sequence, rows: copy(s.rows.filter(row => row.sequence > after)), modelCalls: s.modelCalls };
    }
    async acknowledge(accountId, roleId, sessionId, cursor) {
        const s = this.assert(accountId, roleId, sessionId);
        if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor > s.sequence) throw new ListenError('invalid_cursor');
        if (cursor > s.ackCursor) { s.ackCursor = cursor; await this.persist(); }
        return { ok: true, cursor: s.ackCursor };
    }
    addRow(role, text, eventId, kind = 'chat') {
        const s = this.session, id = eventId + ':' + role;
        if (s.rows.some(row => row.id === id)) return;
        s.rows.push({ id, sessionId: s.id, sequence: ++s.sequence, role, text, time: this.now(), kind });
    }
    history() {
        const s = this.session, imported = new Set(s.snapshot.history.map(row => row.id));
        const rows = [...s.snapshot.history, ...s.rows.filter(row => !imported.has('netease:' + row.id))];
        return Data.history(rows, s.snapshot.historyRounds);
    }
    async refresh({ allowStaleChat = false } = {}) {
        const s = this.session;
        if (!s || s.closed) return;
        let value;
        try { value = await this.upstream.now(); }
        catch (error) {
            if (error.code !== 'upstream_state_stale' || s.listening.phase !== 'listening') throw error;
            // Playback is unknown during the gap. Do not count it or reuse stale lyrics.
            s.listening = { ...s.listening, playStatus: 'UNKNOWN', lastPlayingAt: null, playedMs: 0 };
            s.currentPlayback = null;
            if (!allowStaleChat || !this.upstream.realtimeRoom) throw error;
            const room = await this.upstream.realtimeRoom();
            if (this.session !== s || s.closed || !room.connected || room.roomId !== s.listening.roomId ||
                typeof room.chatRoomId !== 'string' || !room.chatRoomId) throw error;
            return room.chatRoomId;
        }
        if (this.session !== s || s.closed) return;
        const before = s.listening;
        s.listening = Data.updateListening(before, value, this.now());
        s.currentPlayback = value;
        if (before.phase === 'listening' && s.listening.phase === 'ended') {
            s.closed = true; s.pending = []; s.operation = null; delete s.snapshot.modelPlan;
        }
        if (before.phase !== s.listening.phase || before.cycle !== s.listening.cycle || before.playStatus !== s.listening.playStatus) await this.persist();
    }
    async tick() {
        if (this.polling || !this.session || this.session.closed || this.session.paused) return;
        const s = this.session;
        this.polling = true;
        try {
            if (s.listening.phase === 'waiting' && this.now() - s.createdAt >= 900000) {
                s.closed = true; s.error = 'invite_wait_expired'; delete s.snapshot.modelPlan;
                s.listening.phase = 'ended'; s.listening.endedAt = this.now(); s.listening.checkedAt = this.now();
                await this.persist(); return;
            }
            await this.exclusive(async () => {
            const chatRoomId = await this.refresh({ allowStaleChat: true });
            if (this.session !== s || s.closed) return;
            // Read one reservation at a time; never dispatch a second required reply concurrently.
            const result = await this.upstream.sync();
            if (this.session !== s || s.closed) return;
            if (result.awaitingReply && !s.operation && !s.pending.some(row => row.id === result.eventId)) throw new ListenError('upstream_reply_requires_review', 409);
            const event = result.event;
            if (result.hasEvent && event) {
                if (typeof event.id !== 'string' || !/^[a-zA-Z0-9:_-]{1,150}$/.test(event.id)) throw new ListenError('invalid_upstream_event');
                if (event.source === 'netease.chatroom') {
                    if (!s.seen.includes(event.id)) {
                        if (!event.replyTarget || event.replyTarget.roomId !== s.listening.roomId ||
                            chatRoomId && event.replyTarget.chatRoomId !== chatRoomId) throw new ListenError('event_room_mismatch', 409);
                        const text = String(event.visibleText || '').replace(/^【网易云聊天室】\r?\n/, '');
                        if (!text.trim()) throw new ListenError('empty_upstream_message');
                        s.pending.push({ id: event.id, text, roomId: event.replyTarget.roomId, chatRoomId: event.replyTarget.chatRoomId, kind: 'chat' });
                        s.seen.push(event.id); this.addRow('user', text, event.id); await this.persist();
                    }
                    await this.upstream.ack(event.id);
                } else {
                    // Data, not instructions: keep only the lyrics payload, never the bridge's tool prompts.
                    if (event.source === 'netease.music_changed' && typeof event.dataContext === 'string') s.lyrics = event.dataContext;
                    await this.upstream.dismiss(event.id);
                }
            }
            if (chatRoomId && s.pending[0] && s.pending[0].chatRoomId !== chatRoomId) throw new ListenError('event_room_mismatch', 409);
            s.error = '';
            });
        } catch (error) {
            if (this.session === s) {
                const oldError = s.error, oldPaused = s.paused;
                s.error = error instanceof ListenError ? error.code : 'upstream_unavailable';
                if (error instanceof ListenError && error.status === 409) s.paused = true;
                if (s.error !== oldError || s.paused !== oldPaused) await this.persist();
            }
        } finally { this.polling = false; }
        if (this.session === s && !s.closed && !s.paused && !s.error) void this.respond().catch(() => { s.paused = true; s.error = 'state_storage_unavailable'; });
    }
    async respond() {
        const s = this.session;
        if (this.generating || !s || s.closed || s.paused) return;
        const pending = s.pending[0];
        const song = !pending && this.songCommentsAllowed() === true && Data.songReady(s.listening, this.now());
        if (!pending && !song) return;
        const cycle = s.listening.cycle, roomId = s.listening.roomId;
        const trigger = pending || { id: 'song:' + s.id + ':' + cycle, kind: 'song', roomId };
        if (s.listening.phase !== 'listening' || trigger.roomId !== roomId) { s.paused = true; s.error = 'event_room_changed'; await this.persist(); return; }
        const saved = s.operation;
        const useGenerated = trigger.kind === 'chat' && saved?.stage === 'generated' && saved.waitingForRoom === true &&
            saved.id === trigger.id && saved.roomId === roomId && typeof saved.text === 'string' && !!trigger.chatRoomId;
        if (saved && !useGenerated) return;
        this.generating = true;
        try {
            let text;
            if (useGenerated) text = saved.text;
            else {
                // Persist before the paid request. A crash will require review, never another automatic charge.
                s.operation = { id: trigger.id, stage: 'model', cycle, roomId }; s.modelCalls++;
                await this.persist();
                const lyricSong = String(s.lyrics || '').match(/(?:^|\n)songId=(\d+)(?:\n|$)/);
                const lyrics = s.currentPlayback && lyricSong && lyricSong[1] === s.listening.song?.id ? s.lyrics : '';
                text = await this.model({ snapshot: copy(s.snapshot), history: this.history(), trigger: copy(trigger),
                    playback: copy(s.currentPlayback), lyrics });
                if (this.session !== s || s.closed || s.paused) return;
                if (typeof text !== 'string' || !text.trim()) throw new ListenError('model_empty');
                s.operation.text = text; s.operation.stage = 'generated'; await this.persist();
            }
            await this.exclusive(async () => {
            let chatRoomId = await this.refresh({ allowStaleChat: trigger.kind === 'chat' });
            if (useGenerated && !chatRoomId && !s.closed) {
                const room = await this.upstream.realtimeRoom?.();
                if (!room?.connected) throw new ListenError('upstream_state_stale', 503);
                if (room.roomId !== roomId || room.chatRoomId !== trigger.chatRoomId) throw new ListenError('room_changed_before_delivery', 409);
                chatRoomId = room.chatRoomId;
            }
            if (this.session !== s || s.closed || s.paused || s.listening.phase !== 'listening' ||
                s.listening.roomId !== roomId || chatRoomId && chatRoomId !== trigger.chatRoomId) throw new ListenError('room_changed_before_delivery', 409);
            if (trigger.kind === 'song' && (this.songCommentsAllowed() !== true || cycle !== s.listening.cycle || s.pending.length)) {
                s.operation = null; await this.persist(); return;
            }
            s.operation.stage = 'sending'; await this.persist();
            const result = trigger.kind === 'chat' ? await this.upstream.reply(trigger.id, text) : await this.upstream.say(text);
            if (!result || result.completed !== true) throw new ListenError('delivery_result_unknown', 409);
            this.addRow('assistant', text, trigger.id, trigger.kind);
            if (pending) s.pending.shift();
            if (trigger.kind === 'song' && cycle === s.listening.cycle) s.listening.songResponded = true;
            s.operation = null; s.error = ''; await this.persist();
            });
        } catch (error) {
            if (this.session === s && !s.closed) {
                const awaitingRoom = trigger.kind === 'chat' && !!trigger.chatRoomId && s.operation?.stage === 'generated' &&
                    ['upstream_state_stale', 'upstream_request_failed', 'upstream_warming'].includes(error?.code);
                if (awaitingRoom) s.operation.waitingForRoom = true;
                else s.paused = true;
                s.error = error instanceof ListenError ? error.code : s.operation?.stage === 'sending' ? 'delivery_result_unknown' : 'model_request_failed';
                await this.persist();
            }
        } finally { this.generating = false; }
    }
    async stop(accountId, roleId, sessionId) {
        const s = this.assert(accountId, roleId, sessionId);
        if (s.closed) return this.status(accountId, roleId, sessionId);
        if (s.error === 'leave_result_unknown') throw new ListenError('leave_result_unknown', 409);
        // Cancel new responses before the remote request; a late paid response cannot be delivered.
        s.paused = true; s.revision++; await this.persist();
        const result = await this.exclusive(() => this.upstream.leave());
        if (!result || result.ok !== true) { s.error = 'leave_result_unknown'; await this.persist(); throw new ListenError('leave_result_unknown', 409); }
        s.closed = true; s.error = ''; s.operation = null; s.pending = [];
        s.listening = Data.updateListening(s.listening, { inRoom: false }, this.now());
        if (s.listening.phase === 'waiting') { s.listening.phase = 'ended'; s.listening.endedAt = this.now(); }
        // Erase the delegated model credential as soon as this listening session ends.
        delete s.snapshot.modelPlan; await this.persist();
        return this.status(accountId, roleId, sessionId);
    }
}
