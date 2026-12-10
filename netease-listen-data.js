/* WEB_NETEASE_LISTEN_V1: state and history only; this module never calls a model. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.NeteaseListenData = api;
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
        if (state.phase === 'ended') return state.startedAt == null ? '\n\n# 网易云陪听状态\n本次网易云陪听准备已经结束，尚未确认进入房间。不能说成正在陪听。' : '\n\n# 网易云陪听状态\n你和 用户 的这次网易云一起听已经结束。结束时间：' + new Date(state.endedAt).toISOString() + '。不要说成仍在房间里。';
        if (!state.checkedAt || state.phase !== 'listening') return '';
        if (now - state.checkedAt > 60000) return '\n\n# 网易云陪听状态\n最近一次确认你和 用户 正在网易云一起听；当前连接尚未重新核实，不能断言现在仍在房间或已经结束。';
        return '\n\n# 网易云陪听状态\n你正在网易云陪 用户 一起听歌，和这里聊天的是同一个你。' +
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
            const notice = row.kind === 'notice' || row.id.startsWith('sleep-timer:');
            additions.push({ id, role: notice ? 'system' : row.role, type: notice ? 'sys' : 'text',
                content: notice ? '系统 · ' + row.text : row.text, time: row.time,
                _netease: { sessionId, sequence: row.sequence, kind: notice ? 'notice' : row.kind === 'song' ? 'song' : 'chat' } });
            seen.add(id);
        }
        for (const message of additions) {
            const at = target.findIndex(row => Number.isFinite(+row.time) && +row.time > message.time);
            if (at < 0) target.push(message);
            else target.splice(at, 0, message);
        }
        return additions.length;
    }

    function clockParts(timeZone, now) {
        if (typeof timeZone !== 'string' || !/^[A-Za-z][A-Za-z0-9_+\-/]{0,99}$/.test(timeZone)) return null;
        try {
            const fmt = new Intl.DateTimeFormat('zh-CN', { timeZone, year: 'numeric', month: '2-digit',
                day: '2-digit', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
            return Object.fromEntries(fmt.formatToParts(now).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
        } catch { return null; }
    }

    function roomClock(snapshot, now) {
        if (snapshot.timeAware === false) return null;
        const current = clockParts(snapshot.timeZone, now);
        if (!current) return null;
        const { year, month, day, weekday, hour, minute } = current;
        const localDay = Date.UTC(+year, +month - 1, +day, 12), dayMs = 86400000;
        const calendarDay = value => {
            const date = new Date(value);
            return date.getUTCFullYear() + '年' + (date.getUTCMonth() + 1) + '月' + date.getUTCDate() + '日 星期' + '日一二三四五六'[date.getUTCDay()];
        };
        const dayPart = ['凌晨','早上','上午','中午','下午','晚上','深夜'][[5,9,12,14,18,23,24].findIndex(limit => +hour < limit)];
        return { date: year + '年' + +month + '月' + +day + '日', weekday, time: hour + ':' + minute,
            dayPart, yesterday: calendarDay(localDay - dayMs), tomorrow: calendarDay(localDay + dayMs) };
    }

    function clockQuestion(text) {
        const q = String(text || '').trim();
        const current = /现在|当前|此刻|这会儿|今天|今日|(?:了|啦|呢|呀|啊)[？?。！!]*$/.test(q);
        if (/明天|昨天|后天|那天|以后|上[次周月]|下[次周月]|什么时候|定时|多久|几点开始|几点结束/.test(q)) return [];
        const fields = [];
        if (/(?:几月几[号日]|几[号日]了|日期)/.test(q) && (current || /^(?:几月几[号日]|几号|日期)[？?]*$/.test(q)) ||
            /(?:今天|今日|现在|此刻).{0,8}(?:几号|哪一天)/.test(q)) fields.push('日期');
        if (/(?:星期几|周几|礼拜几)/.test(q) && (current || /^(?:星期几|周几|礼拜几)[？?]*$/.test(q))) fields.push('星期');
        if (/(?:几点|几时|什么时间|时间是)/.test(q) && (current || /^(?:几点|几时|几点几分)[？?]*$/.test(q))) fields.push('时间');
        return fields;
    }

    // Match the phone's direct clock calibration, but let the model supply all dialogue around the verified facts.
    function resolveClockReply(text, fields, clock) {
        const facts = { '日期': clock.date, '星期': clock.weekday, '时间': clock.time };
        const patterns = {
            '日期': /(?:[0-9零〇一二三四五六七八九]{4}年)?[0-9零〇一二两三四五六七八九十]{1,3}月[0-9零〇一二两三四五六七八九十]{1,3}[号日]|(?:\d{4}[-/])?\d{1,2}[-/]\d{1,2}(?!\d)/g,
            '星期': /(?:星期|礼拜|周)[日天一二三四五六]/g,
            '时间': /(?:凌晨|早上|上午|中午|下午|傍晚|晚上|夜里|深夜)?\s*(?:(?:[01]?\d|2[0-3])[:：][0-5]\d|[0-9零〇一二两三四五六七八九十]{1,3}\s*(?:点|时)(?:\s*(?:[0-9零〇一二两三四五六七八九十]{1,3}\s*分?|半|一刻|三刻|整))?)/g
        };
        let result = String(text || '').trim();
        if (!result || /^\s*(?:\{|\[)/.test(result) && !/^\{\{现实/.test(result)) return '';
        const chosen = {};
        for (const field of Object.keys(facts)) {
            const token = '{{现实' + field + '}}';
            const literals = [...result.matchAll(patterns[field])];
            if (literals.length > 1 || literals.length && result.includes(token)) return '';
            chosen[field] = result.includes(token);
            if (literals.length) {
                // Replace only the claimed clock value, never the role's sentence.
                const raw = literals[0][0];
                result = result.replace(raw, (field === '时间' && /^\s/.test(raw) ? ' ' : '') + token);
                chosen[field] = true;
            }
        }
        if (!fields.every(field => chosen[field])) return '';
        return result.replace(/\{\{现实(日期|星期|时间)\}\}/g, (_, field) => facts[field]);
    }

    const roomTriggerLimit = 4;
    const roomTriggerActions = ['collect', 'playlist', 'choose', 'switch'];

    function roomTriggerKey(text) {
        return String(text || '').normalize('NFKC').trim().toLowerCase()
            .replace(/[\s\p{P}\p{Z}]+$/gu, '').replace(/\s+/g, ' ');
    }

    function roomTriggers(input) {
        if (!input || typeof input !== 'object' || Array.isArray(input) ||
            Object.keys(input).some(key => !roomTriggerActions.includes(key))) throw Error('触发词设置无效');
        const assigned = new Map();
        const result = {};
        for (const action of roomTriggerActions) {
            const lines = input[action] ?? [];
            if (!Array.isArray(lines) || lines.length > roomTriggerLimit) throw Error('每类最多填写 4 句');
            const accepted = [];
            for (const line of lines) {
                if (typeof line !== 'string' || /[\r\n\x00-\x1f]/.test(line) || Array.from(line).length > 60) throw Error('每句最多填写 60 字');
                const phrase = line.trim(), key = roomTriggerKey(phrase);
                if (!key) continue;
                if (assigned.has(key) && assigned.get(key) !== action) throw Error('同一句触发词只能放在一个分类里');
                if (assigned.has(key)) continue;
                assigned.set(key, action);
                accepted.push(phrase);
            }
            result[action] = accepted;
        }
        return result;
    }

    function roomTriggerAction(input, text) {
        const key = roomTriggerKey(text);
        return key && roomTriggerActions.find(action => Array.isArray(input?.[action]) &&
            input[action].some(phrase => roomTriggerKey(phrase) === key)) || '';
    }

    return { recentRounds, history, playback, createListening, updateListening, songReady, listeningPrompt, importMessages,
        clockParts, roomClock, clockQuestion, resolveClockReply, roomTriggerLimit, roomTriggers, roomTriggerAction };
});
