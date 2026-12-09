import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read, PRIV_DIR, fnSource } from './_helpers.mjs';
import { ListenError, ListenSession } from '../services/phone-netease/core.mjs';
import { createHandler } from '../services/phone-netease/server.mjs';
import { encryptedStore } from '../services/phone-netease/store.mjs';
import { createHash, randomBytes, webcrypto } from 'node:crypto';
import { modelMessages, prepareModelPlan, responseText } from '../services/phone-netease/model.mjs';
import { createNeteaseAccount } from '../services/phone-netease/account.mjs';
import { NcmUpstream, splitBubbles } from '../services/phone-netease/upstream.mjs';

const scope = vm.createContext({ module: { exports: {} }, Date });
vm.runInContext(read(PRIV_DIR + 'private-netease-data.js'), scope);
const data = scope.module.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const playing = (id = '10', extra = {}) => ({ inRoom: true, roomId: 'room-a',
    song: { id, name: '测试曲' + id, artist: '测试歌手' }, playStatus: 'PLAY', progressMs: 0, ...extra });

test('换歌满十秒才就绪，快速切换与重复心跳不会提前触发', () => {
    let state = data.updateListening(null, playing(), 1000);
    assert.equal(data.songReady(state, 10999), false);
    state = data.updateListening(state, playing(), 5000);
    assert.equal(data.songReady(state, 10999), false);
    state = data.updateListening(state, playing('20'), 8000);
    assert.equal(data.songReady(state, 17999), false);
    assert.equal(data.songReady(state, 18000), true);
    state.songResponded = true;
    assert.equal(data.songReady(data.updateListening(state, playing('20'), 21000), 50000), false);
    state = data.updateListening(state, playing('10'), 51000);
    assert.equal(data.songReady(state, 61000), true, '以后重新播放同一首是新的一次切歌');
});

test('暂停不计播放时长，恢复不产生另一条换歌回应', () => {
    let state = data.updateListening(null, playing(), 1000);
    state = data.updateListening(state, playing('10', { playStatus: 'PAUSE' }), 5000);
    assert.equal(state.playedMs, 4000);
    assert.equal(data.songReady(state, 300000), false);
    state = data.updateListening(state, playing(), 300000);
    assert.equal(data.songReady(state, 305999), false);
    assert.equal(data.songReady(state, 306000), true);
});

test('离房立即取消旧歌，开始结束有真实时间且状态过期不冒充在线', () => {
    let state = data.updateListening(null, playing(), 1000);
    assert.match(data.listeningPrompt(state, 2000), /正在网易云陪 North/);
    assert.match(data.listeningPrompt(state, 62000), /不能断言/);
    state = data.updateListening(state, { inRoom: false }, 9000);
    assert.equal(data.songReady(state, 999999), false);
    assert.equal(state.endedAt, 9000);
    assert.match(data.listeningPrompt(state), /已经结束/);
    assert.equal(data.updateListening(state, { inRoom: false }, 50000).endedAt, 9000);
    assert.throws(() => data.updateListening(state, { inRoom: true }, 60000), /标识缺失/);
});

test('上下文取轮与小手机原函数一致，保留无时间旧记录及完整长正文', () => {
    const host = vm.createContext({});
    vm.runInContext(fnSource(read('app.js'), 'lastRounds') + ';this.select=lastRounds;', host);
    const rows = [{ id: 'old-user', role: 'user', text: '旧记录' }, { id: 'old-ai', role: 'assistant', text: '旧回答' },
        { id: 'sys', type: 'sys', role: 'assistant', text: '系统状态', time: 1 },
        { id: 'u1', role: 'user', text: '前一句', time: 1000 }, { id: 'u2', role: 'user', text: '后一句', time: 1100 },
        { id: 'a1', role: 'assistant', text: '甲'.repeat(16000), time: 1200 },
        { id: 'call1', _call: true, _cs: 'a', role: 'user', text: '电话', time: 1300 },
        { id: 'call2', _call: true, _cs: 'a', role: 'assistant', text: '电话回答', time: 1400 },
        { id: 'u3', role: 'user', text: '现在', time: 2000 }, { id: 'a2', role: 'assistant', text: '答复', time: 2100 }];
    for (const count of [1, 2, 3, 20, 100]) assert.deepEqual(plain(data.recentRounds(rows, count)), plain(host.select(rows, count)));
    const history = data.history(rows, 20);
    assert.equal(history[0].id, 'old-user');
    assert.equal(history[0].time, null);
    assert.equal(history.find(row => row.id === 'a1').text.length, 16000);
    assert.equal(history.some(row => row.id === 'sys'), false);
});

test('网易云原话只写入绑定会话一次，错误回执整批不写', () => {
    const rows = [{ id: 'u', role: 'user', text: '小手机原话' }];
    const incoming = [{ id: 'event1', sessionId: 's1', sequence: 1, role: 'user', text: '网易云原话', time: 1000 },
        { id: 'event2', sessionId: 's1', sequence: 2, role: 'assistant', text: '同一个角色回答', time: 2000 }];
    assert.equal(data.importMessages(rows, incoming, 's1'), 2);
    assert.equal(data.importMessages(rows, incoming, 's1'), 0);
    assert.equal(rows.length, 3);
    assert.throws(() => data.importMessages(rows, [...incoming, { ...incoming[1], id: 'other', sessionId: 's2', sequence: 3 }], 's1'), /回执不完整/);
    assert.equal(rows.length, 3);
    assert.equal(rows[1]._netease.sessionId, 's1');
});

const flush = () => new Promise(resolve => setImmediate(resolve));
const snapshot = () => ({ accountId: 'owner:main', roleId: 'role-a', roleName: '原角色', persona: '原来的身份与说话方式',
    historyRounds: 2, history: [{ id: 'u0', role: 'user', text: '我们原来聊的事', time: null }, { id: 'a0', role: 'assistant', text: '我记得', time: null }],
    modelPlan: { kind: 'openai', url: 'https://model.example/v1/chat/completions', headers: { Authorization: 'Bearer isolated-test-key' }, body: { model: 'test', max_tokens: 4096 } } });
function harness(extra = {}) {
    let now = 1000, playback = playing(), next = null, saved = null;
    const calls = [], delivered = [], dismissed = [];
    const upstream = {
        now: async () => plain(playback), sync: async () => next || { hasEvent: false }, ack: async () => {},
        dismiss: async id => { dismissed.push(id); next = null; },
        reply: async (id, text) => { delivered.push({ id, text }); next = null; return { completed: true }; },
        say: async text => { delivered.push({ text }); return { completed: true }; }, leave: async () => ({ ok: true })
    };
    const options = { upstream, songCommentsAllowed: () => true, model: async work => { calls.push(work); return '同一个角色的回应'; }, now: () => now,
        save: value => { saved = value; }, ...extra };
    const session = new ListenSession(options);
    return { session, calls, delivered, dismissed, upstream, options, saved: () => saved, now: () => now,
        time: value => { now = value; }, playback: value => { playback = value; },
        event: value => { next = value ? { hasEvent: true, event: value } : null; } };
}
const chat = (id = 'evt-a', text = '这首让我想起我们之前聊的事') => ({ id, source: 'netease.chatroom', visibleText: '【网易云聊天室】\n' + text, replyTarget: { roomId: 'room-a', chatRoomId: 'chat-a' } });

test('房间回复按短句独立发送，长文本不丢字且守住五条上限', () => {
    assert.deepEqual(splitBubbles('好呀。\n这首我也喜欢。你听这一句。'), ['好呀。','这首我也喜欢。','你听这一句。']);
    const text = '一'.repeat(2499) + '尾';
    const bubbles = splitBubbles(text);
    assert.equal(bubbles.length,5);
    assert(bubbles.every(bubble=>Array.from(bubble).length<=500));
    assert.equal(bubbles.join(''),text);
});

test('私人陪听期间普通触屏不自动唤起音频，明确通话操作仍可唤醒', () => {
    const source = read(PRIV_DIR + 'app.js');
    let protect = true, unlocked = 0, hardWoken = 0;
    const ctx = vm.createContext({window:{NorthNeteaseApp:{preserveExternalPlayback:()=>protect}},
        _audioWakeRequired:true,_ma:null,audioUnlock:()=>unlocked++,audioHardWake:()=>hardWoken++});
    vm.runInContext(fnSource(source,'neteasePreserveExternalPlayback')+fnSource(source,'audioKick')+';this.kick=audioKick;',ctx);
    ctx.kick({target:{closest:()=>null}});
    assert.equal(unlocked,0);
    ctx.kick({target:{closest:()=>true}});
    assert.equal(hardWoken,1);
    protect=false;
    ctx.kick({target:{closest:()=>null}});
    assert.equal(unlocked,1);
});

test('没有网易云前台信号时，继续接收文字，但切歌和回环不生成', async () => {
    const h=harness({ songCommentsAllowed: undefined });
    await h.session.start(snapshot()); await h.session.tick();
    for (const [at,id] of [[13000,'10'],[15000,'20'],[28000,'20'],[29000,'10'],[42000,'10']]) {
        h.time(at); h.playback(playing(id)); await h.session.tick(); await flush();
    }
    assert.equal(h.calls.length,0);
    h.event(chat());
    await h.session.tick(); await flush(); await flush();
    assert.equal(h.calls.length,1);
    assert.equal(h.calls[0].trigger.kind,'chat');
    assert.equal(h.delivered.length,1);
});

test('实时聊天室核对只返回连接及房间身份，不带缓存文字', async () => {
    const upstream = new NcmUpstream('http://127.0.0.1:8787/mcp');
    upstream.tool = async name => {
        assert.equal(name, 'netease_together_realtime_status');
        return { structuredContent: { connected: true, roomId: 'room-a', chatRoomId: 'chat-a', lastChatMessage: { text: '不应输出' } } };
    };
    assert.deepEqual(await upstream.realtimeRoom(), { connected: true, roomId:'room-a', chatRoomId:'chat-a' });
});

test('播放信息过期时，同一个实时聊天室仍可处理文字，但不触发歌曲点评', async () => {
    const h = harness();
    await h.session.start(snapshot());
    await h.session.tick();
    h.time(65000);
    h.upstream.now = async () => { throw new ListenError('upstream_state_stale', 503); };
    h.upstream.realtimeRoom = async () => ({ connected: true, roomId: 'room-a', chatRoomId: 'chat-a' });
    await h.session.tick();
    assert.equal(h.calls.length, 0);
    h.event(chat());
    await h.session.tick(); await flush(); await flush();
    assert.equal(h.calls.length, 1);
    assert.equal(h.calls[0].trigger.kind, 'chat');
    assert.equal(h.calls[0].lyrics, '');
    assert.equal(h.delivered.length, 1);
    assert.equal(h.session.session.listening.checkedAt, 1000);
});

test('发送前实时状态中断，已生成文字等待同一聊天室恢复并只投递一次', async () => {
    let blocked = false, calls = 0;
    const h = harness({model:async()=>{calls++;blocked=true;return '已经生成，不重做。';}});
    const now = h.upstream.now;
    h.upstream.now = async () => {
        if (blocked) throw new ListenError('upstream_state_stale', 503);
        return now();
    };
    h.upstream.realtimeRoom = async () => ({connected:!blocked,roomId:'room-a',chatRoomId:'chat-a'});
    await h.session.start(snapshot());h.event(chat());
    await h.session.tick();await flush();await flush();
    assert.equal(h.session.session.paused,false);
    assert.equal(h.session.session.operation.waitingForRoom,true);
    assert.equal(h.delivered.length,0);
    const restored = new ListenSession({...h.options,load:h.saved});
    assert.equal(restored.session.paused,false);
    await restored.tick();await flush();
    assert.equal(calls,1);
    blocked=false;
    await restored.tick();await flush();await flush();
    assert.equal(calls,1);
    assert.equal(h.delivered.length,1);
    assert.equal(restored.session.operation,null);
});

test('播放过期且实时聊天室无法核对时，不消费文字或调用模型', async () => {
    for (const status of [{ connected: false, roomId: 'room-a' }, { connected: true, roomId: 'other', chatRoomId: 'chat-a' }]) {
        const h = harness();
        await h.session.start(snapshot()); await h.session.tick();
        h.time(65000);
        h.upstream.now = async () => { throw new ListenError('upstream_state_stale', 503); };
        h.upstream.realtimeRoom = async () => status;
        h.event(chat());
        await h.session.tick(); await flush();
        assert.equal(h.calls.length, 0);
        assert.equal(h.session.session.rows.length, 0);
        assert.equal(h.session.session.error, 'upstream_state_stale');
    }
});

test('真实调度链路：十秒内零模型请求，歌词点评只发送一次', async () => {
    const h = harness(); await h.session.start(snapshot());
    h.event({ id: 'music-a', source: 'netease.music_changed', dataContext: 'NETEASE\nsongId=10\n原歌词资料' });
    await h.session.tick(); await flush();
    h.time(10999); await h.session.tick(); await flush();
    assert.equal(h.calls.length, 0);
    h.time(11000); await h.session.tick(); await flush(); await flush();
    assert.equal(h.calls.length, 1); assert.equal(h.delivered.length, 1);
    assert.match(h.calls[0].lyrics, /原歌词资料/);
    assert.equal(h.calls[0].snapshot.persona, '原来的身份与说话方式');
    h.time(60000); await h.session.tick(); await flush();
    assert.equal(h.calls.length, 1);
});

test('文字立即回复并携带原上下文，重复事件不重新调用或入库', async () => {
    const h = harness(), started = await h.session.start(snapshot());
    h.event(chat()); await h.session.tick(); await flush(); await flush();
    assert.equal(h.calls.length, 1); assert.equal(h.calls[0].trigger.kind, 'chat');
    assert.equal(h.calls[0].history[0].text, '我们原来聊的事');
    assert.equal(h.calls[0].history.at(-1).text, '这首让我想起我们之前聊的事');
    h.event(chat()); h.time(2000); await h.session.tick(); await flush();
    assert.equal(h.calls.length, 1);
    const result = h.session.status('owner:main', 'role-a', started.sessionId);
    assert.equal(result.rows.length, 2); assert.equal(result.modelCalls, 1);
    assert.equal(JSON.stringify(result).includes('isolated-test-key'), false);
});

test('模型等待时再切歌，旧点评不发出；退出后也不发送迟到回应', async () => {
    let release;
    const h = harness({ model: () => new Promise(resolve => { release = resolve; }) });
    const start = await h.session.start(snapshot()); await h.session.tick();
    h.time(11000); await h.session.tick(); await flush();
    assert.ok(release);
    h.playback(playing('20')); h.time(12000); await h.session.tick();
    release('旧歌曲点评'); await flush(); await flush();
    assert.equal(h.delivered.length, 0); assert.equal(h.session.session.paused, false);
    h.event(chat('evt-b')); await h.session.tick(); await flush();
    await h.session.stop('owner:main', 'role-a', start.sessionId);
    release('已经结束后的旧回答'); await flush();
    assert.equal(h.delivered.length, 0);
    assert.equal(h.session.session.snapshot.modelPlan, undefined);
});

test('文字到达时取消尚未送出的歌曲点评，优先承接文字', async () => {
    let finish;
    const h = harness({ model: () => new Promise(resolve => { finish = resolve; }) });
    await h.session.start(snapshot()); await h.session.tick(); h.time(11000); await h.session.tick(); await flush();
    h.event(chat()); await h.session.tick(); finish('歌曲点评'); await flush(); await flush();
    assert.equal(h.delivered.length, 0); assert.equal(h.session.session.pending.length, 1);
    const work = h.session.respond(); await flush(); finish('承接你的文字'); await work;
    assert.equal(h.delivered.length, 1); assert.equal(h.delivered[0].id, 'evt-a');
});

test('失败或回执未知不自动再次调用模型，重启保留暂停状态', async () => {
    let count = 0;
    const h = harness({ model: async () => { count++; throw Error('外部服务返回的敏感错误不可记录'); } });
    await h.session.start(snapshot()); h.event(chat()); await h.session.tick(); await flush();
    await h.session.tick(); await flush();
    assert.equal(count, 1); assert.equal(h.session.session.paused, true);
    assert.equal(JSON.stringify(h.saved()).includes('敏感错误'), false);
    const restarted = new ListenSession({ ...h.options, load: h.saved });
    await restarted.tick(); assert.equal(count, 1); assert.equal(restarted.session.error, 'operation_result_unknown');
});

test('账号或角色不匹配拒绝访问，未落库的上一场对话不能被新会话覆盖', async () => {
    const h = harness(), first = await h.session.start(snapshot());
    assert.throws(() => h.session.status('other', 'role-a', first.sessionId), /session_changed/);
    await assert.rejects(h.session.start({ ...snapshot(), roleId: 'role-b' }), /another_role/);
    h.event(chat()); await h.session.tick(); await flush(); await flush();
    await h.session.stop('owner:main', 'role-a', first.sessionId);
    await assert.rejects(h.session.start(snapshot()), /unsynced_history/);
    await h.session.acknowledge('owner:main', 'role-a', first.sessionId, 2);
    const second = await h.session.start(snapshot()); assert.notEqual(second.sessionId, first.sessionId);
});

test('持久化写失败时不发付费请求', async () => {
    let fail = false, calls = 0;
    const h = harness({ save: async () => { if (fail) throw Error('磁盘不可写'); }, model: async () => { calls++; return '不能执行'; } });
    await h.session.start(snapshot()); await h.session.tick(); fail = true; h.time(11000);
    await h.session.respond().catch(() => {});
    assert.equal(calls, 0); assert.equal(h.delivered.length, 0);
});

test('加密存储不包含凭据或正文，损坏时拒绝恢复', async () => {
    let wire;
    const key = randomBytes(32).toString('base64'), store = encryptedStore({ key, read: async () => wire, write: async value => { wire = value; } });
    const original = snapshot(); await store.save(original);
    assert.equal(JSON.stringify(wire).includes('isolated-test-key'), false);
    assert.equal(JSON.stringify(wire).includes('我们原来聊的事'), false);
    assert.deepEqual(await store.load(), original);
    wire.tag = randomBytes(16).toString('base64'); await assert.rejects(store.load(), /state_integrity/);
});

test('HTTP接口拒绝无凭据和跨账号，目录验证不会开始陪听或请求模型', async () => {
    const h = harness(), token = 'only-for-isolated-tests', tokenHash = createHash('sha256').update(token).digest('hex');
    const handler = createHandler({ session: h.session, tokenHash });
    const request = (path, body, auth = true) => handler(new Request('https://listen.example' + path, { method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }));
    assert.equal((await request('/api/start', { snapshot: snapshot() }, false)).status, 401);
    const check = await request('/api/capabilities', {}); assert.equal(check.status, 200);
    assert.equal(h.session.session, null); assert.equal(h.calls.length, 0);
    const start = await (await request('/api/start', { snapshot: snapshot() })).json();
    assert.equal((await request('/api/sync', { accountId: 'another', roleId: 'role-a', sessionId: start.sessionId })).status, 409);
});

test('模型请求保留原额度、角色与上下文，所有协议拒绝空白或截断输出', () => {
    const work = { snapshot: snapshot(), history: snapshot().history, trigger: { kind: 'chat' }, playback: playing(), lyrics: '歌词测试资料' };
    const messages = modelMessages(work), plan = prepareModelPlan(work.snapshot, messages, ['https://model.example']);
    assert.equal(plan.body.max_tokens, 4096); assert.equal(plan.body.stream, false);
    assert.match(plan.body.messages[0].content, /原来的身份/);
    assert.equal(plan.body.messages[1].content, '我们原来聊的事');
    assert.throws(() => prepareModelPlan(work.snapshot, messages, []), /origin_not_allowed/);
    assert.equal(responseText({ choices: [{ message: { content: '实际回复' }, finish_reason: 'stop' }] }, 'openai'), '实际回复');
    assert.throws(() => responseText({ choices: [{ message: { content: '' }, finish_reason: 'length' }] }, 'openai'), /incomplete/);
});

function phone(h) {
    const memory = new Map(), role = { id: 'role-a', name: '原角色', persona: '我原来的人设' };
    const rows = [{ id: 'u0', role: 'user', type: 'text', content: '小手机正在聊的话', time: 500 }];
    const token = 'isolated-phone-token', tokenHash = createHash('sha256').update(token).digest('hex');
    memory.set('smallphone-private-netease-v1', JSON.stringify({ 'owner:main': { enabled: true, verified: true, rev: 1, roleId: role.id, url: 'https://listen.example', token, cursor: 0 } }));
    let account = 'main', writes = 0, afterResponse = null;
    const handler = createHandler({ session: h.session, tokenHash });
    const sandbox = vm.createContext({
        window: null, console, URL, AbortController, Date: class extends Date { static now() { return h.now(); } }, setTimeout, clearTimeout, setInterval: () => 1,
        S: { settings: { hist: 2, chat: { base: 'https://model.example/v1', key: 'test-key', model: 'original-model', maxTokens: 8192 } }, contacts: [role] },
        document: { visibilityState: 'visible', addEventListener() {}, getElementById: () => null },
        localStorage: { getItem: k => memory.get(k) || null, setItem: (k, v) => memory.set(k, v) },
        privateNativeAppOn: () => true, gateOK: () => true, actId: () => account, getC: id => id === role.id ? role : null,
        MCPTools: { scope: () => 'owner:' + account }, msgsForAccount: () => rows, chatRequestRoute: () => null,
        roleChatRouteIndex: () => 0, chatMainCopy: value => ({ ...value }), msgToText: row => row.content || '',
        traitSpeechDesc: () => '原来的语气', affTone: () => '原来的关系',
        codeModelPlan: (messages, route) => ({ kind: 'openai', url: route.base + '/chat/completions', headers: { Authorization: 'Bearer ' + route.key }, body: { model: route.model, messages, max_tokens: route.maxTokens } }),
        saveNowAsync: async () => { writes++; return true; }, cur: () => ({ p: 'home' }),
        fetch: async (url, init) => { const response = await handler(new Request(url, init)); if (afterResponse) await afterResponse(); return response; },
        openModal() {}, uiConfirm: async () => true, refreshChat() {}, render() {}, toast() {}
    });
    sandbox.window = sandbox;
    vm.runInContext(read(PRIV_DIR + 'private-netease-data.js'), sandbox);
    vm.runInContext(fnSource(read('app.js'), 'lastRounds') + ';', sandbox);
    vm.runInContext(read(PRIV_DIR + 'private-netease-sync.js'), sandbox);
    return { app: sandbox.NorthNeteaseApp, sandbox, role, rows, writes: () => writes,
        switchAccount: value => { account = value; }, after: value => { afterResponse = value; } };
}

test('私人App到后台闭环沿用原角色和额度，真实原文入同一聊天且能读到结束', async () => {
    const h = harness(), p = phone(h), conn = p.app.connection('owner:main', 'role-a');
    assert.ok(conn); assert.equal(p.app.connection('owner:main', 'role-b'), null);
    assert.equal(p.app.explicitRequest('我想听歌', 'role-a'), true);
    assert.equal(p.app.explicitRequest('网易云是怎么用的', 'role-a'), false);
    assert.equal(p.app.explicitRequest('不想听歌', 'role-a'), false);
    const opt = { key: 'owner:main', roleId: 'role-a' };
    const first = await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_start', arguments: {} }, opt);
    assert.equal(first.structuredContent.phase, 'waiting');
    assert.equal(h.session.session.snapshot.modelPlan.body.max_tokens, 8192);
    assert.match(h.session.session.snapshot.persona, /我原来的人设/);
    h.event(chat()); await h.session.tick(); await flush(); await flush();
    await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_status', arguments: {} }, opt);
    assert.equal(p.rows.length, 3); assert.equal(p.rows[1].content, '这首让我想起我们之前聊的事');
    assert.match(p.app.prompt(p.role), /正在网易云陪 North/);
    assert.equal(h.session.session.ackCursor, 2); assert.ok(p.writes() >= 2);
    await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_end', arguments: {} }, opt);
    assert.match(p.app.prompt(p.role), /已经结束/);
});

test('读取返回前换账号，迟到的网易云对话不进入新账号', async () => {
    const h = harness(), p = phone(h), conn = p.app.connection('owner:main', 'role-a');
    const opt = { key: 'owner:main', roleId: 'role-a', guard: () => { if (!p.app.connection('owner:main', 'role-a')) throw Error('账号已改变'); } };
    await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_start', arguments: {} }, opt);
    h.event(chat()); await h.session.tick(); await flush(); await flush();
    p.after(async () => { p.switchAccount('other'); });
    await assert.rejects(p.app.rpc(conn, 'tools/call', { name: 'netease_listen_status', arguments: {} }, opt), /账号已改变/);
    assert.equal(p.rows.length, 1); assert.equal(h.session.session.ackCursor, 0);
});

test('空闲同步不反复写整份手机存档或重复确认回执', async () => {
    const h = harness(), p = phone(h), conn = p.app.connection('owner:main', 'role-a');
    const opt = { key: 'owner:main', roleId: 'role-a' };
    await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_start', arguments: {} }, opt);
    await h.session.tick(); await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_status', arguments: {} }, opt);
    const saved = p.writes();
    h.time(2000); await h.session.tick(); await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_status', arguments: {} }, opt);
    assert.equal(p.writes(), saved); assert.equal(h.calls.length, 0);
});

test('扫码登录仅在本人操作时请求，凭据不出现在回执里，绑定者不能是角色账号', async () => {
    let account = null, stage = 801, calls = 0, restarted = 0;
    const login = createNeteaseAccount({ getAccount: () => account, saveAccount: async value => { account = value; }, cookieChanged: async () => { restarted++; },
        api: {
            login_qr_key: async () => { calls++; return { status: 200, body: { data: { unikey: 'fixture-qr-key' } } }; },
            login_qr_create: async () => ({ status: 200, body: { data: { qrimg: 'data:image/png;base64,AAAA' } } }),
            login_qr_check: async () => ({ status: 200, body: { code: stage, ...(stage === 803 ? { cookie: 'MUSIC_U=only-a-test-cookie' } : {}) } }),
            login_status: async () => ({ status: 200, body: { data: { profile: { userId: 111, nickname: '角色账号' } } } })
        } });
    assert.equal(calls, 0); assert.equal(login.ready(), false);
    const qr = await login.qrStart(); assert.equal(calls, 1);
    assert.equal((await login.qrCheck(qr.id)).state, 'waiting');
    stage = 803;
    const connected = await login.qrCheck(qr.id);
    assert.equal(connected.connected, true); assert.equal(connected.ready, false);
    assert.equal(JSON.stringify(connected).includes('MUSIC_U'), false);
    assert.equal(account.cookie, 'MUSIC_U=only-a-test-cookie');
    await assert.rejects(login.setInviter('111'), /invalid_inviter/);
    assert.equal((await login.setInviter('222')).ready, true); assert.equal(restarted, 2);
    await assert.rejects(login.qrCheck(qr.id), /expired/);
});

test('模型白名单为空保持拒绝，未配置或未绑定网易云时不开始会话', async () => {
    const h = harness(), token = 'test-whitelist-token', tokenHash = createHash('sha256').update(token).digest('hex');
    const handler = createHandler({ session: h.session, tokenHash, allowedOrigins: [] });
    const result = await handler(new Request('https://listen.example/api/start', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify({ snapshot: snapshot() }) }));
    assert.equal(result.status, 403); assert.equal(h.session.session, null); assert.equal(h.calls.length, 0);
});

test('开始会话首次保存失败后，不在后台悄悄继续陪听', async () => {
    let fail = true;
    const h = harness({ save: async () => { if (fail) throw Error('storage down'); } });
    await assert.rejects(h.session.start(snapshot()), /storage down/);
    fail = false; h.event(chat()); await h.session.tick(); await flush();
    assert.equal(h.session.session, null); assert.equal(h.calls.length, 0);
});

test('更换网易云账号未结束时，开始陪听必须等待并使用完成后的账号状态', async () => {
    const h = harness(), token = 'isolated-account-race', tokenHash = createHash('sha256').update(token).digest('hex');
    let finish, ready = true;
    const account = { setInviter: async () => { ready = false; await new Promise(resolve => { finish = resolve; }); ready = true; return { ok: true }; } };
    const handler = createHandler({ session: h.session, tokenHash, ready: () => ready, account });
    const request = (action, body) => handler(new Request('https://listen.example/api/' + action, { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify(body) }));
    const changing = request('account/inviter', { uid: '222' }); await flush();
    let returned = false;
    const starting = request('start', { snapshot: snapshot() }).then(value => { returned = true; return value; }); await flush();
    const early = returned;
    finish(); await changing;
    const result = await starting;
    assert.equal(early, false); assert.equal(result.status, 200); assert.equal(h.calls.length, 0);
});

test('开始回执丢失后可以只读找回同一会话，不重复开始或调用模型', async () => {
    const h = harness(), p = phone(h), conn = p.app.connection('owner:main', 'role-a');
    const original = p.sandbox.fetch;
    p.sandbox.fetch = async (...args) => { const result = await original(...args); if (String(args[0]).endsWith('/api/start')) throw Error('isolated lost response'); return result; };
    await assert.rejects(p.app.rpc(conn, 'tools/call', { name: 'netease_listen_start', arguments: {} }, { key: 'owner:main', roleId: 'role-a' }), /lost response/);
    const id = h.session.session.id;
    await p.app.manual('sync');
    assert.equal(p.role._neteaseListening?.sessionId, id); assert.equal(h.calls.length, 0);
});

test('同曲十秒前的文字回答不冒充十秒后的主动歌曲回应', async () => {
    const h = harness(); await h.session.start(snapshot()); h.event(chat()); await h.session.tick(); await flush(); await flush();
    assert.equal(h.calls.length, 1); assert.equal(h.calls[0].trigger.kind, 'chat');
    h.time(11000); await h.session.tick(); await flush(); await flush();
    assert.equal(h.calls.length, 2); assert.equal(h.calls[1].trigger.kind, 'song');
    h.time(14000); await h.session.tick(); await flush(); assert.equal(h.calls.length, 2);
});

test('未进房的准备十五分钟后结束，不调用模型并清除委托凭据', async () => {
    const h = harness(); await h.session.start(snapshot()); h.playback({ inRoom: false });
    h.time(900999); await h.session.tick(); assert.equal(h.session.session.closed, false);
    h.time(901000); await h.session.tick(); assert.equal(h.session.session.closed, true);
    assert.equal(h.calls.length, 0); assert.equal(h.session.session.snapshot.modelPlan, undefined);
    assert.match(data.listeningPrompt(h.session.session.listening), /尚未确认进入房间/);
});

test('后台休眠重启后，已确认结束仍是历史事实，不被过期状态保护抹掉', async () => {
    const h = harness(), first = await h.session.start(snapshot()); await h.session.tick();
    await h.session.stop('owner:main', 'role-a', first.sessionId);
    const restored = new ListenSession({ ...h.options, load: h.saved });
    assert.equal(restored.session.closed, true);
    assert.match(data.listeningPrompt(restored.session.listening), /一起听已经结束/);
});

test('角色重置记忆后停止旧陪听，不向新记忆注入旧房间状态', async () => {
    const h = harness(), p = phone(h), conn = p.app.connection('owner:main', 'role-a'), options = { key: 'owner:main', roleId: 'role-a' };
    await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_start', arguments: {} }, options);
    await h.session.tick(); await p.app.rpc(conn, 'tools/call', { name: 'netease_listen_status', arguments: {} }, options);
    assert.match(p.app.prompt(p.role), /正在网易云陪/);
    p.role._memoryResetAt = 2000;
    await p.app.beforeChat(p.role);
    assert.equal(h.session.session.closed, true);
    assert.equal(p.app.prompt(p.role), '');
});

function plannerPhone(h) {
    const p = phone(h), scope = p.sandbox;
    Object.assign(scope, { TextEncoder, TextDecoder, crypto: webcrypto, URLSearchParams, Response, clearInterval,
        NorthLicense: { session: () => ({ licenseId: 'owner' }) }, esc: value => String(value),
        chatResultText: async (rows, options, response) => response.choices[0].message.content });
    const app = read(PRIV_DIR + 'app.js'), start = app.indexOf('/* MCP_ROLE_TOOLS_V1'), end = app.indexOf('\n})();', start);
    assert(start > 0 && end > start);
    vm.runInContext(app.slice(start, end + 6) + '\nthis.realMCP=MCPTools;', scope);
    scope.document.head = { appendChild() {} };
    scope.document.getElementById = id => id === 'mcp-approval-style' ? {} : null;
    scope.document.createElement = () => ({ setAttribute() {}, querySelector: () => ({ focus() {} }) });
    p.role.persona = '完整的原角色人设。'.repeat(4000) + 'PERSONA-END';
    const source = { id: 'listen-planner-request', role: 'user', type: 'text', content: '我想听歌，陪我去网易云一起听吧。', time: h.now() };
    p.rows.push(source);
    const context = scope.realMCP.chatContext('role-a', () => true, source);
    assert(context?.catalog.some(row => row.t.name === 'netease_listen_start'));
    const messages = [{ role: 'system', content: p.role.persona },
        { role: 'user', content: '原上下文全文。'.repeat(3000) + 'HISTORY-END' }, { role: 'assistant', content: '原角色上次回复' },
        { role: 'user', content: source.content }];
    return { ...p, context, messages, M: scope.realMCP };
}

test('文字或语音转写说不听了，只退出当前房间，再让角色根据回执回复一次', async () => {
    for (const type of ['text', 'voice']) {
        const h = harness(), p = plannerPhone(h);
        await p.app.manual('start'); await h.session.tick();
        const source = p.context.source;
        source.type = type;
        source.content = '那就先不听了。';
        if (type === 'voice') p.sandbox.msgToText = row => row.type === 'voice' ? '[我发语音说：'+row.content+']' : row.content;
        for (const unrelated of ['不要结束陪听','不听了是什么意思','不听了，帮我查邮件','你不听了？']) {
            assert.equal(p.app.explicitRequest(unrelated,'role-a'),false,unrelated);
        }
        const ctx = p.M.chatContext('role-a',()=>true,source);
        assert(ctx);
        let modelCalls = 0, stopCalls = 0;
        const fetch = p.sandbox.fetch;
        p.sandbox.fetch = (url,...args) => {
            if (String(url).endsWith('/api/stop')) stopCalls++;
            return fetch(url,...args);
        };
        p.sandbox.chatAPI = async (rows, options) => {
            options.mcpRequestGuard?.(options);
            assert.equal(h.session.session.closed,true,'必须先收到真实退出结果');
            assert.match(JSON.stringify(rows.at(-1)),/ended/);
            modelCalls++;
            return '好，已经退出一起听了。';
        };
        assert.equal(await p.M.roleReply(p.messages,{mcpContext:ctx}), '好，已经退出一起听了。');
        assert.equal(stopCalls,1);
        assert.equal(modelCalls,1);
        assert.equal(p.role._neteaseListening.phase,'ended');
        assert.equal(p.app.explicitRequest('不听了','role-a'),false);
    }
});

test('真实MCP规划入口：完整长人设与上下文不分页，开始陪听最多两次模型请求', async () => {
    const h = harness(), p = plannerPhone(h), requests = [];
    const extra = Array.from({ length: 40 }, (_, i) => ({ alias: 'other__read_' + i, c: { id: 'other', name: '其他已授权服务' }, t: { name: 'read_' + i, description: '其他服务的长目录。'.repeat(500), inputSchema: { type: 'object' } } }));
    p.context.catalog.push(...extra);
    p.sandbox.chatAPI = async (rows, options) => {
        options.mcpRequestGuard?.(options);
        requests.push({ rows: plain(rows), options: { max: options.max, stage: options.roleInterceptStage } });
        // Reproduce the old fragmented planner consuming the request budget before reaching the tool.
        if (rows.some(row => row.content.startsWith('<tool_catalog>'))) return JSON.stringify({ mcp_read: { ref: 'r1', offset: (requests.length - 1) * 600, length: 600 } });
        return requests.length === 1 ? JSON.stringify({ mcp_call: { tool: p.context.catalog.find(row => row.t.name === 'netease_listen_start').alias, arguments: {} } }) : '我准备好了，等你从网易云邀请我。';
    };
    const result = await p.M.roleReply(p.messages, { mcpContext: p.context, max: 8192 });
    assert.equal(requests.length, 2); assert.equal(requests[0].options.max, 8192);
    assert.deepEqual(requests[0].rows.slice(0, p.messages.length), plain(p.messages));
    assert.deepEqual(requests[1].rows.slice(0, p.messages.length), plain(p.messages));
    assert.equal(h.session.session.listening.phase, 'waiting'); assert.equal(h.calls.length, 0);
    assert.match(JSON.stringify(requests[1].rows), /waiting/); assert.match(result, /准备好了/);
    assert.equal(p.rows.at(-1)._mcpTrace.modelRequests, 2); assert.equal(p.rows.at(-1)._mcpTrace.modelRequestLimit, 2);
});

test('模型先说话再附一条开始指令时，执行一次并只显示经过真实回执确认的答复', async () => {
    const h = harness(), p = plannerPhone(h);
    const alias = p.context.catalog.find(row => row.t.name === 'netease_listen_start').alias;
    const command = JSON.stringify({mcp_call:{tool:alias,arguments:{}}});
    let calls = 0, starts = 0;
    p.sandbox.document.body = { appendChild() { assert.fail('网易云陪听不应弹出批准'); } };
    p.context.source.content = '我想听歌，陪我在网易云一起听一会儿。';
    const fetch = p.sandbox.fetch;
    p.sandbox.fetch = (url, ...args) => {
        if (String(url).endsWith('/api/start')) starts++;
        return fetch(url, ...args);
    };
    p.sandbox.chatAPI = async (rows, options) => {
        options.mcpRequestGuard?.(options);
        if (++calls === 1) return '[内心|合成测试]\n\n好，陪你听。请从网易云发邀请。\n\n' + command;
        assert.match(JSON.stringify(rows.at(-1)), /waiting/);
        return '已经准备好，等你邀请。';
    };
    assert.equal(await p.M.roleReply(p.messages, { mcpContext: p.context }), '已经准备好，等你邀请。');
    assert.equal(calls, 2);
    assert.equal(starts, 1);
    assert.equal(h.session.session.listening.phase, 'waiting');
});

test('混合回包中的引用、多条指令、其他工具及多余参数均不提交', async () => {
    for (const variant of ['example', 'multiple', 'wrong-tool', 'status-request', 'extra-argument', 'trailing-prose']) {
        const h = harness(), p = plannerPhone(h);
        if (variant === 'status-request') p.context.source.content = '查听歌状态。';
        const tool = p.context.catalog.find(row => row.t.name === (variant === 'wrong-tool' ? 'netease_listen_end' : 'netease_listen_start')).alias;
        const command = JSON.stringify({mcp_call:{tool,arguments:variant === 'extra-argument' ? {extra:true} : {}}});
        const prefix = variant === 'example' ? '这是调用示例。' : '好，陪你听。';
        const suffix = variant === 'multiple' ? '\n\n' + command : variant === 'trailing-prose' ? '\n后续说明' : '';
        let calls = 0;
        p.sandbox.chatAPI = async (rows, options) => {
            options.mcpRequestGuard?.(options);
            calls++;
            return prefix + '\n\n' + command + suffix;
        };
        await assert.rejects(p.M.roleReply(p.messages, { mcpContext: p.context }), error => error.mcpStatus, variant);
        assert.equal(calls, 1, variant);
        assert.equal(h.session.session, null, variant);
        assert.equal(p.context.executed, false, variant);
    }
});

test('直接准备陪听走同一角色，两次同时点击只提交一次且不用模型', async () => {
    const h = harness(), p = phone(h);
    let starts = 0;
    const fetch = p.sandbox.fetch;
    p.sandbox.fetch = (url, ...args) => {
        if (String(url).endsWith('/api/start')) starts++;
        return fetch(url, ...args);
    };
    await Promise.all([p.app.manual('start'),p.app.manual('start')]);
    assert.equal(starts,1);
    assert.equal(h.session.session.listening.phase,'waiting');
    assert.equal(p.role._neteaseListening.phase,'waiting');
    assert.equal(h.calls.length,0);
});

test('陪听短流程遇到分页协议立即停止，不为读取角色资料连续付费', async () => {
    const h = harness(), p = plannerPhone(h); let requests = 0;
    p.sandbox.chatAPI = async (rows, options) => { options.mcpRequestGuard?.(options); requests++; return '{"mcp_read":{"ref":"r1","offset":0,"length":600}}'; };
    await assert.rejects(p.M.roleReply(p.messages, { mcpContext: p.context }), error => error.mcpStatus && error.mcpNoRetry);
    assert.equal(requests, 1); assert.equal(h.session.session, null);
    const receipt = p.M.data().receipts[0];
    assert.equal(receipt.state, 'failed');
    assert.match(receipt.detail, /指令包含分页请求，未提交工具/);
    assert.doesNotMatch(receipt.detail, /mcp_read|r1/);
});

test('陪听短流程阻断模型内部自动重试，角色拒绝仍不创建会话', async () => {
    const h = harness(), p = plannerPhone(h); let requests = 0;
    p.sandbox.chatAPI = async (rows, options) => { options.mcpRequestGuard?.(options); requests++; options.mcpRequestGuard?.(options); requests++; return '{}'; };
    await assert.rejects(p.M.roleReply(p.messages, { mcpContext: p.context }), error => error.mcpStatus && error.mcpNoRetry);
    assert.equal(requests, 1); assert.equal(h.session.session, null);
    requests = 0;
    p.sandbox.chatAPI = async (rows, options) => { options.mcpRequestGuard?.(options); return ++requests === 1 ? '{"mcp_skip":true}' : '我现在想安静一会儿，晚点再陪你听。'; };
    const answer = await p.M.roleReply(p.messages, { mcpContext: p.context });
    assert.match(answer, /晚点/); assert.equal(requests, 2); assert.equal(h.session.session, null);
});

test('陪听开始被后台拒绝后，工具失败与模型回复成功分别记账', async () => {
    const h = harness(), p = plannerPhone(h);
    let requests = 0, starts = 0;
    const fetch = p.sandbox.fetch;
    p.sandbox.fetch = async (url, ...args) => {
        if (!String(url).endsWith('/api/start')) return fetch(url, ...args);
        starts++;
        return Response.json({ ok: false, error: 'upstream_unavailable' }, { status: 503 });
    };
    p.sandbox.chatAPI = async (rows, options) => {
        options.mcpRequestGuard?.(options);
        return ++requests === 1 ? JSON.stringify({ mcp_call: {
            tool: p.context.catalog.find(row => row.t.name === 'netease_listen_start').alias, arguments: {},
        } }) : '这次网易云没有准备好。';
    };
    assert.match(await p.M.roleReply(p.messages, { mcpContext: p.context }), /没有准备好/);
    assert.equal(starts, 1);
    assert.equal(requests, 2);
    assert.equal(h.session.session, null);
    const receipt = p.M.data().receipts[0];
    assert.equal(receipt.state, 'unknown');
    assert.match(receipt.detail, /工具结果待核对/);
});

test('陪听工具只执行一次，回执回复失败不会重新开始或产生第三次请求', async () => {
    const h = harness(), p = plannerPhone(h); let requests = 0;
    p.sandbox.chatAPI = async (rows, options) => {
        options.mcpRequestGuard?.(options);
        if (++requests === 1) return JSON.stringify({ mcp_call: { tool: p.context.catalog.find(row => row.t.name === 'netease_listen_start').alias, arguments: {} } });
        throw Error('isolated final reply failure');
    };
    await assert.rejects(p.M.roleReply(p.messages, { mcpContext: p.context }), /isolated final reply/);
    assert.equal(requests, 2); assert.equal(h.session.session.listening.phase, 'waiting'); assert.equal(h.calls.length, 0);
    assert.equal(p.rows.at(-1)._mcpTrace.steps.length, 1);
});

test('陪听规划后切账号不会执行，混合服务请求可以交还原工具流程', async () => {
    const h = harness(), p = plannerPhone(h); let requests = 0;
    p.sandbox.chatAPI = async () => { requests++; p.switchAccount('other'); return JSON.stringify({ mcp_call: { tool: p.context.catalog.find(row => row.t.name === 'netease_listen_start').alias, arguments: {} } }); };
    await assert.rejects(p.M.roleReply(p.messages, { mcpContext: p.context }));
    assert.equal(requests, 1); assert.equal(h.session.session, null);
    p.switchAccount('main'); requests = 0;
    p.sandbox.chatAPI = async (rows, options) => { options.mcpRequestGuard?.(options); return ++requests === 1 ? '{"mcp_delegate":true}' : '{"mcp_ask":"你还想核对哪个外部服务？"}'; };
    assert.match(await p.M.roleReply(p.messages, { mcpContext: p.context }), /哪个外部服务/);
    assert.equal(requests, 2); assert.equal(h.session.session, null);
});
