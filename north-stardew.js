/* Public North app entry and role-scoped Stardew sync. */
window.NorthStardewApp = (() => {
    'use strict';
    const stateByRole = new Map();
    const oldHomeUrl = 'https://cozy-home-island-private.fenglinafeng328.chatgpt.site';
    let timer;
    let homeMode = 'stardew';

    function binding() {
        if (typeof privateNativeAppOn !== 'function' || privateNativeAppOn() || (!S.couple || !S.couple.cid) ||
            !getC(S.couple.cid) || typeof NorthPublicRuntime === 'undefined') return null;
        const role = String(S.couple.cid);
        const account = String(actId() || '');
        if (!account) return null;
        try {
            const owner = NorthPublicRuntime.profile();
            return { role, account, owner, key: account + ':' + role + ':' + owner.target };
        } catch {
            return null;
        }
    }

    function session(key) {
        if (!stateByRole.has(key)) stateByRole.set(key, { snapshot: null, sending: false, packet: '', paired: false, error: '' });
        return stateByRole.get(key);
    }

    function stardewBindingStillCurrent(b) {
        const currentBinding = binding();
        return currentBinding && currentBinding.key === b.key;
    }

    async function rpc(b, action, cursor, packet) {
        const cloud = NorthPublicRuntime.config;
        const request = await fetchT(cloud.url + '/rest/v1/rpc/phone_stardew_owner', {
            method: 'POST', headers: { apikey: cloud.key, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                p_target: b.owner.target, p_owner_secret: b.owner.ownerSecret,
                p_account: b.account, p_role: b.role, p_action: action, p_after: cursor, p_packet: packet,
                p_phone_zone: Intl.DateTimeFormat().resolvedOptions().timeZone
            })
        }, 12000);
        if (!request.ok) throw new Error(request.status === 401 || request.status === 403
            ? '请先在公开 North 配对当前角色。' : '同步服务暂时不可用。');
        return request.json();
    }

    function redraw(role, refreshCohab) {
        if (cur().p === 'stardewhome') {
            const settings = document.querySelector('.north-stardew details');
            const wasOpen = settings && settings.open;
            if (settings && document.activeElement && settings.contains(document.activeElement) && document.activeElement.id === 'north-stardew-code') return;
            render();
            const refreshedSettings = document.querySelector('.north-stardew details');
            if (wasOpen && refreshedSettings) refreshedSettings.setAttribute('open', '');
        }
        else if (refreshCohab && typeof _off !== 'undefined' && _off && _off.mode === 'cohab' && _off.id === role && !_off.busy)
            offRender();
    }

    function rememberPaired(key, value) {
        if (value) localStorage.setItem('north-stardew-linked:' + key, '1');
        else localStorage.removeItem('north-stardew-linked:' + key);
    }

    async function sync(action = 'sync', manual = false) {
        const b = binding();
        if (!b) {
            if (manual) toast('请在公开 North 绑定当前的共同生活角色。');
            return;
        }
        const state = session(b.key);
        if (state.sending || (!manual && !state.paired && !localStorage.getItem('north-stardew-linked:' + b.key))) return;
        state.sending = true;
        try {
            const home = cohabData(b.role);
            const character = getC(b.role);
            const remembered = memoryList(character, b.account).filter(row => {
                const accountMeta = character._memoryMeta && character._memoryMeta[b.account];
                const entry = accountMeta && accountMeta[memoryNorm(row)];
                const expiresAt = entry && entry.expiresAt;
                return !expiresAt || expiresAt > Date.now();
            }).map(memoryText);
            const nextPacket = JSON.stringify(NorthStardewData.makePacket(remembered, home.summaries));
            const response = await rpc(b, action, home.stardewCursor || 0,
                action !== 'leave' && action !== 'revoke' && (manual || state.packet !== nextPacket) ? JSON.parse(nextPacket) : null);
            if (!stardewBindingStillCurrent(b)) return;
            const previous = state.snapshot;
            state.snapshot = response;
            state.paired = response.linked === true;
            if (!state.paired) state.code = '';
            state.error = '';
            state.packet = state.paired && action !== 'leave' ? nextPacket : '';
            rememberPaired(b.key, state.paired);
            if (response.token && response.link) {
                const code = 'NS1.' + btoa(JSON.stringify({ link: response.link, token: response.token }));
                const field = document.getElementById('north-stardew-code');
                state.code = code;
                if (field) field.value = code;
            }

            let cursor = home.stardewCursor || 0;
            let page = response;
            let imported = 0;
            do {
                if (!stardewBindingStillCurrent(b)) return;
                const count = NorthStardewData.importEvents(home, page.events);
                imported += count;
                if (count) home.stardewSummaryPending = true;
                const newCursor = Number(page.cursor);
                const advanced = Number.isSafeInteger(newCursor) && newCursor > cursor;
                if (advanced) {
                    cursor = newCursor;
                    home.stardewCursor = cursor;
                    save(0);
                }
                if (action !== 'sync' || (!page.events || page.events.length !== 50) || !advanced) break;
                page = await rpc(b, 'sync', cursor, null);
            } while (page.linked);
            if (manual && action === 'sync')
                toast(state.paired ? (imported ? '已同步 ' + imported + ' 条记录' : '已同步到最新') : '请先连接游戏');
            const statusChanged = NorthStardewData.active(previous) !== NorthStardewData.active(response) ||
                NorthStardewData.statusText(previous) !== NorthStardewData.statusText(response);
            redraw(b.role, imported > 0 || statusChanged);
        } catch (error) {
            if (!stardewBindingStillCurrent(b)) return;
            state.error = String(error.message || error);
            if (manual) toast(state.error);
            redraw(b.role, false);
        } finally {
            state.sending = false;
        }
    }

    function current(id) {
        if (!stateByRole.size || !id || String(S.couple && S.couple.cid) !== String(id)) return null;
        const b = binding();
        return b && b.role === String(id) ? session(b.key).snapshot : null;
    }

    function isActive(id) { return NorthStardewData.active(current(id)); }

    function status(id) {
        return document.visibilityState === 'visible' ? NorthStardewData.statusText(current(id)) : '';
    }

    function statusForHome(home) {
        const b = binding();
        return b && S.cohabitation && S.cohabitation.homes && S.cohabitation.homes[b.role] === home ? status(b.role) : '';
    }

    function beforeLocalTurn(id, home) {
        if (!home || !home.stardewSummaryPending) return;
        home.stardewSummaryPending = false;
        save(0);
        void cohabMaybeSummarize(id, home);
    }

    function open() {
        homeMode = 'stardew';
        go('stardewhome');
        void sync();
    }

    function switchMode(mode) {
        homeMode = mode === '3d' ? '3d' : 'stardew';
        render();
    }

    function cohab() {
        const b = binding();
        if (b) cohabEnter(b.role);
    }

    function markup() {
        const b = binding(), state = b ? session(b.key) : null, snapshot = state && state.snapshot;
        const active = NorthStardewData.active(snapshot);
        return '<section class="north-stardew"><div class="north-stardew-frame">' +
            '<div class="north-stardew-top"><button type="button" onclick="back()">返回</button><h2>温馨小家</h2></div>' +
            '<nav aria-label="小家模式"><button type="button" aria-pressed="' + (homeMode === 'stardew') +
            '" onclick="NorthStardewApp.switchMode(\'stardew\')">星露谷</button><button type="button" aria-pressed="' +
            (homeMode === '3d') + '" onclick="NorthStardewApp.switchMode(\'3d\')">3D 小家</button></nav>' +
            (homeMode === '3d' ? '<div class="north-stardew-panel"><a href="' + oldHomeUrl +
                '" target="_blank" rel="noopener noreferrer">打开 3D 温馨小家</a></div>' :
                '<div class="north-stardew-cover" aria-hidden="true"></div><div class="north-stardew-panel">' +
                '<strong>' + (active ? '游戏同步中' : snapshot && snapshot.linked ? '同步已暂停' : '尚未连接游戏') +
                '</strong><p>' + esc(status(b && b.role) || '从游戏的 B 键日志页开启同步。') + '</p>' +
                (b ? '<button type="button" onclick="NorthStardewApp.sync(\'sync\',true)">立即补传</button> ' +
                '<button type="button" onclick="NorthStardewApp.cohab()">共同生活</button>' : '') +
                '<details><summary>同步设置</summary><p>在游戏的 B → 小手机同步粘贴配对码。运行中的游戏负责生成回复。</p>' +
                (b ? '<button type="button" onclick="NorthStardewApp.sync(\'pair\',true)">生成配对码</button> ' +
                '<button type="button" onclick="NorthStardewApp.sync(\'revoke\',true)">解除配对</button>' :
                '<p>请先绑定当前角色的情侣空间。</p>') +
                (state && state.code ? '<label for="north-stardew-code">游戏配对码</label><input id="north-stardew-code" readonly value="' +
                esc(state.code) + '" onfocus="this.select()">' : '') +
                (state && state.error ? '<p role="status">' + esc(state.error) + '</p>' : '') + '</details></div>') + '</div></section>';
    }

    function begin() {
        if (timer || privateNativeAppOn()) return;
        timer = setInterval(() => {
            if (document.visibilityState === 'visible') void sync();
        }, 18000);
        document.addEventListener('visibilitychange', () => {
            void sync(document.visibilityState === 'visible' ? 'sync' : 'leave');
        });
        void sync();
    }

    return { open, switchMode, markup, sync, status, statusForHome, isActive, beforeLocalTurn, begin, cohab };
})();
