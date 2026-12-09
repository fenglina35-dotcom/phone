import { randomUUID } from 'node:crypto';
import { ListenError } from './core.mjs';

/* Owner-initiated NetEase login only. The account cookie is persisted by the encrypted store. */
export function createNeteaseAccount({ api, getAccount, saveAccount, cookieChanged = async () => {}, now = Date.now }) {
    let qr = null;
    const current = () => getAccount() || {};
    function status() {
        const value = current();
        return { ok: true, connected: !!value.cookie, ready: !!(value.cookie && value.inviterUid),
            nickname: String(value.nickname || ''), accountId: String(value.uid || ''), inviterUid: String(value.inviterUid || '') };
    }
    async function request(name, args) {
        try {
            const result = await api[name]({ ...args, timestamp: now() });
            if (!result || result.status !== 200 || !result.body) throw new Error();
            return result.body;
        } catch { throw new ListenError('netease_login_request_failed', 502); }
    }
    async function qrStart() {
        const body = await request('login_qr_key', {}), key = body.data?.unikey;
        if (typeof key !== 'string' || !key) throw new ListenError('netease_login_request_failed', 502);
        const image = await request('login_qr_create', { key, qrimg: true });
        if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(image.data?.qrimg || '')) throw new ListenError('netease_login_request_failed', 502);
        qr = { id: randomUUID(), key, expiresAt: now() + 180000 };
        return { ok: true, id: qr.id, qrImage: image.data.qrimg, expiresAt: qr.expiresAt };
    }
    async function qrCheck(id) {
        if (!qr || id !== qr.id || now() > qr.expiresAt) throw new ListenError('login_qr_expired', 409);
        const task = qr, body = await request('login_qr_check', { key: task.key });
        if (qr !== task) throw new ListenError('login_qr_expired', 409);
        if (body.code === 800) { qr = null; throw new ListenError('login_qr_expired', 409); }
        if (body.code === 801 || body.code === 802) return { ok: true, state: body.code === 801 ? 'waiting' : 'scanned' };
        if (body.code !== 803 || typeof body.cookie !== 'string' || !/(?:^|;\s*)MUSIC_U=/.test(body.cookie)) throw new ListenError('netease_login_request_failed', 502);
        const login = await request('login_status', { cookie: body.cookie });
        const profile = login.data?.profile || login.profile;
        if (!profile || !/^\d+$/.test(String(profile.userId || ''))) throw new ListenError('netease_login_request_failed', 502);
        const old = current(), value = { cookie: body.cookie, uid: String(profile.userId), nickname: String(profile.nickname || ''), inviterUid: old.inviterUid || '' };
        if (value.uid === value.inviterUid) value.inviterUid = '';
        await saveAccount(value); qr = null; await cookieChanged(value);
        return { ...status(), state: 'connected' };
    }
    async function setInviter(uid) {
        const value = current();
        if (!value.cookie) throw new ListenError('login_required', 409);
        if (!/^\d{1,20}$/.test(String(uid)) || String(uid) === value.uid) throw new ListenError('invalid_inviter_uid');
        const next = { ...value, inviterUid: String(uid) };
        await saveAccount(next); await cookieChanged(next);
        return status();
    }
    return { status, qrStart, qrCheck, setInviter, ready: () => status().ready, needsLease: () => !!qr && qr.expiresAt > now() };
}
