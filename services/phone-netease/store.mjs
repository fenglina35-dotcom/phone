import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { dailyNoteAlarm, ListenError } from './core.mjs';

/* The persistent backend sees ciphertext only, including delegated model credentials. */
export function encryptedStore({ key, read, write }) {
    const secret = Buffer.from(String(key || ''), 'base64');
    if (secret.length !== 32) throw new ListenError('state_key_not_configured', 503);
    return {
        async load() {
            const value = await read();
            if (value == null) return null;
            try {
                if (value.version !== 1) throw new Error();
                const decipher = createDecipheriv('aes-256-gcm', secret, Buffer.from(value.iv, 'base64'));
                decipher.setAuthTag(Buffer.from(value.tag, 'base64'));
                const raw = Buffer.concat([decipher.update(Buffer.from(value.data, 'base64')), decipher.final()]);
                return JSON.parse(raw.toString());
            } catch { throw new ListenError('state_integrity_failed', 503); }
        },
        async save(value) {
            const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', secret, iv);
            const data = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
            const timer = !value.session?.closed && value.session?.sleepTimer;
            const sleepAt = timer && !timer.failed ? (timer.retryAt ?? timer.deadline) : null;
            const noteAt = dailyNoteAlarm(value.session);
            const alarmAt = sleepAt && noteAt ? Math.min(sleepAt, noteAt) : sleepAt || noteAt;
            await write({ version: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64'), alarmAt });
        }
    };
}

export function remoteState({ url, token, fetcher = fetch }) {
    const endpoint = new URL(url);
    if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) throw new ListenError('state_url_not_configured', 503);
    async function request(method, body) {
        try {
            const response = await fetcher(endpoint.href, { method, redirect: 'error',
                headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(15000) });
            if (!response.ok) throw new Error();
            return await response.json();
        } catch { throw new ListenError('state_storage_unavailable', 503); }
    }
    return { read: () => request('GET'), write: value => request('PUT', value) };
}
