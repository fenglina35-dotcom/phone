import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
const require = createRequire(import.meta.url);
export const Data = require('../../netease-listen-data.js');
const copy = value => JSON.parse(JSON.stringify(value));
const SONG_COMMENT_LIMIT = 20;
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
    const snapshot = copy(value);
    if (value.roomTriggers !== undefined) snapshot.roomTriggers = validateRoomTriggers(value.roomTriggers);
    return snapshot;
}

function validateRoomTriggers(input) {
    try { return Data.roomTriggers(input); }
    catch { throw new ListenError('invalid_room_triggers'); }
}


// Recognize explicit exit requests and clear answers to a room confirmation.
const roomStop = /^(?:(?:我|我们|咱们|你|今天|今晚|就|先|请|帮我|可以)[，,\s]*)*(?:不(?:想|要)?(?:再|继续)?听(?:歌|音乐)?了|(?:结束|退出|停止)(?:这次|这场|当前)?(?:网易云(?:音乐)?|音乐|(?:网易云(?:音乐)?)?(?:一起听|陪听))|退出(?:一下)?|退一下|听到(?:这儿|这里|这)(?:就好|行了|为止)?)(?:吧|呀|啦|呗|了)?[。！!\s]*$/;
function requestedRoomExit(text, roleName) {
    const request = text.trim();
    const address = [roleName, '宝宝', '宝贝', '先生'].find(name => name && request.startsWith(name));
    return roomStop.test(address ? request.slice(address.length).replace(/^[，,：:\s]+/, '') : request);
}

function requestedMusic(text, roleName, recentRequest, recentReply) {
    let message = text.normalize('NFKC').trim();
    if (roleName && message.startsWith(roleName)) message = message.slice(roleName.length).replace(/^[，、,：:\s]+/, '');
    message = message.replace(/^(?:宝宝|老公)[,，\s]*/, '');
    message = message.replace(/^(?:请|能不能|可以|能|麻烦)?(?:帮我|替我)?\s*/, '');
    message = message.replace(/[。！!？?~～\s]+$/, '');
    const when = /^(?:下一首|这首(?:歌)?播完(?:以后|之后)?|等这首(?:歌)?放完|等这首(?:歌)?播完)(?:再)?/.test(message) ? 'next' : 'now';
    message = message.replace(/^(?:(?:下一首|这首(?:歌)?播完(?:以后|之后)?|等这首(?:歌)?放完|等这首(?:歌)?播完)(?:再)?|现在)[，,\s]*/, '');
    if (/^(?:嗯[,，\s]*)?(?:那(?:就)?)?你(?:来|帮我)?点(?:吧|就好)?$/.test(message)) {
        // Resolve the song from the user's recent request, never from the role's guessed title or artist.
        if (!recentRequest) return null;
        const previous = recentRequest.normalize('NFKC').trim().replace(/[。！!~～\s]+$/, '');
        const explicit = requestedMusic(previous, roleName);
        return explicit?.source === 'title' ? { ...explicit, when } : null;
    }
    if (/^(?:那你|你)?(?:直接|现在|就)?(?:切|换)(?:一首)?歌(?:吧)?$/.test(message) &&
        recentReply && /想听|放一首|切歌|选一首|推荐|喜欢.*歌/.test(recentRequest || '')) {
        return { when, source: 'offered', proposal: recentReply.slice(0, 1500) };
    }
    if (/^(?:你(?:自己)?想听(?:什么|哪首)(?:歌)?[？?，,。\s]*)?(?:你(?:直接|就)?|那就)?(?:给我)?(?:随便|随意|随机)(?:放|播|挑|选|切|换)(?:一)?首(?:歌)?(?:吧|给我听)?$/.test(message)) {
        return { when, source: 'search_choice' };
    }
    if (/[。！？!?；;\r\n]|不(?:要|用|想)|别(?:放|切|播|搜|选|点)|先别/.test(message.replace(/《[^《》]+》/g, ''))) return null;
    if (/^(?:你)?(?:从|在)(?:我们(?:俩)?的|咱们的|共享)歌单(?:里|里面)?(?:给我)?(?:随便|随机)(?:挑|放|播|切|选|换|播放)(?:一)?首(?:歌)?(?:吧|给我听)?$/.test(message)) {
        return { when, source: 'random' };
    }
    if (/^(?:你)?(?:从|在)(?:我们(?:俩)?的|咱们的|共享)歌单(?:里|里面)?(?:给我)?(?:自己)?(?:挑|选)(?:一)?首(?:你)?(?:喜欢|想听)的(?:歌)?(?:吧|给我听|放给我听)?$/.test(message)) {
        return { when, source: 'playlist_choice' };
    }
    if (/^(?:你(?:自己|来)?|自己)(?:给我)?(?:去)?(?:搜|找|挑|选|点)(?:一)?首(?:(?:你(?:自己)?)?(?:喜欢|想听)的(?:歌)?|歌)?(?:[,，]?(?:放给我听|播给我听|来听|播放|放一下|放))?吧?$/.test(message)) {
        return { when, source: 'search_choice' };
    }
    const title = /^(?:你)?(?:给我)?(?:播放|放|播|点|切到|换成|我想听|想听)(?:一下)?\s*(?:([^《》]{1,40})的)?《([^《》]{1,80})》(?:给我听|吧)?$/.exec(message);
    const plain = !title && /^(?:你)?(?:给我)?(?:播放|放一首|放首|放|切到|换成)(?:一下)?\s*(?:([^,，]{1,40})的)?([^《》,，]{2,70}?)(?:给我听|吧)?$/.exec(message);
    const mentioned = !title && !plain && /^(?:我)?想听(?:(.{1,39})的)?([^,，。？?！!《》\r\n]{2,60})$/.exec(message);
    if (mentioned && /^(?:你|我|音乐$|这首|那首|点|首|一首|听)|(?:说话|唱歌|讲故事)$/.test(mentioned[2])) return null;
    const selected = title || plain || mentioned;
    if (!selected || plain && /^(?:心|歌|下|一下|着|你|我们|音乐|这首|那首|一首|上一首|下一首|首歌|个歌|一会|点歌|手|松)|(?:听听|看看|行吗|好吗|可以吗)$/.test(selected[2])) return null;
    return { when, source: 'title', title: selected[2].trim(), artist: selected[1]?.trim() || '' };
}

function musicKey(text) {
    return String(text || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
}

function cleanMusicChoices(rows) {
    if (!Array.isArray(rows)) return [];
    const unique = new Map();
    for (const row of rows) {
        if (/^\d{1,20}$/.test(row?.id) && typeof row.name === 'string' && row.name.trim() &&
            typeof row.artist === 'string') unique.set(row.id, { id: row.id, name: row.name.slice(0, 120), artist: row.artist.slice(0, 120),
                ...(Number.isSafeInteger(row.playlistPosition) && row.playlistPosition > 0 ? { playlistPosition: row.playlistPosition } : {}) });
    }
    return [...unique.values()];
}

function requestedSongCollection(text, roleName) {
    const request = text.normalize('NFKC').trim();
    const address = [roleName, '先生', '宝宝', '宝贝'].find(name => name && request.startsWith(name));
    const words = (address ? request.slice(address.length) : request).replace(/^[，,：:\s]+|[。！!~～\s]+$/g, '');
    if (/[？?]|(?:不|没)(?:太|很|想|用|要)?喜欢|不(?:要|用|想)(?:加|收|放)|别(?:加|收|放)/.test(words)) return null;
    const heart = /(?:[，,]?(?:并|顺便)|[，,])(?:帮我)?点(?:个|一下)?红心(?:吧)?$/.exec(words);
    const preference = heart ? words.slice(0, heart.index).trim() : words;
    const likesSong = /^(?:我?(?:很|好|超|特别|真的|真的很|挺|最)?喜欢这(?:一)?首(?:歌|曲子)?(?:了)?|这(?:一)?首(?:歌|曲子)?我(?:很|好|超|特别|真的|真的很|挺|最)?喜欢(?:了)?|这是我(?:很|特别|最)?喜欢的(?:一)?首(?:歌|曲子))$/;
    const addsSong = /^(?:(?:麻烦|请)?(?:你)?(?:帮我|给我)?(?:把|将)?(?:这(?:一)?首(?:歌|曲子)?)?(?:添加(?:到|进)|加(?:入|进|到)|放(?:进|到)|收(?:进|录到)|收藏到)(?:我们(?:俩)?的|咱们的)?(?:共享|专属)?歌单(?:里(?:面)?|中)?(?:吧|一下)?|(?:帮我|请|你)?收藏这(?:一)?首(?:歌|曲子)?(?:吧|一下)?)$/;
    const clauses = preference.split(/[，,。；;]+/).map(word =>
        word.trim().replace(/^(?:嗯+|啊|哎|欸|然后|再)(?:[！!~～\s]+|(?=[我这请帮加添把收]))?/, '')).filter(Boolean);
    return clauses.length && clauses.every(word => likesSong.test(word) || addsSong.test(word)) ? { like: !!heart } : null;
}

export function hasRoomExitText(text) {
    // Punctuation, emoji and a single character do not authorize a model-driven exit.
    return /[\p{L}\p{N}][^\p{L}\p{N}]*[\p{L}\p{N}]/u.test(text || '');
}

const exitConfirmationMs = 120000;
const exitAgreement = /^(?:(?:好(?:的|啊|呀|吧)?|可以(?:的)?|是的|对(?:的)?|同意|嗯嗯)[。！!，,\s]*|(?:(?:嗯|好|那(?:就)?)[，,\s]*)?(?:退吧|退出吧|结束吧|退了吧|退出就好)[。！!\s]*)$/;

const sleepTimerDefaultMinutes = 120;
const sleepTimerQuestion = '要不要设个睡前定时，两小时后结束一起听？';
const sleepTimerAgreement = /^(?:好(?:的|啊|呀|吧)?|可以(?:的)?|是的|对(?:的)?|同意|嗯嗯|设吧|你设吧)[。！!\s]*$/;
const sleepTimerRetryMs = 30000;

function timerAmount(word) {
    if (word === '半') return 0.5;
    if (/^\d/.test(word)) return Number(word);
    const digits = '零一二三四五六七八九';
    const digit = numeral => numeral === '两' ? 2 : digits.indexOf(numeral);
    if (!word.includes('十')) return digit(word);
    const [tens, ones] = word.split('十');
    return (tens ? digit(tens) : 1) * 10 + (ones ? digit(ones) : 0);
}

function playlistNumber(value) {
    const parts = value.split('百');
    const number = parts.length === 1 ? timerAmount(value) :
        (parts[0] ? timerAmount(parts[0]) : 1) * 100 + (parts[1] ? timerAmount(parts[1].replace(/^零/, '')) : 0);
    return Number.isSafeInteger(number) && number > 0 ? number : 0;
}

function requestedPlaylistInfo(text, roleName) {
    let request = text.normalize('NFKC').trim();
    const address = [roleName, '宝宝', '老公', '先生', '宝贝'].find(name => name && request.startsWith(name));
    if (address) request = request.slice(address.length).replace(/^[，,：:\s]+/, '');
    if (!/歌单/.test(request) || /(?:放|播|切到|换成|点)(?:一下)?(?:我们(?:俩)?的|共享)?歌单/.test(request)) return null;
    if (/第几(?:首|位|个|排)|排(?:在)?第几|在第几|什么位置|哪个位置/.test(request)) {
        const explicitTitle = /《([^《》]{1,80})》/.exec(request)?.[1]?.trim();
        const beforeList = /^(?:帮我查一下|我想知道|看看)?\s*([^？?。！!，,]{1,80}?)(?:排在|在)(?:我们(?:俩)?的|咱们的|共享)?歌单/.exec(request)?.[1]?.trim();
        const afterList = /歌单(?:里|中)(?:的)?\s*([^？?。！!，,]{1,80}?)(?:排在|在|是|排)?\s*第几/.exec(request)?.[1]?.trim();
        const named = beforeList || afterList;
        const title = explicitTitle || (named && !/^(?:这首|这歌|当前|现在放|正在听|的$|排在$)/.test(named) ? named : '');
        return title ? { kind: 'title', title } : { kind: 'current' };
    }
    const numbered = /第\s*([0-9一二两三四五六七八九十百零]+)\s*首/.exec(request);
    const position = numbered && playlistNumber(numbered[1]);
    if (position) return { kind: 'index', position };
    const top = /前\s*([0-9一二两三四五六七八九十百零]+)\s*首/.exec(request);
    if (top || /顺序|有哪几首|前几首|都有哪些|有哪些歌|有什么歌|读一下|读歌单|读取|看一下|列一下/.test(request)) {
        return { kind: 'list', limit: Math.min(15, top ? playlistNumber(top[1]) || 10 : 10) };
    }
    if (/多少首|几首歌|一共有|总共.*首/.test(request)) return { kind: 'count' };
    return null;
}

function currentTimeClaimIsWrong(clause, clock) {
    const sentence = clause.normalize('NFKC').trim();
    const date = /(?:今天|今日|现在|此刻)(?:是|已经是)?\s*(?:(\d{4})年)?(\d{1,2})月(\d{1,2})[日号]/.exec(sentence);
    if (date) {
        const actual = clock && /^(\d{4})年(\d{1,2})月(\d{1,2})日$/.exec(clock.date);
        if (!actual || date[1] && +date[1] !== +actual[1] || +date[2] !== +actual[2] || +date[3] !== +actual[3]) return true;
    }
    const weekday = /(?:今天|今日|现在|此刻)(?:是)?\s*(?:星期|礼拜|周)([一二三四五六日天])/.exec(sentence);
    if (weekday && (!clock || weekday[1].replace('天', '日') !== clock.weekday.at(-1))) return true;
    const claim = /(?:(凌晨|早上|上午|中午|下午|傍晚|晚上|夜里|深夜|午夜)\s*)?(?:(\d{1,2}):([0-5]\d)(?!\d)|([0-9一二两三四五六七八九十零]{1,4})\s*(?:点|时)(?:([0-9一二两三四五六七八九十零]{1,4})分?|([半整]|一刻|三刻))?)/g;
    for (const match of sentence.matchAll(claim)) {
        const head = sentence.slice(0, match.index), tail = sentence.slice(match.index + match[0].length);
        const current = /(?:现在|此刻|这会儿|已经|都|才|刚过|快|差不多)(?:是|到|都|要|快)?\s*$/.test(head) ||
            !head.trim() && /^了[。！？!?；;\s]*$/.test(tail);
        if (!current || /昨晚|昨天|前天|明天|后天|今晚|今天早上|当时|等到|约在|原定|预计|每晚|歌词|\[歌词\]|[“"「]/.test(head)) continue;
        if (!clock) return true;
        const hour = match[2] ? +match[2] : timerAmount(match[4]);
        const minute = match[3] ? +match[3] : match[5] ? timerAmount(match[5]) :
            ({ 半: 30, 一刻: 15, 三刻: 45, 整: 0 })[match[6]];
        if (hour < 0 || hour > 23 || minute !== undefined && (minute < 0 || minute > 59)) return true;
        const [actualHour, actualMinute] = clock.time.split(':').map(Number);
        const part = match[1];
        const night = /下午|傍晚|晚上|夜里|深夜/.test(part || '');
        const hours = part ? [night && hour < 12 ? hour + 12 : /凌晨|午夜/.test(part) && hour === 12 ? 0 : hour] :
            match[2] && match[2].length === 2 || hour > 12 ? [hour] : [hour % 12, hour % 12 + 12];
        if (!hours.some(candidate => {
            if (minute === undefined && !/快|差不多/.test(head)) return candidate === actualHour;
            const delta = (candidate * 60 + (minute || 0) - actualHour * 60 - actualMinute + 2160) % 1440 - 720;
            return /快/.test(head) ? delta >= 0 && delta <= 25 : Math.abs(delta) <= (/差不多/.test(head) ? 15 : 2);
        })) return true;
    }
    return false;
}

function groundedRoomDialogue(text, clock, playlistReceipt, collectionReceipt, musicReceipt) {
    const supported = new Set([
        playlistReceipt?.status === 'verified' ? playlistReceipt.position : null,
        ...((playlistReceipt?.songs || []).map(song => song.position)),
        collectionReceipt?.position, musicReceipt?.song?.playlistPosition
    ].filter(Number.isSafeInteger));
    let result = text;
    if (clock) result = result.replace(/\{\{现实(时间|日期|星期|时段)\}\}/g, (_, field) =>
        ({ 时间: clock.time, 日期: clock.date, 星期: clock.weekday, 时段: clock.dayPart })[field]);
    const clauses = result.match(/[^。！？!?；;，,\r\n]+[。！？!?；;，,\r\n]*/g);
    if (!clauses) return result;
    const kept = clauses.filter(clause => {
        if (/\{\{现实/.test(clause) || currentTimeClaimIsWrong(clause, clock)) return false;
        const order = playlistReceipt || collectionReceipt ? /第\s*([0-9一二两三四五六七八九十百零]+)\s*首/g :
            /歌单.{0,9}第\s*([0-9一二两三四五六七八九十百零]+)\s*首/g;
        return [...clause.matchAll(order)].every(match => supported.has(playlistNumber(match[1])));
    });
    return kept.length === clauses.length ? result : kept.join('').trim();
}

const sleepTimerName = '(?:睡前定时|睡觉定时|陪听定时|定时(?:结束|退出|关闭)?)';
const sleepTimerDuration = '((?:[二三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九半])|\\d+(?:\\.\\d+)?)(?:个)?(小时|钟头|分钟|分)(半)?';
const sleepTimerSet = '(?:设置(?:一个|个)?|设(?:置|定)?(?:一个|个)?|定(?:一个|个)?|开(?:启|一个|个)?|打开|安排(?:一下|一个|个)?|改成|改为)?';
const sleepTimerEnd = '(?:结束|关掉|关闭|退出|停止|停掉|停|别继续)(?:一下)?(?:这个|这场|本场|这次)?(?:网易云(?:音乐)?)?(?:一起听|陪听|听歌|音乐)?';
const sleepTimerChange = new RegExp('^(?:把)?' + sleepTimerSet + sleepTimerName + '(?:改成|改为|设为|设成|设)?' + sleepTimerDuration + '$');
const sleepTimerBeforeName = new RegExp('^' + sleepTimerSet + sleepTimerDuration + '的?' + sleepTimerName + '$');
const sleepTimerAfterTime = new RegExp('^' + sleepTimerSet + '(?:' + sleepTimerName + ')?(?:听(?:歌|音乐)?(?:再)?|过)?' +
    sleepTimerDuration + '(?:后|之后|以后|到点)?(?:就|再|给我|帮我)*(?:自动|定时)?' + sleepTimerEnd + '(?:就好|就行|就可以(?:了)?)?$');
const sleepTimerDefault = new RegExp('^' + sleepTimerSet + sleepTimerName + '$');

export function sleepTimerRequest(text) {
    const request = text.trim().replace(/[，,。！!、：:\s]+/g, '').replace(/[０-９]/g, digit => String(digit.charCodeAt(0) - 0xFF10))
        .replace(/(?:吧|呀|啦)$/, '');
    const direct = request.replace(/^(?:(?:宝宝|宝贝|先生|请|麻烦|能不能|可不可以|可以|帮我|替我|给我|再|先|你|今晚|陪我|我(?:先|要|准备)?去?睡(?:觉)?了?|我想要|我想|我要|我们|咱们|那就))+/, '');
    if (/^(?:取消|关闭|别开|停掉)(?:这场|本场)?(?:睡前定时|陪听定时|定时(?:结束|退出|关闭)?)$/.test(direct)) return { action: 'cancel' };
    if (/^(?:查一下|查看|现在)?(?:睡前定时|陪听定时|定时)(?:还有多久|还剩多久|怎么样|吗)?[？?]$/.test(direct) ||
        /^(?:查一下|查看)(?:睡前定时|陪听定时|定时)$|^(?:睡前定时|陪听定时|定时)(?:还有多久|还剩多久)$/.test(direct)) return { action: 'status' };
    if (sleepTimerDefault.test(direct)) return { action: 'set', minutes: sleepTimerDefaultMinutes };
    const match = sleepTimerChange.exec(direct) || sleepTimerBeforeName.exec(direct) || sleepTimerAfterTime.exec(direct);
    if (!match) {
        return /^(?:睡前定时|陪听定时|定时(?:结束|关闭|退出)|定时[\d一二两三四五六七八九十半]|(?:设|开|改|安排).*(?:睡前定时|陪听定时))/.test(direct)
            ? { action: 'invalid' } : null;
    }
    const minutes = Math.round((timerAmount(match[1]) + (match[3] ? 0.5 : 0)) * (/小时|钟头/.test(match[2]) ? 60 : 1));
    return Number.isSafeInteger(minutes) && minutes > 0 && minutes <= 43200 ? { action: 'set', minutes } : { action: 'invalid' };
}


function roomModelRequestedExit(reply) {
    const text = reply.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/, '$1');
    if (!/"(?:mcp_call|confirm_exit|offer_sleep_timer)"\s*:/.test(text)) return null;
    let decision;
    try {
        decision = JSON.parse(text);
    } catch {
        // Discard any dialogue preceding a single final action. Quoted examples are not actions.
        const trailer = /\r?\n[ \t]*(\{[\s\S]+)$/.exec(text);
        const lead = trailer && text.slice(0, trailer.index).trim();
        if (!lead || lead.length > 800 ||
            /[{}<>“”「」『』"']|\x60|mcp_|例如|示例|举例|假设|指令|代码|不要退出|先别退|不执行|不调用|不会执行|不会退出|不退出/i.test(lead)) {
            throw new ListenError('invalid_room_exit_decision', 409);
        }
        try { decision = JSON.parse(trailer[1]); }
        catch { throw new ListenError('invalid_room_exit_decision', 409); }
    }
    if (decision && Object.keys(decision).length === 1 && typeof decision.offer_sleep_timer === 'string') {
        const question = decision.offer_sleep_timer.trim();
        const clearQuestion = question.length <= 100 && !/[\r\n]/.test(question) &&
            /定时/.test(question) && /(?:两|二|2)个?小时/.test(question) && /结束|退出/.test(question) && /[？?]$/.test(question);
        return { sleepQuestion: clearQuestion ? question : sleepTimerQuestion };
    }
    if (decision && Object.keys(decision).length === 1 && typeof decision.confirm_exit === 'string') {
        const question = decision.confirm_exit.trim();
        const clearQuestion = question.length <= 100 && !/[\r\n]/.test(question) &&
            !/不退出|不想退出|别退|继续/.test(question) && /退出|结束/.test(question) && /一起听|陪听/.test(question) && /[？?]$/.test(question);
        return { question: clearQuestion ? question : exitQuestion };
    }
    const call = decision?.mcp_call;
    if (!call || Object.keys(decision).length !== 1 || Object.keys(call).length !== 2 ||
        call.tool !== 'netease_listen_end' || !call.arguments || Array.isArray(call.arguments) ||
        typeof call.arguments !== 'object' || Object.keys(call.arguments).length !== 0) {
        throw new ListenError('invalid_room_exit_decision', 409);
    }
    return { execute: true };
}

function localDay(timeZone, time) {
    const parts = Data.clockParts(timeZone, time);
    return parts && [parts.year, parts.month, parts.day].join('-');
}

function nextLocalDay(timeZone, time, date) {
    let low = Math.floor(time / 60000), high = low + 1560;
    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (localDay(timeZone, middle * 60000) === date) low = middle;
        else high = middle;
    }
    return high * 60000;
}

export function dailyNoteAlarm(session) {
    return (session?.dailyNotes || []).reduce((next, day) =>
        day.dueAt && ['ready', 'checking', 'writing', 'sending', 'retry_wait'].includes(day.stage) &&
        (!next || day.dueAt < next) ? day.dueAt : next, null);
}

function parseDailyNote(output, rows) {
    try {
        const { title, text } = JSON.parse(output.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1'));
        if (typeof title !== 'string' || typeof text !== 'string' || !title.trim() || !text.trim() ||
            title.length > 24 || text.length > 420 || /https?:\/\/|\d{9,}|mcp_call|\[内心/u.test(title + text)) return null;
        if (rows.some(row => row.role === 'user' && row.text.length >= 16 &&
            Array.from({ length: row.text.length - 15 }, (_, index) => row.text.slice(index, index + 16))
                .some(fragment => text.includes(fragment) || title.includes(fragment)))) return null;
        return { title: title.trim(), text: text.trim() };
    } catch { return null; }
}

/* All external work is injected. The diary uses one separate request per local listening date. */
export class ListenSession {
    constructor({ upstream, model, save = () => {}, load = () => null, now = Date.now, songCommentsAllowed, inviterId = () => '', greetOnJoin = false, collectSong = null, sharedSongChoices = null, musicRequestsEnabled = true, ownsActiveRoom = null, readRoomSong = null, readSharedPlaylist = null, dailyNote = null }) {
        this.dailyNote = dailyNote;
        this.processingDailyNote = false;
        this.collectSong = collectSong;
        this.sharedSongChoices = sharedSongChoices;
        this.musicRequestsEnabled = musicRequestsEnabled;
        this.ownsActiveRoom = ownsActiveRoom;
        this.readRoomSong = readRoomSong;
        this.readSharedPlaylist = readSharedPlaylist;
        this.nextReplacementRoomCheck = 0;
        this.collectionInFlight = null;
        this.collectedSongs = new Set();
        this.upstream = upstream; this.model = model; this.save = save; this.now = now; this.songCommentsAllowed = songCommentsAllowed || (() => this.foreground?.sessionId === this.session?.id && this.foreground?.visible === true);
        this.inviterId = inviterId; this.greetOnJoin = greetOnJoin; this.foreground = null; this.foregroundEpoch = 0;
        this.session = load(); this.polling = false; this.generating = false; this.upstreamTail = Promise.resolve();
        if (this.session) {
            if (this.session.operation && !(this.session.operation.stage === 'generated' && this.session.operation.waitingForRoom === true)) { this.session.paused = true; this.session.error = 'operation_result_unknown'; }
            this.session.listening.lastPlayingAt = null;
            this.session.listening.playedMs = 0;
            this.session.listening.checkedAt = null;
        }
    }

    observeForeground({ visible, observedAt }) {
        const now = this.now(), at = typeof observedAt === 'string' ? Date.parse(observedAt) : NaN;
        if (typeof visible !== 'boolean' || !Number.isFinite(at) || at < now - 60000 || at > now + 5000) {
            throw new ListenError('invalid_foreground_signal');
        }
        const s = this.session;
        if (!s || s.closed || at < s.createdAt) return { ok: true, active: false };
        const last = this.foreground?.sessionId === s.id ? this.foreground : null;
        if (last && (at < last.at || at === last.at && !last.visible && visible)) {
            return { ok: true, active: true, visible: last.visible };
        }
        if (last?.visible !== visible) this.foregroundEpoch++;
        this.foreground = { sessionId: s.id, at, visible };
        return { ok: true, active: true, visible };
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
            modelCalls: 0, songAttempts: 0, songMessages: 0, ackCursor: 0, createdAt: this.now() };
        if (previous?.dailyNotes) next.dailyNotes = previous.dailyNotes;
        if (this.greetOnJoin) next.greetingPending = true;
        if (previous?.closed && previous.snapshot.accountId === snapshot.accountId && previous.snapshot.roleId === snapshot.roleId) {
            next.previousReplyCleanup = true;
        }
        // Publish only a durable session. A rejected start must never keep running behind the phone's error.
        await this.save(copy(next));
        this.session = next;
        this.collectedSongs = new Set();
        return this.status(snapshot.accountId, snapshot.roleId, this.session.id);
    }
    async update(value, sessionId) {
        const snapshot = validateSnapshot(value), s = this.assert(snapshot.accountId, snapshot.roleId, sessionId);
        if (s.closed || this.generating) throw new ListenError('session_busy_or_closed', 409);
        // Keep delivery history here; the phone may not have imported these rows yet.
        if (s.snapshot.roomTriggers !== undefined) snapshot.roomTriggers = s.snapshot.roomTriggers;
        s.snapshot = snapshot; s.revision++; await this.persist();
        return this.status(snapshot.accountId, snapshot.roleId, sessionId);
    }
    async setRoomTriggers(accountId, roleId, sessionId, input) {
        const s = this.assert(accountId, roleId, sessionId);
        const roomTriggers = validateRoomTriggers(input);
        return this.exclusive(async () => {
            if (s !== this.session || s.closed) throw new ListenError('session_changed', 409);
            const previous = s.snapshot;
            s.snapshot = { ...previous, roomTriggers };
            try { await this.persist(); }
            catch (error) { s.snapshot = previous; throw error; }
            return { ok: true, sessionId, roomTriggersSaved: true };
        });
    }
    async updateClock(accountId, roleId, sessionId, clock) {
        const s = this.assert(accountId, roleId, sessionId);
        if (s.closed || !clock || typeof clock.timeAware !== 'boolean') return;
        const timeZone = clock.timeAware ? clock.timeZone : '';
        if (clock.timeAware && !Data.clockParts(timeZone, this.now())) return;
        if (s.snapshot.timeAware === clock.timeAware && s.snapshot.timeZone === timeZone) return;
        s.snapshot = { ...s.snapshot, timeAware: clock.timeAware, timeZone }; s.revision++;
        await this.persist();
    }
    status(accountId, roleId, sessionId, after = 0) {
        const s = this.assert(accountId, roleId, sessionId);
        if (!Number.isSafeInteger(after) || after < 0 || after > s.sequence) throw new ListenError('invalid_cursor');
        const scope = this.dailyNote?.scope();
        const latestNote = scope && s.dailyNotes?.findLast(day => day.accountId === accountId &&
            day.roleId === roleId && day.uid === scope.uid && day.inviterUid === scope.inviterUid);
        return { ok: true, sessionId: s.id, accountId, roleId, revision: s.revision,
            ...(latestNote ? { dailyNote: { date: latestNote.date, stage: latestNote.stage, result: latestNote.result || null } } : {}),
            // The internal pause blocks replies during exit. It no longer applies once exit is confirmed.
            listening: copy(s.listening), paused: !s.closed && s.paused, error: s.error, closed: s.closed,
            sleepTimer: s.closed || !s.sleepTimer ? null : { deadline: s.sleepTimer.deadline, failed: s.sleepTimer.failed === true },
            clock: { enabled: s.snapshot.timeAware !== false, timeZone: s.snapshot.timeZone || null,
                ready: !!Data.roomClock(s.snapshot, this.now()) },
            cursor: s.sequence, rows: copy(s.rows.filter(row => row.sequence > after)), modelCalls: s.modelCalls };
    }
    async acknowledge(accountId, roleId, sessionId, cursor) {
        const s = this.assert(accountId, roleId, sessionId);
        if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor > s.sequence) throw new ListenError('invalid_cursor');
        if (cursor > s.ackCursor) { s.ackCursor = cursor; await this.persist(); }
        return { ok: true, cursor: s.ackCursor };
    }
    diaryDay(s, at) {
        const scope = this.dailyNote?.scope();
        const { timeZone, roleId, roleName, persona, modelPlan } = s.snapshot;
        const date = scope && modelPlan && localDay(timeZone, at);
        if (!date) return null;
        const { accountId } = s.snapshot;
        const notes = s.dailyNotes ||= [];
        const day = notes.find(row => row.date === date && row.accountId === accountId &&
            row.inviterUid === scope.inviterUid && row.uid === scope.uid);
        if (day) return day.stage === 'collecting' || day.stage === 'ready' ? day : null;
        // Retain completed receipts across room re-entry and time-zone changes.
        s.dailyNotes = notes.filter(row => at - row.dueAt < 864000000 || ['ready', 'checking', 'writing', 'sending', 'retry_wait'].includes(row.stage));
        if (s.dailyNotes.length >= 30) return null;
        const next = { ...scope, accountId, roleId, date, timeZone, stage: 'collecting',
            dueAt: nextLocalDay(timeZone, at, date), songs: [], rows: [], snapshot: { roleName, persona, modelPlan } };
        s.dailyNotes.push(next);
        return next;
    }

    recordDiarySong(s, now) {
        const { phase, playStatus, song } = s.listening;
        if (phase !== 'listening' || playStatus !== 'PLAY' || !song?.id || !song.name) return false;
        const day = this.diaryDay(s, now);
        if (!day || day.roleId !== s.snapshot.roleId || day.songs.length >= 500 ||
            day.songs.some(row => row.id === song.id)) return false;
        day.songs.push({ id: song.id, name: song.name.slice(0, 180), artist: song.artist.slice(0, 180) });
        return true;
    }

    finishDiaryRoom(s, listening = s.listening) {
        if (!this.dailyNote || listening.phase !== 'listening') return;
        const scope = this.dailyNote.scope();
        const { accountId, roleId, roleName, persona, modelPlan } = s.snapshot;
        if (!scope || !modelPlan) return;
        for (const day of s.dailyNotes || []) {
            if (!['collecting', 'ready'].includes(day.stage) || day.accountId !== accountId ||
                day.roleId !== roleId || day.uid !== scope.uid || day.inviterUid !== scope.inviterUid || !day.songs.length) continue;
            day.snapshot = { roleName, persona, modelPlan };
            day.stage = 'ready';
        }
    }

    async runDailyNote() {
        if (!this.dailyNote || this.processingDailyNote) return;
        const day = (this.session?.dailyNotes || []).find(row =>
            ['ready', 'checking', 'writing', 'sending', 'retry_wait'].includes(row.stage) && row.dueAt <= this.now());
        if (!day) return;
        this.processingDailyNote = true;
        const finish = async result => {
            const { stage, snapshot, rows, songs, draft } = day;
            day.stage = 'done'; day.result = result;
            delete day.snapshot; delete day.rows; delete day.songs; delete day.draft;
            try { await this.persist(); }
            catch (error) {
                Object.assign(day, { stage, snapshot, rows, songs, draft });
                delete day.result;
                throw error;
            }
        };
        try {
            // Interrupted writes stay unconfirmed. Only an explicit NetEase rejection
            // with a clean read-back can leave a durable, reusable draft for one retry.
            const retry = day.stage === 'retry_wait';
            if (!retry && day.stage !== 'ready') {
                await finish('interrupted');
                return true;
            }
            const { uid, inviterUid, date, songs, rows, snapshot } = day;
            let note = day.draft;
            if (!retry) {
                day.stage = 'checking';
                await this.persist();
                if (!await this.dailyNote.canShare({ uid, inviterUid })) {
                    await finish('mutual_follow_unconfirmed');
                    return true;
                }
                day.stage = 'writing';
                await this.persist();
                const output = await this.model({ snapshot, dailyNote: { date, songs, rows } });
                note = parseDailyNote(output, rows);
                if (!note) { await finish('invalid_note'); return true; }
                day.uuid = randomUUID().replaceAll('-', '');
            }
            day.stage = 'sending';
            await this.persist();
            const result = await this.dailyNote.publish({ uid, inviterUid, uuid: day.uuid, ...note });
            if (result === 'retryable' && !retry) {
                day.stage = 'retry_wait';
                day.draft = note;
                day.dueAt = this.now() + 60000;
                await this.persist();
            } else {
                await finish(result === true ? 'published' : result === 'retryable' ? 'publication_failed' : 'publication_unconfirmed');
            }
        } catch {
            await finish(day.stage === 'sending' ? 'publication_unconfirmed' : 'generation_unconfirmed');
        } finally { this.processingDailyNote = false; }
        return true;
    }

    addRow(role, text, eventId, kind = 'chat', diaryAllowed = role === 'assistant', sentAt = this.now()) {
        const s = this.session, id = eventId + ':' + role;
        if (s.rows.some(row => row.id === id)) return;
        s.rows.push({ id, sessionId: s.id, sequence: ++s.sequence, role, text, time: this.now(), kind });
        if (!diaryAllowed || kind === 'notice') return;
        const day = this.diaryDay(s, sentAt);
        if (day?.roleId === s.snapshot.roleId && day.rows.length < 360 && !day.rows.some(row => row.id === id)) {
            day.rows.push({ id, role, text: text.slice(0, 500) });
        }
    }
    history() {
        const s = this.session, imported = new Set(s.snapshot.history.map(row => row.id));
        const rows = [...s.snapshot.history, ...s.rows.filter(row => row.kind !== 'notice' && !imported.has('netease:' + row.id))];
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
        const now = this.now();
        s.listening = Data.updateListening(before, value, now);
        const diaryChanged = this.recordDiarySong(s, now);
        s.currentPlayback = value;
        if (before.phase === 'listening' && s.listening.phase === 'ended') {
            this.finishDiaryRoom(s, before);
            s.closed = true; s.pending = []; s.operation = null; delete s.snapshot.modelPlan;
            delete s.sleepTimer;
        }
        if (diaryChanged || before.phase !== s.listening.phase || before.cycle !== s.listening.cycle || before.playStatus !== s.listening.playStatus) await this.persist();
    }
    async tick() {
        if (this.polling || !this.session || this.session.closed) return;
        const s = this.session;
        this.polling = true;
        try {
            if (s.sleepTimer && !s.sleepTimer.failed && s.sleepTimer.deadline <= this.now()) {
                await this.runSleepTimer();
                return;
            }
            if (s.paused) {
                await this.recoverInterruptedSong(s);
                if (s.paused || s.closed) return;
            }
            if (s.listening.phase === 'waiting' && this.now() - s.createdAt >= 900000) {
                s.closed = true; s.error = 'invite_wait_expired'; delete s.snapshot.modelPlan;
                s.listening.phase = 'ended'; s.listening.endedAt = this.now(); s.listening.checkedAt = this.now();
                await this.persist(); return;
            }
            await this.exclusive(async () => {
            const chatRoomId = await this.refresh({ allowStaleChat: true });
            if (this.session !== s || s.closed || s.listening.phase !== 'listening') return;
            // Only a newly started room for the same role may release one orphan from a closed session.
            // Save the ID first so a retry can never dismiss a different reservation.
            if (typeof s.previousReplyCleanup === 'string') {
                await this.persist();
                await this.upstream.dismiss(s.previousReplyCleanup);
                delete s.previousReplyCleanup;
                await this.persist();
            }
            const result = await this.upstream.sync();
            if (this.session !== s || s.closed) return;
            if (result.awaitingReply && !s.operation && !s.pending.some(row => row.id === result.eventId)) {
                if (s.previousReplyCleanup !== true || s.seen.length ||
                    typeof result.eventId !== 'string' || !/^[a-zA-Z0-9:_-]{1,150}$/.test(result.eventId)) {
                    throw new ListenError('upstream_reply_requires_review', 409);
                }
                s.previousReplyCleanup = result.eventId;
                await this.persist();
                await this.upstream.dismiss(result.eventId);
                delete s.previousReplyCleanup;
                s.error = '';
                await this.persist();
                return;
            }
            const event = result.event;
            if (result.hasEvent && event) {
                if (typeof event.id !== 'string' || !/^[a-zA-Z0-9:_-]{1,150}$/.test(event.id)) throw new ListenError('invalid_upstream_event');
                if (event.source === 'netease.chatroom') {
                    if (!s.seen.includes(event.id)) {
                        if (!event.replyTarget || event.replyTarget.roomId !== s.listening.roomId ||
                            chatRoomId && event.replyTarget.chatRoomId !== chatRoomId) throw new ListenError('event_room_mismatch', 409);
                        const text = String(event.visibleText || '').replace(/^【网易云聊天室】\r?\n/, '');
                        if (!text.trim()) throw new ListenError('empty_upstream_message');
                        const inviter = String(this.inviterId() || '');
                        const canRequestExit = /^\d+$/.test(inviter) && event.senderId === inviter;
                        const confirmation = s.exitConfirmation;
                        const exitHint = canRequestExit && requestedRoomExit(text, s.snapshot.roleName);
                        const answeredConfirmation = canRequestExit && confirmation?.senderId === inviter &&
                            confirmation.chatRoomId === event.replyTarget.chatRoomId && this.now() < confirmation.until &&
                            Number.isSafeInteger(event.messageSentAt) && event.messageSentAt > confirmation.offeredAt &&
                            event.messageSentAt < confirmation.until;
                        let timerRequest = canRequestExit ? sleepTimerRequest(text) : null;
                        if (!timerRequest && answeredConfirmation && confirmation.kind === 'sleep' && sleepTimerAgreement.test(text.trim())) {
                            timerRequest = { action: 'set', minutes: sleepTimerDefaultMinutes };
                        }
                        const roomExitConfirmed = answeredConfirmation && confirmation.kind !== 'sleep' &&
                            (exitHint || exitAgreement.test(text.trim()));
                        const canOfferSleepTimer = canRequestExit && !s.sleepTimer && !timerRequest &&
                            /(?:准备|要|想|先|去)睡(?:觉|了|会儿)|(?:困|睡觉)了/.test(text) && !/不想睡|还不睡|别设|不用定时/.test(text);
                        if (canRequestExit) delete s.exitConfirmation;
                        const recent = s.rows.findLast(row => row.role === 'user' && row.kind === 'chat');
                        const previousReply = s.rows.at(-1);
                        const recentInRoom = row => row?.time >= s.listening.startedAt && this.now() - row.time <= 120000;
                        const lastRoomReply = previousReply?.role === 'assistant' && previousReply.kind === 'chat' &&
                            recentInRoom(previousReply) ? previousReply.text : '';
                        const confirmedCollection = /^(?:嗯[，,\s]*)?加(?:吧)?[。！!~～\s]*$/.test(text.trim()) &&
                            /(?:加|放|收|收藏).{0,9}歌单.{0,6}[？?]/.test(lastRoomReply) && recentInRoom(recent) && /这首|这歌/.test(recent.text);
                        const custom = canRequestExit && !timerRequest && !roomExitConfirmed && !exitHint
                            ? Data.roomTriggerAction(s.snapshot.roomTriggers, text) : '';
                        const collectionRequest = custom === 'collect' ? { like: false } :
                            !custom && canRequestExit ? requestedSongCollection(text, s.snapshot.roleName) ||
                                (confirmedCollection ? { like: false } : null) : null;
                        if (collectionRequest) {
                            collectionRequest.songId = s.currentPlayback ? s.listening.song?.id ?? null :
                                await this.readRoomSong?.(event.replyTarget).catch(() => null) ?? null;
                            collectionRequest.cycle = s.listening.cycle;
                        }
                        const playlistRequest = !custom && canRequestExit && !collectionRequest && !timerRequest && !roomExitConfirmed
                            ? requestedPlaylistInfo(text, s.snapshot.roleName) : null;
                        let musicRequest = null;
                        if (!playlistRequest && this.musicRequestsEnabled && canRequestExit && !timerRequest && !collectionRequest && !roomExitConfirmed) {
                            const sameRoom = recentInRoom(recent);
                            if (custom === 'choose' || custom === 'playlist') {
                                musicRequest = { when: 'now', source: custom === 'choose' ? 'search_choice' : 'random' };
                            } else if (custom === 'switch') {
                                musicRequest = { when: 'now', source: 'offered', proposal: lastRoomReply.slice(0, 1500) };
                            } else {
                                musicRequest = requestedMusic(text, s.snapshot.roleName, sameRoom ? recent.text : '', lastRoomReply);
                            }
                            const offer = s.musicClarification;
                            if (!musicRequest && offer?.roomId === event.replyTarget.roomId &&
                                offer.chatRoomId === event.replyTarget.chatRoomId && offer.senderId === event.senderId &&
                                this.now() < offer.until) {
                                const answer = text.normalize('NFKC').trim().replace(/[。！!~～\s]+$/, '').replace(/(?:的(?:那首|版本)?|那首|版本)$/, '');
                                const artist = offer.artists.find(name => musicKey(name) === musicKey(answer));
                                if (artist) musicRequest = { source: 'title', title: offer.title, artist, when: offer.when };
                            }
                            if (musicRequest || offer && this.now() >= offer.until) delete s.musicClarification;
                        }
                        s.pending.push({ id: event.id, text, roomId: event.replyTarget.roomId, chatRoomId: event.replyTarget.chatRoomId,
                            kind: 'chat', canRequestExit, exitHint, roomExitConfirmed, timerRequest, canOfferSleepTimer, senderId: event.senderId, collectionRequest, musicRequest, playlistRequest });
                        const sentAt = Number.isSafeInteger(event.messageSentAt) && event.messageSentAt >= s.listening.startedAt &&
                            event.messageSentAt <= this.now() ? event.messageSentAt : this.now();
                        s.seen.push(event.id); this.addRow('user', text, event.id, 'chat', canRequestExit, sentAt); await this.persist();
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
    async recoverInterruptedSong(s) {
        const operation = s.operation;
        const revision = s.revision;
        // An unsolicited song comment has no chat reservation. Never replay a possibly delivered bubble.
        if (s.error !== 'operation_result_unknown' || operation?.stage !== 'sending' ||
            s.listening.phase !== 'listening' || s.sleepTimer || s.pending.length ||
            operation.id !== 'song:' + s.id + ':' + operation.cycle ||
            operation.roomId !== s.listening.roomId ||
            revision !== (operation.songRevision ?? 1)) return;
        await this.exclusive(async () => {
            const realtime = await this.upstream.realtimeRoom?.().catch(() => null);
            if (!realtime?.connected || !realtime.roomId || !realtime.chatRoomId) return;
            const changedRoom = realtime.roomId !== operation.roomId;
            if (changedRoom) {
                if (this.now() < this.nextReplacementRoomCheck) return;
                this.nextReplacementRoomCheck = this.now() + 15000;
                const verified = await this.ownsActiveRoom?.(realtime).catch(() => false);
                if (!verified) return;
                const confirmed = await this.upstream.realtimeRoom().catch(() => null);
                if (!confirmed?.connected || confirmed.roomId !== realtime.roomId || confirmed.chatRoomId !== realtime.chatRoomId) return;
            }
            if (this.session !== s || s.closed || s.operation !== operation || s.revision !== revision || s.sleepTimer) return;
            if (changedRoom) {
                s.listening = Data.updateListening(s.listening, { inRoom: true, roomId: realtime.roomId }, this.now());
                s.songAttempts = 0;
                s.songMessages = 0;
                s.currentPlayback = null;
                delete s.lyrics;
                delete s.exitConfirmation;
                delete s.musicClarification;
                this.foreground = null;
                this.foregroundEpoch++;
                this.collectedSongs.clear();
                if (this.greetOnJoin) {
                    s.greetingPending = true;
                    s.greetingId = 'greeting:' + s.id + ':' + s.listening.cycle;
                }
            } else if (s.listening.cycle === operation.cycle) s.listening.songResponded = true;
            s.operation = null;
            s.error = '';
            s.paused = false;
            await this.persist();
        });
    }
    async respond() {
        const s = this.session;
        if (this.generating || !s || s.closed || s.paused) return;
        const pending = s.pending[0];
        if (pending?.kind === 'stop') {
            pending.kind = 'chat';
            pending.exitHint = true;
        }
        const greeting = s.greetingPending === true && s.listening.phase === 'listening' && !pending?.exitHint && !pending?.roomExitConfirmed && !pending?.timerRequest && !pending?.collectionRequest && !pending?.musicRequest && !pending?.playlistRequest;
        const songAttempts = s.songAttempts || 0;
        // Older sessions sent at most one bubble for each song attempt.
        const songMessages = s.songMessages ?? songAttempts;
        const song = !greeting && !pending && songAttempts < SONG_COMMENT_LIMIT && songMessages < SONG_COMMENT_LIMIT &&
            this.songCommentsAllowed() === true && Data.songReady(s.listening, this.now());
        const foregroundEpoch = this.foregroundEpoch;
        if (!greeting && !pending && !song) return;
        const cycle = s.listening.cycle, roomId = s.listening.roomId;
        const canSendSong = () => this.session === s && !s.closed && !s.paused && s.listening.phase === 'listening' &&
            s.listening.roomId === roomId && s.listening.cycle === cycle && !s.pending.length &&
            this.songCommentsAllowed() === true && foregroundEpoch === this.foregroundEpoch;
        const trackId = s.listening.song?.id, collectedSongs = this.collectedSongs;
        const mayCollect = song && this.collectSong && /^\d{1,20}$/.test(trackId || '') &&
            !this.collectionInFlight && !collectedSongs.has(trackId);
        const trigger = greeting ? { id: s.greetingId || 'greeting:' + s.id, kind: 'greeting', roomId } :
            pending || { id: 'song:' + s.id + ':' + cycle, kind: 'song', roomId, ...(mayCollect ? { mayCollectSong: true } : {}) };
        if (s.listening.phase !== 'listening' || trigger.roomId !== roomId) { s.paused = true; s.error = 'event_room_changed'; await this.persist(); return; }
        const saved = s.operation;
        const useGenerated = saved?.stage === 'generated' && saved.waitingForRoom === true &&
            saved.id === trigger.id && saved.roomId === roomId && typeof saved.text === 'string' &&
            (trigger.kind === 'chat' && !!trigger.chatRoomId || greeting && !!saved.chatRoomId);
        if (saved && !useGenerated) return;
        this.generating = true;
        try {
            if (greeting) {
                const room = await this.upstream.realtimeRoom?.().catch(() => null);
                if (this.session !== s || s.closed || s.paused || !room?.connected || room.roomId !== roomId || !room.chatRoomId) return;
                if (useGenerated && saved.chatRoomId !== room.chatRoomId) throw new ListenError('room_changed_before_delivery', 409);
                trigger.chatRoomId = room.chatRoomId;
            }
            let text, collect = false, collectionReceipt = null, timerReceipt = null, musicReceipt = null, playlistReceipt = null;
            if (!useGenerated && (trigger.collectionRequest || trigger.timerRequest || trigger.musicRequest)) {
                s.operation = { id: trigger.id, stage: 'applying_action', cycle, roomId };
                await this.persist();
                if (trigger.musicRequest) {
                    musicReceipt = await this.applyMusicRequest(s, trigger);
                    if (this.session === s && !s.closed && !s.paused) {
                        s.lastMusicReceipt = { status: musicReceipt.status, at: this.now() };
                        if (musicReceipt.status === 'ambiguous_song') {
                            s.musicClarification = { title: musicReceipt.title, artists: musicReceipt.artists,
                                roomId, chatRoomId: trigger.chatRoomId, senderId: trigger.senderId,
                                when: trigger.musicRequest.when, until: this.now() + 120000 };
                        }
                    }
                } else await this.exclusive(async () => {
                    const chatRoomId = await this.refresh({ allowStaleChat: true });
                    if (this.session !== s || s.closed || s.paused) return;
                    if (s.listening.roomId !== roomId || chatRoomId && chatRoomId !== trigger.chatRoomId) {
                        throw new ListenError('room_changed_before_delivery', 409);
                    }
                    if (trigger.timerRequest) {
                        timerReceipt = this.applySleepTimer(s, trigger);
                        await this.persist();
                    } else {
                        collectionReceipt = await this.applySongCollection(s, trigger);
                        s.lastCollectionReceipt = { status: collectionReceipt.status, at: this.now() };
                    }
                });
                if (this.session !== s || s.closed || s.paused) return;
            }
            if (!useGenerated && trigger.playlistRequest) {
                playlistReceipt = await this.querySharedPlaylist(s, trigger);
                if (this.session !== s || s.closed || s.paused) return;
            }
            if (useGenerated) text = saved.text;
            else {
                // Persist before the paid request. A crash will require review, never another automatic charge.
                s.operation = { id: trigger.id, stage: 'model', cycle, roomId, ...(greeting ? { chatRoomId: trigger.chatRoomId } : {}) }; s.modelCalls++;
                if (song) s.songAttempts = songAttempts + 1;
                await this.persist();
                if (song && (this.songCommentsAllowed() !== true || foregroundEpoch !== this.foregroundEpoch)) {
                    s.operation = null; s.modelCalls--; s.songAttempts--;
                    await this.persist();
                    return;
                }
                const lyricSong = String(s.lyrics || '').match(/(?:^|\n)songId=(\d+)(?:\n|$)/);
                const lyrics = s.currentPlayback && lyricSong && lyricSong[1] === s.listening.song?.id ? s.lyrics : '';
                const work = { snapshot: copy(s.snapshot), history: this.history(), trigger: copy(trigger),
                    playback: copy(s.currentPlayback), lyrics, now: this.now(), collectionReceipt, timerReceipt, musicReceipt, playlistReceipt };
                const fields = !playlistReceipt && !musicReceipt && !collectionReceipt && !timerReceipt && trigger.kind === 'chat' && s.snapshot.timeAware !== false
                    ? Data.clockQuestion(trigger.text) : [];
                text = await this.model(work);
                if (this.session !== s || s.closed || s.paused) return;
                if (fields.length) {
                    const clock = Data.roomClock(s.snapshot, this.now());
                    if (!clock) {
                        if (/\d|[一二两三四五六七八九十零〇]+(?:点|时|月|日|号)|星期[日天一二三四五六]|\{\{现实/.test(text || '')) {
                            throw new ListenError('role_clock_unverified');
                        }
                    } else {
                        let calibrated = Data.resolveClockReply(text, fields, clock);
                        if (!calibrated) {
                            s.modelCalls++; await this.persist();
                            const repaired = await this.model({ ...work, snapshot: copy(s.snapshot), now: this.now(), repairClockReply: true });
                            if (this.session !== s || s.closed || s.paused) return;
                            const latest = Data.roomClock(s.snapshot, this.now());
                            calibrated = latest ? Data.resolveClockReply(repaired, fields, latest) : '';
                        }
                        if (!calibrated) throw new ListenError('role_clock_unverified');
                        text = calibrated;
                    }
                }
                if (typeof text !== 'string' || !text.trim()) throw new ListenError('model_empty');
                if (song) {
                    const choice = /(?:^|\r?\n)\[收藏这首\]\s*$/.exec(text);
                    collect = mayCollect && !!choice;
                    text = text.replace(/\[收藏这首\]/g, '').trim();
                    if (!text) {
                        s.operation = null; await this.persist();
                        return;
                    }
                }
                const exit = roomModelRequestedExit(text);
                if ((collectionReceipt || timerReceipt || musicReceipt || playlistReceipt) && (exit || /^\s*(?:```|\{|\[收藏这首\])/.test(text))) {
                    throw new ListenError('unexpected_tool_in_action_receipt');
                }
                if (exit && (trigger.kind !== 'chat' || trigger.canRequestExit !== true || s.pending[0] !== trigger)) {
                    throw new ListenError('room_exit_not_authorized', 409);
                }
                if (exit?.sleepQuestion) {
                    if (!trigger.canOfferSleepTimer) throw new ListenError('unauthorized_role_action_dialogue');
                    text = exit.sleepQuestion;
                    s.operation.offersSleepTimer = true;
                } else if (exit?.execute && trigger.roomExitConfirmed === true) {
                    await this.stop(s.snapshot.accountId, s.snapshot.roleId, s.id, trigger);
                    return;
                } else if ((exit || trigger.exitHint && !musicReceipt) && !trigger.roomExitConfirmed) {
                    if (!hasRoomExitText(trigger.text) || !exit?.question) throw new ListenError('unauthorized_role_action_dialogue');
                    text = exit.question;
                    s.operation.offersExitConfirmation = true;
                } else if (exit?.question) {
                    text = exit.question;
                    s.operation.offersExitConfirmation = true;
                }
                text = groundedRoomDialogue(text, Data.roomClock(s.snapshot, this.now()), playlistReceipt, collectionReceipt, musicReceipt);
                if (!text.trim()) {
                    if (song) {
                        s.operation = null; await this.persist(); return;
                    }
                    throw new ListenError('role_clock_unverified');
                }
                if (greeting) text = Array.from(text.trim().replace(/\s*\r?\n\s*/g, ' ')).slice(0, 250).join('');
                if (song) text = Array.from(text.trim()).slice(0, 250).join('');
                s.operation.text = text; s.operation.stage = 'generated'; await this.persist();
            }
            await this.exclusive(async () => {
            let chatRoomId = await this.refresh({ allowStaleChat: trigger.kind === 'chat' || greeting });
            if ((useGenerated || greeting) && !chatRoomId && !s.closed) {
                const room = await this.upstream.realtimeRoom?.();
                if (!room?.connected) throw new ListenError('upstream_state_stale', 503);
                if (room.roomId !== roomId || room.chatRoomId !== trigger.chatRoomId) throw new ListenError('room_changed_before_delivery', 409);
                chatRoomId = room.chatRoomId;
            }
            if (this.session !== s || s.closed || s.paused || s.listening.phase !== 'listening' ||
                s.listening.roomId !== roomId || chatRoomId && chatRoomId !== trigger.chatRoomId) throw new ListenError('room_changed_before_delivery', 409);
            if (song && !canSendSong()) {
                s.operation = null; await this.persist(); return;
            }
            s.operation.stage = 'sending';
            if (song) s.operation.songRevision = s.revision;
            await this.persist();
            const result = trigger.kind === 'chat' ? await this.upstream.reply(trigger.id, text) :
                await this.upstream.say(text, song ? {
                    maxBubbles: Math.min(3, SONG_COMMENT_LIMIT - songMessages),
                    beforeBubble: async index => {
                        if (!canSendSong()) return false;
                        if (index) await this.refresh();
                        if (!canSendSong()) return false;
                        // Reserve the bubble before sending. An uncertain send still uses its slot.
                        s.songMessages = (s.songMessages ?? songMessages) + 1;
                        await this.persist();
                        return canSendSong();
                    }
                } : { single: true });
            if (!result || result.completed !== true) throw new ListenError('delivery_result_unknown', 409);
            if (this.session !== s || s.closed) return;
            const delivered = song ? (result.sentBubbles ?? [text]) : [text];
            for (const [index, bubble] of delivered.entries()) {
                this.addRow('assistant', bubble, song && index ? trigger.id + ':' + index : trigger.id, trigger.kind);
            }
            if (s.operation.offersExitConfirmation || s.operation.offersSleepTimer) {
                const offeredAt = this.now();
                s.exitConfirmation = { senderId: trigger.senderId, chatRoomId: trigger.chatRoomId,
                    offeredAt, until: offeredAt + exitConfirmationMs, kind: s.operation.offersSleepTimer ? 'sleep' : 'exit' };
            }
            if (greeting) s.greetingPending = false;
            else if (pending) s.pending.shift();
            if (song && delivered.length && cycle === s.listening.cycle) s.listening.songResponded = true;
            s.operation = null; s.error = ''; await this.persist();
            if (collect && delivered.length && canSendSong()) {
                // Keep playlist transport failures separate from room chat and the paid model turn.
                const work = Promise.resolve().then(() => this.collectSong(trackId, canSendSong));
                this.collectionInFlight = work;
                void work.then(result => { if (result?.liked) collectedSongs.add(trackId); }, () => {})
                    .finally(() => { if (this.collectionInFlight === work) this.collectionInFlight = null; });
            }
            });
        } catch (error) {
            if (this.session === s && !s.closed) {
                const awaitingRoom = (trigger.kind === 'chat' || greeting) && !!trigger.chatRoomId && s.operation?.stage === 'generated' &&
                    ['upstream_state_stale', 'upstream_request_failed', 'upstream_warming'].includes(error?.code);
                const code = error instanceof ListenError ? error.code :
                    s.operation?.stage === 'sending' ? 'delivery_result_unknown' : 'model_request_failed';
                if (s.operation?.stage === 'model' && (trigger.collectionRequest || trigger.timerRequest || trigger.musicRequest || trigger.playlistRequest ||
                    code === 'unauthorized_role_action_dialogue' || code === 'role_clock_unverified')) {
                    // Keep action results without sending a substitute line for the role.
                    const released = await this.exclusive(async () => {
                        if (this.session !== s || s.closed || s.pending[0] !== trigger) return false;
                        await this.upstream.dismiss(trigger.id);
                        s.pending.shift(); s.operation = null; s.error = code;
                        await this.persist();
                        return true;
                    }).catch(() => false);
                    if (released) return;
                }
                if (awaitingRoom) s.operation.waitingForRoom = true;
                else if (song && s.operation?.stage === 'sending' && !s.paused) {
                    if (cycle === s.listening.cycle) s.listening.songResponded = true;
                    s.operation = null;
                } else if (greeting) {
                    // An opening failure must not block later text or trigger a second paid greeting.
                    s.greetingPending = false;
                    s.operation = null;
                } else s.paused = true;
                s.error = code;
                await this.persist();
            }
        } finally { this.generating = false; }
    }
    async applyMusicRequest(s, trigger) {
        const { source, when } = trigger.musicRequest;
        const currentSongId = s.listening.song?.id;
        const stillActive = () => this.session === s && !s.closed && !s.paused && s.pending[0] === trigger &&
            String(this.inviterId() || '') === trigger.senderId && s.listening.phase === 'listening' && s.listening.roomId === trigger.roomId &&
            !(s.sleepTimer && !s.sleepTimer.failed && s.sleepTimer.deadline <= this.now());
        if (!stillActive()) return { status: 'room_unconfirmed' };
        if (source === 'offered' && !trigger.musicRequest.proposal) return { status: 'choice_unconfirmed' };
        const plan = async candidates => {
            s.modelCalls++;
            await this.persist();
            if (!stillActive()) return null;
            const raw = await this.model({ snapshot: copy(s.snapshot), history: this.history(), trigger: copy(trigger),
                playback: copy(s.currentPlayback), lyrics: '', now: this.now(), musicPlan: { source, candidates, proposal: trigger.musicRequest.proposal } }).catch(() => null);
            try { return JSON.parse(raw); }
            catch (_) { return null; }
        };
        let choice;
        try {
            if (source === 'random' || source === 'playlist_choice') {
                if (!this.sharedSongChoices) return { status: 'playlist_unavailable' };
                const rows = await this.sharedSongChoices(currentSongId, source === 'random' ? 5 : 12);
                if (!rows) return { status: 'playlist_unavailable' };
                const candidates = cleanMusicChoices(rows);
                if (!candidates.length) return { status: 'playlist_empty' };
                const planned = source === 'playlist_choice' ? await plan(candidates) : null;
                choice = source === 'random' ? candidates[0] : candidates.find(song => song.id === planned?.songId);
            } else {
                const query = source === 'title' ? trigger.musicRequest : await plan();
                if (!stillActive()) return { status: 'room_unconfirmed' };
                if (typeof query?.title !== 'string' || !musicKey(query.title) || query.title.length > 80 ||
                    typeof query.artist !== 'string' || query.artist.length > 39) return { status: 'choice_unconfirmed' };
                if (source === 'offered') {
                    const proposal = musicKey(trigger.musicRequest.proposal);
                    if (!musicKey(query.artist) || !proposal.includes(musicKey(query.title)) ||
                        !proposal.includes(musicKey(query.artist))) return { status: 'choice_unconfirmed' };
                }
                const rows = cleanMusicChoices(await this.upstream.searchSongs([query.title, query.artist].filter(Boolean).join(' ')));
                const matches = rows.filter(song => musicKey(song.name) === musicKey(query.title) &&
                    (!query.artist || song.artist.split(/\s*[/、,，]+\s*/).some(name => musicKey(name) === musicKey(query.artist))));
                if (!matches.length) return { status: 'song_not_found', title: query.title, artist: query.artist };
                const artists = [...new Set(matches.map(song => song.artist))];
                if (!query.artist && new Set(artists.map(musicKey)).size > 1) {
                    return { status: 'ambiguous_song', title: query.title, artists: artists.slice(0, 4) };
                }
                choice = matches[0];
            }
        } catch (error) {
            if (!['upstream_request_failed', 'netease_login_request_failed'].includes(error?.code)) throw error;
            return { status: 'lookup_unconfirmed' };
        }
        if (!choice) return { status: 'choice_unconfirmed' };
        const song = { title: choice.name, artist: choice.artist,
            ...(choice.playlistPosition ? { playlistPosition: choice.playlistPosition } : {}) };
        return this.exclusive(async () => {
            // The room can keep playing with an old snapshot. The bridge also verifies the
            // expected current song and room immediately before every queue or playback write.
            try { await this.refresh({ allowStaleChat: true }); }
            catch (error) {
                if (!['upstream_state_stale', 'upstream_request_failed', 'upstream_warming'].includes(error?.code)) throw error;
                return { status: 'room_unconfirmed', song };
            }
            const realtime = await this.upstream.realtimeRoom().catch(() => null);
            if (!currentSongId || !stillActive() || realtime?.connected !== true || realtime.roomId !== trigger.roomId ||
                realtime.chatRoomId !== trigger.chatRoomId || s.listening.song?.id !== currentSongId) {
                return { status: 'room_unconfirmed', song };
            }
            if (choice.id === currentSongId) return { status: 'current_song', song };
            const queued = await this.upstream.enqueueNext(choice.id, trigger.roomId, currentSongId).catch(() => false);
            if (!queued) return { status: 'queue_unconfirmed', song };
            if (when === 'next') return { status: 'queued', song };
            const afterQueue = await this.upstream.realtimeRoom().catch(() => null);
            const playing = stillActive() && afterQueue?.connected === true && afterQueue.roomId === trigger.roomId &&
                afterQueue.chatRoomId === trigger.chatRoomId &&
                await this.upstream.playSong(choice.id, trigger.roomId, currentSongId).catch(() => false);
            return { status: playing ? 'playing' : 'queued_play_unconfirmed', song };
        });
    }
    async querySharedPlaylist(s, trigger) {
        if (!this.readSharedPlaylist) return { status: 'playlist_not_configured' };
        const query = trigger.playlistRequest;
        const inScope = () => this.session === s && !s.closed && !s.paused && s.pending[0] === trigger &&
            s.listening.roomId === trigger.roomId && String(this.inviterId() || '') === trigger.senderId;
        if (!inScope()) return { status: 'playlist_unconfirmed' };
        if (query.kind !== 'current') return await this.readSharedPlaylist(query).catch(() => null) ||
            { status: 'playlist_unconfirmed' };
        const songId = s.currentPlayback ? s.listening.song?.id : await this.readRoomSong?.(trigger).catch(() => null);
        if (!/^\d{1,20}$/.test(songId || '') || !inScope()) return { status: 'song_unconfirmed' };
        return await this.readSharedPlaylist({ ...query, songId }).catch(() => null) || { status: 'playlist_unconfirmed' };
    }
    async applySongCollection(s, trigger) {
        const { songId, cycle, like } = trigger.collectionRequest;
        if (!this.collectSong) return { status: 'playlist_not_configured' };
        const inScope = () => this.session === s && !s.closed && !s.paused && s.pending[0] === trigger &&
            s.listening.roomId === trigger.roomId;
        if (!/^\d{1,20}$/.test(songId || '') || !inScope()) return { status: 'song_unconfirmed' };
        const liveSongId = s.currentPlayback ? s.listening.song?.id :
            await this.readRoomSong?.(trigger).catch(() => null);
        const confirmedCycle = s.listening.cycle;
        const stillCurrent = () => inScope() && s.listening.cycle === confirmedCycle &&
            (!s.currentPlayback || s.listening.song?.id === songId);
        if (liveSongId !== songId || s.currentPlayback && cycle !== confirmedCycle || !stillCurrent()) return { status: 'song_unconfirmed' };
        if (this.collectionInFlight) return { status: 'another_collection_pending' };
        const result = await Promise.resolve().then(() => this.collectSong(songId, stillCurrent, like)).catch(() => null);
        if (!result) return { status: 'playlist_write_unconfirmed' };
        if (result.liked) this.collectedSongs.add(songId);
        return { status: result.alreadyInPlaylist ? 'already_saved' : 'saved', liked: like ? result.liked : null,
            ...(Number.isSafeInteger(result.position) && result.position > 0 ? { position: result.position, totalTracks: result.totalTracks } : {}) };
    }
    async setManualSleepTimer(accountId, roleId, sessionId, roomId, action, minutes) {
        const s = this.assert(accountId, roleId, sessionId);
        if (action !== 'cancel' && (action !== 'set' || !Number.isSafeInteger(minutes) || minutes < 1 || minutes > 43200)) {
            throw new ListenError('invalid_sleep_timer');
        }
        return this.exclusive(async () => {
            if (this.session !== s || s.closed || s.paused || s.listening.phase !== 'listening' || s.listening.roomId !== roomId) {
                throw new ListenError('sleep_timer_room_changed', 409);
            }
            await this.refresh({ allowStaleChat: true });
            if (this.session !== s || s.closed || s.paused || s.listening.phase !== 'listening' || s.listening.roomId !== roomId) {
                throw new ListenError('sleep_timer_room_changed', 409);
            }
            const previous = s.sleepTimer;
            this.applySleepTimer(s, { id: randomUUID(), roomId, timerRequest: { action, minutes } });
            try { await this.persist(); }
            catch (error) { s.sleepTimer = previous; throw error; }
            return this.status(accountId, roleId, sessionId, s.sequence);
        });
    }
    applySleepTimer(s, trigger) {
        const { action, minutes } = trigger.timerRequest;
        if (action === 'invalid') return { status: 'duration_invalid' };
        if (action === 'status') {
            if (!s.sleepTimer) return { status: 'not_set' };
            if (s.sleepTimer.failed) return { status: 'exit_unconfirmed' };
            return { status: 'scheduled', remainingMinutes: Math.max(1, Math.ceil((s.sleepTimer.deadline - this.now()) / 60000)) };
        }
        if (action === 'cancel') {
            delete s.sleepTimer;
            return { status: 'canceled' };
        }
        s.sleepTimer = { deadline: this.now() + minutes * 60000, roomId: trigger.roomId, eventId: trigger.id, attempts: 0 };
        return { status: 'scheduled', remainingMinutes: minutes };
    }
    async runSleepTimer() {
        const s = this.session, timer = s?.sleepTimer;
        if (!timer || s.closed || timer.failed || (timer.retryAt ?? timer.deadline) > this.now()) return;
        await this.exclusive(async () => {
            if (this.session !== s || s.closed || s.sleepTimer !== timer || timer.failed ||
                (timer.retryAt ?? timer.deadline) > this.now()) return;
            s.paused = true;
            await this.persist();
            let result;
            try {
                result = await this.upstream.leave(timer.roomId);
                if (!result?.ok || !result.alreadyOut && (!result.roomId ||
                    result.roomId === timer.roomId && !result.ended)) throw new ListenError('leave_result_unknown');
            } catch {
                timer.attempts++;
                if (timer.attempts >= 6) {
                    timer.failed = true;
                    s.paused = false;
                    s.error = 'sleep_timer_exit_unconfirmed';
                    this.addRow('assistant', '睡前定时已到，暂时没能确认网易云离房。', 'sleep-timer:' + timer.eventId, 'notice');
                } else timer.retryAt = this.now() + sleepTimerRetryMs;
                await this.persist();
                return;
            }
            if (!result.alreadyOut && result.roomId !== timer.roomId) {
                delete s.sleepTimer;
                s.paused = false;
                this.addRow('assistant', '睡前定时没有退出，网易云已换到其他房间。', 'sleep-timer:' + timer.eventId, 'notice');
            } else {
                this.finishRoom(s);
                this.addRow('assistant', '睡前定时已到，已结束这场网易云一起听。', 'sleep-timer:' + timer.eventId, 'notice');
            }
            await this.persist();
        });
    }
    finishRoom(s, confirmed = true) {
        if (confirmed) this.finishDiaryRoom(s);
        s.closed = true; s.error = ''; s.operation = null; s.pending = [];
        delete s.exitConfirmation;
        delete s.musicClarification;
        delete s.sleepTimer;
        s.listening = Data.updateListening(s.listening, { inRoom: false }, this.now());
        if (s.listening.phase === 'waiting') { s.listening.phase = 'ended'; s.listening.endedAt = this.now(); }
        delete s.snapshot.modelPlan;
    }
    async stop(accountId, roleId, sessionId, roomRequest = null) {
        const s = this.assert(accountId, roleId, sessionId);
        if (s.closed) return this.status(accountId, roleId, sessionId);
        if (s.error === 'leave_result_unknown') throw new ListenError('leave_result_unknown', 409);
        // Cancel new responses before the remote request; a late paid response cannot be delivered.
        s.paused = true; s.revision++; await this.persist();
        await this.exclusive(async () => {
            if (this.session !== s || s.closed) return;
            if (roomRequest) {
                const room = await this.upstream.realtimeRoom?.();
                if (!room?.connected || room.roomId !== roomRequest.roomId || room.chatRoomId !== roomRequest.chatRoomId) {
                    throw new ListenError('room_changed_before_delivery', 409);
                }
                await this.upstream.dismiss(roomRequest.id);
            }
            const result = await this.upstream.leave();
            if (!result || result.ok !== true) { s.error = 'leave_result_unknown'; await this.persist(); throw new ListenError('leave_result_unknown', 409); }
            const confirmed = result.alreadyOut === true || result.ended === true &&
                (!result.roomId || result.roomId === s.listening.roomId);
            this.finishRoom(s, confirmed);
            if (roomRequest) this.addRow('assistant', '已退出网易云一起听。', roomRequest.id, 'notice');
            await this.persist();
        });
        return this.status(accountId, roleId, sessionId);
    }
}
