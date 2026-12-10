import { randomUUID } from 'node:crypto';
import { ListenError } from './core.mjs';

/* Owner-initiated NetEase login only. The account cookie is persisted by the encrypted store. */
export function createNeteaseAccount({ api, directRequest, getAccount, saveAccount, cookieChanged = async () => {}, now = Date.now }) {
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
    function dailyNoteScope() {
        const { cookie, uid, inviterUid } = current();
        return cookie && /^\d{1,20}$/.test(uid || '') && /^\d{1,20}$/.test(inviterUid || '') && uid !== inviterUid
            ? { uid, inviterUid } : null;
    }
    async function hasFriend(value, list) {
        for (let offset = 0; offset < 1000; offset += 100) {
            const body = await request(list === 'follow' ? 'user_follows' : 'user_followeds',
                { uid: value.uid, limit: 100, offset, cookie: value.cookie });
            const people = body[list];
            if (body.code !== 200 || !Array.isArray(people)) return false;
            if (people.some(row => String(row.userId) === value.inviterUid)) return true;
            if (body.more !== true || !people.length) break;
        }
        return false;
    }
    async function canShareDailyNote({ uid, inviterUid }) {
        const value = current(), scope = dailyNoteScope();
        if (!directRequest || !scope || scope.uid !== uid || scope.inviterUid !== inviterUid) return false;
        const [roleFollows, ownerFollows] = await Promise.all([
            hasFriend(value, 'follow'), hasFriend(value, 'followeds')
        ]);
        return current() === value && roleFollows && ownerFollows;
    }
    async function publishDailyNote({ uid, inviterUid, uuid, title, text }) {
        const value = current();
        if (!await canShareDailyNote({ uid, inviterUid }) || value !== current()) return false;
        const options = { cookie: value.cookie, crypto: 'eapi', domain: 'https://interface3.music.163.com' };
        let published;
        try {
            published = await directRequest('/api/note/share/friends/resource', {
                uuid, title, msg: text, type: 'noresource', addComment: false, privacySetting: '6', socialSpaceVisible: 1
            }, options);
        } catch (error) {
            // The pinned client can reject with NetEase's actual application response.
            // Network errors are ambiguous and cannot authorize another write.
            published = error;
        }
        if (current() !== value) return false;
        const eventId = published?.body?.id;
        const events = await directRequest('/api/event/get/' + uid, {
            getcounts: true, time: -1, limit: 15, total: false, fromRN: 'true'
        }, options);
        if (current() !== value || events?.body?.code !== 200 || !Array.isArray(events.body.events)) return false;
        const event = events.body.events.find(row => {
            if (String(row.user?.userId) !== uid ||
                !(row.uuid === uuid || eventId && String(row.id) === String(eventId))) return false;
            try {
                return JSON.parse(row.json).msg === text;
            } catch { return false; }
        });
        if (!event) {
            const code = published?.body?.code;
            // Explicit invalid-request or rate-limit rejection with no post receipt.
            // A successful/unknown write, login or audience error never qualifies.
            return !eventId && (code === 400 || code === 429) ? 'retryable' : false;
        }
        if (String(event.privacySetting) !== '6' || Number(event.type) !== 39) {
            // Retract only the exact note just created by this account if the service
            // returns the wrong audience or post type. Never repeat the publish.
            if (/^\d{1,20}$/.test(String(event.id))) {
                await request('event_del', { evId: String(event.id), cookie: value.cookie }).catch(() => {});
            }
            return false;
        }
        return true;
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
    async function ownsActiveRoom(realtime) {
        const value = current();
        if (!value.cookie || !/^\d+$/.test(value.inviterUid || '') || !/^\d+$/.test(value.uid || '')) return false;
        const body = await request('listentogether_status', { cookie: value.cookie });
        const info = body.data?.roomInfo;
        if (current() !== value || body.code !== 200 || body.data?.inRoom !== true ||
            String(info?.roomId) !== realtime.roomId || String(info.chatRoomId) !== realtime.chatRoomId ||
            String(info.creatorId) !== value.inviterUid || !Array.isArray(info.roomUsers)) return false;
        const members = new Set(info.roomUsers.map(member => String(member.userId)));
        return members.has(value.uid) && members.has(value.inviterUid);
    }
    async function readRoomSong(room) {
        const account = current();
        if (!await ownsActiveRoom(room) || current() !== account) return null;
        const body = await request('listentogether_sync_playlist_get', { roomId: room.roomId, cookie: account.cookie });
        const songId = String(body.data?.playCommand?.targetSongId ?? '');
        return current() === account && body.code === 200 && /^\d{1,20}$/.test(songId) ? songId : null;
    }
    async function playlistTracks(playlistId, value) {
        if (!value.cookie || !/^\d{1,20}$/.test(value.inviterUid || '') || !/^\d{1,20}$/.test(playlistId)) return null;
        const body = await request('playlist_detail', { id: playlistId, cookie: value.cookie });
        const playlist = body.playlist;
        if (current() !== value || body.code !== 200 || String(playlist?.id) !== playlistId ||
            String(playlist.creator?.userId ?? playlist.userId) !== value.inviterUid ||
            !Array.isArray(playlist.trackIds)) return null;
        return playlist.trackIds;
    }
    async function readSharedPlaylist(playlistId, query) {
        const value = current();
        const tracks = await playlistTracks(playlistId, value);
        if (!tracks || current() !== value) return null;
        const totalTracks = tracks.length;
        if (query.kind === 'count') return { status: 'verified', totalTracks };
        if (query.songId) {
            const position = tracks.findIndex(row => String(row.id) === query.songId) + 1;
            return { status: position ? 'verified' : 'not_in_playlist', totalTracks, ...(position ? { position } : {}) };
        }
        let entries;
        if (query.kind === 'index') {
            if (query.position > totalTracks) return { status: 'index_out_of_range', totalTracks, position: query.position };
            entries = [{ id: String(tracks[query.position - 1].id), position: query.position }];
        } else if (query.kind === 'title') {
            const normalize = text => String(text || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
            const search = await request('cloudsearch', { keywords: query.title, type: 1, limit: 30, cookie: value.cookie });
            if (current() !== value || search.code !== 200 || !Array.isArray(search.result?.songs)) return null;
            const ids = new Set(search.result.songs.filter(song => normalize(song.name) === normalize(query.title)).map(song => String(song.id)));
            entries = tracks.flatMap((track, index) => ids.has(String(track.id)) ?
                [{ id: String(track.id), position: index + 1 }] : []).slice(0, 12);
            if (!entries.length) return { status: 'title_unconfirmed', title: query.title, totalTracks };
        } else {
            entries = tracks.slice(0, query.limit).map((track, index) => ({ id: String(track.id), position: index + 1 }));
        }
        if (!entries.length) return { status: 'verified', totalTracks, songs: [] };
        const result = await request('song_detail', { ids: entries.map(entry => entry.id).join(','), cookie: value.cookie });
        if (current() !== value || result.code !== 200 || !Array.isArray(result.songs)) return null;
        const songs = new Map(result.songs.map(song => [String(song.id), song]));
        const ordered = entries.flatMap(entry => {
            const song = songs.get(entry.id);
            return song?.name ? [{ position: entry.position, title: song.name,
                artist: (song.ar || []).map(artist => artist.name).join(' / ') }] : [];
        });
        if (!ordered.length) return null;
        return { status: 'verified', totalTracks, songs: ordered,
            ...(query.kind === 'list' && entries.length < totalTracks ? { hasMore: true } : {}),
            ...(ordered.length !== entries.length ? { partial: true } : {}) };
    }
    async function sharedSongChoices(playlistId, currentSongId, limit) {
        const value = current();
        const tracks = await playlistTracks(playlistId, value);
        if (!tracks) return null;
        const ids = [...new Set(tracks.map(row => String(row.id)).filter(id => /^\d{1,20}$/.test(id)))];
        const pool = ids.length > 1 ? ids.filter(id => id !== currentSongId) : ids;
        const selected = [];
        while (selected.length < limit && pool.length) selected.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
        if (!selected.length) return [];
        const result = await request('song_detail', { ids: selected.join(','), cookie: value.cookie });
        if (current() !== value || result.code !== 200 || !Array.isArray(result.songs)) return null;
        const songs = new Map(result.songs.map(song => [String(song.id), song]));
        return selected.flatMap(id => {
            const song = songs.get(id);
            return song ? [{ id, name: song.name, artist: (song.ar || []).map(artist => artist.name).join(' / '),
                playlistPosition: tracks.findIndex(track => String(track.id) === id) + 1 }] : [];
        });
    }
    async function collectSong(playlistId, songId, stillPlaying, shouldLike = true) {
        const value = current();
        if (!value.cookie || !/^\d{1,20}$/.test(value.inviterUid || '') ||
            !/^\d{1,20}$/.test(playlistId) || !/^\d{1,20}$/.test(songId)) return null;
        const stillCurrent = () => current() === value && stillPlaying();
        const call = (name, args) => request(name, { ...args, cookie: value.cookie });
        const findPosition = rows => rows.findIndex(row => String(row.id) === songId) + 1;
        if (!stillCurrent()) return null;
        const before = await playlistTracks(playlistId, value);
        if (!before || !stillCurrent()) return null;
        let position = findPosition(before), totalTracks = before.length;
        const alreadyInPlaylist = position > 0;
        if (!alreadyInPlaylist) {
            try { await call('playlist_tracks', { pid: playlistId, op: 'add', tracks: songId }); }
            catch (_) { /* Check whether the write reached NetEase before proceeding. */ }
            if (!stillCurrent()) return null;
            const after = await playlistTracks(playlistId, value);
            if (!after) return null;
            position = findPosition(after);
            if (!position) return null;
            totalTracks = after.length;
        }
        let liked = false;
        if (shouldLike && stillCurrent()) {
            try { liked = (await call('like', { id: songId, like: true })).code === 200; }
            catch (_) { /* The confirmed playlist write remains valid. */ }
        }
        return { alreadyInPlaylist, liked, position, totalTracks };
    }
    return { status, qrStart, qrCheck, setInviter, collectSong, sharedSongChoices, readSharedPlaylist, ownsActiveRoom, readRoomSong, dailyNoteScope, canShareDailyNote, publishDailyNote, ready: () => status().ready, needsLease: () => !!qr && qr.expiresAt > now() };
}
