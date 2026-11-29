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

    function active(snapshot, now = Date.now()) {
        return !!snapshot && typeof snapshot.leaseUntil === 'string' && Date.parse(snapshot.leaseUntil) > now;
    }

    function statusText(snapshot) {
        if (!active(snapshot)) return '';
        const status = snapshot.status || {};
        return [limit(status.activity, 70), limit(status.place, 70)].filter(Boolean).join(' · ');
    }

    return { importEvents, makePacket, active, statusText };
});
