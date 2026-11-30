/* Public North: Stardew sessions stay in the existing role's cohabitation archive. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.NorthStardewData = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';

    const limit = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

    function importEvents(home, rows) {
        if (!home || !Array.isArray(home.msgs) || !Array.isArray(rows)) return 0;
        const ids = new Set(home.msgs.map(message => message.id));
        let next = home.msgs.reduce((seq, message) => Math.max(seq, Number(message.cohabSeq) || 0), Number(home.msgSeq) || 0);
        let count = 0;
        for (const row of rows) {
            const event = row && row.event;
            if (!event || !/^[a-zA-Z0-9_-]{16,100}$/.test(event.id) || !['user', 'assistant', 'diary'].includes(event.kind)) continue;
            const id = 'stardew:' + event.id;
            const text = limit(event.text, 20000);
            if (!text || ids.has(id)) continue;
            const date = limit(event.gameDate, 80);
            const time = Number(event.time);
            home.msgs.push({
                id, cohabSeq: ++next, time: Number.isSafeInteger(time) && time > 0 ? time : Date.parse(row.receivedAt) || Date.now(),
                who: event.kind === 'user' ? 'me' : event.kind === 'assistant' ? 'ta' : '旁白',
                source: event.kind === 'diary' ? 'stardew-diary' : 'stardew',
                text: event.kind === 'diary' && date ? date + '\n' + text : text,
                stardewDate: date
            });
            ids.add(id);
            count++;
        }
        if (count) home.msgSeq = next;
        return count;
    }

    function makePacket(wechatMemories, cohabSummaries) {
        function recentText(rows, count, length) {
            const text = (Array.isArray(rows) ? rows : []).map(row =>
                limit(typeof row === 'string' ? row : row && row.text, length)).filter(Boolean);
            return [...new Set(text.reverse())].slice(0, count).reverse();
        }
        return {
            wechatMemories: recentText(wechatMemories, 80, 1000),
            cohabSummaries: recentText(cohabSummaries, 24, 3000)
        };
    }

    function chatContext(rows, limit) {
        if (limit === 0) return { turns: [], lastUserAt: null };
        const valid = rows.filter(row => row && ['user', 'assistant'].includes(row.role) &&
            Number.isSafeInteger(row.at) && row.at >= 946684800000 && row.at <= Date.now() + 300000 &&
            typeof row.text === 'string' && row.text.trim()).sort((a, b) => a.at - b.at);
        const turns = [];
        let current = null;
        let lastUserAt = null;
        for (const row of valid) {
            if (row.role === 'user') {
                lastUserAt = row.at;
                if (current && current.assistant) {
                    turns.push(current);
                    current = null;
                }
                if (!current) current = { id: String(row.id || 'msg-' + row.at).slice(0,128), at: row.at,
                    userAt: row.at, assistantAt: 0, user: '', assistant: '' };
                current.userAt = row.at;
                current.user = [current.user, row.text.trim()].filter(Boolean).join('\n').slice(-4000);
            } else if (current) {
                current.assistantAt = row.at;
                current.assistant = [current.assistant, row.text.trim()].filter(Boolean).join('\n').slice(-4000);
            }
        }
        if (current && current.assistant) turns.push(current);
        return { turns: turns.slice(-limit), lastUserAt };
    }

    function contextPacket(packet, snapshot, wechat, cohab) {
        if (!snapshot || snapshot.stardewContextVersion !== 1) return packet;
        function channelLimit(value) {
            return Number.isInteger(value) ? Math.max(0, Math.min(10, value)) : 10;
        }
        const limits = snapshot.status || {};
        const online = chatContext(wechat, channelLimit(limits.wechatContextRounds));
        const offline = chatContext(cohab, channelLimit(limits.cohabContextRounds));
        return { ...packet, wechatTurns: online.turns, cohabTurns: offline.turns,
            ...(online.lastUserAt !== null && { wechatLastUserAt: online.lastUserAt }),
            ...(offline.lastUserAt !== null && { cohabLastUserAt: offline.lastUserAt }) };
    }

    function active(snapshot, now = Date.now()) {
        return !!snapshot && typeof snapshot.leaseUntil === 'string' && Date.parse(snapshot.leaseUntil) > now;
    }

    function statusText(snapshot) {
        if (!active(snapshot)) return '';
        const status = snapshot.status || {};
        return [limit(status.activity, 70), limit(status.place, 70)].filter(Boolean).join(' · ');
    }

    /* PRIVATE_STARDEW_AUDIT_V1: only receipt metadata, never credentials or message text. */
    function auditCount(value, minimum = 0) {
        return Number.isSafeInteger(value) && value >= minimum ? value : null;
    }

    function auditTime(value) {
        if (value == null || value === '') return null;
        const time = typeof value === 'number' ? value : Date.parse(value);
        return Number.isSafeInteger(time) && time > 0 ? time : null;
    }

    function normalizeAudit(value) {
        if (!value || typeof value !== 'object') return null;
        const events = value.events || {};
        const total = auditCount(events.total), dialogue = auditCount(events.dialogue), diary = auditCount(events.diary);
        const memories = auditCount(value.availableMemories), summaries = auditCount(value.availableSummaries);
        const revision = auditCount(value.packetRevision);
        if ([total,dialogue,diary,memories,summaries,revision].some(v => v === null) || total !== dialogue + diary) return null;
        const receipt = row => {
            const result = {revision:auditCount(row && row.revision,-1),at:auditTime(row && row.at),
                memories:auditCount(row && row.memories),summaries:auditCount(row && row.summaries)};
            if (result.revision === null || result.revision < 0 || result.memories === null || result.summaries === null ||
                result.revision === revision && (result.memories !== memories || result.summaries !== summaries)) result.at = null;
            return result;
        };
        return {
            serverTime:auditTime(value.serverTime), packetRevision:revision,
            availableMemories:memories, availableSummaries:summaries,
            gameContactAt:auditTime(value.gameContactAt),
            events:{total,dialogue,diary,lastEventAt:auditTime(events.lastEventAt)},
            offered:receipt(value.offered), acknowledged:receipt(value.acknowledged)
        };
    }

    function relativeTime(value, now = Date.now()) {
        const time = auditTime(value);
        if (!time) return '尚无记录';
        if (time - now > 300000) return '时间待校准';
        const seconds = Math.max(0, Math.floor((now-time)/1000));
        if (seconds < 1) return '刚刚';
        if (seconds < 60) return seconds+' 秒前';
        const minutes = Math.floor(seconds/60);
        if (minutes < 60) return minutes+' 分 '+seconds%60+' 秒前';
        const hours = Math.floor(minutes/60);
        if (hours < 24) return hours+' 小时 '+minutes%60+' 分前';
        return Math.floor(hours/24)+' 天 '+hours%24+' 小时前';
    }

    return { importEvents, makePacket, contextPacket, active, statusText, normalizeAudit, relativeTime, auditTime };

});
