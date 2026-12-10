import { createServer } from 'node:http';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ListenError, ListenSession } from './core.mjs';
import { NcmUpstream } from './upstream.mjs';
import { createModel, prepareModelPlan } from './model.mjs';
import { encryptedStore, remoteState } from './store.mjs';

export function authorized(header, expected) {
    if (!/^[a-f0-9]{64}$/.test(String(expected || '')) || typeof header !== 'string' || !header.startsWith('Bearer ')) return false;
    return timingSafeEqual(createHash('sha256').update(header.slice(7)).digest(), Buffer.from(expected, 'hex'));
}

export function createHandler({ session, tokenHash, foregroundTokenHash, stateTokenHash, ready = () => true, account = null, allowedOrigins = null }) {
    // Keep account changes and session creation mutually exclusive across awaits.
    let mutations = Promise.resolve();
    function serial(work) {
        const result = mutations.then(work);
        mutations = result.catch(() => {});
        return result;
    }
    return async request => {
        const url = new URL(request.url);
        const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization' };
        const answer = (value, status = 200) => new Response(JSON.stringify(value), { status, headers });
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
        if (url.pathname === '/health' && request.method === 'GET') return answer({ ok: true, service: 'smallphone-netease', protocol: 1 });
        if (url.pathname === '/__sleep-timer' && request.method === 'POST') {
            if (!authorized(request.headers.get('authorization'), stateTokenHash)) return answer({ ok: false }, 401);
            try {
                await session.runSleepTimer();
                while (await session.runDailyNote()) { /* Drain dates sharing one durable alarm. */ }
                return answer({ ok: true });
            } catch {
                return answer({ ok: false, error: 'sleep_timer_check_failed' }, 503);
            }
        }
        if (url.pathname === '/api/foreground' && request.method === 'POST') {
            if (!authorized(request.headers.get('authorization'), foregroundTokenHash)) return answer({ ok: false, error: 'authentication_required' }, 401);
            try {
                const body = await request.text();
                if (body.length > 500) throw new ListenError('invalid_foreground_signal');
                return answer(session.observeForeground(JSON.parse(body)));
            } catch (error) {
                return answer({ ok: false, error: error instanceof ListenError ? error.code : 'invalid_foreground_signal' }, 400);
            }
        }
        if (!authorized(request.headers.get('authorization'), tokenHash)) return answer({ ok: false, error: 'authentication_required' }, 401);
        if (url.pathname === '/api/capabilities' && request.method === 'POST') return answer({ ok: true, authenticated: true, protocol: 1, neteaseReady: ready(), musicRequestsEnabled: session.musicRequestsEnabled === true });
        if (account && /^\/api\/account\/(status|qr|check|inviter)$/.test(url.pathname) && request.method === 'POST') {
            return serial(async () => {
            try {
                const raw = await request.text();
                if (raw.length > 4000) throw new ListenError('invalid_account_request');
                const body = JSON.parse(raw), action = url.pathname.split('/').at(-1);
                if (action !== 'status' && session.session && !session.session.closed) throw new ListenError('end_listening_before_login', 409);
                const result = action === 'status' ? account.status() : action === 'qr' ? await account.qrStart() : action === 'check' ? await account.qrCheck(body.id) : await account.setInviter(body.uid);
                return answer(result);
            } catch (error) { return answer({ ok: false, error: error instanceof ListenError ? error.code : 'account_request_failed' }, error instanceof ListenError ? error.status : 400); }
            });
        }
        if (request.method !== 'POST' || !/^\/api\/(start|recover|sync|update|ack|stop|sleep-timer|triggers)$/.test(url.pathname)) return answer({ ok: false, error: 'not_found' }, 404);
        return serial(async () => {
        try {
            const raw = await request.text();
            if (Buffer.byteLength(raw) > 2000000) throw new ListenError('snapshot_too_large', 413);
            const body = JSON.parse(raw), action = url.pathname.slice(5);
            let result;
            if (action === 'recover') {
                const saved = session.session;
                if (!saved) return answer({ ok: true, found: false });
                if (saved.snapshot.accountId !== body.accountId || saved.snapshot.roleId !== body.roleId ||
                    (saved.snapshot.memoryResetAt || 0) !== (body.memoryResetAt || 0)) throw new ListenError('session_changed', 409);
                if (body.clock) await session.updateClock(body.accountId, body.roleId, saved.id, body.clock);
                result = { ...session.status(body.accountId, body.roleId, saved.id), found: true };
            }
            else if (action === 'start') {
                if (!ready()) throw new ListenError('login_required', 409);
                if (allowedOrigins) prepareModelPlan(body.snapshot, [], allowedOrigins);
                result = await session.start(body.snapshot);
            }
            else if (action === 'update') result = await session.update(body.snapshot, body.sessionId);
            else if (action === 'sync') {
                if (body.clock) await session.updateClock(body.accountId, body.roleId, body.sessionId, body.clock);
                result = session.status(body.accountId, body.roleId, body.sessionId, body.after ?? 0);
            }
            else if (action === 'triggers') result = await session.setRoomTriggers(body.accountId, body.roleId, body.sessionId, body.roomTriggers);
            else if (action === 'sleep-timer') result = await session.setManualSleepTimer(body.accountId, body.roleId, body.sessionId,
                body.roomId, body.action, body.minutes);
            else if (action === 'ack') result = await session.acknowledge(body.accountId, body.roleId, body.sessionId, body.cursor);
            else result = await session.stop(body.accountId, body.roleId, body.sessionId);
            return answer(result);
        } catch (error) {
            return answer({ ok: false, error: error instanceof ListenError ? error.code : 'request_not_completed' }, error instanceof ListenError ? error.status : 400);
        }
        });
    };
}

export function httpServer(handler) {
    return createServer(async (request, response) => {
        try {
            const pieces = []; let size = 0;
            for await (const piece of request) {
                size += piece.length;
                if (size > 2000000) { response.writeHead(413).end(); request.destroy(); return; }
                pieces.push(piece);
            }
            const result = await handler(new Request('http://container' + request.url, { method: request.method,
                headers: request.headers, ...(['GET', 'HEAD'].includes(request.method) ? {} : { body: Buffer.concat(pieces) }) }));
            response.writeHead(result.status, Object.fromEntries(result.headers));
            response.end(Buffer.from(await result.arrayBuffer()));
        } catch { response.writeHead(500, { 'Content-Type': 'application/json' }).end('{"ok":false,"error":"request_not_completed"}'); }
    });
}

export async function main(env = process.env, { createAccount } = {}) {
    if (!/^[a-f0-9]{64}$/.test(env.PHONE_TOKEN_SHA256 || '')) throw new ListenError('phone_auth_not_configured', 503);
    const remote = remoteState({ url: env.STATE_URL, token: env.STATE_TOKEN });
    const store = encryptedStore({ key: env.STATE_KEY, read: remote.read, write: remote.write });
    const restored = await store.load();
    if (restored && restored.version !== 1) throw new ListenError('state_integrity_failed', 503);
    let durable = restored || { version: 1, session: null, account: null }, saving = Promise.resolve();
    function saveField(field, value) {
        const work = saving.then(async () => { const next = { ...durable, [field]: value }; await store.save(next); durable = next; });
        saving = work.catch(() => {}); return work;
    }
    const upstream = new NcmUpstream(env.NCM_MCP_URL || 'http://127.0.0.1:8787/mcp/music');
    const allowedOrigins = (env.MODEL_ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
    const playlistId = /^\d{1,20}$/.test(env.NETEASE_SHARED_PLAYLIST_ID || '') ? env.NETEASE_SHARED_PLAYLIST_ID : '';
    const session = new ListenSession({ upstream, model: createModel({ allowedOrigins }), load: () => durable.session,
        save: value => saveField('session', value), inviterId: () => durable.account?.inviterUid || '', greetOnJoin: true, musicRequestsEnabled: env.NETEASE_MUSIC_REQUESTS === '1',
        dailyNote: createAccount && env.NETEASE_DAILY_NOTE === '1' ? {
            scope: () => account?.dailyNoteScope(),
            canShare: scope => account.canShareDailyNote(scope),
            publish: note => account.publishDailyNote(note)
        } : null,
        ownsActiveRoom: createAccount ? room => account.ownsActiveRoom(room) : null,
        readRoomSong: createAccount ? room => account.readRoomSong(room) : null,
        collectSong: playlistId && createAccount ? (songId, stillPlaying, like) => account.collectSong(playlistId, songId, stillPlaying, like) : null,
        readSharedPlaylist: playlistId && createAccount ? query => account.readSharedPlaylist(playlistId, query) : null,
        sharedSongChoices: playlistId && createAccount ? (songId, limit) => account.sharedSongChoices(playlistId, songId, limit) : null });
    const account = createAccount ? await createAccount({ getAccount: () => durable.account, saveAccount: value => saveField('account', value),
        upstreamRestarted: () => { upstream.ready = null; upstream.startedAt = Date.now(); } }) : null;
    const foregroundToken = createHmac('sha256', env.STATE_TOKEN).update('smallphone-netease:foreground:v1').digest('hex');
    const foregroundTokenHash = createHash('sha256').update(foregroundToken).digest('hex');
    const stateTokenHash = createHash('sha256').update(env.STATE_TOKEN).digest('hex');
    const server = httpServer(createHandler({ session, tokenHash: env.PHONE_TOKEN_SHA256, foregroundTokenHash, stateTokenHash, ready: account ? account.ready : () => !!env.NETEASE_COOKIE, account, allowedOrigins }));
    server.requestTimeout = 30000;
    server.listen(Number(env.PORT || 8080), '0.0.0.0');
    const timer = setInterval(() => { void session.tick().catch(() => {}); }, 2000);
    const lease = setInterval(() => {
        if (!env.LEASE_URL || (!session.session || session.session.closed) && !account?.needsLease()) return;
        void fetch(env.LEASE_URL, { method: 'POST', redirect: 'error', headers: { Authorization: 'Bearer ' + env.STATE_TOKEN },
            signal: AbortSignal.timeout(10000) }).then(response => response.body?.cancel()).catch(() => {});
    }, 30000);
    const stop = () => { clearInterval(timer); clearInterval(lease); server.close(); };
    process.once('SIGTERM', stop); process.once('SIGINT', stop);
    return { server, session, stop };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch(() => { console.error('网易云陪听后台配置或持久状态未就绪，未开始模型调用。'); process.exitCode = 1; });
}
