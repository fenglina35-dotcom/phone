/* PRIVATE_NETEASE_LISTEN_V1: state and history only; this module never calls a model. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.NorthNeteaseData = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';

    function recentRounds(rows, count) {
        if (!Array.isArray(rows) || !rows.length) return [];
        const n = Math.max(1, Number(count) | 0), rawCap = Math.max(160, Math.min(1200, n * 12));
        const starts = [];
        let call = null, previous = null, previousTime = 0;
        rows.forEach((message, index) => {
            if (!message) return;
            if (message._call) {
                const key = 'cs' + (message._cs || 'x');
                if (key !== call) { call = key; starts.push(index); }
            } else {
                call = null;
                if (message.type === 'sys') return;
                if (message.role === 'user' ? previous !== 'user' : previous !== 'user' && previous != null && (+message.time || 0) - previousTime > 300000) starts.push(index);
                previous = message.role;
                previousTime = +message.time || 0;
                return;
            }
            previous = 'call';
            previousTime = +message.time || 0;
        });
        const selected = starts.length ? rows.slice(starts[Math.max(0, starts.length - n)]) : rows;
        return selected.length > rawCap ? selected.slice(-rawCap) : selected;
    }

    function history(rows, rounds, select = recentRounds) {
        return select(Array.isArray(rows) ? rows : [], rounds).filter(row => row && ['user', 'assistant'].includes(row.role) && row.type !== 'sys').map(row => ({
            id: String(row.id || ''), role: row.role,
            text: String(row.text == null ? row.content == null ? '' : row.content : row.text),
            time: Number.isFinite(+row.time) && +row.time > 0 ? +row.time : null,
            ...(row._call ? { _call: true, _cs: row._cs || 'x' } : {})
        })).filter(row => row.text.trim());
    }

    function playback(value, now = Date.now()) {
        if (!value || typeof value.inRoom !== 'boolean') throw new Error('没有取得有效的陪听状态');
        const song = value.song;
        return {
            inRoom: value.inRoom, roomId: value.inRoom ? String(value.roomId || '') : '',
            song: song && /^\d+$/.test(String(song.id)) ? {
                id: String(song.id), name: String(song.name || ''), artist: String(song.artist || ''),
                coverUrl: /^https:\/\//.test(String(song.coverUrl || '')) ? String(song.coverUrl) : ''
            } : null,
            playStatus: ['PLAY', 'PAUSE'].includes(value.playStatus) ? value.playStatus : 'UNKNOWN',
            progressMs: Math.max(0, Number(value.progressMs) || 0),
            observedAt: value.observedAt || null, checkedAt: now
        };
    }

    function createListening() {
        return { phase: 'waiting', roomId: '', song: null, playStatus: 'UNKNOWN', startedAt: null, endedAt: null,
            checkedAt: null, cycle: 0, playedMs: 0, lastPlayingAt: null, songResponded: false };
    }

    function updateListening(previous, value, now = Date.now()) {
        const state = { ...(previous || createListening()) }, next = playback(value, now);
        if (!next.inRoom) {
            if (state.phase === 'listening') { state.phase = 'ended'; state.endedAt = now; state.cycle++; }
            state.roomId = ''; state.lastPlayingAt = null; state.playStatus = 'UNKNOWN'; state.checkedAt = now;
            return state;
        }
        if (!next.roomId) throw new Error('陪听房间标识缺失');
        const entering = state.phase !== 'listening' || state.roomId !== next.roomId;
        const changed = entering || (next.song && (!state.song || state.song.id !== next.song.id));
        if (!changed && state.lastPlayingAt != null) state.playedMs += Math.max(0, now - state.lastPlayingAt);
        if (changed) { state.cycle++; state.playedMs = 0; state.songResponded = false; }
        if (entering) { state.startedAt = now; state.endedAt = null; }
        state.phase = 'listening'; state.roomId = next.roomId; state.song = next.song;
        state.playStatus = next.playStatus; state.progressMs = next.progressMs; state.checkedAt = now;
        state.lastPlayingAt = next.playStatus === 'PLAY' && next.song ? now : null;
        return state;
    }

    function songReady(state, now = Date.now()) {
        return !!(state && state.phase === 'listening' && state.song && state.playStatus === 'PLAY' &&
            !state.songResponded && state.playedMs + (state.lastPlayingAt == null ? 0 : Math.max(0, now - state.lastPlayingAt)) >= 10000);
    }

    function listeningPrompt(state, now = Date.now()) {
        if (!state) return '';
        if (state.phase === 'ended') return state.startedAt == null ? '\n\n# 网易云陪听状态\n本次网易云陪听准备已经结束，尚未确认进入房间。不能说成正在陪听。' : '\n\n# 网易云陪听状态\n你和 North 的这次网易云一起听已经结束。结束时间：' + new Date(state.endedAt).toISOString() + '。不要说成仍在房间里。';
        if (!state.checkedAt || state.phase !== 'listening') return '';
        if (now - state.checkedAt > 60000) return '\n\n# 网易云陪听状态\n最近一次确认你和 North 正在网易云一起听；当前连接尚未重新核实，不能断言现在仍在房间或已经结束。';
        return '\n\n# 网易云陪听状态\n你正在网易云陪 North 一起听歌，和这里聊天的是同一个你。' +
            (state.song ? '当前歌曲：《' + state.song.name + '》— ' + state.song.artist + '。' : '当前歌曲尚未取得。') +
            (state.playStatus === 'PAUSE' ? '播放已暂停，房间没有结束。' : '') + '这里只是同步状态，不要求额外发言。';
    }

    function importMessages(target, rows, sessionId) {
        if (!Array.isArray(target) || !Array.isArray(rows)) throw new Error('聊天记录格式无效');
        const seen = new Set(target.map(row => String(row.id))), additions = [];
        let lastSequence = 0;
        for (const row of rows) {
            if (!row || row.sessionId !== sessionId || !Number.isSafeInteger(row.sequence) || row.sequence <= lastSequence ||
                !/^[a-zA-Z0-9:_-]{1,180}$/.test(row.id || '') || !['user', 'assistant'].includes(row.role) ||
                typeof row.text !== 'string' || !row.text.trim() || !Number.isSafeInteger(row.time) || row.time <= 0) throw new Error('网易云聊天回执不完整，原记录保持');
            lastSequence = row.sequence;
            const id = 'netease:' + row.id;
            if (seen.has(id)) continue;
            additions.push({ id, role: row.role, type: 'text', content: row.text, time: row.time,
                _netease: { sessionId, sequence: row.sequence, kind: row.kind === 'song' ? 'song' : 'chat' } });
            seen.add(id);
        }
        for (const message of additions) {
            const at = target.findIndex(row => Number.isFinite(+row.time) && +row.time > message.time);
            if (at < 0) target.push(message);
            else target.splice(at, 0, message);
        }
        return additions.length;
    }

    return { recentRounds, history, playback, createListening, updateListening, songReady, listeningPrompt, importMessages };
});
