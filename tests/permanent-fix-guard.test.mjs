import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Every release must carry these repairs. They are user-visible fixes that were
// paid for with real debugging, and at least one of them has already been lost
// once: the v1235/iOS356 cohab schedule-sync repair was never committed, reached
// a device only because a packaging script read the working tree, and silently
// disappeared from v1246 onward when packages were built from a clean checkout.
// Losing a fix looks exactly like a new bug to the user, so a missing marker here
// is a release blocker, never something to "fix later".
//
// Adding to this list is expected. Removing an entry is only correct when the
// feature it guards is genuinely gone; if a refactor moves a marker, update the
// marker in the same commit that moves the code, and say so in the commit body.

const read = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const WEB = 'app.js';
test('private windowsill home toggle remains available after disabling 3D',()=>{
 const source=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-couple-windowsill.js');
 assert.ok(source.includes('PRIVATE_WINDOWSILL_HOME_TOGGLE_V1'));
});

test('secret visibility and bounded model probes are retained in both builds',()=>{
 for(const file of [WEB,'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js']){
  const source=read(file);assert.ok(source.includes('SECRET_FIELD_EYE_V1'),file);assert.ok(source.includes('MODEL_PROBE_SHORT_REPLY_V1'),file);
 }
});

test('public North local view cannot overwrite a remote lock with cached UI state', () => {
  const publicDir = 'native/public-north-review/PhoneCompanionTest/PhoneCompanionTest/';
  const content = read(publicDir + 'ContentView.swift');
  assert.match(content, /PUBLIC_MANUAL_LOCK_STATE_V1/);
  assert.match(content, /private func reloadManualLocksFromStore\(\)\s*\{\s*lockedAppTokens = manualLockStore\.shield\.applications \?\? \[\]/);
  const task = content.slice(content.indexOf('.task {'), content.indexOf('.onReceive(', content.indexOf('.task {')));
  assert.match(task, /reloadManualLocksFromStore\(\)/);
  assert.doesNotMatch(task, /applyManualLocks\(\)/);
  assert.match(read(publicDir + 'CompanionSyncView.swift'), /name: \.companionManualLocksDidChange/);
});

test('private owner-pasted Screen Time records remain separate from native telemetry',()=>{for(const prefix of ['native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const js=read(prefix+'phone-shortcuts.js');for(const marker of ['window.PhoneScreenTimeImport','cou_shortcut_screen_time','roleAccess:p.consent',"source:'ios-shortcut'",'r.date!==day()','id.account===p.account'])assert(js.includes(marker));assert(!js.includes('st.screenTimeSec=value'));}});
const PRIVATE_DIR = 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/';
const PRIVATE = PRIVATE_DIR + 'app.js';
test('private NetEase companion keeps one role, delayed songs, saved receipts and separate credentials',()=>{
 const data=read(PRIVATE_DIR+'private-netease-data.js'),client=read(PRIVATE_DIR+'private-netease-sync.js');
 for(const source of [data,client])assert(source.includes('PRIVATE_NETEASE_LISTEN_V1'));
 for(const entry of ['index.html','小手机.html'])for(const name of ['private-netease-data.js','private-netease-sync.js'])assert(read(PRIVATE_DIR+entry).includes(name));
 for(const marker of ['NorthNeteaseApp.beforeChat(c)','NorthNeteaseApp.prompt(c)','NorthNeteaseApp.historyContent'])assert(read(PRIVATE).includes(marker),marker);
 assert(!read(WEB).includes('NorthNeteaseApp'));
 for(const marker of ['saveNowAsync','ackCursor','_memoryResetAt','state.memoryResetAt','recover','accountOpen','netease_listen'])assert(client.includes(marker),marker);
 assert(client.includes('PRIVATE_NETEASE_DIRECT_TURN_V1'));
 assert(client.includes('PRIVATE_NETEASE_START_TRAILER_V1'));
 assert(client.includes('PRIVATE_NETEASE_MANUAL_START_V1'));
 assert(client.includes('PRIVATE_NETEASE_SPOKEN_STOP_V1'));
 assert(read(PRIVATE).includes('NorthNeteaseApp.roleReply(messages,ctx'));
 assert(read(PRIVATE).includes('PRIVATE_NETEASE_RECEIPT_REASON_V1'));
 assert(read(PRIVATE).includes('PRIVATE_NETEASE_AUDIO_FOCUS_V1'));
 assert(!read(WEB).includes('NorthNeteaseApp.roleReply(messages,ctx'));
 const core=read('services/phone-netease/core.mjs');
 for(const marker of ['operation_result_unknown','unsynced_history','delete s.snapshot.modelPlan','await this.persist()','songReady'])assert(core.includes(marker),marker);
 assert(read('services/phone-netease/model.mjs').includes('!allowedOrigins.includes(url.origin)'));
 assert(read('services/phone-netease/store.mjs').includes('aes-256-gcm'));
});
test('private account sync retains automatic content hydration, scoped native stores and encrypted MCP management',()=>{
 const client=read(PRIVATE_DIR+'private-device-sync-client.js'),core=read(PRIVATE_DIR+'private-device-sync.js');
 for(const entry of ['index.html','小手机.html'])for(const name of ['private-device-sync.js','private-device-sync-client.js'])assert(read(PRIVATE_DIR+entry).includes(name),entry+' missing '+name);
 for(const marker of ['NorthPrivateDeviceSyncClient','createClient','retainLocal','account.sync','turn.acquire'])assert((client+core).includes(marker),marker);
 const native=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift');
 for(const marker of ['account.sync','account.mcp','installationId','PrivateNativeStorageScope'])assert(native.includes(marker),marker);
 assert(read('supabase/functions/phone-mcp-vault/core.mjs').includes('PRIVATE_MCP_ACCOUNT_V1'));
 assert(read('supabase/migrations/202611170001_private_phone_device_sync.sql').includes('retired_sessions'));
 for(const marker of ['PRIVATE_ACCOUNT_BOOT_IDENTITY_V2','PRIVATE_CORE_SOURCE_GUARD_V1','PRIVATE_CORE_LINEAGE_V1'])assert(read(PRIVATE).includes(marker),marker);
 assert(core.includes('PRIVATE_SYNC_LOCAL_DELETION_V2'));
 assert(core.includes('PRIVATE_SYNC_LOCAL_COLLECTION_V1'));
 assert(read('supabase/functions/phone-device-sync/core.mjs').includes('PRIVATE_SYNC_QUIET_CHECK_V1'));
 assert(client.includes('PRIVATE_DEVICE_REVOKED_GATE_V1')&&client.includes('privatePhoneSyncDevicesOpen'));
 for(const marker of ['PRIVATE_SYNC_NONBLOCKING_V1','PRIVATE_REPLY_ATTEMPT_OWNERSHIP_V1','PRIVATE_ACCOUNT_CRITICAL_MEDIA_V1','PRIVATE_MEDIA_READ_LANE_V1','PRIVATE_AUTH_SESSION_RETENTION_V1','PRIVATE_ACCOUNT_STATUS_SETTINGS_ONLY_V1','PRIVATE_SYNC_CHANGE_DRIVEN_V1','PRIVATE_SYNC_REFRESH_RETAIN_CONTEXT_V1','PRIVATE_BACKUP_DETAILS_EXPANSION_V1','PRIVATE_ACCOUNT_DIALOG_THEME_V1','PRIVATE_TRUSTED_LOCAL_RESUME_V1','PRIVATE_MANUAL_OFFLINE_REPLY_V1'])assert(client.includes(marker),marker);
 assert(read('desk-pet.js').includes('PRIVATE_SECONDARY_AUTOMATIC_STATE_V1'));
 assert(read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/desk-pet.js').includes('PRIVATE_SECONDARY_AUTOMATIC_STATE_V1'));
 assert(read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-device-sync.js').includes('PRIVATE_SYNC_SEED_CHECKPOINT_V1'));
 assert(native.includes('PRIVATE_ACCOUNT_ATOMIC_CREDENTIAL_V1'));
 assert(native.includes('PRIVATE_SYNC_STRUCTURED_FAILURE_V1'));
 assert(read(PRIVATE).includes('MCP_VERIFY_SYNC_STAGE_V1'));
 for(const file of [WEB,PRIVATE])assert(read(file).includes('MCP_VERIFIED_CONNECTION_RETAIN_V1'));
 assert(read('supabase/functions/phone-mcp-vault/core.mjs').includes('PRIVATE_MCP_AUTH_OUTAGE_V1'));
 assert(read('supabase/functions/phone-mcp-vault/core.mjs').includes('PRIVATE_MCP_LEGACY_EXP_V1'));
 assert(native.includes('PRIVATE_STORAGE_SOURCE_COLLISION_V1'));
 assert(native.includes('PRIVATE_NATIVE_CORE_CAS_V1'));
 assert(read('supabase/migrations/202611170003_private_phone_primary_device.sql').includes('PRIVATE_PRIMARY_DEVICE_V1'));
 for(const marker of ['PRIVATE_SYNC_GENERATION_V2','PRIVATE_REVOKED_BACKUP_SESSION_V1'])assert(read('supabase/migrations/202611170003_private_phone_primary_device.sql').includes(marker));
});
test('private Sky role channel retains scoped pairing, hidden metadata and both entry points',()=>{
 const source=read(PRIVATE_DIR+'private-sky-sync.js');
 for(const marker of ['SKY_ROLE_SYNC_V1','resolveBinding','preparePhone','historyContent','sceneVersion','sentSignature'])assert(source.includes(marker));
 for(const entry of ['index.html','小手机.html'])assert(read(PRIVATE_DIR+entry).includes('private-sky-sync.js?v=1'));
 assert(source.includes("state.me&&state.me.active||'main'"));
 assert(!source.includes("includes('虚空间')"));
 assert(read(PRIVATE).includes('NorthSkyRoleSync.preparePhone(c)'));
 assert(read(PRIVATE).includes("_ms[i]._skySource!=='sky'"));
 assert(!read(WEB).includes('NorthSkyRoleSync.preparePhone(c)'));
});
const DELIVERY = 'delivery.js';
const PRIVATE_DELIVERY = PRIVATE_DIR + 'delivery.js';

const count = (source, marker) => source.split(marker).length - 1;

// scope: 'both' must hold in the web core and the private bundle; 'private' only
// applies to the private bundle, where the native shell needs the extra guard;
// 'web' is a repair released to the browser ahead of the private bundle. When a
// 'web' entry is later synced into the private bundle, move it to 'both' in the
// same commit that syncs it.
const PERMANENT_FIXES = [
  {release:"private v1970 / web v1971",scope:"both",least:1,name:"主动邀请卡有实际发出时间，恢复不移到最前",marker:"ROLEPLAY_INVITE_TIME_V1"},
  {release:"private v1970 / web v1971",scope:"both",least:1,name:"明确转账历史描述还原卡片，普通叙述不执行",marker:"TRANSFER_DESCRIPTION_CARD_V1"},
  {release:"private v1970 / web v1971",scope:"both",least:1,file:"gift-effects.js",name:"长礼物名称完整换行保留礼盒外观",marker:"GIFT_LONG_TITLE_WRAP_V1"},
  {release:"private v1945 / web v1946",scope:"private",least:1,name:"本机启动实时状态差异须确认并保留两份原件",marker:"PRIVATE_CORE_RUNTIME_REVIEW_V1"},
  {release:"private v1945 / web v1946",scope:"private",least:1,name:"旧镜像迟到提交不能覆盖已完成的新存档",marker:"PRIVATE_CORE_MIRROR_CAS_V1"},
  {release:"private v1945 / web v1946",scope:"web",file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift",least:1,name:"多个原生桥共用存档CAS原子队列",marker:"PRIVATE_NATIVE_CAS_GLOBAL_QUEUE_V1"},
  {release:"private v1945 / web v1946",scope:"web",file:"小手机.html",least:1,name:"失败诊断不能被稍后等待文字覆盖",marker:"BOOT_FAIL_TERMINAL_V1"},
  {release:"private v1945 / web v1946",scope:"private",file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html",least:1,name:"私人启动失败诊断保持真实原因",marker:"BOOT_FAIL_TERMINAL_V1"},
  {release:'wechat-profile-steady',scope:'both',least:1,name:'微信我页头像资料卡不参与通用位移且菜单反馈保留',marker:'// SHELL_WECHAT_PROFILE_STEADY_V1:'},
  {release:'wechat-role-slide-entry',scope:'both',least:1,name:'微信进入角色整页向左滑入，名字同速自然进入且输入业务即时',marker:'/* WECHAT_ROLE_SLIDE_ENTRY_V1:'},
  {release:'shell-anchored-titles',scope:'both',least:1,name:'恢复内容动效且标题与祖先始终固定，保留指定例外',marker:'/* SHELL_ANCHORED_TITLES_V3:'},
  {release:'shell-steady-content',scope:'both',least:1,name:'页面根与标题原位呈现，内容通过独立分支动画',marker:'// SHELL_STEADY_CONTENT_V2:'},
  {release:'shell-internal-views',scope:'both',least:1,name:'软件内部标签及局部视图判变且输入和媒体保持稳定',marker:'/* SHELL_INTERNAL_VIEWS_V1：'},
  {release:'shell-page-fallback-nav',scope:'both',least:1,name:'失效放映和房间等页面保留可用返回栏',marker:'/* SHELL_PAGE_FALLBACK_NAV_V1：'},
  {release:'shell-all-apps-interaction',scope:'both',least:1,name:'所有常规软件被动按钮反馈和稳定背景切换',marker:'/* SHELL_ALL_APPS_INTERACTION_V1：'},
  {release:'settings-steady-paint',scope:'both',least:1,name:'设置分类同步筛选且内页背景不整屏淡出',marker:'// SETTINGS_STEADY_PAINT_V1：'},
  {release:'wechat-call-payment-motion',scope:'both',least:1,name:'通话装饰与转账键盘分层动效保持业务即时执行',marker:'/* WECHAT_CALL_PAYMENT_MOTION_V1：'},
  {release:'wechat-composer-motion',scope:'both',least:1,name:'聊天加号与面板连续展开收起并同步清理',marker:'// WECHAT_COMPOSER_MOTION_V2：'},
  {release:'wechat-interaction-studio',scope:'both',least:1,name:'微信专属按钮和标签动效只观察事件并保护输入与侧滑',marker:'/* WECHAT_INTERACTION_STUDIO_V1：'},
  {release:'shell-live-surfaces',scope:'both',least:1,name:'特殊媒体画布安全淡入且独立浮层不复制会话',marker:'/* SHELL_LIVE_SURFACES_V1：'},
  {release:'shell-interaction-motion',scope:'both',least:1,name:'统一导航动效保持即时路由、减少动态效果与账号隔离',marker:'/* SHELL_INTERACTION_MOTION_V1：'},
  {release:"private v1926 / web v1927",scope:"both",least:1,name:"外置语音显示平台具体原因并隐藏反射密钥",marker:"EXTERNAL_TTS_ERROR_DETAIL_V1"},
  {release:"private v1944 / web v1945",scope:"web",file:"travel-concert-booking.js",least:1,name:"演唱会查询缺载不阻断聊天且不丢订单误扣款",marker:"CONCERT_QUERY_OPTIONAL_V1"},
  {release:"private v1944 / web v1945",scope:"private",file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/travel-concert-booking.js",least:1,name:"演唱会查询缺载不阻断聊天且不丢订单误扣款",marker:"CONCERT_QUERY_OPTIONAL_V1"},
  {release:"private v1925 / web v1926",scope:"web",file:"travel-train-booking.js",least:1,name:"火车查询缺载不阻断聊天且保留订单不扣款",marker:"TRAIN_QUERY_OPTIONAL_V1"},
  {release:"private v1925 / web v1926",scope:"private",file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/travel-train-booking.js",least:1,name:"火车查询缺载不阻断聊天且保留订单不扣款",marker:"TRAIN_QUERY_OPTIONAL_V1"},
  {release:"web v1925",scope:"web",least:1,name:"网页只导入外部演唱且拒绝转换请求",marker:"ROLE_SONG_EXTERNAL_IMPORT_V1"},
  {release:"private v1925 / web v1926",scope:"private",least:1,name:"翻唱只读真实时长配额兼容旧服务且429不重试",marker:"ROLE_SONG_QUOTA_VIEW_V1"},
  {release:"private v1924 / web v1924",scope:"private",least:1,name:"制作阶段和等待时间持续可见且查任务不重复提交",marker:"ROLE_SONG_VISIBLE_PROGRESS_V1"},
  {release:"private v1924 / web v1924",scope:"private",least:1,name:"制作按当前可见编辑值提交分离开关",marker:"ROLE_SONG_EDITOR_SUBMIT_V1"},
  {release:"private v1923 / web v1923",scope:"private",least:1,name:"清唱输出选择明确启用伴奏分离",marker:"ROLE_SONG_CLEAR_OUTPUT_CHOICE_V1"},
  {release:"private v1922 / web v1922",scope:"both",least:1,name:"准确歌名重复点唱继续交付原音",marker:"ROLE_SONG_REPEAT_REQUEST_V1"},
  {release:"private v1913 / web v1910",scope:"both",least:1,name:"双模式测试需确认且不改配置",marker:"MODEL_PROBE_MODES_V1"},
  {release:"private v1915 / web v1912",scope:"both",least:1,name:"记忆搜索与实际轮数进度",marker:"function summaryProgressView("},
  {release:"private v1914 / web v1911",scope:"both",least:1,name:"聊天黄色文件样式",marker:"chat-file-yellow"},
  {release:"private v1914 / web v1911",scope:"both",least:1,name:"X按作者批量清除",marker:"X_BATCH_CLEAR_V1"},
  {release:"private v1914 / web v1911",scope:"both",least:1,name:"更新解锁时间须设备确认",marker:"LOCK_TIME_RECEIPT_V1"},
  {release:"private v1914 / web v1911",scope:"both",least:1,name:"后台恢复重传玻璃纹理",marker:"HOME_GLASS_TEXTURE_RESUME_V1"},
  {release:"private v1913 / web v1910",scope:"both",least:1,name:"单次确认双模式测试与模型流式隔离",marker:"MODEL_STREAM_ISOLATION_V1"},
  {release:"private v1913 / web v1910",scope:"both",least:1,name:"模型测试验证实际正文与结束状态防止误报",marker:"MODEL_PROBE_VALIDATION_V1"},
  {release:"private v1913 / web v1910",scope:"both",least:1,name:"电话保存原声并复用回放导出",marker:"VOICE_CALL_REPLAY_V1"},
  {release:"private v1913 / web v1910",scope:"both",least:1,name:"完整文件收藏独立保存与复用隔离运行",marker:"FAVORITE_FILE_V1"},
  {release:"private v1913 / web v1910",scope:"both",least:1,name:"朋友圈按账号与作者批量清除",marker:"MOMENT_BATCH_CLEAR_V1"},
  {release:"private v1913 / web v1910",scope:"both",least:1,file:"task-notes.js",name:"角色小事独立调度与完成卡",marker:"ROLE_ASSIGNED_TASK_V1"},
  {release:"private v1912 / web v1909",scope:"both",least:1,name:"玻璃恢复状态不被历史失败永久覆盖",marker:"HOME_GLASS_HEALTH_RECOVERY_V1"},
  {release:"private v1912 / web v1909",scope:"private",least:1,name:"前台伴生低频补读并保持性能保护",marker:"COMPANION_FOREGROUND_FRESH_V1"},
  {release:"private v1912 / web v1909",scope:"both",least:1,file:"browser-diagnostics.js",name:"聊天输入遮挡与Safari错误来源诊断",marker:"CHAT_INPUT_DIAGNOSTIC_V1"},
  {release:"private v1911 / web v1908",scope:"both",least:1,file:"app.js",name:"私人独立游戏窗口入口",marker:"code.game.open"},
  {release:"private v1911 / web v1908",scope:"both",least:1,file:"app.js",name:"专用代码模型完整文件与分段恢复及账号隔离",marker:"CODE_FILE_WORKFLOW_V1"},
  {release:"private v1910 / web v1907",scope:"both",least:1,file:"pixel-home.js",name:"像素小屋仅打开且可见时调用选衣，关闭不后台消耗",marker:"PIXEL_HOME_OPEN_ONLY_V1"},
  {release:"private v1910 / web v1907",scope:"both",least:1,file:"app.js",name:"DeepSeek官方思考显式开关与思考正文预算分配",marker:"DEEPSEEK_OUTPUT_BUDGET_V1"},
  {release:"private v1910 / web v1907",scope:"both",least:1,file:"app.js",name:"代码模型独立设置与角色路线隔离",marker:"CODE_MODEL_SETTINGS_V1"},
  {release:"private v1909 / web v1906",scope:"both",least:1,file:"app.js",name:"总结备用锚点、范围快照与手动自动互斥",marker:"SUMMARY_CURSOR_ANCHORS_V1"},
  {release:"private v1909 / web v1906",scope:"both",least:1,file:"app.js",name:"小事簿组合输入保留原节点",marker:"LIFE_SEARCH_INPUT_KEEP_V1"},
  {release:"private v1909 / web v1906",scope:"both",least:1,file:"app.js",name:"共同生活记忆恢复内层滚动位置",marker:"COHAB_MEMORY_LIST_SCROLL_V1"},
  {release:"private v1909 / web v1906",scope:"both",least:1,file:"app.js",name:"指定星级清理及约会对应副本同步删除",marker:"MEMORY_EXACT_STAR_V1"},
  {release:"private v1909 / web v1906",scope:"both",least:1,file:"cohab-theater.js",name:"折叠通话记录标题可直接删除",marker:"COHAB_VOICE_DELETE_HEADER_V1"},
  {release:"private v1908 / web v1905",scope:"both",least:1,file:"app.js",name:"角色扮演上下文按微信轮次取历史，上限100轮",marker:"ROLEPLAY_CONTEXT_ROUNDS_V1"},
  {release:"private v1907 / web v1904",scope:"both",least:1,file:"task-notes.js",name:"卡片仓库不显示概率编辑，奖励页移除重复仓库入口",marker:"TASK_PRIVILEGE_CLEAN_UI_V1"},
  {release:"private v1906 / web v1903",scope:"both",least:1,file:"desk-pet.js",name:"健康归零触发生病，维生素每日一次，咖啡限量限时不无限叠加",marker:"BODY_CARE_LIMITS_V1"},
  {release:"private v1906 / web v1903",scope:"both",least:1,file:"wechat-me.js",name:"气泡设置完整页面与独立方案库，角色单独设置优先",marker:"BUBBLE_LIBRARY_V1"},
  {release:"private v1906 / web v1903",scope:"both",least:1,file:"task-notes.js",name:"原定三项任务抽卡与额外星星，所有权转移、幂等扣卡与八次保底",marker:"TASK_PRIVILEGE_V1"},
  {release:"private v1894 / web v1890",scope:"both",least:1,file:"app.js",name:"模型的 <thinking> 思考块在通话和微信里都不当台词（以前通话完全不过滤、微信只认 <think>）",marker:"REASONING_TAGS_V2"},
  {release:"private v1895 / web v1891",scope:"both",least:1,file:"app.js",name:"电话里同一人连说的几句合成一段、本通内容优先、字数放到三万（以前 48 行就截断，真心话十个问题只记得两个）",marker:"CALL_CONTEXT_ROUNDS_V1"},
  {release:"private v1895 / web v1891",scope:"both",least:1,file:"app.js",name:"微信上下文按轮：你连发几条算一轮，他隔 5 分钟以上主动发来的单算一轮",marker:"WECHAT_ROUND_COUNT_V1"},
  {release:"private v1895 / web v1891",scope:"both",least:1,file:"app.js",name:"共同生活和单次约会上下文按轮数算（你说的＋他一次回复＝一轮）",marker:"COHAB_ROUND_COUNT_V1"},
  {release:"private v1896 / web v1892",scope:"both",least:1,file:"app.js",name:"共同生活里他自己查手机：可关、最短间隔默认 30 分钟、每天最多几次（以前最快 5 分钟问一次模型）",marker:"COHAB_AUTO_INSPECT_LIMIT_V1"},
  {release:"private v1896 / web v1892",scope:"both",least:1,file:"app.js",name:"全部调用记录顶上按功能汇总当天调用次数和 token",marker:"MODEL_DAILY_USAGE_V1"},
  {release:"private v1896 / web v1892",scope:"both",least:1,file:"request-diagnostics.js",name:"按天按功能累计调用次数和 token（保留 7 天）",marker:"MODEL_DAILY_USAGE_V1"},
  {release:"private v1897 / web v1893",scope:"both",least:1,file:"app.js",name:"日程提醒、闹钟、心情记录、关系变化只带精简人设（以前每次一两万字）",marker:"ROLE_LITE_SYSTEM_V1"},
  {release:"private v1897 / web v1893",scope:"both",least:1,file:"phone-shortcuts.js",name:"突然查岗只带精简人设",marker:"ROLE_LITE_SYSTEM_V1"},
  {release:"private v1898 / web v1894",scope:"both",least:1,file:"app.js",name:"所有功能都去掉正文里的 <thinking> 思考（朋友圈回复曾漏出），只剩思考时显示「思维链暴露未展示」，开着思考摘要时放进心声",marker:"REASONING_ALL_FEATURES_V1"},
  {release:"private v1899 / web v1895",scope:"both",least:1,file:"app.js",name:"远程操控时他知道底下那句话她看得到、要当面对她说，说过的话记进远程记忆",marker:"REMOTE_FACE_TO_FACE_V1"},
  {release:"private v1899 / web v1895",scope:"both",least:1,file:"app.js",name:"远程操控选聊天、决定删锁这几步等 30 秒（以前 4~6 秒，慢模型直接跳过）",marker:"REMOTE_DECISION_WAIT_V1"},
  {release:"private v1900 / web v1896",scope:"both",least:1,file:"app.js",name:"共同生活设置展开后能上下滑到「模型与路线诊断」，刷新不收起、不弹回顶部",marker:"COHAB_SETTINGS_SCROLL_V1"},
  {release:"private v1900 / web v1896",scope:"both",least:1,file:"app.js",name:"线上线下互相同步按轮算（默认20轮，聊天与媒体可改），电话只带最后一段，现场不重复带全文",marker:"SYNC_ROUNDS_V1"},
  {release:"private v1900 / web v1896",scope:"both",least:1,file:"cohab-theater.js",name:"多人剧场版的共同生活现场同步也按轮",marker:"SYNC_ROUNDS_V1"},
  {release:"private v1901 / web v1897",scope:"both",least:1,file:"app.js",name:"查他手机存坏的列表（如 wechat 写成对象）自动修好，不再卡住微信回复",marker:"SPY_LIST_REPAIR_V1"},
  {release:"private v1902 / web v1898",scope:"both",least:1,file:"app.js",name:"主屏组件玻璃被苹果清成黑图后整张重画，画不出来就显示磨砂底、不留黑块",marker:"HOME_GLASS_FRESH_V1"},
  {release:"private v1903 / web v1899",scope:"both",least:1,file:"app.js",name:"找记忆加相近说法表（芫荽=香菜、主子=猫等），换个说法也能想起来；体检测支不支持按意思找",marker:"MEMORY_SENSE_V1"},
  {release:"private v1904 / web v1900",scope:"both",least:1,file:"desk-pet.js",name:"桌宠陪着的角色有身体：会困会饿会生病，电池/药丸/睡帽，只告诉他身体事实",marker:"ROLE_BODY_V1"},
  {release:"private v1904 / web v1900",scope:"both",least:1,file:"desk-pet.js",name:"零食盒：连点两下桌宠弹出，长按拖到嘴边喂，喂一样他回一次，不改身体",marker:"DESK_PET_SNACK_V1"},
  {release:"web v1902",scope:"both",least:1,file:"desk-pet.js",name:"夜间闲置五分钟回睡，按作息累计多段睡眠，不上班可补觉",marker:"BODY_SLEEP_WINDOW_V1"},
  {release:"private v1905 / web v1901",scope:"both",least:1,file:"desk-pet.js",name:"身体现状每次一行、问起照实说，饿困虚按 50 对齐，电池对他说成一顿饭",marker:"BODY_STATUS_LINE_V1"},
  {release:"private v1905 / web v1901",scope:"both",least:1,file:"desk-pet.js",name:"调时间转盘开着不重画页面",marker:"function rerenderAfterPick()"},
  {release:"private v1905 / web v1901",scope:"both",least:1,name:"聊天消息轻点不弹删除撤回菜单，只长按弹；轻点图片看大图",marker:"MSG_MENU_LONGPRESS_V1"},
  {release:"private v1904 / web v1900",scope:"both",least:1,file:"app.js",name:"共同生活到点上班不在聊天中途突然走，先收尾",marker:"COHAB_SCHEDULE_SOFT_V1"},
  {release:"private v1893 / web v1889",scope:"both",least:1,file:"app.js",name:"每天几封信：写之前再数信箱里今天他主动写的信，计数被清零也不会多写",marker:"MAIL_DAILY_INBOX_COUNT_V1"},
  {release:"private v1892 / web v1888",scope:"both",least:1,file:"app.js",name:"她刚发、角色还没回的文件给他看前 2 万字（以前只有 4000 字），存进消息上限 5 万字",marker:"CHAT_FILE_FRESH_V1"},
  {release:"private v1892 / web v1888",scope:"both",least:1,file:"commerce-ui.js",name:"真人店铺支付密码忘了可以不用旧密码直接设新密码，设新密码时可以让情侣角色记住",marker:"MARKET_PIN_RESET_V1"},
  {release:"private v1892 / web v1888",scope:"both",least:1,file:"app.js",name:"原文输出也认心声彩蛋和查岗请求卡，不该发时不把带括号的原文发出来",marker:"RAW_CARD_TAGS_V1"},
  {release:"private v1892 / web v1888",scope:"both",least:1,file:"mail-outbox.js",name:"角色回信里有英文引号也能读出来；最多自动试 3 次，失败写明原因并能再试一次",marker:"MAIL_REPLY_LOOSE_V1"},
  {release:"private v1892 / web v1888",scope:"both",least:1,file:"app.js",name:"程序私下确认锁/解锁的回答（如 [不执行]）不进上一轮拦截内容",marker:"CONTROL_CONFIRM_NO_AUDIT_V1"},
  {release:"private v1872 / web v1868",scope:"both",least:1,file:"pet-game.js",name:"宠物状态与共同照顾仅向当前情侣开放",marker:"PET_COUPLE_ONLY_V1"},
  {release:"private v1872 / web v1868",scope:"both",least:1,file:"pet-game.js",name:"可确认删除单只宠物且保存失败保留",marker:"PET_DELETE_V1"},
  {release:"web v1847",scope:"web",least:1,file:"app.js",name:"网页版形象工作室缺失参考图不循环重画",marker:"WEB_STUDIO_MISSING_REF_NO_LOOP_V1"},
  {release:"web v1844 / private v1847",scope:"both",least:1,file:"app.js",name:"发送后手动等待与忙碌等待保留旧聊天节点",marker:"CHAT_SEND_KEEP_HISTORY_V1"},
  {release:"private v1885 / web v1881",scope:"both",least:1,file:"app.js",name:"主屏组件玻璃画出纯黑就不贴、重读壁纸，并在一键体检记下原因",marker:"HOME_GLASS_BLACK_GUARD_V1"},
  {release:"private v1885 / web v1881",scope:"both",least:1,file:"role-video.js",name:"做好的角色视频重开小手机还在（状态变了就让聊天记录整包重存）",marker:"MESSAGES_CHANGED_V1"},
  {release:"private v1884 / web v1880",scope:"both",least:1,file:"role-video.js",name:"角色视频结尾尽量由角色自己选（清单打乱、最后再提醒、没选再问一次，补的结尾带旁白）",marker:"ENDING_CHOICE_V2"},
  {release:"private v1883 / web v1879",scope:"both",least:1,file:"app.js",name:"角色写信不再因为和很短的旧信「像」就被扔掉；只有几乎照抄才不发，并在调用记录里写原因",marker:"LETTER_REPEAT_FAIR_V1"},
  {release:"private v1881 / web v1877",scope:"both",least:1,file:"commerce-ui.js",name:"真人店铺支付密码可以让情侣角色知道（云端核对后存本机，只在她问到那一轮告诉他）",marker:"MARKET_PIN_ROLE_V1"},
  {release:"private v1880 / web v1876",scope:"both",least:1,file:"app.js",name:"单次约会不用选时间，按现实里此刻（和共同生活一样）",marker:"OFF_REAL_TIME_V1"},
  {release:"private v1880 / web v1876",scope:"both",least:1,file:"app.js",name:"AI 群聊消息可以编辑（角色说的也能改），菜单不放 emoji",marker:"GROUP_MSG_EDIT_V1"},
  {release:"private v1880 / web v1876",scope:"both",least:1,file:"role-video.js",name:"角色拍「我眼中的你」视频（说指定的话触发、进度、失败原因与重试、全屏播放）",marker:"ROLE_VIDEO_V1"},
  {release:"private v1880 / web v1876",scope:"both",least:1,file:"app.js",name:"微信里接上角色视频：卡片、历史文字、触发后照常回一句",marker:"RoleVideo.maybeStart(c,t)"},
  {release:"private v1879 / web v1875",scope:"both",least:1,file:"cohab-theater.js",name:"多人剧场来客被拦下的回复能在「查看上一轮拦截内容」里看到；来客台词用中文，外语附翻译",marker:"THEATER_GUEST_INTERCEPT_V1"},
  {release:"private v1879 / web v1875",scope:"both",least:1,file:"app.js",name:"通话结束提示写备注名（先生主动挂断），不写「角色主动挂断」",marker:"HANGUP_REMARK_NAME_V1"},
  {release:"private v1879 / web v1875",scope:"both",least:1,file:"app.js",name:"主屏组件玻璃画布空了会重画、失败会再试、用过的画布还内存，不再一直黑到刷新",marker:"HOME_GLASS_MEMORY_V1"},
  {release:"web v1846 / private v1851",scope:"both",least:1,file:"app.js",name:"发消息后等发送画完再通知服务器（情侣角色发文字旧气泡不再闪空）",marker:"SEND_TOUCH_DEFER_V1"},
  {release:"private v1850 / iOS499",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/couple-windowsill/shell.js",name:"窗台稳定每秒 30 张：影子只画一次、去阴影细节和景深、面光换便宜的光、玻璃保留（她在手机测速网页上选定）",marker:"WINDOWSILL_STEADY30_V1"},
  {release:"private v1851 / iOS500",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-couple-windowsill.js",name:"窗台桌上的东西接小手机：碎碎念每天一次限字数、蜡烛先问再说晚安、真实天气、星星罐、他在哪、相册五张",marker:"WINDOWSILL_DESK_V1"},
  {release:"web v1848",scope:"web",least:1,file:"couple-windowsill.js",name:"网页版情侣空间首页也是 3D 赴约窗台（作者同意；称呼用户、可关掉）",marker:"COUPLE_WINDOWSILL_WEB_V1"},
  {release:"web v1851 / private v1852",scope:"both",least:1,file:"app.js",name:"通话里也处理桌宠指令，不再把 [桌宠|开心] 当台词",marker:"CALL_DESKPET_TAG_V1"},
  {release:"web v1851 / private v1852",scope:"both",least:1,file:"voice-expressive.js",name:"列表外的语气提示（如 [语气变低]）换成最近的已知提示，不露在台词里",marker:"VOICE_TONE_GUESS_V1"},
  {release:"web v1852 / private v1857",scope:"both",least:1,file:"app.js",name:"情侣空间按她的设计图改成三页卡片首页，旧功能都在二级页",marker:"COUPLE_REDESIGN_V1"},
  {release:"web v1853 / private v1858",scope:"both",least:1,file:"app.js",name:"情侣空间弹框纯黑底粉色包边、不透明",marker:"COUPLE_MODAL_V1"},
  {release:"web v1853 / private v1858",scope:"both",least:1,file:"app.js",name:"情侣空间里不出现黄色",marker:"COUPLE_NO_YELLOW_V1"},
  {release:"web v1854 / private v1859",scope:"both",least:1,file:"glass-theme.css",name:"日期时间框和其他框一样宽，不跑出屏幕",marker:"DATE_INPUT_FIT_V1"},
  {release:"private v1856 / iOS502",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/CompanionSyncView.swift",name:"锁定回执说「XX已经锁定」",marker:"LOCK_DONE_TEXT_V1"},
  {release:"web v1851 / private v1856",scope:"both",least:1,file:"app.js",name:"共同生活 / 线下里角色锁 App 也带解锁时间，锁屏显示、到点自动解开",marker:"COHAB_LOCK_UNTIL_V1"},
  {release:"web v1851 / private v1856",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/couple-windowsill/shell.js",name:"窗台左边挂板贴图亮度她自己用滑条调，默认作者原样",marker:"WINDOWSILL_BOARD_BRIGHT_V1"},
  {release:"web v1851",scope:"web",least:1,file:"couple-windowsill/shell.js",name:"网页窗台左边挂板贴图亮度她自己调，默认作者原样",marker:"WINDOWSILL_BOARD_BRIGHT_V1"},
  {release:"web v1851 / private v1856",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-couple-windowsill.js",name:"情侣空间「窗台画面」单独一页：画面开关和挂板亮度",marker:"WINDOWSILL_GFX_PAGE_V1"},
  {release:"web v1851",scope:"web",least:1,file:"couple-windowsill.js",name:"网页情侣空间「窗台画面」单独一页：画面开关和挂板亮度",marker:"WINDOWSILL_GFX_PAGE_V1"},
  {release:"web v1851 / private v1852",scope:"both",least:1,file:"app.js",name:"新一份健康数据没有心率时保留上一份心率和记录时间",marker:"HEALTH_KEEP_LAST_V1"},
  {release:"private v1841 / iOS490",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-couple-windowsill.js",name:"私人版情侣空间首页是 3D 赴约窗台（不联网、可返回、设置与授权保留原内容、省电模式）",marker:"COUPLE_WINDOWSILL_V1"},
  {release:"web v1837 / private v1840",scope:"both",least:1,file:"wechat-me.js",name:"自己导入的表情包可设封面，名字自己写（导入不再用识图）",marker:"cover:ssImportCoverImg(st),items:"},
  {release:"private v1839 / iOS488",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift",name:"表情仓库从相册选图走原生选图器，动图保持会动",marker:"NATIVE_IMAGE_PICKER_V1"},
  {release:"web v1836 / private v1839",scope:"both",least:1,file:"wechat-me.js",name:"导入表情包可从“文件”里选并标出动图/静图",marker:"function ssImportPickFiles()"},
  {release:"web v1835 / private v1838",scope:"both",least:1,name:"表情频率关闭时角色仍知道自己有表情包，点名就发，不改发照片",marker:"STICKER_OFF_ON_REQUEST_V1"},
  {release:"web v1835 / private v1838",scope:"both",least:1,name:"角色发真实照片可配五条路线，选哪条默认用哪条",marker:"IMG_ROUTES_V1"},
  {release:"web v1834 / private v1837",scope:"both",least:1,file:"task-notes.js",name:"表情仓库添加的包在聊天表情面板里单独一个标签（无白底）",marker:"window.emojiPackTabs()"},
  {release:"web v1834 / private v1837",scope:"both",least:1,name:"角色知道表情仓库包的关键词，按 [表情|关键词] 发对应那张",marker:"if(typeof stickerStorePrompt==='function')s+=stickerStorePrompt(c);"},
  {release:"web v1833 / private v1836",scope:"both",least:1,file:"wechat-me.js",name:"微信表情仓库：桌宠小橘动态表情包、添加到我的表情/指定角色、导入表情自动写含义",marker:"STICKER_STORE_V1"},
  {release:"web v1833 / private v1836",scope:"both",least:1,file:"desk-pet.js",name:"桌面宠物会想你、亲亲、抱抱，角色能用指令让它做",marker:"DESK_PET_MISS_KISS_HUG_V1"},
  {release:"web v1833 / private v1836",scope:"both",least:1,name:"聊天里能显示表情仓库里随包带的表情图",marker:"/^assets\\/sticker-store\\/[\\w-]+\\/[\\w-]+\\.(?:png|webp|gif)$/"},
  {release:"web v1832 / private v1835",scope:"both",least:1,file:"app.js",name:"角色任务限定时间段（早上/中午/晚上…）带截止时间，过了算逾期、不能再交",marker:"TASK_DUE_SLOT_V1"},
  {release:"web v1832 / private v1835",scope:"both",least:1,file:"task-notes.js",name:"交作业/真心话发成小猫卡片，长内容折叠、点开卡片风格全文",marker:"TASK_DONE_CARD_V1"},
  {release:"web v1832 / private v1835",scope:"both",least:2,file:"app.js",name:"任务没做完第二天必受角色自己想的小惩罚，连续三天先通知再关小黑屋",marker:"TASK_PUNISH_V1"},
  {release:"web v1832 / private v1835",scope:"both",least:1,file:"app.js",name:"罚的任务有截止时间，过点没做完先通知再关小黑屋（没授权就再罚一次）",marker:"function taskPunishDeadline(c)"},
  {release:"本轮修复",scope:"both",least:1,file:"app.js",name:"语音页触摸旁白不再切到文字页",marker:"COHAB_VOICE_TOUCH_ROUTE_V1"},
  {release:"本轮修复",scope:"both",least:1,file:"app.js",name:"共同生活语音执行真实查看并原场景回应",marker:"COHAB_VOICE_PHONE_ACTIONS_V1"},
  {release:"本轮修复",scope:"both",least:1,file:"app.js",name:"明确表情标签归一并独立为图片动作",marker:"STICKER_EXPLICIT_FORMAT_V1"},
  {release:"本轮修复",scope:"both",least:1,file:"app.js",name:"私人监控沿用真实iPhone快照且不回退内部计时",marker:"PRIVATE_MONITOR_REAL_USAGE_V1"},
  {release:"本地候选",scope:"both",least:1,file:"app.js",name:"手动角色日程同步后台并自然报备，改删与账号隔离",marker:"ROLE_OWNER_TODO_REPORT_V1"},
  {release:"本地候选",scope:"both",least:1,file:"task-notes.js",name:"任务照片选择器挂载页面，异步选图绑定原任务与账号",marker:"PHOTO_TASK_PICKER_V2"},
  {release:"查岗截屏本地候选",scope:"both",least:1,file:"phone-shortcuts.js",name:"明确授权截图接收、角色开场白和原云端入口分离",marker:"CHECKIN_SHORTCUTS_V1"},
  {release:"web v1768 / private v1773",scope:"both",least:1,file:"phone-shortcuts.js",name:"查岗截图在聊天里显示原图（不再是空白气泡）",marker:"_imgCache[key]=image;_imgRev.set(image,key);_imgReady.add(key);"},
  {release:"web v1768 / private v1773",scope:"both",least:1,file:"phone-shortcuts.js",name:"收到查岗截图一定进入该角色聊天，即使停在别人的聊天里",marker:"if(m&&!(cur().p==='chat'&&cur().id===x.cid))openChat(x.cid);"},
  {release:"web v1768 / private v1773",scope:"both",least:1,file:"phone-shortcuts.js",name:"角色按最近聊天和时间重写开场白并给出想查程度，交给原生决定突然查岗",marker:"const modeOf=cfg=>cfg&&cfg.mode==='always'?'always':'role';"},
  {release:"web v1770 / private v1775",scope:"both",least:1,file:"phone-shortcuts.js",name:"角色悄悄定下次查岗时间，页面默认藏起、可偷看",marker:"const planPending=(cfg,now)=>+(cfg&&cfg.planAt)>(now||Date.now())-PLAN_GRACE;"},
  {release:"web v1772 / private v1777",scope:"both",least:1,name:"角色锁定App必须带解锁时间（默认到下一个早上7点），到点自动解锁",marker:"const _lockPlan=typeof lockUntilPrepare==='function'?lockUntilPrepare(content):null,_lockBefore=_lockPlan?lockUntilSnapshot():null;if(_lockPlan)content=_lockPlan.content;"},
  {release:"web v1772 / private v1777",scope:"both",least:1,name:"锁定剩余时间显示在情侣空间与被锁App提示里",marker:"${typeof lockUntilOf==='function'&&lockUntilOf(k)?esc(lockUntilText(lockUntilOf(k))):'已锁'}"},
  {release:"web v1774 / private v1779",scope:"both",least:1,name:"标签没写解锁时间时，从角色的话里找，再后台问角色",marker:"roleInterceptStage:'锁定解锁时间'"},
  {release:"web v1776 / private v1781",scope:"both",least:3,name:"角色看到的锁定状态里带着自己定的解锁时间",marker:"lockUntilRoleNote('int:'+k)"},
  {release:"web v1778 / private v1783",scope:"both",least:1,name:"所有正在计时的解锁时间单独列给角色，不依赖内置App授权",marker:"if(_untilRows.length)s+='\\n\\n# 你自己定的自动解锁时间（本轮真实状态）\\n'"},
  {release:"web v1780",scope:"web",least:1,file:"phone-shortcuts.js",name:"网页版不显示用不了的查岗截屏，点进去走云端动作并有详细教程",marker:"function open(){if(!native()&&typeof window.PhoneShortcuts.cloudOpen==='function'){closeModal();return window.PhoneShortcuts.cloudOpen();}"},
  {release:"web v1782 / private v1785",scope:"both",least:1,name:"带翻译的气泡只更新自己那一行译文，不整页重画",marker:"roleTextTranslationPatch(cid,live.map(j=>j.m)):cur().p==='chat'"},
  {release:"web v1782 / private v1785",scope:"both",least:1,name:"查他手机日记长度跟随信件回复长度，不再截断",marker:"Object.assign({max:letterReplyBudget(c),temp:.55,complete:true}"}, // SPY_ROLE_ROUTE_V1 (2026-10-30) moved aux into spyRouteOpt; the letter-length budget is unchanged
  {release:"web v1782 / private v1785",scope:"both",least:1,name:"日记页自己的刷新会重写今天的日记；棕色顶栏",marker:"onclick=\"spyDiaryRewriteToday('${id}')\""},
  {release:"web v1784 / private v1787",scope:"both",least:1,file:"task-notes.js",name:"任务便签按设计图重做的今日页：自己加的小事、角色任务、星星、提醒、角色知道",marker:"TASK_NOTES_V2"},
  {release:"web v1784 / private v1787",scope:"both",least:1,file:"task-notes.js",name:"任务便签旧卡片不堆积：未完成3天、已完成30天后自动消失",marker:"s.items=s.items.filter(x=>x&&(x.date>=k3||x.done&&x.date>=k30));"},
  {release:"web v1788 / private v1791",scope:"both",least:1,file:"task-notes.js",name:"奖励屋小猫贴纸：每天一包、三张里挑一张，集到的贴纸进双方聊天表情",marker:"s.packOffer={day:dayKey(),ids:out.map(x=>x.id)};s.packDay=dayKey();"},
  {release:"web v1788 / private v1791",scope:"both",least:1,file:"app.js",name:"聊天里小猫贴纸图片能显示（随包贴纸的相对路径算作图片）",marker:"/^assets\\/task-notes\\/stickers\\/[\\w-]+\\.png$/.test(v)"},
  {release:"web v1788 / private v1791",scope:"both",least:1,file:"task-notes.js",name:"隐藏水晶球：集齐30张且累计30天，角色送礼物卡片、拆盒动画、全屏下雪、名字可改、永久的信",marker:"window.TaskNoteGlobe={open:openGlobe"},
  {release:"web v1792 / private v1795",scope:"web",least:1,file:PRIVATE_DIR+"phone-shortcuts.js",name:"私人查岗每天写一次、角色定三个时间必查、开场白和时间可自己改",marker:"DAILY_CHECKIN_V1"},
  {release:"web v1792 / private v1795",scope:"both",least:1,file:"task-notes.js",name:"真心话/交作业回答框换成任务便签奶油样式",marker:"const ANSWER_CSS="},
  {release:"web v1794 / private v1797",scope:"both",least:1,file:"task-notes.js",name:"拍照任务必须在任务里上传照片、识图核对后才算完成",marker:"PHOTO_TASK_PROOF_V1"},
  {release:"web v1794 / private v1797",scope:"both",least:1,name:"完成任务提示用粉色小提示",marker:"if(typeof taskToast==='function')taskToast('完成啦');else toast('完成啦 ✅');"},
  {release:"web v1794 / private v1797",scope:"web",least:1,file:PRIVATE_DIR+"phone-shortcuts.js",name:"查岗教程：用「如果」包住截屏，不查岗时不截屏不闪屏",marker:"「否则」里什么都不放"},
  {release:"web v1804 / private v1807",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活语音页用共同生活液态玻璃；按句增量更新不闪不跳、逐字出现；小条圆玻璃话筒；话筒点了变色",marker:"COHAB_VOICE_GLASS_V1"},
  {release:"web v1804 / private v1807",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活＋里有多选删除，顶上多选去掉（点消息的编辑删除 10-21 她又要回来了，见 COHAB_MSG_EDIT_V1）",marker:"function multi(){closeTray();"},
  {release:"private v1860 / web v1855",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活点一句话可以编辑、单独删除",marker:"COHAB_MSG_EDIT_V1"},
  {release:"private v1860 / web v1855",scope:"both",least:1,file:"app.js",name:"微信顶上名字在他输入时显示「对方正在输入…」，不再冒三个点",marker:"WX_TITLE_TYPING_V1"},
  {release:"private v1860 / web v1855",scope:"both",least:1,file:"app.js",name:"记仇满八条时微信和电话里贴小纸条，他自己开口拉她进小黑屋",marker:"GRUDGE_JAIL_PIN_V1"},
  {release:"private v1861 / web v1856",scope:"both",least:1,file:"app.js",name:"出行日提示按真正坐车的人说（单人票不说和谁约好）",marker:"TRIP_DAY_WHO_V1"},
  {release:"private v1861 / web v1856",scope:"both",least:1,file:"app.js",name:"他说「进来了」「门关了」也算说出口拉她进小黑屋",marker:"GRUDGE_JAIL_NATURAL_V1"},
  {release:"private v1861 / web v1856",scope:"both",least:1,file:"app.js",name:"满八条他说清楚了但忘发暗号也进小黑屋",marker:"GRUDGE_JAIL_FORGOT_TAG_V1"},
  {release:"private v1862 / web v1857",scope:"both",least:1,file:"app.js",name:"刚聊过小黑屋时他说「进来吧」「替你开门」也算拉她进去",marker:"GRUDGE_JAIL_CONTEXT_V1"},
  {release:"private v1862 / web v1857",scope:"both",least:1,file:"app.js",name:"一键清空所有数据保留账号和形象工作室",marker:"CLEAR_ALL_KEEP_STUDIO_V1"},
  {release:"private v1863 / web v1858",scope:"private",least:1,name:"回复先生前的光遇同步失败或很慢时不再拦住聊天回复",marker:"SKY_SYNC_NO_BLOCK_V1"},
  {release:"private v1863 / web v1858",scope:"both",least:1,name:"小黑屋叫她 North 不算英文坏回复，不再重复塞固定台词",marker:"JAIL_LATIN_NAME_V1"},
  {release:"private v1863 / web v1858",scope:"both",least:1,name:"手动写的角色记忆按角色视角原文保存，「我的」不再变成她的名字",marker:"MEMORY_MANUAL_ROLE_VIEW_V1"},
  {release:"private v1863 / web v1858",scope:"both",least:1,name:"识图模型不支持图片时直接说没有识图功能",marker:"VISION_NO_SUPPORT_MSG_V1"},
  {release:"private v1863 / web v1858",scope:"both",least:1,name:"转账详情在收款时间下面显示完整附言",marker:"TRANSFER_NOTE_DETAIL_V1"},
  {release:"private v1863 / web v1858",scope:"both",least:1,name:"角色朋友圈最多 500 字，在句号处断开",marker:"MOMENT_LONG_TEXT_V1"},
  {release:"private v1863 / web v1858",scope:"web",least:1,file:"request-diagnostics.js",name:"请求前出错时把出错原文记到诊断轮次上",marker:"TURN_ERROR_RECORD_V1"},
  {release:"private v1863 / web v1858",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/request-diagnostics.js",name:"请求前出错时把出错原文记到诊断轮次上",marker:"TURN_ERROR_RECORD_V1"},
  {release:"private v1863 / web v1858",scope:"web",least:1,file:"cohab-theater.js",name:"多人剧场其他角色和主角用同一个输出上限",marker:"THEATER_GUEST_BUDGET_V1"},
  {release:"private v1863 / web v1858",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/cohab-theater.js",name:"多人剧场其他角色和主角用同一个输出上限",marker:"THEATER_GUEST_BUDGET_V1"},
  {release:"private v1863 / web v1858",scope:"web",least:1,file:"commerce-ui.js",name:"角色点外卖的点单方案格式小错不再整单失败",marker:"FOOD_PLAN_LENIENT_V1"},
  {release:"private v1863 / web v1858",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/commerce-ui.js",name:"角色点外卖的点单方案格式小错不再整单失败",marker:"FOOD_PLAN_LENIENT_V1"},
  {release:"private v1863 / web v1858",scope:"web",least:1,file:"photo-album.js",name:"相册照片加载失败先重读一次再显示无法显示",marker:"PHOTO_ALBUM_IMAGE_RETRY_V1"},
  {release:"private v1863 / web v1858",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/photo-album.js",name:"相册照片加载失败先重读一次再显示无法显示",marker:"PHOTO_ALBUM_IMAGE_RETRY_V1"},
  {release:"private v1864 / web v1859",scope:"both",least:1,name:"闹钟列表深底粉字标签和不出框的绿色开关",marker:"ALARM_ROW_V1"},
  {release:"private v1864 / web v1859",scope:"web",least:1,file:"glass-theme.css",name:"音色页调音那一行不再和别的字重叠",marker:"VOICE_TUNE_ROW_V1"},
  {release:"private v1864 / web v1859",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/glass-theme.css",name:"音色页调音那一行不再和别的字重叠",marker:"VOICE_TUNE_ROW_V1"},
  {release:"private v1864 / web v1859",scope:"both",least:1,name:"主屏组件回到前台重画液态玻璃",marker:"HOME_GLASS_KEEP_V1"},
  {release:"private v1864 / web v1859",scope:"both",least:1,name:"角色生日和我的生日分开记，她生日那天开主动消息的角色来祝福",marker:"BIRTHDAY_V1"},
  {release:"private v1864 / web v1859",scope:"web",least:1,file:"glass-theme.css",name:"共同生活点一下出下一句的箭头是圆形玻璃",marker:"COHAB_TAP_ROUND_V1"},
  {release:"private v1864 / web v1859",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/glass-theme.css",name:"共同生活点一下出下一句的箭头是圆形玻璃",marker:"COHAB_TAP_ROUND_V1"},
  {release:"private v1864 / web v1859",scope:"web",least:1,file:"wechat-me.js",name:"个人资料里有我的生日",marker:"BIRTHDAY_V1"},
  {release:"private v1864 / web v1859",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/wechat-me.js",name:"个人资料里有我的生日",marker:"BIRTHDAY_V1"},
  {release:"private v1865 / web v1860",scope:"both",least:1,name:"共同生活语音按共同生活设置的回复模型和路线请求",marker:"COHAB_VOICE_MODEL_V1"},
  {release:"private v1865 / web v1860",scope:"both",least:1,name:"语音每次请求最多等 60 秒、自动重试最多 3 次",marker:"TTS_CALL_TIMEOUT_V1"},
  {release:"private v1865 / web v1860",scope:"both",least:1,name:"她的真实 iPhone 定位不在家时写在共同生活状态后面",marker:"COUPLE_REAL_LOCATION_V1"},
  {release:"private v1865 / web v1860",scope:"both",least:1,name:"一个小手机 App 可以关联多个 iPhone App",marker:"COMPANION_MULTI_BIND_V1"},
  {release:"private v1865 / web v1860",scope:"both",least:1,name:"通话和共同生活语音名字右边的声音小灯",marker:"TTS_DOT_V1"},
  {release:"private v1865 / web v1860",scope:"web",least:1,file:"glass-theme.css",name:"声音小灯红闪绿亮样式",marker:"TTS_DOT_V1"},
  {release:"private v1865 / web v1860",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/glass-theme.css",name:"声音小灯红闪绿亮样式",marker:"TTS_DOT_V1"},
  {release:"private v1866 / web v1861",scope:"both",least:1,name:"单次约会有自己的对话模型、路线和诊断",marker:"OFF_MODEL_CONFIG_V1"},
  {release:"private v1866 / web v1861",scope:"web",least:1,file:"cohab-model-diagnostics.js",name:"单次约会模型与路线诊断",marker:"OFF_MODEL_CONFIG_V1"},
  {release:"private v1866 / web v1861",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/cohab-model-diagnostics.js",name:"单次约会模型与路线诊断",marker:"OFF_MODEL_CONFIG_V1"},
  {release:"private v1866 / web v1861",scope:"web",least:1,file:"cohab-theater.js",name:"单次约会点开的框和共同生活一样",marker:"OFF_MODAL_GLASS_V1"},
  {release:"private v1866 / web v1861",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/cohab-theater.js",name:"单次约会点开的框和共同生活一样",marker:"OFF_MODAL_GLASS_V1"},
  {release:"private v1866 / web v1861",scope:"both",least:1,name:"查他手机刷新写不完自动续写",marker:"SPY_REFRESH_COMPLETE_V1"},
  {release:"private v1866 / web v1861",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-couple-windowsill.js",name:"窗台热茶显示上一次的心率和测量时间",marker:"WS_HEALTH_LAST_V1"},
  {release:"private v1867 / web v1862",scope:"both",least:1,name:"真人好友默认省流量（不在好友页少同步、不传心跳头像、线路探测 30 分钟）",marker:"PF_LOW_TRAFFIC_V1"},
  {release:"private v1867 / web v1862",scope:"both",least:1,name:"小黑屋选项答案进记录，角色不再复述选项",marker:"JAIL_CHOICE_HISTORY_V1"},
  {release:"private v1867 / web v1862",scope:"both",least:1,name:"她生日当天打开 App 情侣角色主动祝福一次",marker:"BIRTHDAY_ONLINE_V1"},
  {release:"private v1867 / web v1862",scope:"both",least:1,name:"查他手机刷新放宽读取、多续写、失败留原话",marker:"SPY_PARSE_LENIENT_V1"},
  {release:"private v1868 / web v1863",scope:"both",least:1,name:"角色写信不照抄旧信、不重复发同一封",marker:"LETTER_NO_REPEAT_V1"},
  {release:"private v1868 / web v1863",scope:"both",least:1,name:"朋友圈和 X 不发微信里对她说的话",marker:"SOCIAL_NOT_CHAT_V1"},
  {release:"private v1869 / web v1864",scope:"both",least:1,name:"查他手机刷新和日记用角色自己的线路与副模型",marker:"SPY_ROLE_ROUTE_V1"},
  {release:"private v1869 / web v1864",scope:"both",least:1,name:"朋友圈和 X 不发模型的拒绝回答",marker:"SOCIAL_NO_REFUSAL_V1"},
  {release:"private v1869 / web v1864",scope:"web",least:1,file:"photo-album.js",name:"他手机图库收他收藏和点过赞的照片",marker:"ROLE_ALBUM_SAVED_V1"},
  {release:"private v1869 / web v1864",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/photo-album.js",name:"他手机图库收他收藏和点过赞的照片",marker:"ROLE_ALBUM_SAVED_V1"},
  {release:"private v1870 / web v1865",scope:"both",least:1,name:"网络连接里的全部调用记录和副模型使用清单",marker:"MODEL_CALL_LEDGER_V1"},
  {release:"private v1870 / web v1865",scope:"web",least:1,file:"request-diagnostics.js",name:"调用记录标明是哪个功能调用的",marker:"MODEL_CALL_LEDGER_V1"},
  {release:"private v1870 / web v1865",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/request-diagnostics.js",name:"调用记录标明是哪个功能调用的",marker:"MODEL_CALL_LEDGER_V1"},
  {release:"web v1866",scope:"web",least:1,file:"public-north-runtime.js",name:"公开 North 虚拟 App 关联不再变回去",marker:"PUBLIC_NORTH_BIND_REPAIR_V1"},
  {release:"private v1871 / web v1867",scope:"both",least:1,name:"信箱文件没加载时聊天不卡死（转发信件）",marker:"MAIL_FORWARD_GUARD_V1"},
  {release:"private v1872 / web v1868",scope:"both",least:1,name:"角色微信设置弹窗三个按钮分开不粘连",marker:"HIS_WX_SETTINGS_GAP_V1"},
  {release:"private v1872 / web v1868",scope:"both",least:1,name:"电量低提醒同一次没电只发一次（手机与服务器互认）",marker:"BATTERY_REMIND_ONCE_V1"},
  {release:"private v1872 / web v1868",scope:"both",least:1,file:"commerce-ui.js",name:"角色点外卖店里没有就编一单，不报未通过校验",marker:"ROLE_FOOD_INVENT_FALLBACK_V1"},
  {release:"private v1873 / web v1869",scope:"both",least:1,file:"fish-mcp.js",name:"Fish 会员登录同时续期不再把登录删掉",marker:"FISH_LOGIN_KEEP_V1"},
  {release:"private v1873 / web v1869",scope:"both",least:1,name:"生成失败的空语音点一下就重新生成",marker:"VOICE_TAP_RETRY_V1"},
  {release:"private v1873 / web v1869",scope:"both",least:1,name:"语音条放完才静止",marker:"VOICE_BAR_FOLLOWS_AUDIO_V1"},
  {release:"private v1874 / web v1870",scope:"both",least:1,name:"角色拍照风格：生活抓拍·不露脸（开了绝不走手机挡脸旧写法）",marker:"ROLE_PHOTO_CANDID_V1"},
  {release:"private v1875 / web v1871",scope:"both",least:1,name:"角色功能页往下滑不再弹回顶部",marker:"ROLE_FEATURES_KEEP_SCROLL_V1"},
  {release:"private v1875 / web v1871",scope:"both",least:1,name:"生活抓拍第二版：人设长相身材带入、四种构图、不再拍糊",marker:"ROLE_PHOTO_CANDID_V2"},
  {release:"private v1876 / web v1872",scope:"both",least:1,name:"角色把发照片写成一句话时仍发出照片",marker:"PHOTO_LINE_RECOVER_V1"},
  {release:"private v1877 / web v1873",scope:"both",least:1,name:"设置里的一键体检",marker:"HEALTH_CHECK_V1"},
  {release:"private v1878 / web v1874",scope:"both",least:1,name:"转账金额带¥元、单独骰子、卡片和话同一行都能认出",marker:"CARD_LINE_RECOVER_V1"},
  {release:"private v1878 / web v1874",scope:"both",least:1,name:"联网搜索 jina 连不上时改用聊天模型",marker:"SEARCH_MODEL_FALLBACK_V1"},
  {release:"private v1865 / web v1860",scope:"web",least:1,file:"cohab-theater.js",name:"长的共同生活语音分段总结成多条记忆",marker:"COHAB_VOICE_CHUNK_SUMMARY_V1"},
  {release:"private v1865 / web v1860",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/cohab-theater.js",name:"长的共同生活语音分段总结成多条记忆",marker:"COHAB_VOICE_CHUNK_SUMMARY_V1"},
  {release:"private v1865 / web v1860",scope:"web",least:1,file:"fish-mcp.js",name:"Fish 会员登录的请求有等待上限",marker:"TTS_CALL_TIMEOUT_V1"},
  {release:"private v1865 / web v1860",scope:"private",least:1,file:"native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/fish-mcp.js",name:"Fish 会员登录的请求有等待上限",marker:"TTS_CALL_TIMEOUT_V1"},
  {release:"private v1861 / web v1856",scope:"both",least:1,file:"travel-flight-booking.js",name:"机票出行日角色真说出口才算提醒过",marker:"TRIP_REMIND_DONE_V1"},
  {release:"private v1861 / web v1856",scope:"both",least:1,file:"travel-train-booking.js",name:"火车票出行日角色真说出口才算提醒过",marker:"TRIP_REMIND_DONE_V1"},
  {release:"web v1804 / private v1807",scope:"both",least:1,name:"共同生活语音里让TA笑：用户这一轮的要求交给语音",marker:"COHAB_VOICE_ASK_V1"},
  {release:"web v1804 / private v1807",scope:"both",least:1,name:"共同生活设置整块不当液态玻璃，不再有拉长的白雾",marker:"COHAB_SETTINGS_NO_FOG_V1"},
  {release:"web v1806 / private v1809",scope:"both",least:1,name:"共同生活语音里超过 80 字的【】旁白仍是旁白（小字、不念）",marker:"COHAB_VOICE_LONG_NARRATION_V1"},
  {release:"web v1806 / private v1809",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活玻璃不掉：镜片底下垫同样的磨砂，回到前台和页面变化时重画",marker:"COHAB_GLASS_KEEP_V1"},
  {release:"web v1806 / private v1809",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活「让TA回」在 ＋ 正上方",marker:"COHAB_REPLY_ABOVE_PLUS_V1"},
  {release:"web v1806 / private v1809",scope:"both",least:1,name:"线下外观只剩磨砂玻璃，没换背景是纯黑",marker:"OFF_GLASS_ONLY_V1"},
  {release:"web v1806 / private v1809",scope:"both",least:1,name:"没换背景时用纯黑图，液态玻璃照样画",marker:"OFF_BLACK_BG_V1"},
  {release:"web v1806 / private v1809",scope:"both",least:1,name:"我的气泡默认和 ta 一样",marker:"OFF_ME_LIKE_TA_V1"},
  {release:"web v1808 / private v1811",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活液态玻璃不涂颜色（颜色只来自背景），点开的页面和确认框同样，滚动页面不再有白线",marker:"COHAB_GLASS_NO_COLOR_V1"},
  {release:"web v1808 / private v1811",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活语音页 TA 的话像微信一样整句弹出，不逐字",marker:"@keyframes cvrPop"},
  {release:"web v1808 / private v1811",scope:"both",least:1,name:"语音诊断：记录最近交给语音的文字，查笑声丢在哪一步",marker:"VOICE_SEND_DIAG_V1"},
  {release:"web v1810 / private v1813",scope:"both",least:1,file:"cohab-theater.js",name:"微信聊天页名字下的共同生活状态：夜间白、白色主题黑",marker:"COHAB_WX_STATE_BW_V1"},
  {release:"web v1810 / private v1813",scope:"both",least:1,name:"抖音角色主页有「编辑主页」，三个点直接进编辑页，原菜单功能都在里面",marker:"DY_USER_EDIT_V1"},
  {release:"web v1810 / private v1813",scope:"both",least:1,name:"抖音里点开的框纯黑底、灰色框，不透明",marker:"DY_SOLID_MODAL_V1"},
  {release:"web v1812 / private v1815",scope:"both",least:1,name:"微信、电话、音乐、放映室、购物、X、世界书、游戏大厅、浏览器点开的框：黑色主题纯黑灰框，白色主题白底浅灰框；共同生活不动",marker:"APP_SOLID_MODAL_V1"},
  {release:"web v1814 / private v1817",scope:"both",least:1,name:"设置、查他手机也是实心框；电子宠物的框用宠物页的奶白配色；白色主题里列表行和订单行不再是黑块",marker:"dy-solid-pet"},
  {release:"web v1816 / private v1819",scope:"both",least:1,name:"朋友资料里的照片每张都能删",marker:"CONTACT_PHOTO_DEL_V1"},
  {release:"web v1816 / private v1819",scope:"both",least:1,name:"单次约会结束后保留上次记录可查看，再次开启才覆盖",marker:"OFF_LAST_SESSION_V1"},
  {release:"web v1818",scope:"web",least:1,file:"sw.js",name:"网页版大文件（像素少女、美团数据、图片声音）存进不随版本删除的长期缓存；点立即更新直接用已存好的页面",marker:"SW_KEEP_BIG_FILES_V1"},
  {release:"web v1829 / private v1832",scope:"both",least:1,name:"微信运动图标用查他手机银行页那个新的微信图标，不再是绿色方块",marker:"WX_STEPS_NEW_ICON_V1"},
  {release:"web v1830 / private v1833",scope:"both",least:1,name:"开机读不出长聊天库时不当成没有聊天，不删也不覆盖长库，后台重试读到后合并（2026-10-18 聊天被清空事故）",marker:"MSG_ARCHIVE_NO_WIPE_V1"},
  {release:"private v1834",scope:"private",least:1,name:"恢复页安全合并时存档被自动保存过也能继续，不再每次报「这份物理候选刚有变化」",marker:"RECOVERY_MERGE_ALLOW_NEWER_V1"},
  {release:"web v1804 / private v1807",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活语音页和共同生活用同一块液态玻璃",marker:"LG_SCENES.unshift({root:'.callscreen.cvr-mode .cvr-stage.hasbg:not(.off-classic)'"},
  {release:"web v1802 / private v1805",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活语音模式阅读式界面、记录进行中可看每句可改删",marker:"COHAB_VOICE_READER_V1"},
  {release:"web v1802 / private v1805",scope:"both",least:1,name:"共同生活语音建提示时不把这一段标成视频通话",marker:"CohabVoice.hideSession(c,sess):null;"},
  {release:"web v1802 / private v1805",scope:"both",least:1,file:"cohab-theater.js",name:"共同生活语音模式：借视频通话的声音和旁白，角色知道是共同生活当面，结束后从微信移走不串台",marker:"COHAB_VOICE_V1"},
  {release:"web v1802 / private v1805",scope:"both",least:1,name:"通话在共同生活语音模式下换成共同生活提示与历史",marker:"(_call.cohab&&typeof CohabVoice!=='undefined')?CohabVoice.system(c,_callQuery)+cf"},
  {release:"web v1798 / private v1801",scope:"both",least:1,file:"voice-expressive.js",name:"通话台词和翻译里不留[右耳][贴近][轻笑]等标签（含原样输出和旧记录）",marker:"function stripTags(t){"},
  {release:"web v1796 / private v1799",scope:"both",least:1,file:"voice-expressive.js",name:"通话动作描写里的轻笑/叹气交给下一句语音，真的笑出来",marker:"function actionCues(text){"},
  {release:"web v1790 / private v1793",scope:"both",least:1,file:"voice-expressive.js",name:"通话里角色写的[轻笑]等不显示在字幕、交给语音真的笑",marker:"allowSound=wantLaugh||!!(opt&&opt.inlineSound)||soundAllowed(o);"},
  {release:"web v1790 / private v1793",scope:"both",least:1,name:"漏做任务提醒与布置新任务合成一条回复，超过3天的旧任务不再追究",marker:"const _taskPenaltyNote={};"},
  {release:"web v1790 / private v1793",scope:"both",least:1,file:"task-notes.js",name:"角色布置的长任务两行省略、点开看全文",marker:"long=[...String(r.text||'')].length>26"},
  {release:"web v1786 / private v1789",scope:"both",least:1,file:"task-notes.js",name:"任务便签全部页：五个筛选、按日期分组、可选日期",marker:"const FILTERS=[['all','全部'],['today','今天'],['todo','待完成'],['late','已逾期'],['done','已完成']];"},
  {release:"web v1786 / private v1789",scope:"both",least:1,file:"task-notes.js",name:"任务提醒由角色提前悄悄写好（失败换副模型再试一次），到点才看到，失败发普通通知",marker:"function deliverDue(){"},
  {release:"web v1786 / private v1789",scope:"both",least:1,file:"task-notes.js",name:"加任务窗口的时间/日期框不比其他框宽（iOS）",marker:"-webkit-appearance:none;appearance:none;text-align:left;min-height:44px"},
  {release:"web v1786 / private v1789",scope:"both",least:1,name:"主屏日历图标名为日历而不是时钟",marker:"const HOME_SHORTCUTS={clock:{e:'',c:'#1a1a1f',t:'日历'"},
  {release:"web v1774 / private v1779",scope:"both",least:1,file:"phone-shortcuts.js",name:"查岗截图交给角色时说明这是角色自己发起的、弹的是哪句",marker:"const note=featureEventNote('你发起的查岗'"},
  {release:"心声原地展开候选",scope:"both",least:1,name:"默认关闭的独立思考摘要与原地心声",marker:"ROLE_THINKING_PREVIEW_V1"},
  {release:"本地亲属同步候选",scope:"both",least:1,name:"亲属自主新增限额与间隔",marker:"q.created.length>=q.cap||q.created.some"},
  {release:"本地亲属同步候选",scope:"both",least:1,name:"删除关系后防止刷新重建",marker:"if(old)relFamilyBlockLink(old)"},
  {release:"本地收藏候选",scope:"both",least:1,name:"收藏转发保留原作者与历史时间",marker:"if(m&&m._favorite&&typeof wxFavoriteForwardText"},
  {release:"本地收藏候选",scope:"both",least:1,name:"完整备份包含收藏及转发卡片的原声音频",marker:"path.some(p=>p==='favorites'||p==='_favorite')"},
  {release:"本地候选",scope:"both",least:1,name:"已有好友刷新补齐消息且保留历史并去重",marker:"if(n>(counts.get(k)||0)){existing.push(m);ch=true;}"},
  {release:"v1766",scope:"web",least:1,file:"phone-shortcuts.js",name:"快捷指令页返回键无白块、整页不被定时重画打断",marker:"if(page()===shownPage)return;"},
  {release:"v1766",scope:"web",least:1,file:PRIVATE_DIR+"phone-shortcuts.js",name:"私人版快捷指令页返回键无白块、整页不被定时重画打断",marker:"if(page()===shownPage)return;"},
  {release:"v1732",scope:"both",least:1,name:"真人好友同步没有新消息时逐渐放慢，减轻数据库负载",marker:"function phoneFriendSyncActive(){_pfIdleSyncs=0;}"},
  {release:"v1728",scope:"both",least:1,name:"真人店铺、店铺图片与上传走中转/直连自动选线，中转未部署时保持直连",marker:"async function northMarketRelayReady()",file:"commerce-ui.js"},
  {release:"bank-family",scope:"both",least:1,name:"银行钱包与亲属卡使用真实原有支付路径",marker:"// SPY_BANK_STUDIO_V1:"},
  {release:"spy-monitor-studio",scope:"both",least:1,name:"监控我按真实主体账号与授权展示查手机时长和点赞",marker:"// SPY_MONITOR_STUDIO_V1:"},
  {release:"life-note-category",scope:"both",least:1,name:"小事簿保留角色自行分类而非非约定一律情绪",marker:"// LIFE_NOTE_CATEGORY_V2:"},
  {release:"spy-life-studio",scope:"both",least:1,name:"小事簿蓝色时间线复用角色账号记录与自动记录开关",marker:"// SPY_LIFE_STUDIO_V1:"},
  {release:"spy-date-studio",scope:"both",least:1,name:"约会页展示真实线下数据与当前账号邀请且不编造结束进度",marker:"// SPY_DATE_STUDIO_V1:"},
  {release:"spy-organizer-studio",scope:"both",least:1,name:"日程与鲜红记仇本保留真实账本和角色决定入小黑屋",marker:"// SPY_ORGANIZER_STUDIO_V1:"},
  {release:"page-art-cache",scope:"both",least:1,name:"三个图片大厅在启动后提前解码且不阻塞导航",marker:"// PAGE_ART_MEMORY_V1:"},
  {release:"page-art-cache",scope:"web",least:1,file:"sw.js",name:"固定原图独立哈希缓存跨外壳更新复用",marker:"// PAGE_ART_CACHE_V1:"},
  {release:"roleplay-member-layout",scope:"both",least:1,file:"glass-theme.css",name:"剧情配置复选框固定宽度防止头像越界",marker:"/* RP_MEMBER_LAYOUT_V2:"},
  {release:"roleplay-studio",scope:"both",least:1,name:"角色扮演工作室真实功能与配套弹框",marker:"// ROLEPLAY_STUDIO_V1:"},
  {release:"v1726",scope:"both",least:1,name:"角色点外卖选商品失败时按真实菜单兜底",marker:"function northRoleFallbackPick(found,plan)",file:"commerce-ui.js"},
  {release:"v1764",scope:"both",least:1,name:"角色自己发的外卖/代付/骰子卡片在它的记录里可读",marker:"if(['marketfood','paid','payreject','dice'].includes(m.type))return msgToText({...m,role:'user'});"},
  {release:"v1764",scope:"both",least:1,name:"角色自己发的一起听歌邀请可读",marker:"if(m.type==='musicinvite')return '[我邀请你一起听歌："},
  {release:"v1764",scope:"both",least:1,name:"抖音记忆带时间、聊过的不再问",marker:"已经问过、夸过、聊过的作品或事情，不要再问一遍"},
  {release:"v1760",scope:"both",least:1,name:"角色自己订的票在它的聊天记录里可读",marker:"if(m.type==='ticket'){const t=msgToText({...m,role:'user'});"},
  {release:"v1760",scope:"web",least:1,file:"voice-expressive.js",name:"Fish 会员登录一律按 Fish 情绪处理",marker:"String(tts.provider||'').trim().toLowerCase()==='fishmcp')k='fish'"},
  {release:"v1760",scope:"web",least:1,file:PRIVATE_DIR+"voice-expressive.js",name:"私人版 Fish 会员登录一律按 Fish 情绪处理",marker:"String(tts.provider||'').trim().toLowerCase()==='fishmcp')k='fish'"},
  {release:"v1758",scope:"web",least:1,file:"sw.js",name:"Fish 授权码页不被缓存外壳顶替",marker:"if(request.mode==='navigate'&&/\\/fish-oauth\\.html$/.test(url.pathname))return;"},
  {release:"v1756",scope:"both",least:1,name:"Fish 会员登录（MCP）不需要 API Key",marker:"(t.key||ttsProviderKind(t)==='fishmcp')"},
  {release:"v1756",scope:"both",least:1,name:"Fish 会员登录（MCP）走 NorthFishMcp.speak",marker:"return await NorthFishMcp.speak({text:t,voiceId:vid,model:tts.model,timeoutMs:opt&&opt.timeoutMs});"},
  {release:"v1756",scope:"web",least:1,file:"fish-mcp.js",name:"Fish MCP 凭证只存本机、不进 S",marker:"STORE='north_fish_mcp_v1'"},
  {release:"v1756",scope:"web",least:1,file:PRIVATE_DIR+"fish-mcp.js",name:"私人版 Fish MCP 凭证只存本机、不进 S",marker:"STORE='north_fish_mcp_v1'"},
  {release:"v1754",scope:"both",least:1,name:"语音 API 快捷选项含 Fish Drama 3",marker:"['https://api.fish.audio','drama-3','Fish Drama 3·情绪','fish']"},
  {release:"v1752",scope:"web",least:1,file:"voice-expressive.js",name:"细腻情绪识别 Fish Drama 3（drama-3）",marker:"/drama/i.test(String(tts.model||''))"},
  {release:"v1752",scope:"web",least:1,file:PRIVATE_DIR+"voice-expressive.js",name:"私人版细腻情绪识别 Fish Drama 3",marker:"/drama/i.test(String(tts.model||''))"},
  {release:"v1750",scope:"web",least:1,file:"voice-expressive.js",name:"笑声从容：一条只笑一次，去掉多余笑标签和紧跟的 haha",marker:"function directorLaughOnce(t){"},
  {release:"v1750",scope:"web",least:1,file:PRIVATE_DIR+"voice-expressive.js",name:"私人版笑声从容：一条只笑一次",marker:"function directorLaughOnce(t){"},
  {release:"v1748",scope:"both",least:1,name:"语音导演：合成前专门做一次表演标注（中英文），乱改台词或失败就退回行内提示",marker:"if(_vxOn){try{if(await NorthVoiceExpressive.direct(m,o))save();}catch(_){}}"},
  {release:"v1748",scope:"both",least:1,name:"语音字数只按念出来的内容计算，表演标签不占额度",marker:"if(ttsSpokenLength(t)>VOICE_MAX_CHARS){"},
  {release:"v1746",scope:"both",least:1,name:"语音条无论从哪条路生成，显示和合成前都把小提示/方位标签挪走，转文字保持干净",marker:"if(m.type==='voice'){if(typeof NorthVoiceExpressive!=='undefined')NorthVoiceExpressive.normalize(m);"},
  {release:"v1744",scope:"both",least:1,name:"细腻情绪与 3D 贴耳：开关打开且模型支持时才接管语音文字，关掉完全走原逻辑",marker:"if(typeof NorthVoiceExpressive!=='undefined'){const vx=NorthVoiceExpressive.performance(text,o,tts,opt);if(vx!=null)return vx;}"},
  {release:"v1744",scope:"both",least:1,name:"细腻情绪与 3D 贴耳：语音条渲染失败时照常用原音频",marker:"if(_vxOn){const bin=await NorthVoiceExpressive.binaural(ab,m.voiceSpatial,m.content);if(bin){ab=bin;_mime='audio/wav';m.voice3d=true;}}"},
  {release:"v1747",scope:"web",least:1,file:PRIVATE_DIR+"app.js",name:"私人版定义 roleInterceptDiagnosticAction，[存共同相册]/[回忆相册] 不再让整轮回复报错",marker:"function roleInterceptDiagnosticAction(outcome,ok){if(outcome){outcome.matched="},
  {release:"v1745",scope:"web",least:1,file:PRIVATE_DIR+"travel-flight.js",name:"私人版机票接受城市库外的中文城市（苏州→威海）",marker:"const custom=customCity(n);return custom?{n:custom,c:'---',i:0,g:'自定义',r:'中国',custom:true}:null;"},
  {release:"v1745",scope:"web",least:1,file:PRIVATE_DIR+"travel-train.js",name:"私人版火车票接受城市库外的中文城市",marker:"const custom=customCity(n);return custom?{n:custom,r:'中国',custom:true}:null;"},
  {release:"v1745",scope:"web",least:1,file:PRIVATE_DIR+"travel-flight.js",name:"私人版角色订票日期按内容识别",marker:"if(/大后天/.test(text))return plus(3);if(/后天/.test(text))return plus(2);"},
  {release:"v1745",scope:"web",least:1,file:PRIVATE_DIR+"travel-train-booking.js",name:"私人版角色写「订高铁/订动车」也按火车票下单",marker:"订(?:火车票|高铁票|高铁|动车票|动车)"},
  {release:"v1742",scope:"web",least:1,name:"登录角色微信：查他手机刷新不再把同样的聊天重复导入，已重复的段落自动收起",marker:"function hisCollapseRepeats(list)"},
  {release:"v1742",scope:"web",least:1,name:"登录角色微信：快照合并按正文比对，忽略空白、标点和说话人写法",marker:"const key=m=>hisMsgKey(m.c);"},
  {release:"v1738",scope:"web",least:1,name:"一轮回复里的多条外语气泡合并成一次翻译请求，限流时退避重试",marker:"function roleTextTranslationBatchPrompt(sources)"},
  {release:"v1738",scope:"web",least:1,name:"点一次重试把这个聊天里所有翻译失败的气泡一起重试",marker:"x._textTransState==='failed'&&!x.textTrans"},
  {release:"v1738",scope:"web",least:1,file:"travel-flight.js",name:"机票接受城市库外的中文城市（苏州→威海不再判城市无效）",marker:"const custom=customCity(n);return custom?{n:custom,c:'---',i:0,g:'自定义',r:'中国',custom:true}:null;"},
  {release:"v1738",scope:"web",least:1,file:"travel-flight.js",name:"角色订票日期按内容识别（大后天、明天早上、10.20、周末等不再悄悄订成今天）",marker:"if(/大后天/.test(text))return plus(3);if(/后天/.test(text))return plus(2);"},
  {release:"v1738",scope:"web",least:1,file:"travel-train-booking.js",name:"角色写「订高铁/订动车」也按火车票下单",marker:"订(?:火车票|高铁票|高铁|动车票|动车)"},
  {release:"v1738",scope:"web",least:1,file:"travel-train.js",name:"火车票接受城市库外的中文城市",marker:"const custom=customCity(n);return custom?{n:custom,r:'中国',custom:true}:null;"},
  {release:"v1738",scope:"web",least:1,name:"手动总结只拦真正写反的视角，并说出没总结成的具体原因",marker:"function summaryPerspectiveIssue(c,text,aid)"},
  {release:"v1738",scope:"web",least:2,name:"群聊里别人的气泡和单聊一样不带浅色包边",marker:"--bborder:${me?bubbleReadableBorder(bg):'transparent'}"},
  {release:"v1738",scope:"web",least:1,name:"群聊每轮总条数上限",marker:"function groupTotalCap(g)"},
  {release:"v1738",scope:"web",least:1,name:"群聊可单独设定某个角色的回复条数",marker:"const mine=own(c);if(mine)n=mine;"},
  {release:"v1738",scope:"web",least:1,name:"搜索聊天记录按聊天分组显示命中条数（含群聊）",marker:"function wxSearchChats(q,scopeId,scopeGid)"},
  {release:"v1738",scope:"web",least:1,name:"从搜索结果跳到那条消息所在位置，之后正常打开仍回到底部",marker:"function chatJumpToMessage(el,mid)"},
  {release:"v1726",scope:"web",least:1,name:"液态玻璃贴图被挤掉后重新读图，不再定格",marker:"if(!_lg.texs.has(wall)){if(!_lgSwipeReload)"},
  {release:"v1726",scope:"both",least:1,name:"表情包删除不跳顶、多选批量删除、链接表情存本机",marker:"async function stkSelDelete()"},
  {release:"v1726",scope:"both",least:1,name:"新版机票/火车票出行当天聊天提醒",marker:"function tvV2DayNotice(tr)"},
  {release:"v1726",scope:"both",least:1,name:"角色扮演「让TA回应」对准当前这一局",marker:"if(!_rp||_rp.id!==id)_rp={id:id,busy:false};"},
  {release:"v1726",scope:"both",least:1,name:"角色点外卖选商品失败时按真实菜单兜底，失败后20分钟不每轮重试",marker:"function roleOrderCoolingDown(id,userText)"},
  {release:"v1724",scope:"web",least:1,name:"查他手机密码盘和主屏用液态玻璃，没换壁纸时折射默认渐变",marker:"function lgDefaultWall(src)"},
  {release:"v1722",scope:"web",least:1,name:"线下单次约会和共同生活：除背景外的栏、按钮、气泡、格子用液态玻璃",marker:"root:'.offstage.hasbg:not(.off-classic)'"},
  {release:"v1720",scope:"web",least:1,name:"信息页气泡和按钮用液态玻璃，滚动时实时折射",marker:"function lgImsgFrame(final)"},
  {release:"v1718",scope:"web",least:1,name:"液态玻璃翻页时实时跟着壁纸折射",marker:"function lgSwipeFrame(final)"},
  {release:"v1716",scope:"web",least:1,name:"主屏组件液态玻璃：每个组件只烤一次，滑动不重算",marker:"function lgGeometry(host,desk)"},
  {release:"v1714",scope:"both",least:1,name:"服务器接力只接本机正在回的那一轮，同一条只交一次",marker:"function roleBackgroundShouldHandOff(id,row)"},
  {release:"v1576/v1577",scope:"both",least:1,name:"角色微信按消息作者同步气泡设置",marker:"const c=getC(cid),look=bubbleLook(c,!mine)"},
  {release:"v1668",scope:"both",least:1,name:"像素少女脚本下载失败自动重试，不再 PixelHomeBridge 未定义",marker:"小屋脚本按顺序载入",file:"games/pixel-home/index.html"},
  {release:"v1668",scope:"both",least:1,name:"像素少女、电子宠物组件没下载下来时打开即重下",marker:"function northEnsureComponent(key)"},
  {release:"v1660",scope:"both",least:1,name:"角色点外卖：规格按真实菜单修正，不再整单失败",marker:"function northRoleRepairSelections(p,raw,wants)",file:"commerce-ui.js"},
  {release:"v1660",scope:"both",least:1,name:"查店铺后的回复遇到500改写消息再试一次",marker:"function northShopFlatMessages(messages)"},
  {release:"v1576/v1577",scope:"both",least:1,name:"角色密码拨号盘独立背景与恢复入口",marker:"function spyAppearanceLockWallpaperReset(id)"},
  {release:"v1576/v1577",scope:"both",least:1,name:"角色手机名字原地编辑并支持完成与取消",marker:"function spyAppearanceNameKey(event,id)"},
  {release:"v1566/v1567",scope:"both",least:1,name:"角色微信图片表情付款共用玩家聊天及代发身份",marker:"function hisChatAppend(cid,fid,m)"},
  {release:"v1566/v1567",scope:"both",least:1,name:"角色微信付款只扣角色钱包",marker:"function hisPaySendSubmit(s,amount)"},
  {release:"v1566/v1567",scope:"both",least:1,name:"角色付款账本独立于消息且超时原路退还",marker:"function hisPaymentsExpire()"},
  {release:"v1566/v1567",scope:"both",least:1,name:"角色手机独立外观与原应用入口保留",marker:"function spyHome("},
  {release:"v1566/v1567 local",scope:"both",least:1,name:"真人消息以独立发送标识核对丢失响应",marker:"async function pfRecoverSend(scope,target,body,p)"},
  {release:"v1566/v1567 local",scope:"both",least:1,name:"相同正文分别匹配且兼容旧待发消息",marker:"function pfPendingMatches(local,server)"},
  {release:"v1566/v1567 local",scope:"both",least:2,name:"确认发送后本机错误不退款",marker:"if(confirmed){"},
  {release:"v1566/v1567 local",scope:"both",least:1,name:"好友连接诊断不采集正文与密钥",marker:"function phoneFriendDiagnostic()"},
  {release:"v1550/v1551",scope:"both",least:1,name:"图标恢复载入解除错误隐藏",marker:"this.style.display='';if(this.previousElementSibling)"},
  {release:"v1550/v1551",scope:"both",least:1,name:"游戏图片取消超时请求并自动恢复",file:"games/pixel-home/assets.js",marker:"async function loadImageRecover(url,label)"},
  {release:"v1550/v1551",scope:"both",least:1,name:"像素少女先保存再返回不等待磁盘",file:"games/pixel-home/game.js",marker:"cancelCare(false);if(!save())return;window.PixelHomeBridge.request('exit')"},
  {release:"v1548/v1549",scope:"both",least:1,name:"唱片外围透明而中心封面保留",file:"glass-theme.css",marker:'.vinyl-record:before{content:"";'},
  {release:"v1548/v1549",scope:"both",least:1,name:"主屏网页版状态栏不强制黑色",marker:"apple.setAttribute('content','default')"},
  {release:"v1546/v1547",scope:"both",least:1,name:"光盘及唱臂一键透明度",marker:"function homeVinylOpacitySet(value)"},
  {release:"v1546/v1547",scope:"both",least:1,name:"顶部锁屏按钮独立颜色及透明度",marker:"function lockPullAppearanceSet(key,value)"},
  {release:"v1544/v1545",scope:"both",least:1,name:"图标黑白包边切换保留",marker:"function appIconRimSet(tone)"},
  {release:"v1544/v1545",scope:"both",least:1,name:"玻璃内部小块独立颜色及零透明度",marker:"function glassInnerSet(key,field,value)"},
  {release:"v1544/v1545",scope:"both",least:1,name:"顶部系统区域自由选色及跟随主题",marker:"function statusBarColorSet(value)"},
  {release:"local preview",scope:"both",least:1,name:"主屏仅保留四套玻璃主题，旧线条选择回退纯黑",marker:"return ['blue','pink','gray','black'].includes(pack)?pack:'black';"},
  {release:"v1534/v1535",scope:"both",least:1,name:"旧自动记忆按玩家姓名修复且控制标记排除",marker:"function repairGeneratedRoleMemories(list)"},
  {release:"v1534/v1535",scope:"both",least:1,name:"转发和多选删除独立模式",marker:"mode:mode==='delete'?'delete':'forward'"},
  {release:"v1534/v1535",scope:"both",least:1,name:"银行不显示已撤回或婉拒卡",file:"role-family-card.js",marker:"const ks=cards(cid).filter(k=>!['revoked','declined'].includes(k.status))"},
  {release:"v1532/v1533",scope:"both",least:1,name:"电话挂断后不继续网络重试",marker:"const assertSession=()=>"},
  {release:"v1532/v1533",scope:"both",least:1,name:"电话与微信原始故障证据",marker:"failureStage:phase",file:"request-diagnostics.js"},
  {release:"v1532/v1533",scope:"both",least:1,name:"旅行订单卡显示实际付款人备注",marker:"NorthHotelData.payerLabel(h)"},
  {release:"v1532/v1533",scope:"both",least:2,name:"已处理旅行代付不落回旧购物付款",marker:"NorthTravelPayment.currentRequest(id)"},
  {release:"v1532/v1533",scope:"both",least:1,name:"角色旅行消费订单与用户退款权限分离",marker:"function spyTravelOrderRows(id)"},
  {release:"v1506/v1507",scope:"both",least:1,name:"旅行角色大额余额按十进制扣款",marker:"NorthHotelData.moneyNext(c.wallet,Math.round(delta*100))"},
  {release:"v1422/v1423 preview",scope:"both",least:1,name:"线下控制文本与安静决定不进入对话通知",marker:"function rolePublicText(value)"},
  {release:"v1422/v1423 preview",scope:"both",least:1,name:"抖音陌生私信有独立性格和开场重复检查",marker:"function dyStrangerParse(raw,styles,recent)"},
  {release:"v1422/v1423 preview",scope:"both",least:1,name:"群专属红包领取前核对对象",marker:"function gRpRecipient(g,m)"},
  {release:"v1422/v1423 preview",scope:"both",least:1,name:"角色群只引用其他群友并保留全文",marker:"pq=rm&&rm.senderId!=='me'?{who:gName(rm,g),senderId:rm.senderId,text:gmText(rm)||''}:null"},
  {release:"v1422/v1423 preview",scope:"both",least:1,name:"真人好友先只读探测再选择原库固定入口",marker:"async function pfTransportRoute(ms)"},
  {release:"v1422/v1423 preview",scope:"both",least:1,name:"群转账独立详情与明确收款动作",marker:"function groupTransferDetailAction(gid,mid)"},
  {release:"v1422/v1423 preview",scope:"both",least:1,name:"微信会话未读汇总和进入即读",marker:"function wxMarkPageSeen(page)"},
  {release:"v1422/v1423 preview",scope:"both",least:1,name:"朋友圈按账号保存未查看状态",marker:"function wxMomentSeenMap()"},
  {release:"v1370",scope:"web",least:1,name:"关系网：谁是谁的谁写进提示词（名单+相关详情）",marker:"function relPromptFor(c,focus,opt)"},
  {release:"v1370",scope:"web",least:1,name:"关系网：已故/失联/没有微信不能推荐",marker:"if(rp&&!relRecommendable(rp)&&!rp.cid){_replyAuditPartial=true;continue;}"},
  {release:"v1370",scope:"web",least:1,name:"关系网：他登录我的微信认得关系网里的人",marker:"relLoginTag(cid,x.id)"},
  {release:"v1370",scope:"web",least:1,name:"关系网：线下约会也带关系",marker:"/* 线下约会也认得他的家人朋友 */"},
  {release:"v1372",scope:"web",least:1,name:"关系网：给角色看本名，备注只是附注",marker:"function relPromptName(k){if(k==='me')return S.me.name||'她';"},
  {release:"v1374",scope:"web",least:1,name:"关系网：各自心里怎么看只给自己看",marker:"if(v.myView)s+='你心里怎么看ta、怎么看这些事：'"},
  {release:"v1376",scope:"web",least:1,name:"多人剧场：先打字再选对谁说，以选的人为准",marker:"/* 先打字、再选对谁说、再点让TA回：以点回复时选的人为准 */",file:"cohab-theater.js"},
  {release:"v1378",scope:"web",least:1,name:"他微信里不会有两个妈妈（同义称呼、人物卡转好友）",marker:"const mine=x=>x.relKey&&relKeyLive(x.relKey)===v.other;"},
  {release:"v1420",scope:"both",least:1,name:"线下/共同生活按日期、一天前、三天前、全部删除聊天记录",marker:"/* 像微信一样按时间删除线下 / 共同生活聊天记录：选某一天、一天前、三天前、全部 */"},
  {release:"v1420",scope:"both",least:1,name:"多人剧场：两位来客每轮都说话，离场不影响其他人",marker:"/* 本轮谁接话：被点名的配角排第一，其余在场的配角（两位微信来客、路人）都排上，不再一轮只轮到一个 */",file:"cohab-theater.js"},
  {release:"v1418",scope:"both",least:1,name:"真人群里别人@我的气泡是正常灰色",marker:"/* 别人@我的消息和普通消息一样是灰色气泡（@我的提醒照常） */"},
  {release:"v1416",scope:"both",least:1,name:"真人群角色：气泡和成员一样、旧消息不当新消息、被禁言不说话",marker:"function quietByRule(gid){",file:"pf-group-role.js"},
  {release:"v1414",scope:"both",least:1,name:"每个人能把自己的角色带进真人群，只有主人开着群时才说话",marker:"function pfRoleRow(m,pl,gid,g){",file:"pf-group-role.js"},
  {release:"v1412",scope:"both",least:1,name:"微信已读（角色和真人好友），设置里可开关",marker:"function roleMarkRead(id){"},
  {release:"v1410",scope:"both",least:1,name:"桌宠平时是平静的小竖条眼睛，星星眼爱心眼只偶尔出现；新增平静表情",marker:"'平静':{eyes:'open',cls:''}",file:"desk-pet.js"},
  {release:"v1408",scope:"both",least:1,name:"过节情侣角色主动祝福、重要节日一定送心意；只有明确说才换背景",marker:"function holidayCare(id,name,date,opt){"},
  {release:"v1406",scope:"both",least:1,name:"桌宠的帽子和耳机可以在设置里摘掉",marker:"function deskPetWear(k){",file:"desk-pet.js"},
  {release:"v1404",scope:"both",least:1,name:"桌面宠物跟着角色心情走来走去，入口在设置最下面",marker:"function renderDeskPetPage(){",file:"desk-pet.js"},
  {release:"v1402",scope:"both",least:1,name:"可以手动给角色请假，节假日（国庆/七夕/情人节等）放假",marker:"function schedAddLeave(id){"},
  {release:"v1400",scope:"both",least:1,name:"追回边等边想、卡住的来电自动清掉",marker:"function pursuitPlanAhead(c){"},
  {release:"v1396",scope:"both",least:1,name:"拉黑后角色自己决定怎么追回，接电话/回短信就结束",marker:"function pursuitOnUserSms(num){"},
  {release:"v1392",scope:"both",least:1,name:"角色抖音头像可以单独换",marker:"function dyRA(cid,fallback){"},
  {release:"v1390",scope:"both",least:1,name:"删掉的消息留下的语音能清掉（只删没人引用的）",marker:"async function audioOrphanGC(){"},
  {release:"v1388",scope:"both",least:1,name:"私人 App 存储明细不逐张读图片",marker:"countIDBKeys(imgDB,'img',"},
  {release:"v1386",scope:"both",least:1,name:"名片加来的人记得自己的生日",marker:"function relSelfText(k){"},
  {release:"v1384",scope:"both",least:1,name:"红包打开函数不再和角色扮演同名（角色扮演点开不提示红包找不到）",marker:"function redpOpen(scope,key,mid){"},
  {release:"v1380",scope:"both",least:1,name:"剧场配角坏掉的JSON按气泡抠出来",marker:"function theaterLooseBubbles(source){",file:"cohab-theater.js"},
  {release:"v1380",scope:"web",least:1,name:"他手机里家人聊天照关系网来",marker:"(typeof relFriendSys==='function'?relFriendSys(cid,f):'')"},
  {release:"v1368",scope:"both",least:1,name:"群聊点名的人先回，然后情侣角色",marker:"mentioned.forEach(c=>plan.push(pick(c,true)));if(couple&&mentioned.indexOf(couple)<0)plan.push(pick(couple,true));"},
  {release:"v1368",scope:"both",least:1,name:"合并调用走角色路线，失败退回单独调用",marker:"if(got.failed){"},
  {release:"v1366",scope:"both",least:1,name:"共同生活点一下出一句",marker:"function cohabTapWait(id,item,timing)"},
  {release:"v1364",scope:"both",least:1,file:"小手机.html",name:"引用框不把对方气泡撑宽",marker:".msg.them>.col>.bubble{align-self:flex-start}"},
  {release:"v1364",scope:"both",least:1,name:"抖音群每个人可选单独/合并调用",marker:"function dyGCallSolo(g,m)"},
  {release:"v1362",scope:"both",least:1,name:"角色群单独/合并调用，单独的走角色自己的路线",marker:"function gCallSolo(g,cid)"},
  {release:"v1362",scope:"both",least:1,name:"合并调用按【名字】拆回每个人",marker:"async function groupBatchReplyItems(g,batch,recent,why)"},
  {release:"v1362",scope:"both",least:1,name:"角色禁言我后私聊发微信，能用[群解禁]放我出来",marker:"function applyGroupUnmuteTag(content,c)"},
  {release:"v1360",scope:"both",least:1,name:"群聊角色一个都没回时把原因提示出来",marker:"if(!spoke&&why.length){"},
  {release:"v1360",scope:"both",least:1,name:"角色收下群转账后再开口",marker:"'，'+nm+'已经收下了）'"},
  {release:"v1358",scope:"both",least:1,name:"群聊长按引用",marker:"function gqPressStart(gid,mid)"},
  {release:"v1358",scope:"both",least:1,name:"群红包按个数拼手气，钱加起来刚好等于总额",marker:"function rpSplitCents(total,count,rand)"},
  {release:"v1358",scope:"both",least:1,name:"真人群红包靠隐藏 rp_grab 排序，确认后才进零钱",marker:"if(pfIsRpGrabTransport(kept)){pfAbsorbRpGrab(gid,from,kept);return false;}"},
  {release:"v1358",scope:"both",least:1,name:"群转账指定收款人，别人不能收",marker:"if(pay.payTo&&String(pay.payTo).toUpperCase()!==String(p.id||'').toUpperCase())"},
  {release:"v1356",scope:"both",least:1,name:"群管理：管理员能管除群主外的任何人，只有情侣管理员能禁言群主",marker:"function gmCanActOn(kind,id,actor,target,action)"},
  {release:"v1356",scope:"both",least:1,name:"真人群只认群主发的管理员名单",marker:"function pfAbsorbGroupManage(gid,from,kept)"},
  {release:"v1356",scope:"both",least:1,name:"被禁言时发不出群消息",marker:"if(gmMutedUntil('role',id,'me')){toast('你已被禁言')"},
  {release:"v1354",scope:"both",least:1,name:"群聊加号面板在输入框下方",marker:"#gpanel,#pfgpanel{order:2;flex:0 0 auto;}",file:"小手机.html"},
  {release:"v1354",scope:"both",least:1,name:"群聊情侣角色先回、按性格和话题决定说不说",marker:"function groupReplyPlan(g,members,fromText,rand)"},
  {release:"v1354",scope:"both",least:1,name:"群二维码只认自己发出且未过期的令牌",marker:"function pfGroupQrProcess(rows)"},
  {release:"v1354",scope:"both",least:1,name:"群聊气泡小箭头对准头像中间",marker:".msg.them.gnamed>.avatar",file:"小手机.html"},
  {release:"v1352",scope:"web",least:1,name:"主屏样式表离线缓存，下载失败自动重试一次",marker:"window.__northCssRetry=function(link)",file:"小手机.html"},
  {release:"v1352/v1357",scope:"both",least:1,name:"线下约会等场景里我的消息时间贴右边，不被屏幕切掉",marker:"function mine(message){return message.role==='user'||message.who==='me';}",file:"message-beijing-time.js"},
  {release:"v1352/v1357",scope:"both",least:1,name:"角色照抄文件上下文或漏写 [/文件] 仍按文件收下",marker:"const ROLE_FILE_ECHO="},
  {release:"v1352/v1357",scope:"both",least:1,name:"角色自己发过的文件在历史里用它自己的文件写法",marker:"if(m&&m.role==='assistant'&&m.type==='file')return roleFileHistoryText(m);"},
  {release:"v1352/v1357",scope:"both",least:1,name:"查手机额度 4000、不夹 system、失败显示原因",marker:"toast('生成失败：'+(_spyWhy||'原因未知')"},
  {release:"v1351/v1356",scope:"both",least:1,name:"共同生活后角色主动发微信，从共同生活最新一轮接着说",marker:"【本轮是从'+where+'回到微信后你主动发的第一条（最高优先级）】"},
  {release:"v1351/v1356",scope:"both",least:1,name:"后台主动消息也带共同生活交接提醒",marker:"const handoffPin=roleReplyCrossChannelHandoffPrompt(c,Date.now());if(handoffPin)lines.push(handoffPin.trim());"},
  {release:"v1351/v1356",scope:"both",least:1,name:"真红包：点开是「開」，领完变灰并留「你领取了…的红包」",marker:"function redpOpen(scope,key,mid){"},
  {release:"v1351/v1356",scope:"both",least:1,name:"红包卡片标题固定「恭喜发财，大吉大利」，祝福语写在下一行",marker:"<b>${RP_DEFAULT_NOTE}</b>${line?`<em>${esc(line)}</em>`:''}"},
  {release:"v1351/v1356",scope:"both",least:1,name:"转账卡片显示备注",marker:"line=st==='pending'?(memo||copy):(memo?copy+' · '+memo:copy)"},
  {release:"v1351/v1356",scope:"both",least:1,name:"「我吃过饭了/吃过了/吃饱了/我吃了」都算吃完，角色不再回头问吃饭了没有",marker:"|吃过(?:饭|早饭|早餐|午饭|晚饭|晚餐|午餐|夜宵|东西)?(?:了|啦|咯|喽)|吃饱(?:饱)?(?:了|啦|咯)|"},
  {release:"v1351/v1356",scope:"both",least:1,name:"后台主动消息上下文超长时先让最早的聊天让位，状态和提醒保住",marker:"return top.concat(kept,tail).join('\\n').slice(-8000);"},
  {release:"v1350/v1355",scope:"both",least:1,name:"指令里的 App 名对不上时调用一次模型对应到已授权 App 再执行",marker:"async function controlResolveUnknownApps(list,c,id,pwd,requestText,decisionText)"},
  {release:"v1350/v1355",scope:"both",least:1,name:"锁定/解锁成功只弹一下系统提示，不写进聊天、不带表情",marker:"toast((c.remark||c.name)+notices.join('，'),2600);"},
  {release:"v1350/v1355",scope:"both",least:1,name:"放映室、云程等 App 名称都能解析，锁定指令不再静默失败",marker:"return APPNAME2KEY[n]||Object.keys(LOCKABLE).find(k=>LOCKABLE[k]===n);"},
  {release:"v1353（Mac 线 v1343–v1352）",scope:"private",least:1,name:"小K表情随回复同步并在首条可见气泡时点亮",marker:"robotFaceFirstVisible(_robotFaceTurn,_robotFaceResult.emotion,replyAccount)"},
  {release:"v1353（Mac 线 v1343–v1352）",scope:"private",least:1,name:"小K独立语音接管回复并取消人为气泡等待",marker:"if(id&&typeof RobotVoice!=='undefined'&&RobotVoice.roleActive(id))return 0;"},
  {release:"v1353（Mac 线 v1343–v1352）",scope:"private",least:1,name:"小K语音输入复用用户发言后续流程",marker:"function wechatContinueUserText(id,t,opt)"},
  {release:"v1353（Mac 线 v1343–v1352）",scope:"private",least:1,file:PRIVATE_DIR+"index.html",name:"私人入口加载小K组件",marker:'<script src="private-robot-voice.js?v='},
  {release:"v1348/v1349",scope:"both",least:1,name:"管控说和做分开：说的话不执行，只执行指令标签",marker:"【说和做分开·最高优先级】你说的话永远不会锁或解锁任何东西"},
  {release:"v1348/v1349",scope:"both",least:1,name:"像已完成却没写指令时只回头问角色一次，只执行它回的指令",marker:"async function controlClaimConfirm(reply,c,id,opt)"},
  {release:"v1344",scope:"both",least:1,name:"原文模式整行控制标签去空白后执行，[收款]不再显示成文字",marker:"原文模式也要执行控制指令"},
  {release:"v1346",scope:"both",least:1,name:"角色当时没处理的旧转账之后不会突然被收款",marker:"function transferMarkRoleSeen(list)"},
  {release:"v1344",scope:"both",least:1,name:"角色[联网]在原文模式下也真的执行",marker:"// 联网：这是执行角色的决定，不是输出过滤"},
  {release:"v1344",scope:"both",least:1,name:"联网结果由角色以可点开卡片分享",marker:"function webShareCardMsg(q,raw)"},
  {release:"v1344",scope:"both",least:3,name:"代付卡片商品名完整换行显示",marker:"class=\"wx-pay-card-name\""},
  {release:"v1344",scope:"both",least:1,name:"删除正在查看的私信会话退回列表而不是黑屏",marker:"正在看的会话被删后留在原页会渲染成空白黑屏"},
  {release:"v1344",scope:"web",least:1,file:"小手机.html",name:"网页白色主题表情格为白底",marker:".wxlight .estk .s{background:#fff;"},
  {release:"v1344",scope:"web",least:1,file:PRIVATE_DIR+"index.html",name:"私人白色主题表情格为白底",marker:".wxlight .estk .s{background:#fff;"},
  {release:"v1338/v1339",scope:"both",least:1,name:"思考标签与未闭合思考流不得进入微信气泡",marker:"function wechatStripReasoningEnvelope(value)"},
  {release:"v1338",scope:"web",least:1,name:"多条英文自动翻译串行并对临时失败有限重试",marker:"let _roleTextTranslationQueue=Promise.resolve()"},
  {release:"v1336/v1337",scope:"both",least:1,name:"外置语音测试仅使用填写的接口快照",marker:"{externalConfig,tries:1,languageBoost:'auto'}"},
  {release:"v1336/v1337",scope:"both",least:1,name:"内置服务彻底退役拒绝生成请求",marker:"function ttsRelayOn(t){return false;}"},
  {release:"v1328/v1329",scope:"both",least:1,name:"屏保手势中断清理拖动状态",marker:"function lockGestureReset()"},
  { release: "v1326/v1327", scope: "both", least: 1, name: "外卖动作支持商品名内部嵌套中文方括号", marker: "function deliveryStructuredActionTags(value)" },
  { release: "v1326/v1327", scope: "both", least: 1, name: "未完整消费的外卖控制标签绝不显示成角色气泡", marker: "任何未完整消费的外卖控制标签都必须静默拦截" },
  {release:"v1324/v1325",scope:"both",least:1,name:"聊天与主动的电话频率直接入口",marker:"function roleCallPreferenceOpen(id)"},
  { release: "v1324/v1325", scope: "both", least: 1, name: "逐条查手机已读账本", marker: "function rolePhoneLocalRead(" },
  { release: "v1324/v1325", scope: "both", least: 1, name: "送达后才消费查手机记录", marker: "function rolePhoneLocalCommit(" },
  { release: "v1324/v1325", scope: "both", least: 1, name: "角色独立电话几率", marker: "function effCallProb(c)" },
  { release: "v1324/v1325", scope: "both", least: 1, name: "情侣任务默认关闭", marker: "S.couple.tasksEnabled===true" },
  { release: "v1324/v1325", scope: "both", least: 1, name: "真人转账独立回执", marker: "function pfTransferReceiptMessage(" },
  { release: "v1324/v1325", scope: "both", least: 1, name: "磨砂颜色即时同步", marker: "st.style.setProperty('--offc-'+key+'-soft'" },
  { release: "v1324/v1325", scope: "both", least: 1, name: "回复长度默认4096", marker: "maxTokens:x.maxTokens==null?4096:x.maxTokens" },
  {
    release: 'v1282/v1283',
    name: '朋友圈封面 IDB 冷缓存保留图片节点并重新取图',
    scope: 'both',
    marker: 'function storedImageElementSource(v)',
    least: 1,
  },
  {
    release: 'v1282/v1283',
    name: '应用处理内部协议在前台原文、普通输出和后台回拉三处隐藏',
    scope: 'both',
    marker: '应用处理\\s*[|｜]\\s*(?:提醒|锁定)',
    least: 3,
  },
  {
    release: 'v1248',
    name: '共同生活作息同步：清洗后再比较，上班时段不再每 15 秒空转',
    scope: 'both',
    marker: 'const label=cohabActivityClean(spec.label)',
    least: 1,
  },
  {
    release: 'v1248',
    name: '角色服务器资料同步去抖：短时间重复触发合并为最后一次',
    scope: 'both',
    marker: 'clearTimeout(_roleServerPushSoonTimers[key])',
    least: 1,
  },
  {
    release: 'v1246',
    name: '共同生活截断旁白：未闭合的【（( 开头仍按旁白显示',
    scope: 'both',
    marker: "else if(/^[（(【]/.test(raw)&&!/[）)】]$/.test(raw))",
    least: 1,
  },
  {
    release: 'v1246',
    name: '原文输出实验路径同样识别截断旁白',
    scope: 'both',
    marker: 'open=!closed&&line.match',
    least: 1,
  },
  {
    release: 'v1247',
    name: '共同生活/线下回复长度可由路线设置抬高上限',
    scope: 'both',
    marker: 'function offlineReplyBudget(input,c)',
    least: 1,
  },
  {
    release: 'v1247',
    name: '设置页保留独立的“回复长度（共同生活/线下）”输入项',
    scope: 'both',
    marker: 's_cmax_offline',
    least: 4,
  },
  {
    release: 'v1237-v1242',
    name: '大存档完整备份分段序列化，不再整份复制状态',
    scope: 'both',
    marker: 'backupJsonBlob',
    least: 2,
  },
  {
    release: '私人既有',
    name: '私人 App 周期任务统一走后台任务包装，避免占用主线程',
    scope: 'private',
    marker: 'northNativeBackgroundTask',
    least: 30,
  },
  {
    release: '私人既有',
    name: '私人 App 性能守卫（启动安静期与性能保护态）',
    scope: 'private',
    marker: 'north-native-performance-guard',
    least: 2,
  },
  {
    release: '私人既有',
    name: '好友消息同步分批让出主线程',
    scope: 'private',
    marker: 'pfSyncMaybeYield',
    least: 1,
  },
  {
    release: 'v1249（v1258 同步私人）',
    name: '完整备份跳过读不出的图片，不再整份中止',
    scope: 'both',
    marker: '_fullBackupSkippedImages.add(ref)',
    least: 1,
  },
  {
    release: 'v1249（v1258 同步私人）',
    name: '定时查岗错过当天时点后仍会补跑一次',
    scope: 'both',
    marker: 'nowMin<toMin(sp.time)',
    least: 1,
  },
  {
    release: 'v1249（v1258 同步私人）',
    name: '群聊撤回行能被角色感知，不再喂成空洞的[消息]',
    scope: 'both',
    marker: "m.type==='sys'?String(m.content||'')",
    least: 1,
  },
  {
    release: 'v1249（v1258 同步私人）',
    name: '开始新约会前先归档没结束的上一场，记录不丢',
    scope: 'both',
    marker: 'offArchiveUnfinishedSession(o)',
    least: 1,
  },
  {
    release: 'v1249（v1250 同步私人）',
    name: '共同生活期间角色不在身边时可以来电',
    scope: 'both',
    marker: 'roleOnlineProactiveBlocked(id)&&!(cohabRestricted&&opt.requestedByUser)',
    least: 1,
  },
  {
    release: 'v1249（v1250 同步私人）',
    name: '整段英文旁白本地丢弃，不触发重新生成',
    scope: 'both',
    marker: 'roleReplyDropEnglishNarration',
    least: 2,
  },
  {
    release: 'v1257（v1258 同步私人）',
    name: '存档里的图片引用在显示前先还原，表情包、壁纸、朋友圈都不再破图或发黑',
    scope: 'both',
    marker: 'storedImageDisplaySource(m.img)',
    least: 2,
  },
  {
    release: 'v1257（v1258 同步私人）',
    name: '主屏与锁屏壁纸失效时不画无效地址，毛玻璃组件不会连带变黑',
    scope: 'both',
    marker: 'storedImageDisplaySource(S.me.homeBg)',
    least: 1,
  },
  {
    release: 'v1257（v1258 同步私人）',
    name: '好友申请方向按来源区分，用户加的不会说成角色加的',
    scope: 'both',
    marker: '绝不能说成你申请加ta、或你终于等到ta通过',
    least: 1,
  },
  {
    release: 'v1257（v1258 同步私人）',
    name: '陌生来电知道是自己拨出的，不再反问用户是谁',
    scope: 'both',
    marker: '绝对不要反问“你是谁”“你哪位”',
    least: 1,
  },
  {
    release: 'v1257（v1258 同步私人）',
    name: '小本子由角色自行判断要记什么，日常喜好习惯都记得下',
    scope: 'both',
    marker: '记不记、记哪一条，完全由你自己判断',
    least: 1,
  },
  {
    release: 'v1257（v1258 同步私人）',
    name: '原生请求有界，挂死不会让「正在备份」永远卡住',
    scope: 'both',
    marker: 'NATIVE_TIMEOUT',
    least: 1,
  },
  {
    release: 'v1257（v1258 同步私人）',
    name: '上游只认方图时，竖图被拒后退回方图再试一次',
    scope: 'both',
    marker: "res.status===400&&target!=='1024x1024'",
    least: 1,
  },
  {
    release: 'v1257',
    name: '语音语言锁：选了外语时混进来的中文绝不会被念出口',
    scope: 'both',
    marker: 'text=ttsDropOffLanguage(text,o);',
    least: 1,
  },
  {
    release: 'v1257',
    name: '「模型原文输出」不再绕过通话发声的外语过滤',
    scope: 'both',
    marker: "(_rawOutput&&(!_vlang||_vlang==='zh'))?u.orig:pickSpoken(u.orig,_vlang)",
    least: 1,
  },
  {
    release: 'v1257',
    name: '真人好友点气泡弹出消息操作，撤回有可见入口',
    scope: 'both',
    marker: "onclick=\"pfMsgMenu('${m.id}'",
    least: 2,
  },
  {
    release: 'v1257',
    name: '后台接力：本地已回过时同时取消服务器任务，不再每两分钟重调一次模型',
    scope: 'both',
    marker: "if(handoff)replyHandoffCancelRemote(handoff);else roleBackgroundCancel(c.id,['reply_handoff']);",
    least: 1,
  },
  {
    release: 'v1257',
    name: '后台接力：消息送不进去时先停掉服务器那一侧，内容仍留着补送',
    scope: 'both',
    marker: 'roleServerPushHoldHandoff(c,handoffPeek(c,row))',
    least: 1,
  },
  {
    release: 'v1257',
    name: '[保持安静] 是要执行的决定，推送路径不再当成一句话发出去',
    scope: 'both',
    marker: '(?:保持安静|不说话)\\s*[\\]】]\\s*(?=\\n|$)',
    least: 1,
  },
  {
    release: 'v1257',
    name: '语音条只显示中文翻译，发声仍用外语原文',
    scope: 'both',
    marker: 'esc(m.trans||m.content)',
    least: 1,
  },
  {
    release: 'v1257',
    name: '模型原文输出为全局默认，开关已移除',
    scope: 'both',
    marker: 'function modelOutputUnfiltered(){return true;}',
    least: 1,
  },
  {
    release: 'v1257',
    name: '截断续写排在原文直通之前，回复长度设短也不会断在半句',
    scope: 'both',
    marker: "roleInterceptPurpose:'length-continuation'",
    least: 1,
  },
  {
    release: 'v1257',
    name: '信件有自己的回复长度，不再写死 700／620',
    scope: 'both',
    marker: 'function letterReplyBudget(c)',
    least: 1,
  },
  {
    release: 'v1257',
    name: '两边微信请求参数一致：私人版也走原文直通，不再各跑各的',
    scope: 'both',
    marker: 'complete:true,unfilteredOutput:_rawOutput',
    least: 1,
  },
  {
    release: 'v1257',
    name: '指令解析器知道当前哪些 App 锁着，不会把陈述现状再解析成一次操作',
    scope: 'both',
    marker: 'companionControlLedgerForParser()',
    least: 2,
  },
  {
    release: 'v1257',
    name: '威胁与未来时不再触发真锁真解（v1348 起：说的话一律不执行，只有指令；像已完成的说法只回头确认）',
    scope: 'both',
    marker: 'function controlClaimCandidates(reply)',
    least: 1,
  },
  {
    release: 'v1257',
    name: '外置 App 不重复下发同一个状态，角色不再反复锁已经锁着的',
    scope: 'both',
    marker: "opt.by==='role'&&companionExternalAlreadyInState(st,app,action)",
    least: 1,
  },
  {
    release: 'v1257',
    name: '用户自己解锁时角色的话不再被收据式模板顶替',
    scope: 'both',
    marker: '这不是设备读数汇报',
    least: 1,
  },
  {
    release: 'v1259',
    name: '共同生活关闭后，一起生活过的记忆仍然记得',
    scope: 'both',
    marker: 'function cohabMemoryAfterPrompt(c)',
    least: 1,
  },
  {
    release: 'v1259',
    name: '共同生活记忆上限可调，0 表示不限',
    scope: 'both',
    marker: 'cohabMemoryPrune(d,cohabMemoryCap(d))',
    least: 1,
  },
  {
    release: 'v1259',
    name: '主动清理低星，5 星永远保留',
    scope: 'both',
    // 可选 exact 参数支持只清指定星级；原两参数低星清理及5星保护仍由行为测试覆盖。
    marker: 'function memoryPruneLowStars(rows,maxStar,exact)',
    least: 1,
  },
  {
    release: 'v1259',
    name: '微信记忆清理按钮不再空转（自动清理关着也能手动清）',
    scope: 'both',
    marker: 'pruneSummaries(cc,null,{force:true})',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音「我」页不再被 commerce-ui 的外壳覆盖，四个新页面才看得见',
    scope: 'both',
    marker: 'function renderDouyin(){dyInit();',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音编辑资料页（封面／头像／资料完成度／逐项修改）',
    scope: 'both',
    marker: 'function dyEditView()',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音主页访客页（红点、回关、清空记录）',
    scope: 'both',
    marker: 'function dyVisitorsView()',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音作品详情页（漂浮弹幕、右侧操作栏、视频分析）',
    scope: 'both',
    marker: 'function dyWorkView()',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音评论区从屏幕下方弹出，可回复、可展开子回复',
    scope: 'both',
    marker: 'function dyCmSheet(v)',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音「我」页不留死按钮：互关／关注／粉丝列表页',
    scope: 'both',
    marker: 'function dyRelView()',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音观看历史（看过就记一笔，可筛可清）',
    scope: 'both',
    marker: 'function dyHistoryView()',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音主页搜索：先搜自己的主页，再给全网入口',
    scope: 'both',
    marker: 'function dyMeSearchView()',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音求更新页（近 7 天催更／催开播）',
    scope: 'both',
    marker: 'function dyUpdateView()',
    least: 1,
  },
  {
    release: 'v1259',
    name: '抖音全部功能九宫格，次要入口全部有去处',
    scope: 'both',
    marker: 'function dyAllGroups()',
    least: 1,
  },
  {
    release: 'v1260',
    name: '通话掉一次连接自己重发，不再把「网络连接中断」甩给她',
    scope: 'both',
    marker: 'async function callChatWithRetry(messages,md,c)',
    least: 1,
  },
  {
    release: 'v1260',
    name: '通话被长度上限截断时会补完，不再断在半句',
    scope: 'both',
    marker: "complete:true,max:callReplyBudget(c)",
    least: 1,
  },
  {
    release: 'v1260',
    name: '通话有自己的回复长度，留空跟线上聊天一样',
    scope: 'both',
    marker: 'function callReplyBudget(c)',
    least: 1,
  },
  {
    release: 'v1260',
    name: '切后台被掐断的请求说人话，不再赖网络',
    scope: 'both',
    marker: 'function callBackgroundInterrupted(e,mark,now)',
    least: 1,
  },
  {
    release: 'v1260',
    name: '续写碎片不再跑整段的纯英文拦截',
    scope: 'both',
    marker: 'roleReplyLanguageGuard:false,roleInterceptPurpose',
    least: 1,
  },
  {
    release: 'v1260',
    name: '英文续写不再把两个词粘成一个',
    scope: 'both',
    marker: 'hadGap=/^\\s/.test(more)',
    least: 1,
  },
  {
    release: 'v1260',
    name: '设置页能按通话的真实规模测一次',
    scope: 'both',
    marker: 'async function testCallScale()',
    least: 1,
  },
  {
    release: 'v1260',
    name: '_taskBusy 有声明，任务页不会没布置过就抛错',
    scope: 'both',
    marker: 'let _taskBusy=false;',
    least: 1,
  },
  {
    release: 'v1261',
    name: '抖音消息页：五个圆入口＋陌生人文件夹',
    scope: 'both',
    marker: 'function dyStrangerFolderRow()',
    least: 1,
  },
  {
    release: 'v1261',
    name: '抖音粉丝页（谁什么时候关注了你，可回关）',
    scope: 'both',
    marker: 'function dyFansView()',
    least: 1,
  },
  {
    release: 'v1261',
    name: '抖音互动消息（赞与其他／评论与弹幕／群通知）',
    scope: 'both',
    marker: 'function dyActsView()',
    least: 1,
  },
  {
    release: 'v1261',
    name: '抖音私聊页：火花、已读、快捷回复、时间只在间隔后标一次',
    scope: 'both',
    marker: 'function dyDMStamp(rows,mi)',
    least: 1,
  },
  {
    release: 'v1261',
    name: '抖音群聊：建群、拉角色、群主与管理员',
    scope: 'both',
    marker: 'function dyGroupInfoView()',
    least: 1,
  },
  {
    release: 'v1261',
    name: '公开群每天只来一位陌生人，且先占住当天再调模型',
    scope: 'both',
    marker: "g.lastApplyDay=dyApplyDayKey();save();",
    least: 1,
  },
  {
    release: 'v1261',
    name: '进群的陌生人带着自己的人设说话',
    scope: 'both',
    marker: 'function dyGroupSpeakerPrompt(g,m)',
    least: 1,
  },
  {
    release: 'v1261',
    name: '群聊按性格出场，关掉群聊 AI 就没人自动说话',
    scope: 'both',
    marker: 'async function dyGroupReplyRun(gid,fromText,forceKeys)',
    least: 1,
  },
  {
    release: 'v1262',
    name: '抖音全部走副模型，失败要回落主模型而不是静默',
    scope: 'both',
    marker: 'async function dyAuxChat(messages,opt)',
    least: 1,
  },
  {
    release: 'v1262',
    name: '抖音作品是「正文＋旁白」的文字作品，不再是一个 emoji',
    scope: 'both',
    marker: 'function dyWorkCardHTML(v,opt)',
    least: 1,
  },
  {
    release: 'v1262',
    name: '抖音朋友页，底部第二格从「发现」换成「朋友」',
    scope: 'both',
    marker: 'function dyFriendView()',
    least: 1,
  },
  {
    release: 'v1262',
    name: '涨粉掉粉靠发作品挣，一天只结算一次',
    scope: 'both',
    marker: 'function dyGrowthTick()',
    least: 1,
  },
  {
    release: 'v1262',
    name: '她评论之后一定有角色回她',
    scope: 'both',
    marker: 'function dyCommentResponder(v)',
    least: 1,
  },
  {
    release: 'v1265',
    name: '抖音里每个人都有独立主页，群成员页也独立成一页',
    scope: 'both',
    marker: 'function dyUserView()',
    least: 1,
  },
  {
    release: 'v1265',
    name: '私聊和群聊各自能调上下文条数',
    scope: 'both',
    marker: 'function dyChatCtxRows(box)',
    least: 1,
  },
  {
    release: 'v1265',
    name: '抖音里发生的事进角色记忆，跟共同生活一样',
    scope: 'both',
    marker: 'function dyMemoryPrompt(c)',
    least: 1,
  },
  {
    release: 'v1265',
    name: '等角色回消息时有三个点',
    scope: 'both',
    marker: 'function dyTypingHTML(face)',
    least: 1,
  },
  {
    release: 'v1265',
    name: '陌生人统一用灰底线条小人头像',
    scope: 'both',
    marker: 'function dyFace(v,cls)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '她发的文件角色真的读得到正文',
    scope: 'both',
    marker: 'function chatFileContextBody(m)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '角色能写多行文件，正文不会散成聊天气泡',
    scope: 'both',
    marker: 'function roleFileExtract(content)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '文件卡点得开，能复制能保存',
    scope: 'both',
    marker: 'function chatFileOpen(cid,mid)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '骰子回到微信功能面板第二页',
    scope: 'both',
    marker: "chatFunctionItem('骰子','dice'",
    least: 1,
  },
  {
    release: 'v1271',
    name: '红点进页面就全清',
    scope: 'both',
    marker: 'function dyMarkAllSeen(kind,rows)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '火花只涨不清零，双方当天都发过才 +1',
    scope: 'both',
    marker: 'function dySparkTick(d)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '抖音私聊能连发 1～4 条',
    scope: 'both',
    marker: 'function dyDMBubbles(raw)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '群聊按性格出场，主角＋配角，可以冷场',
    scope: 'both',
    marker: 'function dyGCast(g,fromText,forceKeys)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '网友合并一次调用，角色各自调用',
    scope: 'both',
    marker: 'function dyGCrowdPrompt(g,crowd)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '禁言踢人的规矩由代码硬卡，不信任模型',
    scope: 'both',
    marker: 'function dyGCmdDeny(g,actorKey,kind,target)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '她被禁言只能私信求解，私聊和群聊打通',
    scope: 'both',
    marker: 'function dyDMRunUnmute(cid,text)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '群里冷场太久会自己聊起来，一天有次数上限',
    scope: 'both',
    marker: 'async function dyGroupIdleChat(gid)',
    least: 1,
  },
  {
    release: 'v1271',
    name: 'IP 跟人设走，没写就固定随机，可手动改',
    scope: 'both',
    marker: 'function dyPersonIP(p)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '群聊气泡一条条出，管理员 1～4 条，配角 1 条',
    scope: 'both',
    marker: 'function dyGBubbles(g,m,raw)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '一个气泡里不能同时 @ 两个人',
    scope: 'both',
    marker: 'function dyGSplitAt(line)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '收到消息有柔和提示音，现合成不占体积',
    scope: 'both',
    marker: 'function dyDing()',
    least: 1,
  },
  {
    release: 'v1271',
    name: '火花挂在私聊顶部名字旁边',
    scope: 'both',
    marker: 'function dySparkBadge(d)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '抖音输入框复用微信的表情与表情包',
    scope: 'both',
    marker: 'function dyEmojiPanelHTML(scope,id)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '抖音转账红包走微信账本，群红包能抢',
    scope: 'both',
    marker: 'function dyMoneySend(scope,id,kind)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '抢红包的手速看性格',
    scope: 'both',
    marker: 'function dyGreed(m)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '发作品：文字卡片可选颜色，相机能拍能选',
    scope: 'both',
    marker: 'function dyPostImage(shoot)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '角色真的看图再评论，看不见绝不编',
    scope: 'both',
    marker: 'function dyWorkSceneText(v)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '被 @ 的人粉丝多就有他的粉丝来捧场',
    scope: 'both',
    marker: 'async function dyAtFansShow(v,p,fans)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '群聊不再被弹回顶部',
    scope: 'both',
    marker: "sub==='group')return{id:'.dyg-box',stick:true}",
    least: 1,
  },
  {
    release: 'v1271',
    name: '被踢出去的人不能再说话',
    scope: 'both',
    marker: 'if(!dyGFind(g,m.k))continue;',
    least: 1,
  },
  {
    release: 'v1271',
    name: '发作品能选音乐库里真有的歌',
    scope: 'both',
    marker: 'function dyWorkMusicPlay(id)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '云程护照头像兼容 IndexedDB 图片引用',
    scope: 'web',
    marker: 'function tvPassportPhoto(v)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '查手机小事簿改用页内编辑器，移动浏览器不会拦截按钮',
    scope: 'web',
    marker: 'function spyLifeNoteEditor(i)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '朋友圈情侣必点赞并请求真实评论，失败可见重试',
    scope: 'web',
    marker: 'function momentRetryRequiredReactions(pid)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '朋友圈角色可按兴趣互相艾特，最多两回合',
    scope: 'web',
    marker: 'function momentRunRoleExchange(p)',
    least: 1,
  },
  {
    release: 'v1271',
    name: '像素少女网页端按小目录分图加载，不再解析整份内嵌大脚本',
    scope: 'web',
    file: 'games/pixel-home/assets.js',
    marker: "fetch(new URL('wardrobe/catalog.json',base).href",
    least: 1,
  },
  {
    release: 'v1272',
    name: 'iOS 主屏网页同步状态栏颜色且不覆盖解锁后的页面',
    scope: 'web',
    file: '小手机.html',
    marker: 'html.north-ios-standalone-status{background-color:var(--north-shell-status-color,#000)}',
    least: 1,
  },
  {
    release: 'v1271',
    name: '多人剧场支持两名微信来客且关闭开关时不强制加入',
    scope: 'web',
    file: 'cohab-theater.js',
    marker: 'ct_wechat_enabled',
    least: 1,
  },
  {
    release: 'v1271',
    name: '云程酒店支持网页预订、紧凑聊天卡与角色知情边界',
    scope: 'web',
    marker: 'function tvHotelBook(i,payment)',
    least: 1,
  },
  {
    release: 'v1274',
    // v1743 起小家网页线 052/053 已改为只编译、不绘制真实房间的预热（不再有 warmDraw），标记随实现迁移。
    name: '温馨小家移动端启动预热只编译着色器（含镜面输出变体），不用真实房间资源预绘制',
    scope: 'private',
    file: PRIVATE_DIR + 'games/cozy-home/app.mjs',
    marker: 'Compile the mirror output-color variant too, without drawing geometry or images.',
    least: 1,
  },
  {
    release: 'v1274',
    // v1743 起预热不再生成临时几何和镜面绘制，只剩编译用的 1×1 目标，进入前释放。
    name: '温馨小家进入前释放预热用的编译目标',
    scope: 'private',
    file: PRIVATE_DIR + 'games/cozy-home/app.mjs',
    marker: 'reflectionCompileTarget.dispose();',
    least: 1,
  },
  {
    release: 'v1274',
    name: '温馨小家女性角色静止姿态仍执行固定手臂旋转',
    scope: 'private',
    file: PRIVATE_DIR + 'games/cozy-home/female-avatar001.mjs',
    marker: 'proceduralDeltas=',
    least: 1,
  },
  {
    release: 'v1274',
    name: '线上长期记忆与对话总结按独立上限和每轮合计上限引用',
    scope: 'both',
    marker: 'function onlineMemoryRecallLimits()',
    least: 1,
  },
  {
    release: 'v1274',
    name: '线下记忆删除后恢复原来的列表滚动位置',
    scope: 'both',
    marker: 'function offMemoryRestoreScroll(top)',
    least: 1,
  },
  {
    release: 'v1280/v1278',
    name: '已有网页云备份继续按周期更新并保持私人镜像只读',
    scope: 'both',
    marker: 'await cloudBackup({current,onProgress:',
    least: 1,
  },
  {
    release: 'v1280/v1278',
    name: '网页手动云备份显示持续进度并阻止重复点击',
    scope: 'both',
    marker: 'function cloudSyncProgress(text,kind,busy)',
    least: 1,
  },
  {
    release: 'v1278',
    name: '私人手机号备份成功后不再重复生成整份网页镜像',
    scope: 'private',
    file: PRIVATE_DIR + 'private-cloud-backup.js',
    marker: '手机号私人备份和网页镜像是两个入口',
    least: 1,
  },
  {
    release: 'v1284/v1285',
    name: '抖音转账红包用微信那张卡',
    scope: 'both',
    marker: 'function dyTransferCopy(m,me)',
    least: 1,
  },
  {
    release: 'v1284/v1285',
    name: '[收款][拒收] 被执行掉，不当文字显示',
    scope: 'both',
    marker: 'function dyRunPayCommands(rows,text)',
    least: 1,
  },
  {
    release: 'v1284/v1285',
    name: '相册 input 挂进 DOM，否则 iOS 点不动',
    scope: 'both',
    marker: 'document.body.appendChild(i);window._dyPickEl=i;',
    least: 1,
  },
  {
    release: 'v1284/v1285',
    name: '发作品是三个真页面',
    scope: 'both',
    marker: 'function dyPostCameraPage()',
    least: 1,
  },
  {
    release: 'v1284/v1285',
    name: '作品能转发到抖音私信和群聊',
    scope: 'both',
    marker: 'function dyFwdTo(scope,id)',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '配乐条在 stage 外面，不会跑到左上角',
    scope: 'both',
    marker: '<div class="dywk-music">${dyWorkMusicHTML(v)}</div>',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '滑到哪条放哪条，没点过屏幕不硬出声',
    scope: 'both',
    marker: 'if(!_dyGestured)return;',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '@ 写进作品描述，发布时按文字里还剩下的定名单',
    scope: 'both',
    marker: 'function dyPostAtSync(p)',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '角色能把图真的发到抖音',
    scope: 'both',
    marker: 'function publishRoleDouyin(c,tx,opt)',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '作品详情是独立一页，角色主页点得开',
    scope: 'both',
    marker: "else if(c.p==='dywork')html=dyWorkView()+dyCmLayer();",
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '建群的号码函数不再和夹取范围的 dyGNum 重名',
    scope: 'both',
    marker: 'function dyGNewNum()',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '不是作者就不挂作者牌',
    scope: 'both',
    marker: 'function dyCmIsAuthor(v,cm)',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '点亮的爱心和收藏的星星是实心的',
    scope: 'both',
    marker: 'function dyIc(name,size,on,onColor,offColor,sw)',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '评论按钮是实心白气泡，三个点是镂空的洞',
    scope: 'both',
    marker: 'fill-rule="evenodd" clip-rule="evenodd"',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '信息页里通讯录的人才走 iMessage，陌生号原样',
    scope: 'both',
    marker: 'if(phImsgOn(num,sk))return renderPhoneIMsg(',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '聊天背景一人一张，按号码存',
    scope: 'both',
    marker: 'function phSmsBgMap()',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '输入框有字才冒出蓝色发送键',
    scope: 'both',
    marker: "bar.classList.toggle('typing',!!String(ta.value||'').trim());",
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '首页和作品详情共用同一条右边栏',
    scope: 'both',
    marker: 'function dyWorkRail(v){return dyRailHTML(v);}',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '首页双击是点赞，不会被带进作品详情',
    scope: 'both',
    marker: "dyCardTap('${v.id}',event,1)",
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '网页外壳：气泡连同小尾巴是一整块剪出来的，换背景不会露拼接缝',
    scope: 'web',
    file: '小手机.html',
    marker: '.imsg-row.them .imsg-b{padding:8px 14px 8px 21px;clip-path:polygon(',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '网页外壳：高光是剪成一个环描出来的细线（往里缩 0.75px）',
    scope: 'web',
    file: '小手机.html',
    marker: '.imsg-row.them .imsg-b:before{clip-path:polygon(',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '网页外壳：高光跟着背景变颜色，不是只有白',
    scope: 'web',
    file: '小手机.html',
    marker: 'backdrop-filter:brightness(1.72) saturate(1.68)',
    least: 2,
  },
  {
    release: 'v1294/v1295',
    name: '私人外壳：气泡连同小尾巴是一整块剪出来的，换背景不会露拼接缝',
    scope: 'web',
    file: 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/小手机.html',
    marker: '.imsg-row.them .imsg-b{padding:8px 14px 8px 21px;clip-path:polygon(',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '私人外壳：高光是剪成一个环描出来的细线（往里缩 0.75px）',
    scope: 'web',
    file: 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/小手机.html',
    marker: '.imsg-row.them .imsg-b:before{clip-path:polygon(',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '私人外壳：高光跟着背景变颜色，不是只有白',
    scope: 'web',
    file: 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/小手机.html',
    marker: 'backdrop-filter:brightness(1.72) saturate(1.68)',
    least: 2,
  },
  {
    release: 'v1294/v1295',
    name: '私人入口：气泡连同小尾巴是一整块剪出来的，换背景不会露拼接缝',
    scope: 'web',
    file: 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html',
    marker: '.imsg-row.them .imsg-b{padding:8px 14px 8px 21px;clip-path:polygon(',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '私人入口：高光是剪成一个环描出来的细线（往里缩 0.75px）',
    scope: 'web',
    file: 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html',
    marker: '.imsg-row.them .imsg-b:before{clip-path:polygon(',
    least: 1,
  },
  {
    release: 'v1294/v1295',
    name: '私人入口：高光跟着背景变颜色，不是只有白',
    scope: 'web',
    file: 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html',
    marker: 'backdrop-filter:brightness(1.72) saturate(1.68)',
    least: 2,
  },
  {
    release: 'v1294/v1295',
    name: '图片作品铺满整屏，底下不再垫一张模糊的自己',
    scope: 'both',
    marker: `\${photo?'<div class="dybg dybg-photo"></div>':\`<div class="dybg" style="background-image:\${grad}"></div>\`}`,
    least: 1,
  },
  {
    release: 'v1324/v1325',
    name: '全新手机第一次打开套上内置默认美化，已有美化的人一点都不碰',
    scope: 'both',
    marker: 'defaultBeautyApplyOnFirstRun().catch(()=>{})',
    least: 1,
  },
  {
    release: 'v1324/v1325',
    name: '默认美化只认真正空白的手机，手机自己填的电量心率和空相册不算美化',
    scope: 'both',
    marker: 'beautyCustomPart(k,me[k]),beautyCustomPart(k,def[k])',
    least: 1,
  },
  {
    release: 'v1324/v1325',
    name: '美化字段收成一份 BEAUTY_ME_KEYS，导出导入和留住美化共用',
    scope: 'both',
    marker: 'beautyAssign(S.me,pack.me,BEAUTY_ME_KEYS)',
    least: 1,
  },
  {
    release: 'v1324/v1325',
    name: '共同生活顶部那一行收进 acts，外观和多选删除都点得到',
    scope: 'both',
    marker: '<span class="cohab-meta-acts">',
    least: 1,
  },
  {
    release: 'v1324/v1325',
    name: '共同生活的「让TA回」不再被消息列表压住，也不骑在第一条消息上',
    scope: 'both',
    marker: "_manualReply?' cohab-has-reply':''",
    least: 1,
  },
  {
    release: 'v1324/v1325',
    name: '线下和共同生活只画最近 300 条，其余留在存档里点「看更早」',
    scope: 'both',
    marker: 'const OFF_WINDOW_STEP=300;',
    least: 1,
  },
  {
    release: 'v1324/v1325',
    name: '线下气泡两边都是半透明磨砂，颜色额外发一份 rgba 出去',
    scope: 'both',
    marker: '--offc-me-soft:${offRgba(t.me,.62)}',
    least: 1,
  },
  {
    release: 'v1324/v1325',
    name: '我的气泡默认浅黄，旧的那个默认蓝只迁一次',
    scope: 'both',
    marker: 'if(!t._meWarmV1){if(t.me===OFF_THEME_OLD_ME)',
    least: 1,
  },
  {
    release: 'v1743',
    name: '温馨小家 062：粗糙材质改用光照体积，启动时预编译全部房间，进门不再临时编译',
    scope: 'private',
    file: PRIVATE_DIR + 'games/cozy-home/app.mjs',
    marker: 'lightVolume=installLightVolume(renderer,scene);lightVolume.update(true);',
    least: 1,
  },
  {
    release: 'v1743',
    name: '小家当面对话与微信消息共用记忆，切换处标明线下/线上场景',
    scope: 'private',
    file: PRIVATE_DIR + 'app.js',
    marker: "const s=m._cozy?'home':'online';",
    least: 1,
  },
  {release:"private v1973 / web v1974",scope:"both",least:1,name:"共同记忆多选按最新排序并独立展开全文",marker:"JOINT_MEMORY_SELECTION_PREVIEW_V1"},
  {release:"private v1973 / web v1974",scope:"both",least:1,name:"角色可自主选择请假日期和假别",marker:"ROLE_LEAVE_RANGE_V1"},
];

PERMANENT_FIXES.push({
  release: 'Gmail MCP backend',
  name: 'Gmail 授权表单保留固定 Google 跳转，其他页面不扩大表单目标',
  scope: 'web',
  file: 'services/phone-mcp-connect/handlers.mjs',
  marker: 'MCP_GMAIL_BROWSER_REDIRECT_V1',
  least: 1,
}, {
  release: 'Gmail MCP backend',
  name: 'Google 应用凭据拒绝与授权码失效分别显示固定阶段，不暴露原始错误',
  scope: 'web',
  file: 'services/phone-mcp-connect/handlers.mjs',
  marker: 'MCP_GMAIL_OAUTH_STAGE_V1',
  least: 1,
});

const sources = { web: read(WEB), private: read(PRIVATE) };

for (const fix of PERMANENT_FIXES) {
  const targets = fix.scope === 'both' ? ['web', 'private'] : [fix.scope];
  for (const target of targets) {
    test(`${target} keeps ${fix.release} — ${fix.name}`, () => {
      const source = fix.file ? read(fix.file) : sources[target];
      const found = count(source, fix.marker);
      assert.ok(
        found >= fix.least,
        `${target} 源码缺少 ${fix.release} 的修复「${fix.name}」：\n` +
        `  期望标记出现至少 ${fix.least} 次，实际 ${found} 次\n` +
        `  标记：${fix.marker}\n` +
        '  这是必须随每个版本一起发布的修复，缺失即为发布阻断项。',
      );
    });
  }
}

test('v1353 private bundle keeps every robot K component and native speech bridge 42', () => {
  for (const f of ['robot-face-protocol.js','private-robot-face.js','private-robot-voice.js','private-device-history.js','private-cloud-usage.js','assets/k-default-face.png','assets/k-faces/miss.gif']) {
    assert.ok(fs.existsSync(new URL('../' + PRIVATE_DIR + f, import.meta.url)), '小K组件缺失：' + f);
  }
  const bridge = read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift');
  assert.match(bridge, /case "robot\.speech\.transcribe":/);
  assert.match(bridge, /private final class RobotFileSpeechRecognizer/);
  assert.match(bridge, /static let contractVersion = 42/);
});

test('the private bundle still ships its performance protection component', () => {
  const index = read(PRIVATE_DIR + 'index.html');
  assert.ok(
    fs.existsSync(new URL('../' + PRIVATE_DIR + 'private-runtime-diagnostics.js', import.meta.url)),
    '私人性能保护组件文件缺失',
  );
  assert.match(index, /private-runtime-diagnostics\.js\?v=\d+/, '私人入口没有引用性能保护组件');
});

test('every private release keeps the complete streamed daily cloud-backup chain', () => {
  const index = read(PRIVATE_DIR + 'index.html');
  const alias = read(PRIVATE_DIR + '小手机.html');
  const backupPath = PRIVATE_DIR + 'private-cloud-backup.js';
  const backup = read(backupPath);
  const bridge = read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift');
  const webView = read('native/private-small-phone/XcodeProject/PhoneCompanionTest/LocalPhoneWebView.swift');
  const project = read('native/private-small-phone/XcodeProject/PhoneCompanionTest.xcodeproj/project.pbxproj');

  assert.equal(index, alias, '私人两个入口必须一起携带云备份组件');
  assert.match(index, /private-cloud-backup\.js\?v=\d+/, '私人入口漏掉每日云备份组件');
  for (const action of ['begin', 'chunk', 'commit', 'progress', 'abort']) {
    assert.match(backup, new RegExp(`account\\.backup\\.file\\.${action}`), `网页分片备份漏掉 ${action}`);
    assert.match(bridge, new RegExp(`account\\.backup\\.file\\.${action}`), `原生桥漏掉 ${action}`);
  }
  assert.match(backup, /const CHUNK=192\*1024/, '私人备份不得退回整份大对象跨桥传输');
  assert.match(backup, /account\.backup\.file\.commit',\{token\},1920000/, '网页成功确认必须覆盖完整原生分块上传时限');
  assert.match(bridge, /private actor PrivateBackupFileStore/, '原生临时备份文件存储缺失');
  assert.match(bridge, /privateBackupChunkBytes = 4 \* 1_024 \* 1_024/, '原生端必须把云备份切成安全大小的对象存储分块');
  assert.match(bridge, /\/storage\/v1\/object\//, '私人云备份不得退回整份 jsonb 数据库写入');
  assert.match(bridge, /save_private_phone_backup_manifest/, '全部分块上传后必须提交小型原子清单');
  assert.match(bridge, /restorePrivateBackupFile/, '对象存储备份必须保留完整恢复路径');
  assert.match(bridge, /actualChecksum == expectedChecksum/, '恢复前必须校验整份备份散列');
  assert.match(backup, /正在上传私人云备份/, '私人备份必须向用户显示真实云端上传百分比');
  assert.match(bridge, /backup_upload_timeout/, '原生上传超时不得伪装成账号认证超时');
  assert.match(webView, /action === 'account\.backup\.file\.commit' \? 1800000 : 60000/, 'WKWebView 桥不得提前中断完整分块上传');
  assert.match(project, /isa = PBXFileSystemSynchronizedRootGroup;[\s\S]*?path = PhoneCompanionTest;/, '主 App 资源目录没有纳入 Xcode 文件夹同步');
  assert.doesNotMatch(project, /membershipExceptions = \([^)]*private-cloud-backup\.js/, '私人云备份组件被排除出 Xcode Target');
});

test('the private bundle and web core stay in lockstep on shared repairs', () => {
  for (const fix of PERMANENT_FIXES.filter(x => x.scope === 'both')) {
    assert.equal(
      count(sources.web, fix.marker) > 0,
      count(sources.private, fix.marker) > 0,
      `共有修复「${fix.name}」只存在于其中一侧，两边必须同步`,
    );
  }
});

const DELIVERY_FIXES = [
  { name: '明确长期外卖偏好不依赖模型隐藏标签也会保存', marker: 'function explicitMemoryFromUserText(' },
  { name: '随便点或四件套会继承最近一轮肯德基上下文', marker: 'function contextualKfcAction(' },
  { name: '只说肯德基品牌时不再暴露内部结构错误', marker: 'function brandOnlyDeliveryRequest(' },
  { name: 'v1344 外卖偏好必须是用户本轮亲口态度且是食物', marker: 'function memoryAttitudeGrounded(' },
];


for (const fix of DELIVERY_FIXES) {
  test(`web and private keep v1330/v1331 delivery repair — ${fix.name}`, () => {
    const web = read(DELIVERY);
    const privateSource = read(PRIVATE_DELIVERY);
    assert.ok(count(web, fix.marker) >= 1, `网页外卖缺少永久修复：${fix.name}`);
    assert.ok(count(privateSource, fix.marker) >= 1, `私人外卖缺少永久修复：${fix.name}`);
  });
}

test('the private cozy bundle rejects the two mobile material regressions', () => {
  const app = read(PRIVATE_DIR + 'games/cozy-home/app.mjs');
  const female = read(PRIVATE_DIR + 'games/cozy-home/female-avatar001.mjs');
  assert.doesNotMatch(app, /renderer\.setSize\(96,96,false\)/, '不得恢复用真实房间资源做 96×96 整屋预绘制');
  assert.doesNotMatch(female, /if\(Math\.abs\(amount\)<1e-7\)return/, '不得在静止时跳过女性角色站姿');
});

test('lock screen keeps touch ownership in every shipped shell',()=>{for(const p of ['小手机.html',PRIVATE_DIR+'index.html',PRIVATE_DIR+'小手机.html']){const s=read(p);assert.match(s,/\.lockscreen\{touch-action:none;overscroll-behavior:none;/);assert.match(s,/\.lockscreen\.dragging\{transition:none;\}/);}});

test('authorization relay preserves the original backend identity in both shipped runtimes',()=>{
 for(const p of ['license-gate.js',PRIVATE_DIR+'license-gate.js']){
  const s=read(p);assert.ok(s.includes('function browserLicenseBase(endpoint)'));
  assert.ok(s.includes('https://license.smallphoneapp.com'));assert.ok(s.includes("endpoint.id === 'license-failover'"));
  assert.ok(s.includes('https://lovbzibismsjqvjujilz.supabase.co'));
 }
});

test('support retains the local sticker answer and searchable feature paths in both runtimes',()=>{
 for(const p of ['wechat-me.js',PRIVATE_DIR+'wechat-me.js']){
  const s=read(p);assert.ok(s.includes('function wxSupportCatalogHTML()'));
  assert.ok(s.includes('function wxSupportFilter(value)'));
  assert.ok(s.includes('聊天与媒体 → 角色的表情包'));
  assert.ok(s.includes('动态表情开发中'));
  assert.ok(s.includes('聊天偏好 → 电话频率'));
  assert.ok(s.includes('甜蜜日常 → 布置任务'));
 }
});

// v1532/v1533: chat taxi shorthand must complete a grounded route before execution.
test('chat taxi completion and original payer dedup remain present in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const taxi=read(prefix+'travel-taxi.js'),app=read(prefix+'app.js');assert(taxi.includes('function chatContext(c)'));assert(taxi.includes('async function prepare(content,c,repair)'));assert(taxi.includes('未叫车：'));assert(taxi.includes("o.payer===(c?'ta':'me')"));assert(app.includes('await NorthTravelTaxi.prepare(content,c,'));}});

test('hotel order details retain full-page rendering and role refund isolation in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'travel-hotel.js'),css=read(prefix+'travel-hotel.css');assert(js.includes("if(view==='detail')return detailPage()"));assert(js.includes('rolePlan,detail,backDetail'));assert(css.includes('.cth-detail-fields b{color:#243143;font-size:14px'));assert(js.includes("h.status==='upcoming'&&!NorthHotelData.roleOrder(h)"));}});

test('travel-only white dialog shells and local popular-brand search remain in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){assert(read(prefix+'app.js').includes("m.classList.toggle('north-travel-modal'"));assert(read(prefix+'travel-home.css').includes('#modal.north-travel-modal #modalSheet'));assert(read(prefix+'travel-hotel.js').includes('function requestedBrands(keyword)'));}});

 test('simulated role bookings complete omitted preferences in both runtimes',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const data=fs.readFileSync(prefix+'travel-hotel-data.js','utf8');assert(data.includes('function roleAdvice'));for(const name of ['travel-hotel.js','travel-flight-booking.js','travel-train-booking.js','travel-concert-booking.js','travel-guide.js'])assert(fs.readFileSync(prefix+name,'utf8').includes('roleDate'));}});

 test('travel transport and concert dialogs keep inner whitespace',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const css=fs.readFileSync(prefix+'travel-home.css','utf8');assert(css.includes(':is(.ctf-dialog,.ctn-dialog){padding:20px;border-radius:inherit}'));assert(css.includes('min-height:40px'));}});

 test('all travel user booking entrances offer isolated payment sources in both runtimes',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){assert(fs.readFileSync(prefix+'travel-payment.js','utf8').includes('function currentRequest'));for(const name of ['travel-hotel.js','travel-guide.js','travel-flight-booking.js','travel-train-booking.js','travel-concert-booking.js'])assert(fs.readFileSync(prefix+name,'utf8').includes('NorthTravelPayment.open'));}});

test('mail redesign preserves historical search, reply binding and forwarded snapshots in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'mail-outbox.js'),app=read(prefix+'app.js');for(const marker of ['function mailHighlight','function mailDraftKey','function mailReplySource','originalLetter','function mailForwardHistory','function renderMailRead'])assert(js.includes(marker));assert(!app.includes('if(S.mail.length>60)S.mail=S.mail.slice(0,60)'));assert(app.includes("['mailRead','mailWrite'].includes(page.p)"));assert(app.includes('acct:mailAccount'));}});

test('mail sender identity and fixed-vector actions remain available in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'mail-outbox.js');assert(js.includes('function mailSender(l)'));assert(js.includes('function mailActionIcon(forward)'));assert(js.includes('mail-home-back'));assert(js.includes("l.kind==='self'"));}});

test('independent girl/pet home controls and first-run custom-icon protection remain in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const app=read(prefix+'app.js');assert(app.includes("pixelhome:'像素少女',pet:'电子宠物'"));assert(app.includes('function homeGameEntriesMigrate()'));assert(app.includes('defaultBeautyMark();save();appIconEditor();'));assert(read(prefix+'pixel-home.js').includes("appLocked('pixelhome')"));assert(read(prefix+'pet-game.js').includes("appLocked('pet')"));}});

test('all home icons retain the approved hollow glass highlight in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const css=read(prefix+'glass-theme.css'),rim=css.match(/\.home \.app \.ic:after\{([^}]+)\}/)?.[1];assert(rim);assert(rim.includes('padding:.8px'));assert(rim.includes('mask-composite:exclude'));assert(rim.includes('pointer-events:none'));assert(!rim.includes('blur('));assert(css.includes('.ic.custom-app-icon{background:transparent!important}'));}});

test('photo album keeps role likes permission-bound, independent favorites, safe metadata and category editors, and successful share returns library',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'photo-album.js'),app=read(prefix+'app.js');for(const marker of ['function photoAlbumHasLikes','async function photoAlbumUserLike','async function photoAlbumRoleLike','_photoAlbumRoleLikeBusy','shared=!!text.trim()','function photoAlbumCategoryHTML','async function photoAlbumCategorySave','function photoAlbumEditOpen','async function photoAlbumEditSave','function photoAlbumCommentRefresh','photoAlbumLikeBadge'])assert(js.includes(marker));assert(js.includes("groups=[...PHOTO_ALBUM_GROUPS,'我的喜欢']"));assert(js.includes('options.keepViewer'));assert(js.includes("_photoAlbumTab='library'"));assert(app.includes('content=await photoAlbumConsumeLikes(content,c,outcome,userText)'));}});


test('message banners keep scoped swipe dismissal and nearby has complete couple lock entry guards in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const app=read(prefix+'app.js'),html=read(prefix+'小手机.html');for(const marker of ['function msgBannerGesture(e)','_msgBannerNoClickUntil','nearby:()=>go(\'wxnearby\')','wxnearby:\'nearby\'','function wxNearbyBlocked()','if(wxNearbyBlocked())return;','if(p===\'wxnearby\'&&wxNearbyBlocked())return'])assert(app.includes(marker));assert(html.includes('onpointermove="msgBannerGesture(event)"'));assert(html.includes('touch-action:none;user-select:none'));}});

test('web direct Screen Time upload and pre-chat owner-isolated cloud read remain',()=>{for(const prefix of ['']){const js=read(prefix+'phone-shortcuts.js');for(const marker of ['async function cloudSetup','async function cloudPull','async function cloudRevoke','function cloudPrompt',"request('screen_save'","request('screen_pull'","await cloudPull(true)","cloudSlot()!==slot"])assert(js.includes(marker));}assert(read('supabase/functions/phone-shortcuts/index.ts').includes("action==='screen_upload'"));});

test('single photo viewer trash uses durable album deletion in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'photo-album.js');assert(js.includes('onclick="photoAlbumDeleteCurrent()"'));assert(js.includes('async function photoAlbumDeleteCurrent()'));assert(js.includes('await photoAlbumDeleteSelected({owner,rows:new Set([row]),viewer:v})'));assert(js.includes('v.owner!==owner'));assert(!js.includes("photoAlbumPreviewAction('删除照片')"));}});

test('album deletion supplies bounded pre-delete facts without rerecognition or reviving photo memory',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'photo-album.js');for(const marker of ['function photoAlbumDeleteSnapshot(rows,context)','deletedFacts=photoAlbumDeleteSnapshot(removed,albumContext)',"photoAlbumNotifyOperation('delete',removed.length,[],albumContext,deletedFacts)",'rows.filter(r=>allowed.has(r)).slice(0,20)',"r.visionState==='success'?text(r.desc,300)",'不是当前相册照片','不要重新识图'])assert(js.includes(marker));}});

test('recently deleted retains originals for three days and restores complete rows in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'photo-album.js');for(const marker of ['PHOTO_ALBUM_TRASH_MS=3*24*60*60*1000','photoAlbumTrashEntry()','async function photoAlbumTrashRestore()','async function photoAlbumTrashExpire()','S.photoAlbum.deletedItems=trash','items=before.concat(entry.row)','if(!await saveNowAsync())throw Error(\'清理未保存\')'])assert(js.includes(marker));}});


test('real-friend route recovery keeps read-only failover and single-write protection in both runtimes',()=>{for(const file of [WEB,PRIVATE]){const js=read(file);for(const marker of ['[GATE_URL,PF_RELAY_BASE].forEach','Math.min(ms||15000,15000)','attempt<(write?1:2)','backendCode:','pfSubmissionUnknown','phoneFriendSync(true,false)'])assert(js.includes(marker),file+': '+marker);}});

test('marketplace keeps couple-only cloud funds, guarded gift cards and original simulation payment isolation',()=>{
 for(const prefix of ['',PRIVATE_DIR]){
  const ui=read(prefix+'commerce-ui.js'),app=read(prefix+'app.js');
  for(const marker of ['function northMarketCoupleRole()','function northMarketTransactions()','northMarketTransactionSnapshot(d)','真人店铺不支持亲属卡','window.northMarketRoleBank','window.northMarketPinSettings','northMarketSpecChange()'])assert(ui.includes(marker));
  assert(app.includes('northMarketRoleBank(id)'));assert(app.includes('NorthMarket.giftCard(c,m)'));
 }
 const sql=read('supabase/migrations/202610070001_north_market.sql');
 for(const marker of ['values(actor,100000)','market-couple-only','market-completed-order-required','market-self-order-not-allowed','north_market_upload_boundary',"p_target not in ('wallet','couple')"])assert(sql.includes(marker));
});
test('marketplace preserves independent split confirmation, one seller reply and cloud-only new voucher purchase',()=>{
 for(const prefix of ['',PRIVATE_DIR]){
  const ui=read(prefix+'commerce-ui.js');
  for(const marker of ['northMarketResumeSplit(entry)','northMarketSplitPay(pin)','northMarketReviewInbox(false)','northMarketReplySend','northScheduleOpen(true)','window.northStartCouponPurchase=function(id){return northMarketCouponBuy(id);}','northArrivalBanner'])assert(ui.includes(marker));
 }
 const sql=read('supabase/migrations/202610070002_north_market_social_orders.sql');
 for(const marker of ['market-reply-already-sent','market-friend-only','if g.host_paid and g.guest_paid','g.state=\'pending\' and g.expires_at<=now()','market-client-used-for-split','market-scheduled-time-not-reached'])assert(sql.includes(marker));
});
test('market business retains finite paid inventory, manual couple funds, three storefronts and thirty-day visits',()=>{
 for(const prefix of ['',PRIVATE_DIR]){
  const ui=read(prefix+'commerce-ui.js'),app=read(prefix+'app.js');
  for(const marker of ['northRecentVisits(rows,now)','30*86400000','northExpireFootprints()','northBusinessRetry()','businessPending','northPreferredRoleFood','northRoleChoice','northRoleSimplePlan','northRoleOrderProgress','northRoleEnsureAction','northCompactOrderItems','northRoleBestCoupon','role_checkout','wx-north-food-result','northBusinessRoleRefresh','north-soldout','north-wallet-view'])assert(ui.includes(marker));
  assert(app.includes('NorthMarketBusiness.preferredFood'));assert(app.includes('NorthMarketBusiness.roleFacts'));
 }
 const sql=read('supabase/migrations/202610070002_north_market_social_orders.sql');
 for(const marker of ['values(actor,50000)','market-three-shop-limit','market-earned-profit-required','market-completed-order-no-refund','north_market_stock_take','north_market_stock_restore','north_market_stock_lots','north_market_role_order','notice_revision=i.restock_revision'])assert(sql.includes(marker));
});

test('cloud voucher entry keeps the colorful main page, one-line address and independent runner entry',()=>{
 for(const prefix of ['',PRIVATE_DIR]){
  const ui=read(prefix+'commerce-ui.js');
  for(const marker of ['north-voucher-header','northMarketCouponRules','northMarketCouponBuy','white-space:nowrap;overflow:hidden;text-overflow:ellipsis',"window.mtFoodErrand=function(){if(window.NorthRunner)NorthRunner.open();","c[0]==='errand'?'mtFoodErrand()'"])assert(ui.includes(marker));
  assert(ui.includes("v.page==='coupons'?' north-voucher-page'"));assert(ui.includes('return northMarketCoupons();'));
 }
});

test('market rules and distinct replenishment/wallet icons remain in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js');for(const marker of ['northArrivalRoute','north_role_arrival_','.north-search-recommend>button>span:not(.north-nearby-body)','northMarketPageGet','northMarketPagePut','data-cloud-group','northMarketBack','northMarketReviewStars','auto_delivery_at','north_shop_delivery_minutes','shop_cover','northMarketUtensilSave','northMarketProgress','northMarketHomeRefresh','north-cloud-order-detail','northVisibleCartRows','进入店铺继续结算','免邀请码预览不能提交真人订单','northPlayRulesHTML','northPlayRules()', 'northMerchantDefaultSpecs','northMerchantSpecsTemplate','northMerchantSpecsApply','_northStoreSpecTemplate','northOwnShopHomeHTML','northOwnShopOpen','northMerchantProductSpecs','northMerchantPreviewTab','northSpecDialogHTML','northSpecGroupsHTML','north-spec-sheet','northAIShopCheckout','northAITemperature','northAIQuotePreview','northBusinessBatchOpen','northMerchantQuickTag','northMerchantPreviewBack','northMarketArgument','north-menu-layout', 'data-north-icon="stock"','data-north-icon="wallet"','fmtDT(Date.parse(c.expires_at))'])assert(ui.includes(marker));assert.match(read(prefix+'app.js'),/cohab-history-delete[^>]*offDelHistory/);}});

test('delivery runner retains separate reward replay and game/result music in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const game=read(prefix+'north-runner.js');for(const marker of ['function primeMusic','north-runner-game.mp3',"music(v,'result',true)","music(v,'game',true)","a.loop=kind==='game'",'function project(gap)','g.orders=Math.min(g.physicsVersion>=6?25:g.physicsVersion>=5?18:10'])assert(game.includes(marker));}const sql=read('supabase/migrations/202610080002_north_runner_rewards.sql');for(const marker of ['north_runner_sessions','runner-too-fast','runner-invalid',"status='claimed'",'3000-used','runner_reward'])assert(sql.includes(marker));});

test('portable merchant packages and raw-mode cloud order recovery stay available in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js');for(const marker of ['northMerchantPackParse','northMerchantPortableImage','northMerchantExport','northMerchantImport','north-shop-pack'])assert(ui.includes(marker));const app=read(prefix+'app.js');assert(!app.includes("if(!_rawOutput&&typeof NorthMarketBusiness!=='undefined'&&typeof NorthMarketBusiness.ensureAction"));}assert(read('supabase/migrations/202610080003_north_runner_continuous_speed.sql').includes('physics_version'));});

test('dessert catalog, merchant removal and timed oral order recovery remain in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js');for(const marker of ['northBuiltinOpen','northMerchantSaleShop','northMerchantDelete','north-pack-export','explicitOrderRequest'])assert(ui.includes(marker));assert.match(read(prefix+'north-runner.js'),/p_physics:6/);assert.match(read(prefix+'小手机.html'),/assets\/north-dessert-shop\.js/);assert.match(read(prefix+'assets/north-dessert-shop.js'),/NORTH甜品店/);}});

test('missing commerce never silently exposes the legacy food renderer',()=>{for(const prefix of ['',PRIVATE_DIR]){assert.match(read(prefix+'app.js'),/function renderFood\(\)\{return northCommerceUnavailableHTML\(\);\}/);assert.match(read(prefix+'commerce-ui.js'),/__NORTH_COMMERCE_READY__=window\.__NORTH_SHELL_BUILD__/);assert.match(read(prefix+'小手机.html'),/onerror="northCommerceLoadFailed\(\)"/);}assert.match(read('sw.js'),/kind:'commerce'/);});

test('fixed dessert visibility and clearable search remain independent of saved keywords',()=>{for(const prefix of ['',PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js');assert(ui.includes("northCard()+northBuiltinCards('')"));assert(ui.includes('window.northSearchInput='));assert(!ui.includes('northSearchClearButton'));assert(ui.includes('function northFixedShopCard('));assert(ui.includes('localMenus:localMenus'));assert(ui.includes('if(!intent.catalogOnly&&(fixedShop||fixedMilk))return northRoleVirtualReceipt')); assert(ui.includes('editEpoch!==northSearchEditEpoch'));}});

test('real dish ordering preserves minimum completion and never reimports deleted local archives',()=>{for(const prefix of ['',PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js');assert(ui.includes('function northRoleCompleteMinimum('));assert(ui.includes('intent.catalogOnly'));assert(ui.includes('archived.status===\'deleted\''));assert(ui.includes('_northOrderFailureStage:stage'));assert(ui.includes('function northRoleRequestedLines('));assert(ui.includes('northCompactOrderItems(o,true)'));assert(ui.includes('taggedItems:meta.northTaggedItems')); }});

test('merchant product positions survive publication and both public and private editors',()=>{for(const prefix of ['',PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js');assert(ui.includes('window.northMerchantProductMove='));assert(ui.includes('function northMerchantOrderedProducts('));assert(ui.includes('p._northDisplayOrder=index'));assert(ui.includes('view.products=northMerchantOrderedProducts(data.products)'));}});

test('role chooses its own search tool and deleted shops do not remain active joint businesses',()=>{for(const prefix of ['',PRIVATE_DIR]){const app=read(prefix+'app.js'),ui=read(prefix+'commerce-ui.js');assert(app.includes("function autoWebQuery(){return ''; }"));assert(app.includes('NorthMarketBusiness.queryShops(c,_shopAction[1])'));assert(app.includes('_deliveryActionMeta.northRequestKey||_deliveryActionMeta.messageId'));assert(ui.includes('function northRoleOrderRequest('));assert(ui.includes('function northActiveBusinessData('));assert(ui.includes('northActiveBusinessData(v.data)'));}});

test('cloud coupon selector shares the original ticket layout',()=>{for(const prefix of ['',PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js');assert(ui.includes('function northMarketCouponCard('));assert(ui.includes('northMarketCouponCard(c,true,d.couponId===c.id)'));assert(ui.includes('northMarketCouponCard(c,false,false)'));}});


test('cloud deletion, adjacent moves, nonempty shop continuation and natural social openings remain',()=>{for(const prefix of ['',PRIVATE_DIR]){const app=read(prefix+'app.js'),ui=read(prefix+'commerce-ui.js');for(const marker of ['async function northShopPostQueryReply(','_northShopReplyFailure','function roleSocialOpeningPrompt(','不要习惯性以'])assert(app.includes(marker));for(const marker of ['async function northSyncDeletedShops(',"northMarketRpc('shop_delete'",'window.northBusinessDeleteShop=','target=index+direction'])assert(ui.includes(marker));}const sql=read('supabase/migrations/202610080006_north_market_shop_delete.sql');assert(sql.includes('deleted_at'));assert(sql.includes('market-shop-deleted'));});


test('shop lookup returns a visible result card and the original McDonalds pack stays installed',()=>{for(const prefix of ['',PRIVATE_DIR]){const app=read(prefix+'app.js'),ui=read(prefix+'commerce-ui.js'),html=read(prefix+'小手机.html');assert(app.includes('function northShopQueryRecord('));assert(app.includes("m.type==='shopquery'"));assert(ui.includes('function northShopQueryCard('));assert(ui.includes('查看完整店铺'));assert(html.includes('assets/north-mcdonalds-shop.js'));assert(read(prefix+'assets/north-mcdonalds-shop.js').includes('麦麦五件套'));}assert(read('sw.js').includes("GLASS_ICON_CACHE='north-glass-icons-v2'"));});


test('personal wardrobe stays account-isolated and framing never turns hand/back requests into forced portraits',()=>{for(const prefix of ['',PRIVATE_DIR]){const app=read(prefix+'app.js'),ui=read(prefix+'commerce-ui.js');for(const marker of ['function userImageStudioContact(','function roleImageFrame(','【局部构图优先】','【参考图人物绑定】','requireReferences:','本次未退回随机形象','accountId:actId()'])assert(app.includes(marker));assert(ui.includes('queriedMeal'));assert(ui.includes('plainMeal'));assert(read(prefix+'小手机.html').includes('assets/north-luckin-shop.js'));assert(read(prefix+'wechat-me.js').includes('我的形象工作室与衣柜'));}});


test('pharmacy remains in medicine category and the personal wardrobe entry stays at the profile bottom',()=>{for(const prefix of ['',PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js'),me=read(prefix+'wechat-me.js'),html=read(prefix+'小手机.html');assert(ui.includes("['medicine','看病买药','看病买药']"));assert(html.includes('assets/north-pharmacy-shop.js'));const profile=me.slice(me.indexOf('function renderWxProfile('),me.indexOf('function wxProfileAvatar'));assert(profile.indexOf('userImageStudioOpen()')>profile.indexOf("wxProfileEdit('persona')"));assert(read(prefix+'assets/north-pharmacy-shop.js').includes('布洛芬缓释胶囊'));}});

test('web and private launch isolate optional component availability',()=>{
 for(const relative of ['app.js','native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js']){
  const launch=fs.readFileSync(new URL('../'+relative,import.meta.url),'utf8');
  assert.ok(launch.includes("typeof openPixelHome!=='function'"));
  assert.ok(launch.includes("typeof openPetGame!=='function'"));
 }
});

test('store sharing, oral stock reminders and purchase/sales inspection remain in both runtimes',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const commerce=fs.readFileSync(prefix+'commerce-ui.js','utf8'),app=fs.readFileSync(prefix+'app.js','utf8');for(const marker of ['northShareVisit','northSharedCatalog','northBusinessReminderFlights','_northBusinessNoticeIds','<300000','northPrepareOrderInspection','店铺收到的顾客订单'])assert.ok(commerce.includes(marker),prefix+marker);assert.ok(app.includes("m.type==='shopshare'"));assert.ok(app.includes('NorthMarketBusiness.prepareInspection(c)'));}});

test('historical opening reward identity and ledger guards remain independent of initial grant',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const s=fs.readFileSync(prefix+'commerce-ui.js','utf8');for(const marker of ['northMarketShopRewardHTML','northMarketShopRewardClaim','开店1000额度已领取'])assert.ok(s.includes(marker));}const sql=fs.readFileSync('supabase/migrations/202610080007_north_market_shop_reward.sql','utf8');for(const marker of ["north_market_identity(p_phone_id,p_secret)","where kind='shop_reward'","deleted_at is null","north-market-owner:","north-market-wallet:","rewardDuplicate"])assert.ok(sql.includes(marker));});

test('cloud review images keep direct image viewer hooks in web and private',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const s=fs.readFileSync(prefix+'commerce-ui.js','utf8');assert.ok(s.includes('northMarketReviewPhoto(url,r.order_id,i,false)'));assert.ok(s.includes('northMarketReviewPhoto(url,d.id,i,true)'));assert.ok(s.includes("typeof viewImg==='function'"));}});

test('role approval pays without a second owner PIN and retains wallet PIN branch',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const s=fs.readFileSync(prefix+'commerce-ui.js','utf8');assert.ok(s.includes("roleAuto:true"));assert.ok(s.includes("await northMarketRoleContinue(r.id)"));assert.ok(s.includes("return await northMarketSubmitOrder('')"));}assert.ok(fs.readFileSync('supabase/migrations/202610080007_north_market_shop_reward.sql','utf8').includes('role-card-no-second-pin'));});

test('cloud seller order totals and three minute runner cap remain inherited',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){assert.ok(fs.readFileSync(prefix+'commerce-ui.js','utf8').includes('northMyAssetOrders().count'));assert.ok(fs.readFileSync(prefix+'north-runner.js','utf8').includes('p_physics:6'));}const sql=fs.readFileSync('supabase/migrations/202610080007_north_market_shop_reward.sql','utf8');for(const marker of ['sellerOrderCount','runner-three-minute-v5','greatest(0,10000-used)'])assert.ok(sql.includes(marker));});

test('shared restaurant short buy and meal requests retain context in both runtimes',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const s=fs.readFileSync(prefix+'commerce-ui.js','utf8');for(const marker of ['northRoleShortBuyContext','northRoleSharedMenuFacts','sharedShopMenu:northRoleSharedMenuFacts(c)','牛腩|小炒肉|米饭|正餐'])assert.ok(s.includes(marker));}});

test('final runner150 and hidden intermediate shop-query bubbles remain inherited',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const game=fs.readFileSync(prefix+'north-runner.js','utf8'),app=fs.readFileSync(prefix+'app.js','utf8');assert.ok(game.includes('p_physics:6'));assert.ok(game.includes('每局最长150秒'));assert.ok(app.includes("function bubbleRow(c,m){if(m&&m.type==='shopquery')return '';"));}assert.ok(fs.readFileSync('supabase/migrations/202610080008_north_runner_150_seconds.sql','utf8').includes('runner-150-seconds-v6'));});

test('missing flight query runtime cannot block role prompts or generic chat',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const s=fs.readFileSync(prefix+'travel-flight-booking.js','utf8');for(const marker of ['function flightReady()',"typeof NorthTravelFlight!=='undefined'",'flightReady()?NorthTravelFlight.state():null','Array.isArray(q.people)','!c||!flightReady()'])assert.ok(s.includes(marker));}});

test('shop reward lifetime tiers and selected restocking keep backend ownership and cloud startup fees',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const s=fs.readFileSync(prefix+'commerce-ui.js','utf8');for(const marker of ['northBusinessStockSelect','northBusinessSelectionRows','northBusinessBatchOpen(true)','p_tier:tier','删店重开不重置','从本人美团云端余额支付，不要求净利润'])assert.ok(s.includes(marker),marker);}const sql=fs.readFileSync('supabase/migrations/202610080009_north_market_shop_reward_tiers.sql','utf8');for(const marker of ['north_market_one_shop_reward_tier','shop_reward_tier=1','owned<p_tier','p_tier<>claimed+1','balance=balance-fee','else 50000 end','public.north_market_shop_reward(p_phone_id,p_secret,1)'])assert.ok(sql.includes(marker),marker);});

test('realized profit remains visible and deleted shop filtering is seller-only before pagination',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const s=fs.readFileSync(prefix+'commerce-ui.js','utf8');for(const marker of ['已实现净利润','money(d.profit/100)','northMarketVisibleOrders','if(!v.seller)return rows','northMarketWalletCache=null;northMarketPageReset()'])assert.ok(s.includes(marker),marker);}const sql=fs.readFileSync('supabase/migrations/202610080010_north_market_deleted_shop_orders.sql','utf8');assert.ok(sql.indexOf('not coalesce(p_seller,false)')<sql.indexOf('limit 21'));assert.ok(sql.includes('s.deleted_at is null'));assert.ok(!/delete from|truncate/i.test(sql));});

// ROLE_ALBUM_SAVED_V1 (2026-10-30): the gallery now also includes photos the role saved itself; markers unchanged
test('role phone gallery reads only real album photos the role liked or saved and never routes to the legacy generated album',()=>{for(const base of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const app=fs.readFileSync(base+'app.js','utf8'),album=fs.readFileSync(base+'photo-album.js','utf8');assert.ok(app.includes("typeof renderRolePhotoAlbum==='function'?renderRolePhotoAlbum(id)"));assert.ok(!app.includes("title='相册';body=spyAlbumHTML(d)"));for(const marker of ['photoAlbumRoleLikedRows','likes[c.id]','snapshot.owner!==(S.me.active','模拟按钮不可点击','rows.includes(previous.selected)'])assert.ok(album.includes(marker),marker);}});


test('calendar role participation and real shared scheduling remain in both runtimes',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const app=fs.readFileSync(prefix+'app.js','utf8');for(const marker of ['function calParticipation(e,cid)','function calRoleCanRemind(e,cid)','async function calPlayerConsume(content,c,turn)','function calCreatedCardHTML(m)','function calFireCalendarCare(now)','async function calRoleParticipationConsume(content,c)','function calCareValid(meta,cid,owner)','async function calEventOutcome(id,date)','function calParticipationHTML(e,draft)','function calPeriodOpen('])assert.ok(app.includes(marker),marker);}});
test('merchant replenishment keeps one-shop quotes, shop-scoped lists and explicit per-product quantities',()=>{for(const prefix of ['', 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/']){const ui=fs.readFileSync(prefix+'commerce-ui.js','utf8');for(const marker of ['function northBusinessShopId(data)','function northBusinessCurrentStock(data)','window.northBusinessShopSelect=','window.northBusinessBatchQuantity=','onlyEmpty:selectedOnly!==true','new Set(rows.map(function(r){return r.shop_id;})).size!==1'])assert.ok(ui.includes(marker),marker);}});


test('calendar offers a desktop exit and warm shop remains in both built-in catalogues',()=>{for(const prefix of ['', PRIVATE_DIR]){const app=read(prefix+'app.js');assert.ok(app.includes('function calHome()'));assert.ok(app.includes('aria-label="返回主屏幕"'));assert.ok(read(prefix+'glass-theme.css').includes('.cal-integrated-page .cal-period-note'));assert.ok(read(prefix+'assets/north-dessert-shop.js').includes('north-nuanyan'));}});


test('deleted merchant recovery remains owner-authenticated and does not charge or reset rewards',()=>{for(const prefix of ['', PRIVATE_DIR]){const ui=read(prefix+'commerce-ui.js');for(const marker of ['northDeletedShopsOpen','northDeletedShopRestore','northRestoredShop','恢复不收费','恢复中…'])assert.ok(ui.includes(marker),marker);}const sql=read('supabase/migrations/202610090001_north_market_shop_restore.sql');for(const marker of ['owner_id=actor','market-revision-changed','market-shop-limit','deleted_at=null,published=false','north-market-owner:'])assert.ok(sql.includes(marker),marker);assert.ok(!/update public\.north_market_wallets|insert into public\.north_market_ledger/i.test(sql));});

test('calendar manual visibility, complete streaming replies and existing-session failover persist in both cores',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'app.js'),diag=read(prefix+'request-diagnostics.js'),license=read(prefix+'license-gate.js');assert(js.includes('e.editorVersion===1||p.legacyVisible'));assert(js.includes('collection=calCollections().find(c=>c.visible!==false);'));assert(js.includes('S.settings.chatStreaming===true'));assert(diag.includes('function streamData(raw)'));assert(diag.includes("if(!complete)throw new Error"));assert(license.includes("error.code === 'license-session-missing'"));}assert(read('sw.js').includes("kind:'requestDiagnostics'"));});

test('encoded iOS home-screen explicit updates and reloads bypass the stale shell',()=>{const sw=read('sw.js');assert(sw.includes('decodedPath=decodeURIComponent(url.pathname)'));assert(sw.includes("url.searchParams.has('north_update')"));assert(sw.includes("request.cache==='reload'"));assert(sw.includes('if(cached&&!explicit&&!reloading)return cached;'));});

test('role actions respect current targets, decisions, thought boundaries and completed food requests',()=>{for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'app.js'),ui=read(prefix+'commerce-ui.js');for(const marker of ['function roleActionEnvelopeContent(','function roleAllLockAnnounced(','announcementSaved===true&&roleAllLockAnnounced','_postedDecision','function roleThoughtRecencyText(','latest()!==turn',"if(act==='解锁'&&unlockVeto(arg))return '';",'_flightFailureInfo','NorthFlightBooking.consume(content,c'])assert(js.includes(marker));assert(ui.includes('function northRoleCompletedFood('));assert(ui.includes('fixedMilk'));assert(read(prefix+'travel-hotel-data.js').includes('["延安","中国","Yanan"]'));assert(read(prefix+'travel-flight-booking.js').includes('preferredTime'));}assert(read('supabase/functions/phone-role-push/index.ts').includes('function roleVerifiedConversationBoundary('));});


// v1688/v1691: restore only requested interactions and foreground, not the optical renderer.
test('hidden chat preserves contacts/history and separates accounts; new messages restore visibility',async()=>{
 const {default:vm}=await import('node:vm');
 for(const file of [WEB,PRIVATE]){
  const js=read(file),start=js.indexOf('function wxHiddenChatStore('),end=js.indexOf('function wxChats(',start);
  assert(start>=0&&end>start);const ctx={S:{contacts:[{id:'role-a'}],chats:{'role-a':[{text:'retained'}]}},owner:'main',actId:()=>ctx.owner,save(){},render(){},toast(){}};
  const before=JSON.stringify(ctx.S);vm.createContext(ctx);vm.runInContext(js.slice(start,end),ctx);
  const at=Date.now();ctx.wxChatHide('role:role-a');assert(ctx.wxChatIsHidden('role:role-a',at-1));
  assert.equal(JSON.stringify({contacts:ctx.S.contacts,chats:ctx.S.chats}),before);
  assert.equal(ctx.wxChatIsHidden('role:role-a',Date.now()+1000),false);
  ctx.owner='second';assert.equal(ctx.wxChatIsHidden('role:role-a',at-1),false);
  ctx.owner='main';ctx.wxChatRestore('role:role-a');assert.equal(ctx.wxChatIsHidden('role:role-a',at-1),false);
 }
});
test('bare continuation arrow exists only while the correct cohabitation reply awaits a tap',async()=>{
 const {default:vm}=await import('node:vm');
 for(const file of [WEB,PRIVATE]){
  const js=read(file),ctx={_cohabTap:null};vm.createContext(ctx);
  vm.runInContext(js.split(/\r?\n/).find(x=>x.startsWith('function cohabTapNextHTML(')),ctx);
  assert.equal(ctx.cohabTapNextHTML('a'),'');ctx._cohabTap={id:'a'};assert.match(ctx.cohabTapNextHTML('a'),/cohab-tap-next/);assert.equal(ctx.cohabTapNextHTML('b'),'');
  ctx._cohabTap=null;assert.equal(ctx.cohabTapNextHTML('a'),'');
  assert(!js.includes('body+\'<div class="cohab-tap-hint"'));
 }
});
test('widget foreground defaults white without changing pictures; retired private sync has no relay wait',()=>{
 for(const file of [WEB,PRIVATE]){const js=read(file);assert(js.includes("function glassWidgetTextColor(){return widgetHex(glassWidgetAppearance().textColor,'#ffffff');}"));assert(js.includes("svgIc('heart',19,'#fff',1.7)"));}
 const js=read(PRIVATE);assert(!js.includes('ROLE_SYNC_RELAY_BASE'));assert(!js.includes('_roleSyncRelayProbe'));assert(js.includes("return fetchT(roleSyncRpcCachedEndpoint(name),opt,ms)"));
});

test('private role sync uses one configured-backend request, propagates failure, and never probes the retired relay',async()=>{
 const {default:vm}=await import('node:vm');const js=read(PRIVATE),calls=[];
 const ctx={COMPANION_URL:'https://fixed-original.example',setTimeout,clearTimeout,Response,TextDecoder,companionCloudURL:()=> 'https://original-backend.example',fetchT:async(...args)=>{calls.push(args);return {ok:true};}};vm.createContext(ctx);
 vm.runInContext(js.slice(js.indexOf('async function roleSyncRpcEndpoint('),js.indexOf('async function companionRpc(')),ctx);
 assert.equal(await ctx.roleSyncRpcEndpoint('phone_role_push_pull'),'https://original-backend.example/rest/v1/rpc/phone_role_push_pull');
 assert.equal(await ctx.roleSyncTaskEndpoint(),'https://original-backend.example/functions/v1/phone-role-push');
 const options={method:'POST',body:'fixture'};await ctx.roleSyncRpcFetch('phone_role_push_ack',options,25000);
 assert.equal(calls.length,1);assert.equal(calls[0][0],'https://original-backend.example/rest/v1/rpc/phone_role_push_ack');assert.equal(calls[0][1],options);
 ctx.fetchT=async()=>{throw Error('network failed');};await assert.rejects(ctx.roleSyncRpcFetch('phone_role_push_pull',options,25000),/network failed/);
});

test('requested feature restoration never brings back the optical material in either runtime',()=>{
 for(const prefix of ['',PRIVATE_DIR]){const js=read(prefix+'app.js'),css=read(prefix+'glass-theme.css');
  assert(!js.includes('window.NorthOpticalGlass='));assert(!js.includes('NORTH_OPTICAL_MATERIAL_V1'));assert(!css.includes('[data-north-optical]'));
  assert(css.includes('NORTH_OFFLINE_TRANSPARENT_V2'));assert(css.includes('box-shadow:none!important'));}
});

test('private inbox failover is bounded through a stalled body; the released old code remains waiting',async()=>{
 const {default:vm}=await import('node:vm');const {execFileSync}=await import('node:child_process');
 const priv=read(PRIVATE),old=execFileSync('git',['show','e1aab3bc:native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js'],{encoding:'utf8',maxBuffer:10000000});
 async function run(js){const calls=[];let controller,cancelled=false;const source=js.slice(js.indexOf('// NORTH_ROLE_SYNC_DIRECT_V1:'),js.indexOf('async function companionRpc('));
  const rpc=js.split(/\r?\n/).find(x=>x.startsWith('async function companionRpc('));
  const ctx={COMPANION_URL:'https://original.example',companionCloudURL:()=> 'https://original.example',companionFeatureAvailable:()=>true,privatePhoneAccountAvailable:()=>false,companionHeaders:()=>({'Content-Type':'application/json'}),setTimeout:(fn,ms)=>setTimeout(fn,Math.min(ms,20)),clearTimeout,Response,TextDecoder,
   fetchT:async(url)=>{calls.push(url);if(calls.length>1)return new Response('[{"id":"fixture-message","roleId":"fixture-role","body":"收到消息"}]');return new Response(new ReadableStream({start(c){controller=c;c.enqueue(new TextEncoder().encode('['));},cancel(){cancelled=true;}}));}};
  vm.createContext(ctx);vm.runInContext(source+rpc,ctx);const pending=ctx.companionRpc('phone_role_push_pull',{p_target:'fixture-device',p_owner_secret:'fixture-owner-secret-123456',p_limit:20}).then(rows=>({rows}),error=>({error:String(error.message)}));
  const result=await Promise.race([pending,new Promise(r=>setTimeout(()=>r({waiting:true}),90))]);try{controller.error(Error('fixture cleanup'));}catch(_){}await pending;return {result,calls,cancelled};
 }
 const before=await run(old);assert.equal(before.result.waiting,true);assert.equal(before.calls.length,1);
 const after=await run(priv);assert.equal(after.result.rows[0].body,'收到消息');assert.equal(after.calls.length,2);assert(after.cancelled);
});
test('private inbox alternate cannot reroute model requests, device controls, other projects or authorization refusals',async()=>{
 const {default:vm}=await import('node:vm');const js=read(PRIVATE),src=js.slice(js.indexOf('// NORTH_ROLE_SYNC_DIRECT_V1:'),js.indexOf('async function companionRpc(')),calls=[];
 const ctx={COMPANION_URL:'https://original.example',companionCloudURL:()=> 'https://original.example',setTimeout,clearTimeout,Response,TextDecoder,fetchT:async(url)=>{calls.push(url);return new Response('{"message":"denied"}',{status:403});}};
 vm.createContext(ctx);vm.runInContext(src,ctx);const opt={method:'POST',body:JSON.stringify({p_target:'device',p_owner_secret:'owner-secret-123456789012345'})};
 assert.equal((await ctx.roleSyncRpcFetch('phone_role_push_pull',opt,50)).status,403);assert.equal(calls.length,1);calls.length=0;
 for(const fn of ['phone_companion_enqueue_command','phone_role_push_upsert_profile','phone_role_background_enqueue'])await ctx.roleSyncRpcFetch(fn,opt,50);
 assert(calls.every(url=>!url.includes('/role-inbox/')));
 ctx.companionCloudURL=()=> 'https://custom-project.example';ctx.fetchT=async url=>{calls.push(url);throw Error('network failed');};const prior=calls.length;await assert.rejects(ctx.roleSyncRpcFetch('phone_role_push_pull',opt,50),/network failed/);assert.equal(calls.length,prior+1);assert(!calls.at(-1).includes('/role-inbox/'));
});

test('private inbox buffering preserves no-content ACK and does not duplicate it',async()=>{
 const {default:vm}=await import('node:vm');const js=read(PRIVATE),src=js.slice(js.indexOf('// NORTH_ROLE_SYNC_DIRECT_V1:'),js.indexOf('async function companionRpc('));let calls=0;
 const ctx={COMPANION_URL:'https://fixed.example',companionCloudURL:()=> 'https://custom.example',setTimeout,clearTimeout,Response,TextDecoder,fetchT:async()=>{calls++;return new Response(null,{status:204});}};
 vm.createContext(ctx);vm.runInContext(src,ctx);const r=await ctx.roleSyncRpcFetch('phone_role_push_ack',{method:'POST',body:'{}'},50);assert.equal(r.status,204);assert.equal(await r.text(),'');assert.equal(calls,1);
});

test('private inbox cannot be held forever by an optional controller claim; other writes still await the claim',async()=>{
 const {default:vm}=await import('node:vm');const js=read(PRIVATE),src=js.slice(js.indexOf('// NORTH_ROLE_SYNC_DIRECT_V1:'),js.indexOf('async function companionRpc('));
 const rpc=js.split(/\r?\n/).find(x=>x.startsWith('async function companionRpc('));
 const ctx={COMPANION_URL:'https://original.example',companionCloudURL:()=> 'https://original.example',companionFeatureAvailable:()=>true,privatePhoneAccountAvailable:()=>true,privatePhoneClaimCompanionController:()=>new Promise(()=>{}),companionHeaders:()=>({'Content-Type':'application/json'}),setTimeout:(fn,ms)=>setTimeout(fn,Math.min(ms,15)),clearTimeout,Response,TextDecoder,fetchT:async()=>new Response('[{"id":"received","body":"消息不能被核验卡住"}]')};
 vm.createContext(ctx);vm.runInContext(src+rpc,ctx);
 const rows=await ctx.companionRpc('phone_role_push_pull',{p_target:'device',p_owner_secret:'owner-secret-123456789012345',p_limit:1});assert.equal(rows[0].id,'received');
 const write=ctx.roleInboxClaimController('phone_companion_enqueue_command');const stopped=await Promise.race([write.then(()=>false),new Promise(r=>setTimeout(()=>r(true),30))]);assert(stopped);
 ctx.fetchT=async()=>new Response('[]');await assert.rejects(ctx.companionRpc('phone_role_push_pull',{}),/控制权核验等待超时/);
});

test('a stalled authorization refusal never switches the private inbox to another endpoint',async()=>{
 const {default:vm}=await import('node:vm');const js=read(PRIVATE),src=js.slice(js.indexOf('// NORTH_ROLE_SYNC_DIRECT_V1:'),js.indexOf('async function companionRpc('));let calls=0;
 const ctx={COMPANION_URL:'https://original.example',companionCloudURL:()=> 'https://original.example',setTimeout:(fn,ms)=>setTimeout(fn,Math.min(ms,10)),clearTimeout,Response,TextDecoder,fetchT:async()=>{calls++;return new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{'));}}),{status:403});}};
 vm.createContext(ctx);vm.runInContext(src,ctx);await assert.rejects(ctx.roleSyncRpcFetch('phone_role_push_pull',{method:'POST',body:'{}'},50),/完整响应超时/);assert.equal(calls,1);
});

test('web and private retain per-message WeChat motion without touching receipt facts',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file);assert.match(js,/WECHAT_MESSAGE_MOTION_V1694/);assert.match(js,/born\+2000/);assert.match(js,/wechatMotionMount\(c\)/);assert.match(js,/data-wx-read=/);assert.match(js,/roleMarkRead\(id\)/);assert.match(js,/pfAckRead\(mid\)/);}});

test('WeChat entrance survives local acknowledgement and redraw on web and private',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file);assert.match(js,/function wechatMotionMessageId\(m\)/);assert.match(js,/data-wx-motion-id=/);assert.match(js,/rec\.avatarMotion\.currentTime/);assert.match(js,/animation\.currentTime=age/);}});

test('WeChat timestamps and read letters retain animation progress on redraw',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file);assert.match(js,/times:new Map\(\)/);assert.match(js,/rec\.motion\.currentTime/);assert.match(js,/rec\.readNode===el/);assert.match(js,/previous\[i\]\.currentTime/);assert.match(js,/rec\.readShownAt=now/);}});

test('all small phone chat surfaces keep natural motion while cinema remains excluded',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file);assert.match(js,/NATURAL_CHAT_MOTION_ALL_V1/);for(const marker of ["off:'offbg'","rp:'rpbg'","dydm:'dydmbox'","hischat:c.fid","phonesms:'smsbody'",'naturalMotionTransientScan()','naturalMotionTransient(line,source)',"c.p==='cinema'"])assert(js.includes(marker),marker);assert.match(js,/phraseDurationMs:420,translateY:12,scale:0\.97/);assert.match(js,/data-chat-motion-row=/);}});

test('natural chat follow, clear narration and music composer recovery remain on both sources',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file);for(const marker of ['MUSIC_CHAT_RECOVERY_V1','filter:none!important;transform:none!important','st.animating=true','data-music-avatar','一起听回复失败','inp.scrollTop=0'])assert(js.includes(marker),marker);}});

test('music normal-flow composer retains WeChat model budget and same-route fallback',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file);assert(js.includes('MUSIC_STABLE_FLOW_V1'));assert(js.includes('musicReplyStatus'));const part=js.slice(js.indexOf('async function aiMusicReply('),js.indexOf('function musicHomeSongHTML('));assert(part.includes('wechatPrimaryReply'));assert(part.includes('independentRoleModel:true,complete:true'));assert(!part.includes('max:200'));}});

test('thought metadata stays exclusive to WeChat role private replies',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file);assert(js.includes('messages=roleMoodScopeMessages(messages,opt)'));assert(js.includes('const rawText=roleMoodScopeText('));assert(js.includes('_md={allowWechatThought:true,roleReplyLanguageGuard:true'));const music=js.slice(js.indexOf('async function aiMusicReply('),js.indexOf('function musicHomeSongHTML('));assert(!music.includes('allowWechatThought:true'));}});

test('music reply failures persist across redraw and include preparation and delivery stages',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file);for(const marker of ['musicReplyStatusText(sess&&sess.cid)','musicReplyFailure(stage,e,cid)',"stage='显示角色回复'","stage='匹配歌曲'","diagnosticRoleId:cid,roleInterceptStage:'音乐回复'"])assert(js.includes(marker),marker);assert(!js.includes('if(!c||c.blocked)return;musicInit();_mReplyBusy=true'));}});

test('release updates preserve the inherited travel price calculation',()=>{for(const file of ['app.js',PRIVATE]){const js=read(file),start=js.indexOf('function tvPrice('),end=js.indexOf('function tvFlightNo(',start),ctx={tvCity:()=>({i:false}),TV_CLS:[{k:'economy',m:1}],Math};vm.createContext(ctx);vm.runInContext(js.slice(start,end),ctx);assert.equal(ctx.tvPrice('北京','上海','economy'),1790);}});

for(const file of ['app.js','native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js'])test(file+': Douyin per-message receipts and stable moment reply motion remain present',()=>{const s=read(file);assert.ok(s.includes('class="dydm-read" data-wx-read="已读"'));assert.ok(s.includes('.dydm-read[data-wx-read]'));assert.ok(s.includes('function momentReplyMotionScan()'));assert.ok(s.includes('momentCommentMotionAttr(p.id,cm)'));assert.ok(s.includes('naturalMotionTransientScan();momentReplyMotionScan();'));});

for(const file of ['app.js','native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js'])test(file+': global gray bubbles reach role groups and retain member overrides',()=>{const s=read(file);assert.ok(s.includes("gray:{meBg:'#95ec69'"));assert.ok(s.includes("themBg:'#2c2c2e',themText:'#ececec'"));assert.ok(s.includes('if(own)return own;const b=S.me&&S.me.wxFeatures&&S.me.wxFeatures.globalBubble;'));});

for(const file of ['app.js','native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js'])test(file+': X typing and failures remain visible with session ownership',()=>{const s=read(file);assert.ok(s.includes('const _xDMReplies=new WeakMap();'));assert.ok(s.includes('class="xmsg xdm-typing"'));assert.ok(s.includes('推特私信回复失败：'));assert.ok(s.includes('finally{_xDMReplies.delete(d);paint();}'));assert.ok(s.includes('actId()===account&&S.x===owner'));});

for(const file of ['app.js',PRIVATE])test(file+': optional route reasoning and raw offline narration keep their contracts',()=>{
 const s=read(file);for(const marker of ['reasoningEnabled:x.reasoningEnabled===true','id="s_reasoning_on"','body.reasoning_effort=',"who:part.kind==='nar'?'旁白':'ta'","m.who==='ta'&&offResponsePart(m.text).kind==='nar'"])assert(s.includes(marker),marker);
});
test('APNs quiet control is stripped at final notification projection',()=>{
 const s=read('supabase/functions/phone-role-push/index.ts');const projection=s.slice(s.indexOf('function roleNotificationBody('),s.indexOf('function roleNotificationPreview('));assert(projection.includes('保持安静|不说话|沉默|不回'));
});

test('precise time trial stays opt-in and independent from ordinary messages and background task kinds',()=>{for(const prefix of ['',PRIVATE_DIR]){const a=read(prefix+'app.js'),t=read(prefix+'cohab-theater.js');for(const marker of ['PRECISE_ROLE_TIME_TEST_V1','preciseRoleTime===true','测试角色精准时间观念','preciseRoleTimeEpoch','rolePreciseTimeNoteValid(note,id)'])assert(a.includes(marker));assert(t.includes("typeof rolePreciseTimePrompt==='function'?rolePreciseTimePrompt(c,now):''"));}const e=read('supabase/functions/phone-role-push/index.ts');assert(e.includes('function rolePreciseTimeCandidate('));assert(e.includes('preciseTimeRuns'));assert(e.includes('activityQuietForThirtyMinutes(freshProfile)'));assert(!e.includes('p_kind: \'preciseTime\''));});

// Pending-tap arrows must survive all cohab renderers, including disabled theater with cast history.
test('cohabitation continuation indicator survives alternate renderers and cleans up on release',()=>{for(const prefix of ['',PRIVATE_DIR]){const a=read(prefix+'app.js'),t=read(prefix+'cohab-theater.js');assert(a.includes('COHAB_CONTINUATION_ARROW_V2'));assert(a.includes('function cohabTapIndicatorSync()'));assert(a.includes('clearInterval(t.watch);cohabTapIndicatorSync();t.resolve();'));assert(t.includes("!sel&&!away&&typeof cohabTapNextHTML==='function'?cohabTapNextHTML(id):''"));}});

test('private v1737 inherits main v1726 through v1732 with the explicitly authorized liquid glass',()=>{const a=read(PRIVATE),ui=read(PRIVATE_DIR+'commerce-ui.js');assert(read(PRIVATE_DIR+'glass-theme.css').includes('PRIVATE_LIQUID_GLASS_V1737'));assert(a.includes('onclick="lgOpen()"'));for(const k of ['function roleOrderCoolingDown(','function tvV2DayNotice(','async function stkSelDelete(','async function stickerLocalize(','function phoneFriendPollDelay(','function phoneFriendSyncActive('])assert(a.includes(k),k);for(const k of ['function northRoleFallbackPick(','async function northMarketRelayReady('])assert(ui.includes(k),k);for(const k of ['/* ===== v1716 液态玻璃','function lgDraw(','function lgHomeRefresh('])assert(a.includes(k),k);});

test('roleplay waiting/reply recovery and runner DPR repair stay in both runtimes',()=>{for(const prefix of ['',PRIVATE_DIR]){const a=read(prefix+'app.js'),g=read(prefix+'north-runner.js');assert(a.includes('ROLEPLAY_REPLY_RECOVERY_V1734'));assert(a.includes("diagnosticChannel:'roleplay'"));assert(a.includes('class="rp-reply-error"'));assert(g.includes('RUNNER_CANVAS_RECOVERY_V1734'));assert(g.includes('ctx.setTransform(v.canvas.width/v.w,0,0,v.canvas.height/v.h,0,0)'));}});

test('web manual recovery keeps lazy media and verified before state; private recovery remains independent',()=>{const a=read(WEB),b=read(PRIVATE);assert(a.includes('WEB_LOCAL_RECOVERY_MEDIA_V1'));const h=a.slice(a.indexOf('async function recoveryHydrateCandidate('),a.indexOf('async function recoveryCollectCandidates('));assert(!h.includes('await imgAll()'));assert(h.includes('if(!lazyStoredImagesOn())'));assert(a.includes('verified.json!==beforeJSON'));assert(a.includes('webRecoveryPersistState()'));assert(!b.includes('WEB_LOCAL_RECOVERY_MEDIA_V1'));});

test('private current KFC category commitments retain action repair in both output modes',()=>{for(const prefix of [PRIVATE_DIR]){const delivery=read(prefix+'delivery.js'),app=read(prefix+'app.js');assert.ok(delivery.includes('function contextualCommittedKfcChoice('));assert.ok(delivery.includes('delegatedChoiceIntent(userText)||contextualCommittedKfcChoice(c,userText,currentReply)'));assert.ok(app.includes('deliveryCurrentKfcChoiceCommitted(c,_deliveryPendingUserText,content)'));assert.ok(app.includes("if(!_rawOutput&&_deliveryCurrentUserTurn"));}});

for(const file of [WEB,PRIVATE])test(file+': search, batched translation, group limits, summary perspective and role-WeChat repeat fixes stay present',()=>{const s=read(file);for(const marker of ['function wxSearchJump(','function chatJumpToMessage(','function roleTextTranslationFlush(','function groupTotalCap(','g.roleMsgMax=roleMax','function summaryPerspectiveIssue(','function hisCollapseRepeats('])assert(s.includes(marker),marker);});

for(const file of [WEB,PRIVATE])test(file+': grudge jail requires role announcement before entry',()=>{const s=read(file);for(const marker of ['GRUDGE_JAIL_ANNOUNCE_V1','s+=roleGrudgeJailPrompt(c)','announcementSaved===true&&roleJailAnnounced(decisionText,c)','content=roleJailTakeTags(content,_appControlTags)','content=roleJailTakeTags(content,_callJailTags)','content=roleJailTakeTags(content,_spyJailTags)'])assert(s.includes(marker),marker);assert(!s.includes('if(!_natural&&_gn>=8'));});

test('APNs environment recovery only follows an explicit BadDeviceToken rejection',()=>{const s=read('supabase/functions/phone-role-push/index.ts');assert(s.includes('APNS_ENV_FALLBACK_V1'));assert(s.includes('detail?.reason === "BadDeviceToken"'));assert(s.includes('if (alternate.ok) return'));});

// 角色扮演复用约会页面，但剧情、存档与身份保持独立。
test('roleplay keeps date surface, strict narration and archive-before-summary in both bundles',()=>{for(const file of [WEB,PRIVATE]){const app=read(file);for(const marker of ['ROLEPLAY_DATE_PAGE_V1','ROLEPLAY_SHARED_DATE_SURFACE_V2','ROLEPLAY_ARCHIVE_FIRST_V1','ROLEPLAY_FORMAT_SPLIT_V1','ROLEPLAY_COHAB_FORMAT_V1','ROLEPLAY_END_MESSAGE_V1','ROLEPLAY_TOUCH_SILENT_V1','ROLEPLAY_NATURAL_PLOT_V1','ROLEPLAY_INLINE_BOUNDARY_V1','ROLEPLAY_REASONING_ISOLATE_V1','ROLEPLAY_SAVE_SLOTS_V1','rpSummarizeArchive','rp-date-stage'])assert(app.includes(marker),file+': '+marker);}});

test('chat input diagnostics ship identically in both bundles',()=>assert.equal(read('browser-diagnostics.js'),read(PRIVATE_DIR+'browser-diagnostics.js')));


test('code assistant keeps deletable settings, independent routes and protocol adapters in both bundles',()=>{
 for(const file of ['app.js','native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js']){
  const src=read(file);for(const marker of ['CODE_MODEL_ROUTES_V2','function codeModelRoutes(','function codeModelProtocol(','function codeModelReadNative(','config.enabled===false||!config.key','代码助手设置已改变，任务暂停'])assert(src.includes(marker),file+' lost '+marker);
 }
});

test('chat keyboard sessions keep their connected input and never migrate between roles or accounts',()=>{
 for(const file of ['app.js','native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js']){
  const src=read(file);for(const marker of ['CHAT_COMPOSER_SESSION_V1','function chatComposerOwnsRoute(','function chatComposerPatchPage(','ta._chatAccount===actId()','ta._chatOwner===S','if(!_composerKept)restoreChatComposer','e.isComposing||ta._chatComposing||e.keyCode===229','!chatComposerOwnsRoute(ta,cur())||ta._chatId!==id'])assert(src.includes(marker),file+' lost '+marker);
 }
});

test('only Android web home launch requests fullscreen while private and Apple defaults stay standalone',()=>{
 const web=read('小手机.html');assert(web.includes('ANDROID_HOME_FULLSCREEN_V1'));assert(web.includes("display:android?'fullscreen':'standalone'"));assert(web.includes('android=/Android/i.test(ua)&&!ios'));
 for(const entry of ['index.html','小手机.html']){const html=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/'+entry);assert(html.includes("display:'standalone'"));assert(!html.includes('ANDROID_HOME_FULLSCREEN_V1'));}
});

test('role singing stays owner-bound and plays recordings instead of regenerating lyrics as speech',()=>{
 for(const file of [WEB,PRIVATE]){const src=read(file);assert(src.includes('ROLE_SONG_READY_FIRST_V1'),file+' lost ready performance priority');assert(src.includes('ROLE_SONG_MANUAL_CONVERSION_V1'),file+' lost manual conversion boundary');assert(src.includes('ROLE_SONG_REQUEST_ACTION_V1'),file+' lost named song request action');assert(src.includes('ROLE_SONG_INTRO_V1'),file+' lost natural song introduction');}
 for(const file of [WEB,PRIVATE]){const src=read(file);for(const marker of ['ROLE_SONG_LIBRARY_V1','ROLE_SONG_VOICE_REQUEST_V1','ROLE_SONG_CLOUD_V1','function roleSongConvert(','function roleSongCloudRequest(','function musicRoleSongs(','function roleSongVoiceMessage(','function roleSongPlayCall(','if(m&&m.roleSong)return roleSongSpeakMessage(m,o)','if(m&&m.roleSong)return false','roleSongStopCall(\'call-ended\')','x.role===\'assistant\'&&!x.roleSong&&!x.action'])assert(src.includes(marker),file+' lost '+marker);}
});

// MCP_ROLE_TOOLS_V1: retain connection verification, scoped execution and the user's two modes.
test('MCP role tools retain real dispatch, explicit grants, confirmation choice and no replay',()=>{
 for(const file of [WEB,PRIVATE]){const s=read(file);for(const marker of ['MCP_REQUEST_COST_V1','MCP_PROTOCOL_DISPATCH_V2','MCP_AUTH_ENTRY_V2','MCP_OAUTH_CLIENT_AUTH_V1','MCP_NATIVE_HTTP_V1','MCP_CONNECTION_GUIDE_V1','MCP_ROLE_TOOLS_V1','MCP_ISOLATED_BUDGET_V1','MCP_RESULT_CARDS_V1','MCP_INLINE_MUSIC_V1','MCP_OFFICIAL_CARDS_V1','MCP_OFFICIAL_HOST_V1','MCP_DATA_CARDS_V1','MESSAGE_MUSIC_MIX_V1','MCP_SPOTIFY_GMAIL_V1','MCP_SERVICE_CALLBACK_V1','MCP_COMPACT_ROLES_V1','MCP_CHAT_TRACE_V1','MCPTools.chatTraceHTML(m,id)','mcp-dialog-actions',"traceStage(ctx,'awaiting')","else if(c.p==='mcp')html=MCPTools.render()",'MCPTools.roleReply(messages,opt)',"live.mode!=='auto'",'c.roles.includes(ctx.roleId)',"rpc(c,'tools/call'",'ctx.used.has(fingerprint)',"'执行结果待核对'",'if(e&&e.mcpNoRetry)throw e','.mcp-page{--mc-bg:#000;--mc-card:#1c1c1e',"MCPTools.icon('mcp')",'const brandAssets='])assert(s.includes(marker),file+': '+marker);}
 assert(read('fish-oauth.html').includes("q.get('mcp')==='1'"));
 const bridge=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift');
 for(const marker of ['MCP_NATIVE_HTTP_V1','private final class PrivateMCPNetworkRequest','case "mcp.http.request":','case "mcp.http.cancel":','mcpNetworkRequests.count < 4','completionHandler(nil) // Never forward credentials'])assert(bridge.includes(marker),marker);
 assert(read('native/private-small-phone/XcodeProject/PhoneCompanionTest/LocalPhoneWebView.swift').includes('window.__SMALL_PHONE_MCP_HTTP__ = true;'));
});

// File generation is not delivery; both native shells must accept local Blob downloads.
test('unreadable media cannot abort file export and native shells keep a save path',()=>{
 for(const file of [WEB,PRIVATE])assert(read(file).includes('BACKUP_UNREADABLE_MEDIA_V1'),file);
 for(const file of ['PhoneCompanionTest/LocalPhoneWebView.swift','PhoneCompanionMac/MacPhoneBridge.swift']){const src=read('native/private-small-phone/XcodeProject/'+file);assert(src.includes('PRIVATE_LOCAL_FILE_EXPORT_V1'));assert(src.includes('WKDownloadDelegate'));assert(src.includes('downloadDidFinish'));}
});

test('long chat loading and call events retain one-shot ownership in both builds',()=>{
 for(const file of [WEB,PRIVATE]){const src=read(file);for(const marker of ['MSG_ARCHIVE_BOOT_RACE_V1','CALL_EVENT_CONSUME_ONCE_V1','CALL_MISSED_SESSION_V1','CALL_REDIAL_THREE_V1','CALL_REAL_FACTS_V1'])assert(src.includes(marker),file+': '+marker);}
});

test('native backup avoids Web Share and model source survives the sync boundary',()=>{for(const file of [WEB,PRIVATE])assert(read(file).includes('NATIVE_EXPORT_SHARE_BYPASS_V1')&&read(file).includes('BACKUP_SAVE_GESTURE_V1'));const adapter=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-device-sync-client.js');assert(adapter.includes('MODEL_SOURCE_BEFORE_SYNC_WAIT_V1'));assert(adapter.includes('PRIVATE_USER_EVENT_REPLY_PERMIT_V1'));});

test('MCP ask mode includes read-only calls and no receipt cannot become a result',()=>{for(const file of [WEB,PRIVATE])for(const marker of ['MCP_CONFIRM_ALL_CALLS_V1','MCP_CATALOG_TASK_ORDER_V1','MCP_NO_UNEXECUTED_RESULT_V1'])assert(read(file).includes(marker));assert(read('supabase/functions/phone-mcp-vault/core.mjs').includes('MCP_CONFIRM_ALL_CALLS_V1'));});

test('partial backup keeps media references and protects matching local images',()=>{for(const file of [WEB,PRIVATE])for(const marker of ['BACKUP_MISSING_MEDIA_REFERENCES_V1','BACKUP_MISSING_MEDIA_IMPORT_V1','NATIVE_BACKUP_SAVE_GESTURE_V1'])assert(read(file).includes(marker));});

test('Mac export can use the user-selected save panel inside the sandbox',()=>{const ent=read('native/private-small-phone/XcodeProject/PhoneCompanionMac.entitlements');assert(ent.includes('<key>com.apple.security.app-sandbox</key><true/>'));assert(ent.includes('<key>com.apple.security.files.user-selected.read-write</key><true/>'));});

test('MCP modern routes preserve required headers and Supabase discovery',()=>{for(const file of [WEB,PRIVATE])for(const marker of ['MCP_MODERN_ROUTING_HEADERS_V1','MCP_SUPABASE_MODERN_DISCOVERY_V1','MCP_PROVIDER_ERROR_DETAIL_V1'])assert(read(file).includes(marker));assert(read('supabase/functions/phone-mcp-vault/core.mjs').includes('MCP_MODERN_ROUTING_HEADERS_V1'));});

test('private Gmail keeps the formal API path and explicit non-idempotent sending',()=>{const src=read('services/phone-mcp-connect/handlers.mjs');assert(src.includes('MCP_GMAIL_REST_V1'));assert(src.includes('https://gmail.googleapis.com/gmail/v1/users/me'));assert(!src.includes('gmailmcp.googleapis.com'));assert(src.includes("const WRITE = new Set(['create_draft','send_email'])"));});

test('private sync keeps the focused same-account composer usable after publication',()=>{assert(read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-device-sync-client.js').includes('PRIVATE_SYNC_COMPOSER_OWNER_V1'));});

test('Gmail direct sending keeps its non-idempotent write contract',()=>{const src=read('services/phone-mcp-connect/handlers.mjs');assert(src.includes('MCP_GMAIL_SEND_V1'));assert(src.includes("api('messages/send'"));assert(src.includes("destructiveHint:t.name==='send_email'"));});

test('ordinary chat stays outside MCP and internal failures cannot become role speech',()=>{for(const file of [WEB,PRIVATE])for(const marker of ['MCP_ORDINARY_CHAT_ISOLATION_V1','MCP_FAILURE_IS_STATUS_V1','MODEL_FEATURE_EXPLICIT_ORIGIN_V1'])assert(read(file).includes(marker));});

test('primary authority owns account state and secondary stale outboxes cannot replay',()=>{const dir='native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/';assert(read(dir+'private-device-sync-client.js').includes('PRIVATE_PRIMARY_ONLY_DATA_V1'));assert(read(dir+'private-device-sync.js').includes('PRIVATE_PRIMARY_FOLLOWER_REBASE_V1'));const migration=read('supabase/migrations/202611190001_private_phone_primary_writes.sql');assert(migration.includes('PRIVATE_PRIMARY_ONLY_WRITES_V1'));assert(migration.includes("then raise exception 'primary_required'"));});

test('Spotify public catalog stays separate from personal account and Gmail grants',()=>{const src=read('services/phone-mcp-connect/handlers.mjs'),worker=read('services/phone-mcp-connect/worker.mjs');assert(src.includes('MCP_SPOTIFY_PUBLIC_SEARCH_V1'));assert(src.includes('SPOTIFY_CATALOG_TOKEN_SHA256'));assert(src.includes('MCP_SPOTIFY_SCOPED_IDENTITY_V1'));assert(src.includes('MCP_SPOTIFY_SEARCH_RESULT_V1'));assert(src.includes('PIPEWORX_CATALOG_KEY'));assert(src.includes('personalAccount:false'));assert(worker.includes("url.pathname==='/spotify/mcp'?await spotifyCatalog"));});

test('both bundles retain named provider ranking in the bounded MCP catalog',()=>{for(const file of [WEB,'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js'])assert(read(file).includes('MCP_CATALOG_PROVIDER_ORDER_V1'),file);});

test('Mac card hosting preserves iPhone capability and native main-frame boundaries',()=>{for(const file of [WEB,'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js']){assert(read(file).includes('MCP_MAC_OFFICIAL_HOST_V1'),file);assert(read(file).includes('MCP_OFFICIAL_CARD_LINK_V1'),file);}const mac=read('native/private-small-phone/XcodeProject/PhoneCompanionMac/MacPhoneBridge.swift');assert(mac.includes('message.frameInfo.isMainFrame'));assert(mac.includes('mainDocument(message.frameInfo.request.url)'));});


test('native core lost receipts require exact readback without adopting competing revisions',()=>{assert(read(PRIVATE).includes('PRIVATE_CORE_RECEIPT_READBACK_V1'));});


test('read-only independent snapshots keep pinned SQLite reads, owner checks and completion hashes',()=>{const bridge=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift');for(const marker of ['PRIVATE_READONLY_SNAPSHOT_V1','SQLITE_OPEN_READONLY','sqlite3_backup_init','archiveSHA256','manifestSHA256','storage.snapshot.begin'])assert(bridge.includes(marker));assert(read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-cloud-backup.js').includes('PRIVATE_READONLY_SNAPSHOT_UI_V1'));});
test('verified primary backup and model or display sync boundaries remain guarded',()=>{const dir='native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/';assert(read(dir+'private-cloud-backup.js').includes('PRIVATE_BACKUP_PRIMARY_AUTHORITY_V1'));const adapter=read(dir+'private-device-sync-client.js');assert(adapter.includes('PRIVATE_MODEL_SYNC_OWNER_V1'));assert(adapter.includes('PRIVATE_SYNC_COMMIT_DISPLAY_V1'));for(const file of [WEB,PRIVATE])assert(read(file).includes('MCP_EXPLICIT_REQUEST_V1'));});

test('private application icon refresh never replaces stored selection or control state',()=>{const source=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/ContentView.swift');assert(source.includes('PRIVATE_ACTIVITY_ICON_REFRESH_V1'));assert(source.includes('Button("刷新图标")'));assert(source.includes('.id(activityLabelGeneration)'));const bridge=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift');assert(bridge.includes('PRIVATE_SNAPSHOT_SCOPED_WEBROOT_V1'));});

test('private backup preservation keeps bounded-memory hashing, failed evidence and server authority',()=>{const dir='native/private-small-phone/XcodeProject/PhoneCompanionTest/';const bridge=read(dir+'PhoneNativeBridge.swift');for(const marker of ['PRIVATE_SNAPSHOT_HASH_POOL_V1','PRIVATE_SNAPSHOT_RETRY_PRESERVE_V1','PRIVATE_BACKUP_UNKNOWN_COMMIT_V1','save_private_phone_backup_manifest_v2'])assert(bridge.includes(marker));assert(read(dir+'PhoneWeb.bundle/private-cloud-backup.js').includes('PRIVATE_BACKUP_INFO_KNOWN_V1'));assert(read('supabase/migrations/202611190002_private_phone_backup_preservation.sql').includes('PRIVATE_BACKUP_PRESERVATION_V1'));});

test('cloud restore preparation retains account ownership before publishing',()=>{for(const file of [WEB,PRIVATE])assert(read(file).includes('PRIVATE_BACKUP_RESTORE_OWNER_V1'));});

test('retired private device sync keeps local namespaces and independent MCP and backup ownership',()=>{
 const base='native/private-small-phone/XcodeProject/';
 for(const file of ['PhoneCompanionTest/LocalPhoneWebView.swift','PhoneCompanionMac/MacPhoneBridge.swift']){
  const source=read(base+file);assert.match(source,/__SMALL_PHONE_DEVICE_SYNC_RETIRED__\s*=\s*true/);assert.match(source,/__SMALL_PHONE_ACCOUNT_SYNC__\s*=\s*true/);
 }
 const adapter=read(base+'PhoneCompanionTest/PhoneWeb.bundle/private-device-sync-client.js');
 for(const marker of ['PRIVATE_DEVICE_SYNC_RETIRED_V1','PRIVATE_LOCAL_MODEL_OWNER_V1'])assert(adapter.includes(marker));
 assert(read(base+'PhoneCompanionTest/PhoneWeb.bundle/private-cloud-backup.js').includes('PRIVATE_BACKUP_SYNC_INDEPENDENT_V1'));
 assert(read('supabase/migrations/202611190003_private_phone_backup_authority.sql').includes('PRIVATE_DEVICE_SYNC_RETIRED_V1'));
});

test('native core durability survives an unavailable mirror without competing fallback or timestamp selection',()=>{
 const source=read(PRIVATE);for(const marker of ['PRIVATE_CORE_NATIVE_AUTHORITY_V1','PRIVATE_CORE_NATIVE_DURABLE_V1','PRIVATE_CORE_EXPLICIT_PRIMARY_REVIEW_V1'])assert(source.includes(marker));
 assert(source.includes('nativeAuthority')); assert(source.includes("if(k===CORE_IDB_KEY&&window.__SMALL_PHONE_ACCOUNT_SYNC__===true||error?.code==='CORE_REVISION_CHANGED'"));
});

test('manual web update, targeted regeneration and delivered pursuit remain available',()=>{
 for(const prefix of ['',PRIVATE_DIR]){const app=read(prefix+'app.js');assert(app.includes('PURSUIT_DELIVERY_TRANSACTION_V1'));assert(read(prefix+'photo-album.js').includes('PHOTO_ALBUM_COMMENT_REGENERATE_V1'));assert(read(prefix+'task-notes.js').includes('GLOBE_LETTER_REGENERATE_V1'));}assert(read('app.js').includes('WEB_MANUAL_UPDATE_V1'));
});

test('private shortcuts retain explicit role intent, scoped native receipts and a compact notebook',()=>{
 const base='native/private-small-phone/XcodeProject/PhoneCompanionTest/';
 const ui=read(base+'PhoneWeb.bundle/phone-shortcuts.js');for(const marker of ['PRIVATE_SHORTCUT_TOOLBOX_V1','PRIVATE_SHORTCUT_WRAP_V1','explicitRequest','sct-handbook','shortcutCheckInSettings','currentShare','_directShareEvent'])assert(ui.includes(marker));
 assert(read(PRIVATE).includes('PhoneShortcutTools.pendingRole'));assert(!read(WEB).includes('PhoneShortcutTools.pendingRole'));
 const native=read(base+'CheckInShortcuts.swift');for(const marker of ['PRIVATE_SHORTCUT_TOOLBOX_V1','receiveCallback','revokeLocalAccessImmediately','DirectShareToRoleIntent','nonce','notificationBinding'])assert(native.includes(marker));
 assert(native.includes('UNTextInputNotificationAction'));assert(read(base+'PhoneCompanionTestApp.swift').includes('PrivateShortcutStore.ensureReplyCategory()'));
 assert(read('supabase/functions/phone-shortcuts/core.ts').includes('DIRECT_SHARE_SHORTCUTS_V1'));assert(read('supabase/functions/phone-role-push/index.ts').includes('PRIVATE_DIRECT_SHARE_REPLY_V1'));
});

test('private saved shortcuts stay visible and the old cloud-action UI cannot return',()=>{
 const ui=read(PRIVATE_DIR+'phone-shortcuts.js');for(const marker of ['PRIVATE_SHORTCUT_MANAGER_V1','PRIVATE_SHORTCUT_LEGACY_RETIRED_V1','查看已连接的快捷指令','data-shortcut-id'])assert(ui.includes(marker));assert(!ui.includes('PhoneShortcuts.cloudOpen'));assert(!ui.includes('原有云端自动化动作'));assert(read('supabase/functions/phone-shortcuts/index.ts').includes('PRIVATE_SHORTCUT_LEGACY_RETIRED_V1'));
});


test('direct-share context and asynchronous error handling remain compatible with full role settings',()=>{
 const core=read('supabase/functions/phone-shortcuts/core.ts'),worker=read('supabase/functions/phone-shortcuts/index.ts');assert(core.includes('DIRECT_SHARE_CONTEXT_ERRORS_V1'));assert(core.includes('validateConfig(value,220000)'));assert(worker.includes("return await directShareTrigger(client,input,url,key)"));assert(worker.includes("return await directShareOwner(client,input,target,clientId,key,url)"));
});


test('private manual sharing keeps original times, silent automatic image input and notification metadata diagnostics',()=>{
 const root='native/private-small-phone/XcodeProject/',native=read(root+'PhoneCompanionTest/CheckInShortcuts.swift'),ui=read(root+'PhoneCompanionTest/PhoneWeb.bundle/phone-shortcuts.js'),service=read(root+'RoleNotificationService/NotificationService.swift');
 assert(ui.includes('DIRECT_SHARE_ORDERED_IMPORT_V1'));assert(native.includes('DIRECT_SHARE_SILENT_INPUT_V1'));assert(native.includes('DIRECT_SHARE_REPLY_DIAGNOSTICS_V1'));assert(service.includes('updated.categoryIdentifier = content.categoryIdentifier'));assert(service.includes('updated.userInfo = content.userInfo'));
});


test('private notifications preserve full text within APNs payload limits without changing public previews',()=>{
 const s=read('supabase/functions/phone-role-push/index.ts');assert(s.includes('PRIVATE_NOTIFICATION_FULL_TEXT_V1'));assert(s.includes('function privateRoleNotificationFrames('));assert(s.includes('private-reply-binding:'));assert(s.includes('replyAvailable:'));assert(s.includes('privateProject ? privateRoleNotificationFrames('));
});

test('private notification banner pacing preserves the foreground handoff speed and async shortcut receipt',()=>{
 const s=read('supabase/functions/phone-role-push/index.ts');assert(s.includes('PRIVATE_NOTIFICATION_BANNER_PACING_V1'));assert(s.includes('triggerKind !== "reply_handoff"'));assert(s.includes('notificationQueued:true'));
});

test('manual-share backend hides local feature protocol before storage and when reading older receipts',()=>{
 const core=read('supabase/functions/phone-shortcuts/core.ts'),worker=read('supabase/functions/phone-shortcuts/index.ts');assert(core.includes('DIRECT_SHARE_HIDDEN_PROTOCOL_V1'));assert(core.includes('export function directShareVisibleReply('));assert(core.includes('visibleReply(directShareVisibleReply('));assert(worker.includes('directShareVisibleReply(row.reply_text)'));
});

test('private Stardew retains owner isolation, original 3D home and confirmed storage before cursor advancement',()=>{
 const base='native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/',runtime=read(base+'private-stardew-sync.js');assert(runtime.includes('PRIVATE_STARDEW_SYNC_V1'));assert(runtime.includes('companionRpc(\'phone_stardew_owner\''));assert(runtime.includes('const originalHome = APPRUN.cozyhome'));assert(runtime.includes('await saveNowAsync()'));assert(runtime.includes('currentBinding.root === b.root'));assert(read(base+'index.html').includes('private-stardew-sync.js'));assert(read(base+'小手机.html').includes('private-stardew-sync.js'));
});


test('private home keeps the crab entry and white square cover without black side bars',()=>{
 const base='native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/';
 assert(read(base+'private-stardew-sync.css').includes('PRIVATE_STARDEW_CRAB_COVER_V1'));
 assert(read(base+'private-stardew-sync.css').includes('PRIVATE_STARDEW_SETTINGS_SCROLL_V1'));
 assert(read(base+'private-stardew-sync.js').includes('refreshedScroller.scrollTop = scrollTop'));

 assert(read(base+'app.js').includes("if(key==='cozyhome')return 'assets/stardew-cozy-cover.jpg'"));
});


test('private Stardew manual pairing survives background work and reports progress',()=>{
 const s=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-stardew-sync.js');
 assert(s.includes('PRIVATE_STARDEW_MANUAL_QUEUE_V1'));assert(s.includes('enqueueManual(b,state,action)'));
 assert(s.includes('north-stardew-operation'));assert(s.includes('manual || !state.paired'));
});


test('private Stardew audit keeps scoped receipt counters, explicit freshness and bounded history',()=>{
 const base='native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/';
 assert(read(base+'private-stardew-sync.js').includes('PRIVATE_STARDEW_SYNC_AUDIT_V1'));
 assert(read(base+'stardew-sync-data.js').includes('PRIVATE_STARDEW_AUDIT_V1'));
 assert(read(base+'private-stardew-sync.css').includes('PRIVATE_STARDEW_AUDIT_LAYOUT_V1'));
 assert(read('supabase/migrations/202611290003_phone_stardew_sync_receipts.sql').includes('PRIVATE_STARDEW_SYNC_RECEIPTS_V1'));
});

test('private Stardew supplied dialogue overlay retains context limits and private receipt pipeline',()=>{
 const base='native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/';
 assert(read(base+'private-stardew-sync.js').includes('PRIVATE_STARDEW_CONTEXT_V1'));
 assert(read(base+'stardew-sync-data.js').includes('contextPacket'));
 assert(read('supabase/migrations/202611290004_phone_stardew_context.sql').includes('PRIVATE_STARDEW_CONTEXT_LIMITS_V1'));
});

test('private Stardew itinerary stays separate, scoped, incremental and bounded',()=>{
 const base='native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/';
 assert(read(base+'private-stardew-sync.js').includes('PRIVATE_STARDEW_ITINERARY_V1'));
 assert(read(base+'private-stardew-sync.css').includes('PRIVATE_STARDEW_ITINERARY_LAYOUT_V1'));
 assert(read('supabase/migrations/202612010001_phone_stardew_itinerary.sql').includes('PRIVATE_STARDEW_ITINERARY_V1'));
 assert(read(base+'app.js').includes('正在查看游戏日程'));
 assert(!read('app.js').includes('正在查看游戏日程'));
});


test('WeChat recorded voice and inspection contact resets retain both bundle entrypoints',()=>{
 for(const file of [WEB,PRIVATE]){const source=read(file);for(const marker of ['WECHAT_HOLD_VOICE_V1','SPY_ARCHIVE_CONTACT_RESET_V1','function chatVoiceSeconds','function chatVoiceMessageText'])assert(source.includes(marker),file+': '+marker);}
});


test('role phone keeps one compact refresh entry after a reset',()=>{for(const file of [WEB,PRIVATE]){const source=read(file);assert(source.includes('SPY_SINGLE_REFRESH_ENTRY_V1'));assert(!source.includes('spy-first-refresh'));}});


test('role video starts visuals independently of narration and protects late playback work',()=>{
  for(const file of ['role-video.js',PRIVATE_DIR+'role-video.js']){
    const source=read(file);
    assert(source.includes('ROLE_VIDEO_PLAYBACK_START_V1'));
    assert(source.includes('P===player&&wrap.isConnected'));
  }
});


test('joint memory keeps the role veto and complete receipt in both bundles',()=>{
 for(const file of [WEB,PRIVATE]){
  const code=read(file);assert(code.includes('JOINT_MEMORY_AUTHORITY_V1'));assert(code.includes("function jointMemoryApply("));assert(code.includes('job.rows.filter(row=>jointMemoryCanApplyRow(job,row))'));assert(code.includes('if(!row.read||!row.matched||row.voteUnresolved)return false;'));assert(code.includes("row.decision==='rewrite'&&(job.action==='rewrite'||job.action==='mixed')||row.decision==='delete'&&(job.action==='review'||job.action==='mixed')"));assert(code.includes("function jointMemoryConfirmRewrite("));assert(code.includes("function jointMemoryReplaceAt("));assert(code.includes("function jointMemoryVerifyRewrites("));assert(code.includes("if(!row.verified)"));assert(code.includes("jointMemoryContextValid(ctx)"));
 }
});


test('joint memory requires a role choice and preserves resumable receipts without hijacking ordinary chat',()=>{
 for(const file of [WEB,PRIVATE]){const code=read(file);for(const marker of ['JOINT_MEMORY_ROLE_CHOICE_V1','JOINT_MEMORY_CHECKPOINT_V1','function jointMemoryManualStart(','function jointMemoryRoleTake(','function jointMemoryRoleQueue(','function jointMemoryResume(','function jointMemoryAskResume(','checkpoint:{version:1,receipts:{}}'])assert(code.includes(marker),marker);assert(!code.includes('if(jointMemoryHandle(c,t))return;'));assert(!code.includes('<span class="jm-request">'));assert(code.includes("jointMemoryRoleTake(c,content,!note?_userText:'')"));}
});

test('joint memory accepts one complete JSON envelope without weakening per-item decisions',()=>{
 for(const file of [WEB,PRIVATE]){const code=read(file);assert(code.includes('JOINT_MEMORY_JSON_ENVELOPE_V1'));assert(code.includes('try{j=jointMemoryJSON(raw);}'));assert(code.includes('function jointMemoryProtocolError('));assert(code.includes('const d=jointMemoryJSON(raw);'));assert(code.includes('candidates.length!==1'));assert(code.includes('j.items.length!==batch.length'));assert(code.includes('map.has(x.id)'));}
});

test('memory followups keep precise scope and never pretend a read-only receipt is a deletion veto',()=>{
 for(const file of [WEB,PRIVATE]){const code=read(file);for(const marker of ['JOINT_MEMORY_FOLLOWUP_V1','JOINT_MEMORY_TARGETED_SEARCH_V1','function jointMemoryCachedLookup(','function jointMemoryShowLookup(','function jointMemoryFinishSearch(','function jointMemoryShowCard(','function jointMemoryEvidence(','准备记忆整理稿','if(job.searchLimit&&job.found>0)break;','cardDeferred:!!opt.searchLimit','尚未作删除或覆盖决定'])assert(code.includes(marker),marker);assert(code.includes("jointMemoryChatPrompt(c,!note?_userText:'',_jointDeleteScope,_jointTopicScope)"));}
});

test('memory lookup and rewrite bind the same displayed record with strict bounded protocol recovery',()=>{
 for(const file of [WEB,PRIVATE]){const code=read(file);for(const marker of ['JOINT_MEMORY_BOUND_RECORD_V1','boundCardId:opt.boundCardId','store.focusCardId=job.id','function jointMemoryDateRows(','function jointMemoryValidateReply(','formatAttempt>=1','e.jointMemoryCode'])assert(code.includes(marker),marker);}
});

test('memory requests keep current-user scope, a queued manual selection and strict literal receipts',()=>{
 for(const file of [WEB,PRIVATE]){const code=read(file);for(const marker of ['JOINT_MEMORY_REQUEST_SCOPE_V1','JOINT_MEMORY_MANUAL_QUEUE_V1','JOINT_MEMORY_LITERAL_RECEIPT_V1','function jointMemoryQueueManual(','function jointMemoryDrainManual(','function jointMemoryLiteralReply('])assert(code.includes(marker),marker);}
});

test('joint memory recovers one missing role decision and leaves details closed until clicked',()=>{for(const file of [WEB,PRIVATE]){const code=read(file);for(const marker of ['JOINT_MEMORY_MISSING_ACTION_V1','JOINT_MEMORY_USER_OPEN_DETAILS_V1','function jointMemoryRecoverChoice(','function jointMemoryPlanValid(','function jointMemoryRoleDeclined('])assert(code.includes(marker),marker);}});


test('joint memory gives the role real receipts, scopes single deletes and simplifies card details',()=>{for(const file of [WEB,PRIVATE]){const code=read(file);for(const marker of ['JOINT_MEMORY_CHAT_RECEIPT_V1','JOINT_MEMORY_NATURAL_SINGLE_DELETE_V1','JOINT_MEMORY_DELETE_SCOPE_V1','JOINT_MEMORY_CLEAR_RECEIPT_UI_V1','function jointMemoryRoleVetoSpeech('])assert(code.includes(marker),marker);}});

test('joint memory carries role-selected queries, exact originals and numbered card receipts through one chat turn',()=>{
 for(const file of [WEB,PRIVATE]){
  const code=read(file);
  for(const marker of ['JOINT_MEMORY_ROLE_SEARCH_V1','JOINT_MEMORY_MANUAL_SELECTED_VOTE_V1','JOINT_MEMORY_SAME_VOTE_V1','JOINT_MEMORY_VISIBLE_CARD_V1','JOINT_MEMORY_RECORDED_BATCH_V1','JOINT_MEMORY_DELETE_CONVERSATION_V1','JOINT_MEMORY_NAMED_DELETE_SCOPE_V1','JOINT_MEMORY_REPLY_WAIT_V1','JOINT_MEMORY_PREVIEW_SCOPE_V1','JOINT_MEMORY_DRAFT_FROM_SEARCH_V1','JOINT_MEMORY_CURRENT_TOPIC_V1','JOINT_MEMORY_LIVE_REWRITE_V1','JOINT_MEMORY_MIXED_PLAN_V1','JOINT_MEMORY_MIXED_PROGRESS_V1','JOINT_MEMORY_READ_AND_RESULT_STAGE_V1','JOINT_MEMORY_RETRY_DRAFT_V1','JOINT_MEMORY_REVIEWED_SINGLE_DELETE_V1','function jointMemoryRoleSearchTurn(','function jointMemoryRunRoleTool(','function jointMemoryRoleToolConsent(','打开共同记忆卡片','你本轮之前亲自调用的步骤与真实结果'])assert(code.includes(marker),marker);
 }
});

test('couple Christmas egg keeps both bundled players, exact keyword replay and real-model delivery',()=>{
 for(const p of ['',PRIVATE_DIR]){
  const s=read(p+'app.js'),html=read(p+'christmas-tree.html');
  for(const marker of ['CHRISTMAS_COUPLE_TREE_V1','CHRISTMAS_CONFIGURED_BUDGET_V1','christmasGreetingRequest','christmasTemplateRead','christmasReplayRun'])assert(s.includes(marker),p+marker);
  assert(s.includes("includes('圣诞节快乐')"));
  for(const marker of ['柔波漫光','maxRenderHeight: 2160','christmas-defaults','christmas-tree-source-v1','glass','sceneBack','CHRISTMAS_MANUAL_NAME_ORDER_V1','CHRISTMAS_SOFT_FOCUS_EXIT_V1'])assert(html.includes(marker),p+marker);
  assert(!html.includes('North')&&!html.includes('Claude'),'shared assets never embed private names');
 }
 assert.equal(read('christmas-tree.html'),read(PRIVATE_DIR+'christmas-tree.html'));
});

test('Christmas immersive native UI is opt-in and retains the original isolated player',()=>{
 const native=read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneNativeBridge.swift');
 for(const marker of ['CHRISTMAS_IMMERSIVE_PLAYER_V1','hideTitleBar: Bool = false','UIScreenEdgePanGestureRecognizer','gesture.translation(in: view).x > 60','setNavigationBarHidden(true','config.websiteDataStore = .nonPersistent()'])assert(native.includes(marker),marker);
 assert(read(PRIVATE).includes("code.game.open"));assert(read(PRIVATE).includes('hideTitleBar:true'));
 assert(read('sw.js').includes("'./christmas-tree.html'"));
});

test('Wechat title stays typing through slow responses and memory follow-ups',()=>{
 for(const file of [WEB,PRIVATE]){
  const code=read(file);
  assert(code.includes('WX_TITLE_TYPING_STEADY_V1'),file);
  assert(!code.includes('wx-title-slow')&&!code.includes('wx-title-memory'),file);
  assert(code.includes('JOINT_MEMORY_REPLY_WAIT_V1'),'memory wait budget stays guarded');
 }
});

test('iPhone Home Screen status-edge candidate stays web-only and does not repaint the shell',()=>{
 const web=read(WEB),priv=read(PRIVATE);
 assert(web.includes('WEB_IOS_STATUS_EDGE_V1'));
 assert(web.includes('WEB_IOS_STATUS_EDGE_DESKTOP_UA_V1'));
 const phone=web.slice(web.indexOf('function appleHomeStatusEdgePhone('),web.indexOf('function appleHomeStatusEdgeSync('));
 for(const marker of ["n.platform==='MacIntel'",'n.maxTouchPoints>1','!/iPad/.test(ua)','short>0&&short<=480'])assert(phone.includes(marker),marker);
 assert(!phone.includes('innerWidth')&&!phone.includes('style.'),'phone detection uses physical dimensions without changing layout');
 assert(!priv.includes('WEB_IOS_STATUS_EDGE_V1')&&!priv.includes('north-ios-status-edge'),'native/private bundle stays outside the workaround');
 const source=web.slice(web.indexOf('function appleHomeStatusEdgeSync('),web.indexOf('\nfunction applyAppleHomeCompat('));
 for(const marker of ['appleHomeCompatBrowserEnvironment()','!appleHomeCompatNative()','background-clip:text','pointer-events:none','height:11px'])assert(source.includes(marker),marker);
 assert(!source.includes('S.settings')&&!source.includes('screen.height')&&!source.includes('innerHTML'),'edge sampling must not rewrite user state, viewport or page content');
});

// Drawing source and response ordering must survive later releases in both bundles.
test('compact drawings retain arbitrary colors, full images and an isolated fast request',()=>{
 for(const file of [WEB,PRIVATE]){const source=read(file);for(const marker of ['CHAT_CODE_DRAWING_V1','CHAT_HAND_DRAWING_V1','DRAWING_COMPACT_DELIVERY_V1','DRAWING_FAST_REQUEST_V1','function drawingPaperSize(','if(art._drawingTask)await art._drawingTask',"if(!art){_replyAuditPartial=true;break;}",'aria-label="自由选择画笔颜色"','object-fit:contain'])assert(source.includes(marker),file+': '+marker);}
});
