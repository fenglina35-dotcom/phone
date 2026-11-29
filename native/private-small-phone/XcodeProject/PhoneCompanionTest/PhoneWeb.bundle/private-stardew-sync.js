/* PRIVATE_STARDEW_SYNC_V1: private owner and role isolated Stardew bridge. */
window.NorthStardewApp = (() => {
    'use strict';
    const stateByRole = new Map();
    const oldHomeUrl = 'https://cozy-home-island-private.fenglinafeng328.chatgpt.site';
    let timer;
    let homeMode = 'stardew';

    const originalHome = APPRUN.cozyhome;
    function binding() {
        if (!privateNativeAppOn() || !gateOK() || !isMain() || !S.couple || !S.couple.cid) return null;
        const role = String(S.couple.cid), character = getC(role), account = String(actId() || '');
        const linked = companionState();
        if (!account || !character || character.deleted || character.blocked || !linked || !linked.linked) return null;
        const owner = {target:cloudId(), ownerSecret:companionOwnerSecret()};
        if (!owner.target || !owner.ownerSecret) return null;
        const resetAt = Number(character._memoryResetAt) || 0;
        return {role, account, owner, resetAt, root:S, home:cohabData(role), key:account+':'+role+':'+owner.target+':'+resetAt};
    }

    function session(key) {
        if (!stateByRole.has(key)) stateByRole.set(key, { snapshot: null, sending: false, packet: '', paired: false, error: '', queue: [], draining: false, active: null, message: '' });
        return stateByRole.get(key);
    }

    function stardewBindingStillCurrent(b) {
        const currentBinding = binding();
        return currentBinding && currentBinding.key === b.key && currentBinding.root === b.root && currentBinding.home === b.home && currentBinding.owner.ownerSecret === b.owner.ownerSecret;
    }

    async function rpc(b, action, cursor, packet) {
        return companionRpc('phone_stardew_owner', {
            p_target:b.owner.target, p_owner_secret:b.owner.ownerSecret,
            p_account:b.account, p_role:b.role, p_action:action, p_after:cursor, p_packet:packet,
            p_phone_zone:Intl.DateTimeFormat().resolvedOptions().timeZone
        });
    }

    function redraw(role, refreshCohab, force = false) {
        if (cur().p === 'stardewhome') {
            const settings = document.querySelector('.north-stardew details');
            const wasOpen = settings && settings.open;
            const scroller = document.querySelector('.north-stardew');
            const scrollTop = scroller ? scroller.scrollTop : 0;
            if (!force && settings && document.activeElement && settings.contains(document.activeElement) && document.activeElement.id === 'north-stardew-code') return;
            render();
            const refreshedSettings = document.querySelector('.north-stardew details');
            if (wasOpen && refreshedSettings) refreshedSettings.setAttribute('open', '');
            const refreshedScroller = document.querySelector('.north-stardew');
            if (refreshedScroller) refreshedScroller.scrollTop = scrollTop;
        }
        else if (refreshCohab && typeof _off !== 'undefined' && _off && _off.mode === 'cohab' && _off.id === role && !_off.busy)
            offRender();
    }

    function rememberPaired(key, value) {
        if (value) localStorage.setItem('north-stardew-linked:' + key, '1');
        else localStorage.removeItem('north-stardew-linked:' + key);
    }

    /* PRIVATE_STARDEW_MANUAL_QUEUE_V1: manual intent survives background work. */
    function operationLabel(action) {
        return action === 'pair' ? '生成配对码' : action === 'revoke' ? '解除配对' : '立即同步';
    }

    function operationStatus(b, state, message) {
        state.message = message;
        if (!stardewBindingStillCurrent(b)) return;
        const node = document.getElementById('north-stardew-operation');
        if (node) { node.textContent = message; node.hidden = !message; }
        const settings = document.querySelector('.north-stardew details');
        if (settings) settings.querySelectorAll('[data-stardew-action]').forEach(button => {
            const action = button.getAttribute('data-stardew-action');
            button.setAttribute('aria-busy', String(!!state.active && state.active.action === action ||
                state.queue.some(job => job.action === action)));
        });
    }

    function enqueueManual(b, state, action) {
        const tail = state.queue[state.queue.length - 1] || state.active;
        if (tail && tail.action === action && tail.binding.root === b.root && tail.binding.home === b.home)
            return tail.promise;
        let resolve;
        const promise = new Promise(done => { resolve = done; });
        const job = { binding:b, action, promise, resolve };
        const waiting = state.sending || state.draining;
        state.queue.push(job);
        operationStatus(b, state, waiting ? '已有操作处理中，' + operationLabel(action) + '已排队…' :
            '准备' + operationLabel(action) + '…');
        void drainManual(state);
        return promise;
    }

    async function drainManual(state) {
        if (state.draining || state.sending) return;
        state.draining = true;
        try {
            while (state.queue.length) {
                const job = state.queue.shift(), b = job.binding;
                state.active = job;
                if (!stardewBindingStillCurrent(b)) { job.resolve(false); continue; }
                try {
                    if (job.action === 'pair') {
                        operationStatus(b, state, '请确认生成新的配对码…');
                        const accepted = await uiConfirm('将当前角色的微信长期记忆和共同生活总结同步到现有私人云端，供配对的游戏读取；游戏对话和日记会回到这位角色的共同生活。不会上传模型密钥或完整微信聊天。是否继续？');
                        if (!stardewBindingStillCurrent(b)) { job.resolve(false); continue; }
                        if (!accepted) { operationStatus(b,state,'已取消生成配对码'); job.resolve(false); continue; }
                    }
                    job.resolve(await runOperation(b,state,job.action,true));
                } catch (error) {
                    if (stardewBindingStillCurrent(b)) operationStatus(b,state,operationLabel(job.action)+'失败，请重试');
                    job.resolve(false);
                } finally {
                    state.active = null;
                    if (stardewBindingStillCurrent(b)) operationStatus(b,state,state.message);
                }
            }
        } finally {
            state.draining = false;
        }
    }

    function sync(action = 'sync', manual = false) {
        const b = binding();
        if (!b) {
            if (manual) toast('请先连接私人伴生，并在情侣空间绑定当前角色。');
            return Promise.resolve(false);
        }
        const state = session(b.key);
        if (manual && ['pair','revoke','sync'].includes(action)) return enqueueManual(b,state,action);
        if (state.sending || state.draining || state.queue.length ||
            !state.paired && !localStorage.getItem('north-stardew-linked:' + b.key)) return Promise.resolve(false);
        return runOperation(b,state,action,false);
    }

    async function runOperation(b, state, action, manual) {
        if (!stardewBindingStillCurrent(b)) return false;
        if (action === 'sync' && !state.paired && !localStorage.getItem('north-stardew-linked:' + b.key)) {
            if (manual) operationStatus(b,state,'请先生成配对码，在游戏里连接这位角色。');
            return false;
        }
        if (manual) operationStatus(b,state,action === 'pair' ? '正在生成新的配对码…' :
            action === 'revoke' ? '正在解除配对…' : '正在同步…');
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
            if (action === 'pair' && (!response || response.linked !== true ||
                !/^[a-f0-9]{64}$/i.test(String(response.token || '')) ||
                !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(String(response.link || ''))))
                throw Error('未收到有效的新配对码，请重试');
            if (action === 'revoke' && (!response || response.linked !== false))
                throw Error('解除配对尚未获服务确认，请重试');
            const previous = state.snapshot;
            let cursor = action === 'pair' ? Math.max(0, Number(response.cursor) || 0) : home.stardewCursor || 0;
            if (action === 'pair') {
                home.stardewCursor = cursor;
                save(0);
                if (await saveNowAsync() === false) throw Error('配对尚未确认保存，请稍后重试');
                if (!stardewBindingStillCurrent(b)) return false;
            }
            state.snapshot = response;
            state.paired = response.linked === true;
            if (!state.paired) {
                state.code = '';
                const field = document.getElementById('north-stardew-code');
                if (field) field.value = '';
            }
            state.error = '';
            state.packet = state.paired && action !== 'leave' ? nextPacket : '';
            rememberPaired(b.key, state.paired);
            if (response.token && response.link) {
                const cloud = {url:companionCloudURL(), key:companionHeaders().apikey};
                const code = 'NS1.' + btoa(JSON.stringify({ link:response.link, token:response.token, url:cloud.url, key:cloud.key }));
                const field = document.getElementById('north-stardew-code');
                state.code = code;
                if (field) field.value = code;
            }

            if (action === 'leave' || action === 'revoke') {
                if (manual) operationStatus(b,state,'已解除配对');
                redraw(b.role, false, manual || !state.paired);
                return true;
            }

            let page = response;
            let imported = 0;
            do {
                if (!stardewBindingStillCurrent(b)) return;
                const count = action === 'pair' || action === 'leave' || action === 'revoke' ? 0 : NorthStardewData.importEvents(home, page.events);
                imported += count;
                if (count) home.stardewSummaryPending = true;
                const newCursor = Number(page.cursor);
                const advanced = Number.isSafeInteger(newCursor) && newCursor > cursor;
                if (advanced) {
                    cursor = newCursor;
                    home.stardewCursor = cursor;
                    save(0);
                    if (await saveNowAsync() === false) throw Error('同步记录尚未确认保存，游戏原记录仍保留，请稍后重试');
                }
                if (action !== 'sync' || (!page.events || page.events.length !== 50) || !advanced) break;
                page = await rpc(b, 'sync', cursor, null);
            } while (page.linked);
            if (manual && action === 'sync')
                toast(state.paired ? (imported ? '已同步 ' + imported + ' 条记录' : '已同步到最新') : '请先连接游戏');
            const statusChanged = NorthStardewData.active(previous) !== NorthStardewData.active(response) ||
                NorthStardewData.statusText(previous) !== NorthStardewData.statusText(response);
            if (manual) operationStatus(b,state,action === 'pair' ? '已生成新的配对码' : '同步已完成');
            redraw(b.role, imported > 0 || statusChanged, manual || !state.paired);
            return true;
        } catch (error) {
            if (!stardewBindingStillCurrent(b)) return;
            state.error = String(error.message || error);
            if (action === 'pair') {
                state.code = '';
                state.paired = false;
                state.packet = '';
                rememberPaired(b.key,false);
            }
            if (manual) { operationStatus(b,state,operationLabel(action)+'失败：'+state.error); toast(state.error); }
            redraw(b.role, false, manual);
            return false;
        } finally {
            state.sending = false;
            void drainManual(state);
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
        if (mode === '3d') { const b=binding();if(b&&isActive(b.role)){toast('请先在游戏端暂停同步，再进入 3D 小家');return;}if(typeof originalHome==='function')originalHome();return;}
        homeMode='stardew';render();
    }

    async function copyConnection(kind) {
        const b = binding(); if(!b)return;
        const text = kind === 'url' ? companionCloudURL() : session(b.key).code;
        if(!text) { toast('请先生成配对码');return; }
        const ok = await copyTextCompat(text);
        toast(ok ? (kind === 'url' ? '已复制私人服务地址' : '已复制配对码') : '复制未完成，请长按输入框复制');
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
                (b ? '<div class="north-stardew-actions"><button type="button" onclick="NorthStardewApp.sync(\'sync\',true)">立即补传</button>' +
                '<button type="button" onclick="NorthStardewApp.cohab()">共同生活</button></div>' : '') +
                '<details><summary>同步设置</summary><p>在游戏的 B → 小手机同步填写下方私人服务地址，再粘贴配对码。游戏继续使用它自己的角色设定和模型。</p>' +
                (b ? '<label for="north-stardew-url">私人服务地址</label><input id="north-stardew-url" readonly value="'+esc(companionCloudURL())+'" onfocus="this.select()">' : '') +
                (b ? '<div class="north-stardew-actions"><button type="button" onclick="NorthStardewApp.copyConnection(\'url\')">复制地址</button>' +
                '<button type="button" data-stardew-action="pair" onclick="NorthStardewApp.sync(\'pair\',true)">生成配对码</button>' +
                '<button type="button" data-stardew-action="revoke" onclick="NorthStardewApp.sync(\'revoke\',true)">解除配对</button></div>' :
                '<p>请先绑定当前角色的情侣空间。</p>') +
                '<p id="north-stardew-operation" role="status" aria-live="polite"' + (state && state.message ? '' : ' hidden') + '>' + esc(state && state.message || '') + '</p>' +
                (state && state.code ? '<label for="north-stardew-code">游戏配对码</label><input id="north-stardew-code" readonly value="' +
                esc(state.code) + '" onfocus="this.select()">' : '') +
                (state && state.error ? '<p role="status">' + esc(state.error) + '</p>' : '') + '</details></div>') + '</div></section>';
    }

    function begin() {
        if (timer) return;
        timer = setInterval(() => {
            if (document.visibilityState === 'visible') void sync();
        }, 18000);
        document.addEventListener('visibilitychange', () => {
            void sync(document.visibilityState === 'visible' ? 'sync' : 'leave');
        });
        void sync();
    }

    APPRUN.cozyhome = open;
    setTimeout(begin, 1000);
    return { open, switchMode, markup, sync, status, statusForHome, isActive, beforeLocalTurn, begin, cohab, copyConnection };
})();
