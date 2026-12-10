import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { main } from './server.mjs';
import { createNeteaseAccount } from './account.mjs';

// The pinned upstream is a dependency inside the image, never a second workspace checkout.
let upstream = null, application;
async function restart(account) {
    const old = upstream; upstream = null;
    if (old) {
        old.kill('SIGTERM');
        await Promise.race([new Promise(resolve => old.once('exit', resolve)), new Promise(resolve => setTimeout(resolve, 5000))]);
        if (old.exitCode == null) old.kill('SIGKILL');
    }
    if (!account?.cookie || !account.inviterUid) return;
    const child = spawn(process.execPath, ['/opt/ncm/dist/src/server.js'], { cwd: '/opt/ncm', stdio: 'ignore',
        env: { ...process.env, PORT: '8787', BRIDGE_AI_BACKEND: 'chatgpt', BRIDGE_DB_PATH: '/tmp/netease-bridge.sqlite',
            TOGETHER_ENABLED: 'true', NETEASE_COOKIE: account.cookie, NETEASE_INVITER_UID: account.inviterUid } });
    upstream = child;
    child.once('error', () => { if (upstream === child) { application?.stop(); process.exitCode = 1; } });
    child.once('exit', () => { if (upstream === child) { application?.stop(); process.exitCode = 1; } });
}
function exit() { application?.stop(); upstream?.kill('SIGTERM'); }
try {
    const require = createRequire(import.meta.url), api = require('/opt/ncm/node_modules/NeteaseCloudMusicApi');
    const directRequest = require('/opt/ncm/node_modules/NeteaseCloudMusicApi/util/request.js');
    application = await main(process.env, { createAccount: async options => {
        const account = createNeteaseAccount({ ...options, api, directRequest, cookieChanged: async value => { await restart(value); options.upstreamRestarted(); } });
        await restart(options.getAccount()); return account;
    } });
} catch { upstream?.kill('SIGTERM'); process.exitCode = 1; }
process.once('SIGTERM', exit); process.once('SIGINT', exit);
