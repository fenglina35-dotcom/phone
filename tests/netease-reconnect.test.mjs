import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read, fnSource } from './_helpers.mjs';
import { ListenSession } from '../services/phone-netease/core.mjs';
import { createHandler } from '../services/phone-netease/server.mjs';
import { createHash } from 'node:crypto';

function phone(h) {
    const memory = new Map(), role = { id: 'role-a', name: '原角色', persona: '我原来的人设' };
    const rows = [{ id: 'u0', role: 'user', type: 'text', content: '小手机正在聊的话', time: 500 }];
    const token = 'isolated-phone-token', tokenHash = createHash('sha256').update(token).digest('hex');
    memory.set('smallphone-web-netease-v1', JSON.stringify({ 'owner:main': { enabled: true, verified: true, rev: 1, roleId: role.id, url: 'https://listen.example', token, cursor: 0 } }));
    let account = 'main', writes = 0, afterResponse = null;
    const handler = createHandler({ session: h.session, tokenHash });
    const sandbox = vm.createContext({
        window: null, console, URL, AbortController, Date: class extends Date { static now() { return h.now(); } }, setTimeout, clearTimeout, setInterval: callback => { sandbox.interval = callback; return 1; },
        S: { settings: { hist: 2, chat: { base: 'https://model.example/v1', key: 'test-key', model: 'original-model', maxTokens: 8192 } }, contacts: [role] },
        document: { visibilityState: 'visible', addEventListener() {}, getElementById: () => null },
        localStorage: { getItem: k => memory.get(k) || null, setItem: (k, v) => memory.set(k, v) },
        gateOK: () => true, actId: () => account, getC: id => id === role.id ? role : null,
        MCPTools: { scope: () => 'owner:' + account }, msgsForAccount: () => rows, chatRequestRoute: () => null,
        roleChatRouteIndex: () => 0, chatMainCopy: value => ({ ...value }), msgToText: row => row.content || '',
        traitSpeechDesc: () => '原来的语气', affTone: () => '原来的关系',
        codeModelPlan: (messages, route) => ({ kind: 'openai', url: route.base + '/chat/completions', headers: { Authorization: 'Bearer ' + route.key }, body: { model: route.model, messages, max_tokens: route.maxTokens } }),
        saveNowAsync: async () => { writes++; return true; }, cur: () => ({ p: 'home' }),
        fetch: async (url, init) => { const response = await handler(new Request(url, init)); if (afterResponse) await afterResponse(); return response; },
        openModal() {}, uiConfirm: async () => true, refreshChat() {}, render() {}, toast() {}
    });
    sandbox.window = sandbox;
    vm.runInContext(read('netease-listen-data.js'), sandbox);
    vm.runInContext(fnSource(read('app.js'), 'lastRounds') + ';', sandbox);
    vm.runInContext(read('netease-listen.js'), sandbox);
    return { app: sandbox.WebNeteaseListen, sandbox, role, rows, writes: () => writes,
        switchAccount: value => { account = value; }, after: value => { afterResponse = value; } };
}

function reconnectFixture() {
    const session = new ListenSession({ upstream: {}, save() {} });
    const p = phone({ session, now: Date.now });
    const key = 'smallphone-web-netease-v1', scope = 'owner:main';
    const cfg = () => JSON.parse(p.sandbox.localStorage.getItem(key))[scope];
    const change = patch => p.sandbox.localStorage.setItem(key, JSON.stringify({ [scope]: { ...cfg(), ...patch } }));
    const start = () => p.app.rpc(p.app.connection(scope, p.role.id), 'tools/call',
        { name: 'netease_listen_start', arguments: {} }, { key: scope, roleId: p.role.id });
    const calls = [], fetch = p.sandbox.fetch;
    p.sandbox.fetch = (url, init) => { calls.push(url.split('/').pop()); return fetch(url, init); };
    return { p, cfg, change, start, calls, session };
}

test('新房间已存在，过期编号和越界游标自动找回，不重复创建', async () => {
    const { cfg, change, start, calls, session } = reconnectFixture();
    await start();
    const id = session.session.id;
    change({ sessionId: 'stale', closed: true, cursor: 20, ackCursor: 20 });
    await start();
    assert.equal(cfg().sessionId, id);
    assert.equal(cfg().ackCursor, 0);
    change({ cursor: 99 });
    await start();
    assert.equal(cfg().cursor, 0);
    assert.equal(calls.filter(x => x === 'start').length, 1);
});

test('建房回包丢失，按钮和聊天同时准备只创建一次', async () => {
    const { p, cfg, start, calls, session } = reconnectFixture();
    const fetch = p.sandbox.fetch;
    p.sandbox.fetch = async (url, init) => {
        const response = await fetch(url, init);
        if (url.endsWith('/start')) throw new TypeError('offline');
        return response;
    };
    await Promise.all([p.app.manual('start'), start()]);
    assert.deepEqual(calls, ['recover', 'start', 'recover']);
    assert.equal(cfg().sessionId, session.session.id);
    assert.equal(p.role._neteaseListening.sessionId, cfg().sessionId);
});

test('断网保留账号和进度，网络恢复后同一会话继续', async () => {
    const { p, cfg, start, calls } = reconnectFixture();
    await start();
    const saved = cfg(), fetch = p.sandbox.fetch;
    p.sandbox.fetch = async () => { throw new DOMException('timeout', 'AbortError'); };
    await assert.rejects(start(), /已保留账号连接/);
    for (const field of ['token','verified','sessionId','cursor','ackCursor']) assert.equal(cfg()[field], saved[field]);
    p.sandbox.fetch = fetch;
    await start();
    assert.equal(cfg().retryUntil, undefined);
    assert.equal(calls.filter(x => x === 'start').length, 1);
});

test('后台角色不一致不能接管，凭据失效不能重试创建', async () => {
    const { start, change, cfg, session, calls } = reconnectFixture();
    await start();
    session.session.snapshot.roleId = 'other';
    change({ sessionId: 'old' });
    await assert.rejects(start(), { code: 'session_changed' });
    assert.equal(cfg().sessionId, 'old');
    change({ token: 'wrong' });
    calls.length = 0;
    await assert.rejects(start());
    assert.deepEqual(calls, ['sync']);
});

test('建房和首次恢复回包连续丢失，前台自动同步找回，不重发', async () => {
    const { p, cfg, start, calls, session } = reconnectFixture();
    const fetch = p.sandbox.fetch;
    p.sandbox.fetch = async (url, init) => {
        const response = await fetch(url, init);
        if (session.session) throw new TypeError('offline');
        return response;
    };
    await assert.rejects(start(), /已保留账号连接/);
    assert.ok(cfg().retryUntil);
    assert.equal(cfg().sessionId, undefined);
    p.sandbox.fetch = fetch;
    p.sandbox.interval();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(cfg().sessionId, session.session.id);
    assert.equal(cfg().retryUntil, undefined);
    assert.equal(calls.filter(x => x === 'start').length, 1);
});

test('找回期间切换账号，旧回包不能写进新账号', async () => {
    const { p, cfg, change, start } = reconnectFixture();
    await start();
    change({ sessionId: 'stale', closed: true });
    p.after(() => p.switchAccount('other'));
    await assert.rejects(start());
    assert.equal(cfg().sessionId, 'stale');
    assert.equal(p.app.connection('owner:other', p.role.id), null);
});

test('重复验证同一连接后保留原会话，前台检查不误发退出', async () => {
    const { p, cfg, calls, start } = reconnectFixture();
    await start();
    const old = cfg();
    Object.assign(p.sandbox.MCPTools, { ensureServiceStyle() {}, serviceMark: () => '' });
    const fields = { 'netease-role': { value: old.roleId }, 'netease-url': { value: old.url }, 'netease-token': { value: '' } };
    p.sandbox.document.getElementById = id => fields[id] || null;
    p.app.open();
    await p.app.saveForm();
    assert.ok(calls.includes('capabilities'));
    assert.equal(cfg().accountReady, true);
    assert.equal(cfg().rev, old.rev);
    assert.equal(cfg().sessionId, old.sessionId);
    p.sandbox.interval();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(calls.includes('stop'), false);
});

test('明确听歌请求绕过配对微信，先准备真实房间再回答，口头答应也补上邀请提示', async () => {
    for (const [type,content] of [['text','一起听网易云'],['voice','想要听网易云'],['text','打开网易云'],['voice','想听音乐'],['text','先生，陪我一起听网易云吧！']]) {
        const session = new ListenSession({ upstream: {}, save() {} });
        const p = phone({ session, now: Date.now });
        const roleId = p.role.id, key = 'owner:main', source = { type, content, role:'user', id:'u1' };
        p.rows.push(source);
        const c = p.app.connection(key,roleId);
        const ctx = { roleId, key, root:p.sandbox.S, source, catalog:c.tools.map(t=>({c,t})) };
        assert.ok(p.app.canHandle(ctx),content);
        const js = read('app.js');
        const route = js.match(/const _neteaseListenTurn=[\s\S]*?;\s*const _roleSongPlan=.*?;/)[0];
        const wx = js.match(/const _wx=!note.*?wxPairedTurn.*?;/)[0];
        p.sandbox.WxRoleConnection={pairedHere:()=>true};
        p.sandbox.input=source;
        assert.equal(await vm.runInContext("(async()=>{const note=null,id='role-a',_lu=input;"+route+wx+"return _wx})()",p.sandbox),null);
        let calls=0;
        const reply=await p.app.roleReply([],ctx,{
            assert(){},readTask(){},finish:text=>text,
            execute(item,args){calls++;assert.equal(item.t.name,'netease_listen_start');return p.app.rpc(c,'tools/call',{name:item.t.name,arguments:args},{key,roleId});},
            request(){assert.equal(session.session?.listening.phase,'waiting');return '好。';}
        });
        assert.equal(calls,1);
        assert.match(reply.text,/邀请/);
        for (const no of ['别打开网易云','他说想听网易云','打开网易云怎么操作','我不想听音乐','想听网易云吗还是算了']) assert.equal(p.app.explicitRequest(no,roleId),false,no);
        assert.equal(p.app.explicitRequest(content,'other'),false);
    }
});

async function resetCase({active=false,unsynced=false}={}) {
    const f=reconnectFixture();
    await f.start();
    const s=f.session.session;
    f.session.upstream.leave=async()=>({ok:true,alreadyOut:true});
    if(unsynced)f.session.addRow('assistant','重置前的对话','old');
    if(!active){f.session.finishRoom(s); f.change({closed:true});}
    f.p.role._memoryResetAt=Date.now()-7*86400000;
    f.p.rows.length=0;
    f.calls.length=0;
    return {...f,s};
}
for(const active of [true,false])test('一周前重置记忆，重新准备不导入旧对话 active='+active,async()=>{
    const {p,s,cfg,session,calls}=await resetCase({active,unsynced:true});
    await p.app.manual('start');
    assert.notEqual(session.session.id,s.id);
    assert.equal(cfg().resetAt,p.role._memoryResetAt);
    assert.equal(cfg().token,'isolated-phone-token');
    assert.equal(calls.filter(x=>x==='start').length,1);
    assert.equal(p.rows.length,0);
    assert.deepEqual(session.session.snapshot.history,[]);
    session.addRow('assistant','新对话','new');
    await p.app.manual('sync');
    await p.app.manual('sync');
    assert.deepEqual(p.rows.map(x=>x.content),['新对话']);
});
test('先同步后准备，旧会话不回流，普通同步不建房',async()=>{
    const {p,s,cfg,calls,session}=await resetCase({unsynced:true});
    await p.app.manual('sync');
    assert.equal(s.ackCursor,1);assert.equal(p.rows.length,0);
    assert(!calls.includes('start'));
    await p.app.manual('start');
    assert.notEqual(cfg().sessionId,s.id);
    assert.equal(session.session.snapshot.memoryResetAt,p.role._memoryResetAt);
});

for (const mode of ['cancel','account','role','id','network','switch','again','ack']) test('重置保护 '+mode,async()=>{
    const {p,s,cfg,change,calls,session}=await resetCase({unsynced:true});
    if(mode==='account')s.snapshot.accountId='other';
    if(mode==='role')s.snapshot.roleId='other';
    if(mode==='id')change({sessionId:'wrong'});
    if(mode==='network')p.sandbox.fetch=async()=>{throw Error('offline')};
    if(mode==='ack'){
        const fetch=p.sandbox.fetch;
        p.sandbox.fetch=(url,init)=>url.endsWith('/ack')?Promise.reject(Error('offline')):fetch(url,init);
    }
    p.sandbox.uiConfirm=async()=>{
        if(mode==='switch')p.switchAccount('other');
        if(mode==='again')p.role._memoryResetAt++;
        return mode!=='cancel';
    };
    await p.app.manual('start');
    assert.equal(s.ackCursor,0);assert.equal(session.session,s);
    assert.equal(p.rows.length,0);assert(!calls.includes('start'));assert(!calls.includes('stop'));
    assert.equal(cfg().token,'isolated-phone-token');
});
test('旧场已同步，无需弹窗，连续点击只开一次',async()=>{
    const {p,calls}=await resetCase();
    let dialogs=0;p.sandbox.uiConfirm=async()=>{dialogs++;return false};
    await Promise.all([p.app.manual('start'),p.app.manual('start')]);
    assert.equal(dialogs,0);assert.equal(calls.filter(a=>a==='start').length,1);
});
test('前台自动同步不能导入重置前残留的消息',async()=>{
    const {p,s,change}=await resetCase({unsynced:true});
    change({cursor:1,ackCursor:0});
    await p.app.beforeChat(p.role);
    assert.equal(s.ackCursor,0);assert.equal(p.rows.length,0);
});

for (const mode of ['missing','stale','reset','reset-missing','reset-time']) test('手动结束先核对真实会话 '+mode,async()=>{
    const f=await resetCase({active:true,unsynced:true});
    const {p,s,change,calls,cfg}=f;
    if(!mode.startsWith('reset'))delete p.role._memoryResetAt;
    if(mode.includes('missing'))change({sessionId:undefined});
    if(mode==='stale')change({sessionId:'old'});
    if(mode==='reset-time')s.snapshot.memoryResetAt=p.role._memoryResetAt-100;
    await p.app.manual('end');
    assert.equal(s.closed,true);
    assert.equal(cfg().closed,true);
    assert.equal(calls.filter(x=>x==='stop').length,1);
    assert(!calls.includes('start'));
    if(mode.startsWith('reset')){
        assert.equal(s.ackCursor,0);
        assert.equal(p.rows.length,0);
        await p.app.manual('start');
        assert.notEqual(cfg().sessionId,s.id);
        assert.equal(p.rows.length,0);
    }
});
for (const mode of ['cancel','wrongRole','wrongAccount','switch','offline','absent','double']) test('结束保护 '+mode, async()=>{
    const {p,session,s,change,calls}=await resetCase({active:true,unsynced:true});
    delete p.role._memoryResetAt;
    change({sessionId:'missing'});
    if(mode==='wrongRole')s.snapshot.roleId='other';
    if(mode==='wrongAccount')s.snapshot.accountId='other';
    if(mode==='offline')p.sandbox.fetch=async()=>{throw Error('offline')};
    if(mode==='absent')session.session=null;
    p.sandbox.uiConfirm=async()=>{if(mode==='switch')p.switchAccount('other');return mode!=='cancel'};
    await Promise.all([p.app.manual('end'),p.app.manual('end')]);
    assert.equal(calls.filter(x=>x==='stop').length,mode==='double'?1:0);
    assert.equal(s.closed,mode==='double');assert(!calls.includes('start'));
    if(mode!=='double'){assert.equal(p.rows.length,0);assert.equal(s.ackCursor,0)}
});
test('重置后本地编号陈旧，经本人确认结束同角色旧场，重新准备',async()=>{
    const {p,change,cfg,s}=await resetCase({active:true,unsynced:true});
    change({sessionId:'stale',ackCursor:99});
    await p.app.manual('end');
    assert.equal(s.closed,true);assert.equal(cfg().ackCursor,0);
    await p.app.manual('start');
    assert.notEqual(cfg().sessionId,s.id);assert.equal(p.rows.length,0);
});
