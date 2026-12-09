# 按功能分的小册子

改某一块之前，只读这一块的小册子就够了。每份一两页，只写三样：

1. **现在是怎么工作的**（带文件和函数名，方便直接跳过去）
2. **踩过的坑**（做什么、别做什么，以及为什么）
3. **试过但失败的办法**（别再走一遍）

规矩：

- 写的是**现在仍然成立的事**。某一天的进度（"未提交、未推送、未打包"）不写在这里。
- 每条教训尽量指向守住它的测试；没有测试的，写明"靠人记"。
- 改了这一块的行为，就在同一次提交里改这份小册子，并更新文末的"核对到"。
- 事故的完整经过仍然追加到 `docs/maintenance/AI开发项目_Bug记录模板.txt`，那是档案，
  需要时按关键词搜，不必通读。

| 功能 | 小册子 |
|---|---|
| 双方绘画（自由颜色、方形优先、完整显示、出图后再发文字） | [本页短指南](#双方绘画) |
| 情侣圣诞树彩蛋（真实祝福、文件、关键词重温） | [本页短指南](#情侣圣诞树彩蛋) |
| 备份文件导出（坏图跳过、原生保存与云备份边界） | [本页短指南](#备份文件导出) |
| MCP 工具中心（远程连接、角色授权、确认方式与真实回执） | [本页短指南](#mcp-工具中心) |
| 全软件按钮与关系网/朋友圈（统一触按、设置开关、稳定内容过渡） | [本页短指南](#全软件按钮与关系网朋友圈) |
| 微信专属互动（按钮反馈、标签滑动、菜单与聊天工具面板） | [本页短指南](#微信专属互动) |
| 全局互动动效（主屏展开、页面前后切换、弹窗与触按） | [本页短指南](#全局互动动效) |
| 角色唱歌（音乐双歌单、微信演唱语音与通话播放） | [角色唱歌与双歌单.md](角色唱歌与双歌单.md) |
| 角色扮演（约会页面复用、虚构身份、完整存档与角色记忆） | [角色扮演.md](角色扮演.md) |
| 共同记忆自主权（完整查阅、双方决定、查阅结果卡片） | [本页短指南](#共同记忆自主权) |
| 上下文轮数（微信、共同生活、约会、电话带给角色多少聊天记录） | [上下文轮数.md](上下文轮数.md) |
| 省用量（额外调用的限制、按功能汇总） | [省用量.md](省用量.md) |
| 他的身体（桌宠第二页：困、饿、生病、睡觉、电池药丸睡帽） | [他的身体.md](他的身体.md) |
| 屏幕共享（含画面识别、角色自主观察） | [屏幕共享.md](屏幕共享.md) |
| 登录角色微信（以角色身份看/发 ta 的微信、和查他手机互通） | [登录角色微信.md](登录角色微信.md) |
| 语音情绪与 3D 贴耳（声音与通话里的一个开关） | [语音情绪与3D贴耳.md](语音情绪与3D贴耳.md) |
| 温馨小家（私人版 3D 小家、线下/线上场景、性能） | [温馨小家.md](温馨小家.md) |

其余功能还没有小册子，仍按 `AGENTS.md` 和 `docs/maintenance/` 里的记录来。改到哪一块，
就顺手给哪一块写一份。

## MCP 工具中心

MCP_EXPLICIT_REQUEST_V1：服务名加动作词不足以证明本人要求调用。当前只接受明确请求开头、用指定服务执行、把/将对象交给工具处理，以及同角色同账号有效追问的紧接回答；“今天我在 GitHub 更新了项目”等叙述、询问工具怎么使用仍走原普通聊天。仅改变入口意图判断，不改变角色授权、逐次确认、实际工具、预算和结果卡片。双端行为回归见 `fish-mcp-v1756`。

PRIVATE_MODEL_SYNC_OWNER_V1 / PRIVATE_SYNC_COMMIT_DISPLAY_V1：模型在同步等待前固定 S、账号上下文、手机号 owner 与微信号，等待后有任何变化就取消旧请求，不能用新账号配置发送旧提示词。同账号重新认证但仍同上下文可正常继续。replaceState 的内存回滚只允许发生在保存失败且内存仍是本次待提交对象时；保存成功后的界面错误仅记诊断，不撤销已保存状态，也不覆盖等待期间切到的新对象。消费者包括首开恢复、账号切换、远端显式/副设备应用，均需覆盖。行为回归见 `private-mac-sync`，完整核心聊天另验。


2026-11-19 MCP_MAC_OFFICIAL_HOST_V1：本人明确要求能返回官方卡片时优先卡片，并在小手机里直接收听。Mac原生壳有MCP网络但无iPhone的mcp.card.*容器，原officialNative把Mac误归为iPhone而退链接。Mac现复用现有opaque网页宿主，iPhone原生路径及旧版能力门继续保留；不打开系统桥、文件、账号、相机或麦克风权限。Mac现有原生消息入口继续只接受主frame/本地主文档。MCP_OFFICIAL_CARD_LINK_V1让歌曲卡片旁保留小的真实官方链接，播放器网络不可用时仍有入口；不另造官方卡。Spotify按真实曲目ID显示官方152px播放器；其他服务仅在可信来源实际提供官方UI时显示，不能虚构卡片。播放范围由Spotify官方决定，须实际点击验证，不能把卡片出现等同完整歌曲可听。 589版Mac真实C搜索经本次确认返回三张官方卡，Hello试听进度12→18→27秒，暂停/继续成功；本人确认iPhone589卡片有声音。当前为官方试听，非完整曲目承诺。

2026-11-19 公开Spotify现由本人批准的免费Pipeworx身份查询：GitHub仅read:user/user:email，服务密钥allowlist限定spotify、每日200次，0充值/0订阅/自动充值关闭。独立 /spotify/mcp 保持旧小手机Bearer/仅C/ask，内部固定一次公开HTTP查询并使用服务端密钥，失败不降级匿名或重试。Mac588角色真实搜索已成功返回Adele Hello官方链接；个人Spotify账号未直连。MCP_SPOTIFY_SEARCH_RESULT_V1避免把分页limit当账户额度，API到双端渲染旧失败/新通过。

2026-11-19 MCP_CATALOG_PROVIDER_ORDER_V1：C实际首查未出现确认；三次规划HTTP200却始终声称只有Cloudflare。确定原因是目录首段被Cloudflare占满，原排序只匹配工具全名/连接全名，“Spotify”未命中“Spotify 公开曲库（仅搜歌）”。排序现兼容已选provider的标准ID与名字，只改变预览顺序；21项多连接回归旧失败、新两版均通过且只执行获批搜索一次。所有工具、权限、预算和普通聊天入口不变。

2026-11-19 Spotify 公开搜歌：本人优先个人账号、同意不可行时使用公开曲库。独立网关 `/spotify/mcp` + 独立 Bearer，只提供 spotify_search，不复用 Gmail 授权、不发送个人 Spotify 登录。固定 Pipeworx 公共元数据上游、参数与结果收窄、25秒超时、不重放；C 的执行前确认保持。原个人浏览器登录保留，不声称个人歌单接通。配置与测试见 services/phone-mcp-connect/README.md；服务部署及角色查询状态另记。

当前实现（MCP_OFFICIAL_CARDS_V1 / MCP_OFFICIAL_HOST_V1，2026-11-16）：用户最终要求优先返回服务原本的官方卡片，没有就保留正常文字/结果链接，不再自制卡片替代。Spotify 真实成功回包包含合法曲目链接/ID时显示其官方152px播放器，封面/标题/歌手/试听由官方提供；不把目录收录当账号连接，不保证无Premium完整播放。旧音乐/邮件/额度数据保持兼容，邮件查看仍前往授权邮箱草稿箱，额度保留实际单位/周期，改为普通结果文本/链接。原有预算、确认模式和角色权限不变。以下早期弹窗/自制卡片记录作为历史；以本段为当前行为。

工具目录保留经校验的 `_meta.ui.resourceUri` 与 visibility；模型只看model可见工具，界面只调用同连接且app可见、角色允许的工具。实际声明UI且来自目录官方origin的连接，才读`resources/read`；只接受匹配URI与`text/html;profile=mcp-app`，HTML最多700KB。资源不可用、旧私人App无容器或非官方自定义Host时不运行HTML，不重放已经完成的业务工具。原界面/结果仅保留在有限内存，不进入S/聊天备份；保存的消息只含界面标识。界面经独立opaque sandbox代理加载，强制CSP；不开放采样、发送聊天全文、越权工具或外部HTML执行。界面操作重走同一参数校验/账号角色权限/执行前确认，每界面至多4次、重复参数不重放；只有原聊天可见时接受操作。

Spotify与服务原生界面使用持续容器，与聊天DOM分离；同一结果重绘/排序依曲目或viewKey保持身份，切页隐藏而不重载，撤权/换账号/S替换关闭。窗口滚动/resize按rAF同步位置，定时核对权限；不监听visualViewport，不修改原键盘/整机视口。官方音乐存在时消息音继续走原MP3的WebAudio混音，不能开启第二个消息媒体播放器。

用户已单独明确允许私人版隔离容器。PhoneNativeBridge新增mcp.card.sync/message两操作，只收主frame且同主WebView；子容器是独立临时WKWebView，新的WKUserContentController只有限定mcpCard消息中继，没有smallPhoneNative系统桥、账号存储或文件权限。麦克风/相机拒绝，媒体需用户手势，布局裁剪在原聊天区。主页面重载先销毁旧卡片。LocalPhoneWebView只增加容器能力标志和重载清理；私人伴生/共享屏幕/存储/后台原流程不改。Debug无签名编译通过不等于已安装或真机音频验收。

继续核对Notion/Linear官方资料、Supabase/Cloudflare公开源码目录，未找到本次可实际返回的官方卡片，按用户要求不补自制界面。GitHub官方源码确认get-me、issue-write、pr-write、pr-edit资源；当前小手机未配置真实GitHub连接，宿主协议的受控验证不冒充本人GitHub实连。真实可见演示只用Spotify公共播放器与模拟MCP数据，真实Gmail/Cloudflare连接不改。

设置首页的「MCP 工具」使用 `src/app/011-saveSettings.js` 中的 `MCPTools` 独立闭包；复用现有源码片段、构建器、MCP 测试文件及维护记录；Gmail 独立后端见下文，私人伴生/原生桥未改。两版 app.js 均由共享源码构建。目录预填 Cloudflare API、Cloudflare 文档、Notion、Linear、GitHub、Supabase 官方远程地址；目录收录不代表账号已授权或当前网络已连通。

视觉依据用户提供的既有「授权与数据」页面：黑底、深灰卡片、细描边、白字/灰字层级、蓝色主要操作，目录/详情/回执/弹窗一致。服务 Logo 使用各家官网或官方仓库的原始文件，原色原形内嵌，`brandAssets` 保留来源与 SHA256；不使用 Unicode 符号替代服务图标，也不在页面显示时向第三方请求图标。Cloudflare 用官方文档仓库的橙色 logo.svg；设置独立入口使用 MCP 官方标识。用户追加要求按钮圆润可爱：添加键为圆形，白色加号用圆头线条，其他操作键统一较柔和的圆角；功能加号与服务商 Logo 的用途分开。

连接支持 HTTPS Streamable HTTP、无认证/Bearer/OAuth PKCE。旧协议先 initialize/initialized，再分页读取 tools/list；遇到明确列出支持版本的现代协议错误，可切到 2026-07-28 的无状态 server/discover 与逐请求元信息。JSON 和 SSE 都校验 JSON-RPC id；SSE 收到本次最终回复即关闭，不等长连接结束。请求与响应体共用 45 秒超时，目录与返回体有大小上限，不执行 stdio、不跟随携带凭据的重定向，不把 Fish 固定白名单中转改成通用代理。CORS/Origin 限制如实报错，可能需要用户提供的远程 Host。

凭据与工具目录保存在独立本机键，按 licenseId、已登录私人云账号 userId 和微信 active account 隔离，不写 S，不进入既有备份/角色分享。OAuth 通过发现文档查找授权服务并验证签发方、S256、state 与回调；可自动注册公开客户端，不能自动注册时需自己的 Client ID。沿用已有 fish-oauth.html 的 `mcp=1` 分支显示完整回执链接，复制回两版完成授权；Fish 原流程保留。通用回调修改必须随网页发布后才能在手机官网授权中生效。刷新令牌单飞，并读取最新轮换凭据；网络失败不删除登录。

每个连接分别选角色、开关工具，并选择「执行前确认」或「无需确认」。默认前者，所有工具（包括服务标记 readOnlyHint 的读取）均显示完整参数等待逐次批准；自动模式首次开启有明确说明。工具注解来自外部服务，不能当作本地验证的安全保证。连接/角色/账号/权限变化令旧轮次失效，批准后、提交前、返回后均复核。回执只记脱敏阶段、工具名与状态，不保存原始参数、正文、凭据或地址。

`src/app/041` 的微信入口只为明确的外部服务请求建立 MCP context；工具授权本身不代表普通聊天需要工具。“听听”“晚安”等日常话语直接走原始聊天请求，不额外请求模型进行工具判断。工具询问补充信息时，只允许同账号、同角色、同一个 S、两分钟内紧接该提问的下一条消息继续；话题取消或普通结束语不延续。无授权、停用或所有工具关闭时走原聊天。工具仍沿用获授权角色自己的主副模型路线，所有确认模式读取和写入均等待本次批准，最多四次外部调用和八次模型请求。工具阶段结果不明不重放写操作。

MCP_ORDINARY_CHAT_ISOLATION_V1 / MCP_FAILURE_IS_STATUS_V1 / MODEL_FEATURE_EXPLICIT_ORIGIN_V1（2026-11-19，本地候选，尚未安装）：此前每条消息都会进入规划器，重复读取中止又把内部报错作为角色正文，是截图“听听”被工具流程打断的确定路径。现在协议、容量、预算、网络异常均抛出禁止重试的工具状态，由聊天入口显示短暂服务状态并保留脱敏回执，不写成角色台词。已执行操作不再自动重试。微信请求直接标记 wechat，工具请求显式标记 mcp_tools；异步同步包装层在等待前保存其他功能的调用来源。保留原有路线、长度、思考和模型配置，不倒推修改历史“其他”记录。


MCP_ISOLATED_BUDGET_V1（2026-11-16）：用户要求不改日常配置，工具独立处理容量；后续明确只优先带角色人设、近期对话上下文，其他模块不默认塞入。prepareWork 只创建本轮临时快照，不修改聊天配置或历史：按当前账号/角色及源消息边界读近期最多12条消息，独立于 S.settings.hist；原人设保留完整内存引用。目录、较大 schema、长任务和长结果使用 mcp_ref/mcp_read 分段读取，未显示部分明确标注预览，窗口在 finally 中清空、不入 S/备份。普通回复 mcp_skip 走完整原请求和原长度。工具输出默认4096、截断按8192/16384有限调整；输入按 UTF-8 字节约束请求快照（默认12000字节，容量拒绝时递减到4500），不是精确 tokenizer 或任意模型容量保证。保留原模型路线/协议；工具阶段不叠加日常思考预算，Claude 原生 Messages 路径仍保留。最多每模型步骤4次容量调整、本轮24次模型请求/16步资料处理、4次外部工具；网络/权限错误不自动重试。length/max_tokens 即使正文是合法 JSON 也不执行；无结束标记的不完整协议重新生成，不拼接半截 JSON。长任务未完整读取不提交修改；权限/源消息变化立即取消。已经提交的外部操作不会因整理回复重试而重放。原1MB网络响应/32KB参数保护继续保留；实际模型容量仍可能不足，须明确报告提交状态，不能保证无限长资料必定一次完成。分段和容量恢复可能增加模型调用与耗时，不改变外部账号权限。

MCP_RESULT_CARDS_V1（2026-11-16，后续按用户要求改为站内持续播放）：成功回包的 structuredContent、JSON text、resource_link 生成音乐/草稿/链接卡，不采用模型台词或远端HTML。_mcpTrace.cards 最多8张，仅存有限标题/歌手/安全HTTPS音源和查看入口，不保存邮件正文、原始参数、凭据；渲染/点击再次校验数据与账号/角色。Spotify ID只生成官方URL；Gmail目前前往草稿箱并提示授权邮箱，不从API草稿ID猜单封地址。

MCP_INLINE_MUSIC_V1：卡片内直接播放/暂停/拖进度，不弹播放器、不嵌Spotify远程脚本。点击后将真实音源复用为现有音乐播放器的MCP在线条目，按mcpAccount过滤歌单/主屏唱片，普通音乐与角色演唱数据不改；关闭聊天/切换页面继续，换账号/S实例/角色失效取消仅本次音源。异步加载及原生音频激活前后校验代次；切换曲目/恢复前清掉旧watch，暂停可取消迟到恢复。没有音源则显示不可播放，官方链接为次要入口，试听不冒充完整歌曲；Spotify是否能提供音源取决于服务与账号，目录和模拟不代表已连接。原先弹窗关闭即停、网页iframe设计作为历史方案被此次明确需求替换，不再作为当前行为。

MCP_DATA_CARDS_V1：额度/用量成功结果生成有限数据卡，显示服务返回的剩余、已用、上限、单位、周期和本机查询时间；只展示实际字段，不凭已用量推算余额，也不把请求额度当账户资金。嵌套data可识别，按资源/周期区分；不执行远端HTML。

MESSAGE_MUSIC_MIX_V1：播放音乐时，消息提示音用WebAudio解码用户原MP3并混音，不另开HTML媒体播放器、不暂停/重置音乐、不切原生音频会话。首次播放预热、缓存单飞，过期提示不迟到播放；无法解码时使用短提示音兜底。无音乐时保留原通知路径和声音开关。iPhone原生实际音频焦点仍须真机确认，本轮未改Swift。

复用 NORTH_MCP_CARDS=1 与 NORTH_MCP_BUDGET=1（均加NORTH_MCP_TOOLS=1）验证两版320/390/430卡片、受控WAV真实解码、播放/暂停/续播/进度、切设置/音乐页不断、原消息MP3混音、账号撤销和延迟原生激活取消、Gmail查看目标、真实字段额度卡及独立预算恢复。独立演示新增使用小手机已有公共配乐的可操作卡片，Cloudflare额度数字为模拟，没有读取真实账单或连接Spotify。真实连接保持。

管理详情顶部和底部均有“收起管理”，只返回我的连接列表，保留连接、工具和角色授权；与断开连接、移除操作分开。

用户反馈后的排版修复：角色授权改为带已选数量、搜索和清空入口的独立框，角色列表最多 196px 内部滚动，勾选时局部更新而不重绘搜索输入；工具目录默认折叠，展开内容最多 350px 内滚动。官网授权的链接与粘贴回执按钮放在独立网格中，最小高度与 12px 间距明确，不能用行内链接假扮块级按钮。`NORTH_MCP_LAYOUT_ONLY=1` 在 320/390/430px、120 个角色与 80 个工具下检查两版；旧实现实测 320px 授权按钮间距 -9.5px（重叠），修复后均通过。

微信调用样式使用 `MCP_CHAT_TRACE_V1`：触发请求的用户消息仅附带 `_mcpTrace` 阶段元数据，呈现在下一条角色气泡上方；没有工具调用时不生成。准备调用/等待你确认/正在调用/整理回复/完成/取消/失败/结果待核对分别呈现，点标记看脱敏详情。只局部替换该标记，不重绘输入框、滚动区或正在输入节点；普通聊天渲染与刷新会恢复标记。账号/角色/源消息有变化时不把旧回执落到新对话；重载时未结束的提交显示待核对、未提交显示取消，不伪装仍在运行。元数据不保存参数、结果正文或外部原始错误（服务可能在错误中回显参数），仅固定阶段摘要；原始参数只在单次确认框中展示。

角色收到真实工具名称、说明、inputSchema 和执行反馈，提示先查询真实目标、缺参询问、不猜 ID；提交前预检必填项、常见类型/枚举/嵌套及额外参数，服务仍负责完整 JSON Schema 校验。严格 JSON 封套不合规或没有权限时不派发。不能保证任意模型都正确规划业务操作，应以确认框和真实回执核对；已提交的未知结果不重放。确认框提供拒绝/允许本次，聊天标记同步等待和取消状态。`MCP_COMPACT_ROLES_V1`、`MCP_CHAT_TRACE_V1` 纳入永久保护。

验证复用 `tests/fish-mcp-v1756.test.mjs`：连接成功标准、OAuth、令牌轮换、分页/SSE/现代协议、读写两模式、拒绝零调用、跨账号/权限/角色取消、未知结果不重放、失败结果喂回模型、凭据不进 S。`NORTH_MCP_TOOLS=1 scripts/run_tests_mac.sh --check scripts/check_chat_authorized_phone.cjs` 走双端真实设置/微信 aiReply 与聊天收发，模拟 HTTP 模型和 MCP 服务，不替换 buildSystem/myActivity，不声称真实账号或收费模型验收。永久标记 MCP_ROLE_TOOLS_V1。

Spotify / Gmail（MCP_SPOTIFY_GMAIL_V1）：Spotify 预设没有公开 URL，明确要求自有远程 Host，现行自行部署的开发者应用拥有者须有 Premium；用户当前无 Premium，未购买或部署Spotify。Gmail 使用 Google 官方开发者预览地址 https://gmailmcp.googleapis.com/mcp/v1，默认 Bearer；需要 Client Secret 的 OAuth 禁止在此纯前端官方路径中假装完成，须独立后端。官方文档：https://developer.spotify.com/documentation/web-api/concepts/quota-modes、https://developers.google.com/workspace/gmail/api/guides/configure-mcp-server。Gmail 支持能力描述为查信/读会话/草稿，不声明已能发送。provider 字段只用于选定服务图标、目录匹配和调用记录；没有地址的预设必须先补真实 HTTPS 地址，所有原连接仍按原授权规则验证。官方图标原字节新增到 brandAssets，Spotify ZIP成员与Gmail当前官网引用的2026原始SVG来源及SHA256可核对，目录逐项区别官方/预览/自有Host。用户已亲自完成GoogleCloud首次启用，smallphone-mcp项目及Gmail API/MCP API已创建启用；OAuth与邮箱授权未完成。用户已明确按免费方案继续，授权新增独立后端。复用现有账号包含额度（已有套餐，不是新开免费套餐），不升级、不新增订阅；额度不足先停下说明。已部署 services/phone-mcp-connect，具体边界与配置见 [后端指南](../../services/phone-mcp-connect/README.md)。公开地址 https://smallphone-gmail-mcp.fenglina35.workers.dev，CPU 上限10ms，一个独立KV；官方 OAuth 库负责PKCE、浏览器绑定、加密令牌与刷新，Google凭据仅在服务端。默认动态注册关闭，公开客户端ID为 /client-metadata.json；只有自有回执页选项才改用服务的 /client-callback，其他连接仍走原回调。只放行官方查询/读取/标签/草稿工具，禁止发送和删除。后端14项实际workerd与模拟Google回归通过，不代表真实邮箱已授权。Google Web客户端、本人测试用户名单及Cloudflare三项Secret已配置。此前误将客户端ID粘贴为Secret，已由本人生成GOCSPX密钥更正。Google两项权限及本机回执已由本人完成，真实state=connected，工具目录create_draft/list_drafts/get_thread/search_threads/list_labels共5项；未读取正文或进行邮件写入，角色授权仍0个、执行方式ask。后端为已提交b7055523并部署ab0fccb9，固定阶段错误不暴露Google原始描述。测试状态的Gmail刷新令牌7天到期需重新授权。目录明确区分Cloudflare账号工具与免登录官方文档，Gmail采用当前官网2026版原始SVG；本机预览已更新，手机和正式网页发布另行核验；健康ready只表示配置齐全，不能当已连接。

最终验收（2026-11-16）：完整5360/5360，普通/MCP/独立预算/卡片双端实际微信均pageErrors0；16/4096/8192额度与普通设置保持、320/390/430卡片/模拟音频真实解码/关闭和Gmail目标通过。无真实模型/邮箱写入/Spotify账号或真机验证。固定演示已更新，测试产物清理，候选未提交、安装或发布。

核对到：2026-11-16。本地实现，安装、发布与实际账号授权须分别核验。

2026-11-16 Gmail跳转修复发布核验：源码提交df3419c3；最终完整5341/5341、0失败0跳过（显式并发2，297.06秒），后端14项与MCP/浏览器/永久守卫专项1324/1324通过。普通双端核心授权聊天均pageErrors0，笔记/输出模式/可见回复/忙碌释放/自动检查与持久化通过；MCP双端实际aiReply读取1、批准修改1、自动修改1、拒绝0，调用记录/详情/保存和凭据不进备份通过。首次MCP检查脚本因新增自有回执说明导致hint匹配两段，改为直接子级说明定位后原要求完整通过，产品不为此改逻辑。Wrangler dry-run通过，再从本服务已提交且无差异源码部署e2bf6b2e-3278-40c7-978a-c6f6b51fafc9（启动2ms）；真实浏览器线上授权页200，CSP仅form-action self与固定accounts.google.com，无通配，健康ready=true，加密配置保留。重新生成授权state并保留新页，关闭两张重复旧入口；用户仍需本人完成Google最终权限确认。尚无实际邮箱权限或真实tools/list成功，不读信、不发信、不创建草稿。只部署独立后端，没有推送仓库、升版、安装私人App或发布网页候选。

## 全局互动动效

当前交付（2026-11-15）：私人资源v1927 / iOS1.0.573 (573)已安装并读回、启动验证；来源c9f62e60，完整5313/5313和普通/查岗双端门禁通过。网页v1928已发布，Pages43814088633成功、十项线上字节一致；安装不等于用户已验收全部真机交互。

现在（2026-11-15最新）：`src/app/007-naturalMotionObjectKey.js` 的 `shellMotionPrepare/Finish` 管理呈现，009保留原点击防穿透、长按拖动、锁定和下一任务启动。软件打开与普通内页只动画不含标题的独立内容分支，页面根、标题及其祖先保持原位；遇标题、顶部区域、输入或媒体时继续拆分可动画的子分支，终点保留原CSS transform。微信“我”的头像资料卡固定、下方菜单保留动效。唯一专属整页推入是微信列表/联系人资料进入角色chat：360ms从右向左，名字随页面同速自然进入，不另加弹动。旅行仅主页保留内容过渡，酒店/攻略景点/机票/火车票/演唱会/订单等内页、世界书内容及抖音个人页小标签排除通用内容动效。按钮、开关、底栏指示、加号展开及必要弹层保留。共享构建生成双端app.js，不改私人伴生、桥或原生工程。

边界：导航立即完成，不等待动画、不屏蔽下一次点击；同页重绘不重播，角色推页按已用时间续播。普通内容最多扫描96节点、动画10个可见区域；主屏返回只动画至多12个可见图标本体。无常驻刷新或新模型调用，不接管既有消息动效、输入会话、主屏分页排序。系统减少动态效果、不支持animate、退后台时立即降级或清除；切账号/替换状态不复制旧画面。

退场副本仅用于角色chat专属推页的旧微信列表/联系人画面，650节点以上或含媒体/iframe/canvas时跳过。输入、textarea、select、可编辑节点替换为非交互占位；移除ID/事件、禁用焦点，使用inert、aria-hidden和pointer-events:none。360ms结束清理，460ms兜底；返回、账号变化、减少动态效果及后台同步清理。它不能成为第二份业务界面，不用于输入或播放器保活。其他普通导航不生成旧页副本。

预览：复用 `theme-real-preview.html?motion=shell`，iframe载入真实小手机的隔离示例状态，不写正式存档；软件下拉可直接体验实际页面，其他预览模式保留。以390×844逻辑尺寸等比显示，外框overflow:clip/min-width:0防焦点滚偏和裁切Dock。当前Codex窗口已真实操作微信标签、头像、角色左滑及设置等页面。若同build仍加载旧脚本，核对实际函数与本地ServiceWorker精确app.js响应；只刷新已确认过期的那一份脚本缓存，不清用户数据、不绕正式版本校验。不能把无ServiceWorker测试通过等同用户窗口已更新。

验证：`tests/home-entry-stability.test.mjs` 的 shell motion 实际执行双端HTML，覆盖动画存在、同页刷新、连续导航、幽灵ID/事件清理、自动移除、弹窗、系统减少动态效果、状态替换隔离及缺少animate回退；同文件原有缺可选模块点击测试继续保留。`chat-composer-preservation` 守住输入DOM/组合输入与账号角色边界；`permanent-fix-guard` 登记 `SHELL_INTERACTION_MOTION_V1`。浏览器结果不代表真机帧率、键盘或长后台验收。

特殊页面补齐（SHELL_LIVE_SURFACES_V1）：shellMotionProfile将播放器/陪读、像素少女/私人小家、画室/拼豆/宠物，以及实际含video/audio/iframe/canvas的扩展页面设为live，只播放220ms opacity淡入，不缩放或移动，亦不复制退场画面。陪读页码和画室/拼豆阶段加入呈现键，普通同页刷新不重播；保活iframe仅在首次load时轻淡入，不读取iframe内部或改动原生桥。robotFace仍为protected，不扩大私人伴生授权。

独立浮层：shellMotionSurfacesMount只观察body/screen直接增删与固定白名单浮层属性，render后另行登记新页面；通话全屏/小窗、图片查看器、跑酷根与暂停结果面板、相册编辑、小事全文/贴纸/礼盒等补淡入。锁屏、通知及礼盒已有animation或transition时沿用原有动画，不叠加。通话拖动的left/top样式不监听；不加常驻RAF、不改DOM/媒体源/焦点/请求，隐藏/减少动态效果取消任务，移除节点时disconnect并释放记录；系统fullscreen期间不加浮层动画。

新增实际双端检查：游戏入口只有opacity且无克隆；真实静音PCM经生产video元素连续播放时开关弹窗，视频节点/播放时钟/未发送草稿保持；陪读真实翻页；像素少女与私人小家同页render保留iframe和contentWindow；通话重绘不重播、大小窗切换、查看原图、独立浮层销毁及减少动态效果清理。真实跑酷原DPR测试追加主页面render不重建canvas和不改变动画坐标；奖励RPC仍为隔离fixture，不付费。小家仅验证父iframe保活，不冒充完整3D或真机验收。核对到：2026-11-15。

## 全软件按钮与关系网/朋友圈

现在：共享007的SHELL_ALL_APPS_INTERACTION_V1通过shellControlMount给全部常规render页面挂shell-ui-scope，复用019原有单套被动指针/触摸/键盘监听。wxUiTarget名字保留以兼容现有消费者，范围已扩为真实button/role=button/链接/onclick控件及明确白名单浮层；输入、select、contenteditable、canvas/video/iframe、原生拖动控件和过大背景不当按钮。主屏图标/长按排序沿用原逻辑，robotFace及私人原生伴生device页显式protected，私人后台/桥不改。只标记轻压和装饰扩散，不preventDefault/stopPropagation/捕获指针/调用或重放业务onclick，不增加模型请求。移动9px、滚动、取消与650ms长按保护继续保留。

设置开关：点击捕获只记owner/account/route/原onclick/同签名序号及原on状态。业务同步重绘后在shellControlMount识别同一个开关的新节点，若值确实变了才给::after添加一次19px/300ms滑动；原节点未重建时沿用其自身CSS过渡，不叠加。导航、减少动态效果和退后台清掉待处理状态及标记，普通重绘不重播。捕获监听后的微任务可能早于目标onclick，不能用它读业务结果；改在下一requestAnimationFrame只读结果，不延迟业务，闭包校验原账号/路由/DOM。朋友圈点赞/菜单/评论入场同理，动画不替代实际点赞或发送，不动评论输入焦点。

内容过渡：SHELL_ANCHORED_TITLES_V3由shellMotionTargets选择不含标题的独立分支，不能移动标题或其祖先，也不能把“顶部名字不动”扩大为取消所有正文动画。根背景不透明；角色chat专属推页是用户明确要求的整页同速例外。关系网、朋友圈等继续有安全内容动效；媒体/画布纯淡入。shellMotionRoute和局部视图签名识别人物key、动态pid、标签及服务状态，普通刷新不重播。旅行内页、世界书和抖音小标签例外见上方当前摘要。

验证：实际APPRUN软件清单循环，网页23、私人资源24个入口全部实际打开，逐个检查单一业务页、通用互动scope、已有可见按钮能进入反馈层。设置实点开关只切一次、新节点有thumb动画、普通重绘无重播；输入不被视为按钮。关系网key差异与内容动画、朋友圈卡片/菜单、点赞一次、评论草稿和焦点、个人朋友圈和pid详情均有双端真实浏览器检查。游戏、媒体、主屏长按/侧滑、输入会话和双端核心聊天继续保留。既有独立浮层仅扩展控件反馈，canvas本身不接管事件。完整5299/5299、末尾补验31/31、双端核心聊天pageErrors=0；自动通过不等于每个深层状态或真机帧率都已用户验收。

## 微信专属互动

实现：`src/app/019-dyCopyDyid.js` 的 WECHAT_INTERACTION_STUDIO_V1 由007调用。底栏位置固定，胶囊和SVG图标有反馈，普通标签切换仅移动安全内容分支；标题不单独弹动。“我”页wxme-profile-card及祖先不参与入场，菜单仍动画。WECHAT_ROLE_SLIDE_ENTRY_V1仅在微信列表/联系人资料进入chat时使整页从右向左，名字与输入栏随同一根自然进入；同角色重绘续播，业务即时执行。其他页面与消息呈现不套整页位移。右上加号旋转、菜单展开、聊天表情/功能面板观察原show/data-page变化；已展开面板同页重绘不重播。被动按钮轻压和绿晕保留，普通消息文本不当按钮。以下有日期条目保留历史过程，以本段当前摘要及末尾最新核验为准。

保护：document级passive捕获只观察，不preventDefault/stopPropagation、不调用业务onclick、不setPointerCapture、不延迟导航/发送。移动超过9px、滚动、pointercancel、长按超过650ms不做点击释放特效；输入/textarea/select/contenteditable不当按钮。新手势取消前次点击绿晕，连续切页清任务；键盘点击也能响应。动画到期移除装饰层，底层opacity=0避免fill:backwards结束闪回；装饰层pointer-events:none。prefers-reduced-motion/无animate/退后台取消任务，同页刷新同步清理旧浮层任务，不能只等媒体偏好change异步回调。

原逻辑保留：会话侧滑隐藏、长按语音、消息和头像动画、表情与发送协议、账号/角色边界。原设计有文字时隐藏加号改为发送，测试必须先验证草稿保留再清空测试输入操作加号，不强制点击不可见按钮来冒充验收。不修改材质配方、私人伴生或原生桥，不新增模型请求。覆盖由wxInteractionPage限定，非微信页面退出后释放面板observer和临时任务。

验证：`tests/wechat-contacts-directory.test.mjs` 的实际双端用例验证标签动画存在、底栏几何不动、搜索不重播、菜单、侧滑不误开聊天、原textarea/焦点/草稿、表情与功能面板状态、单次发送、按钮本机计数一次、触摸/键盘/pointercancel、减少动态效果、白色主题、状态替换和无animate回退。初始底栏比较需先等主屏打开微信的入场结束，不能拿入场中的坐标比较。原chat-composer/hold-to-talk等回归继续运行。预览复用`theme-real-preview.html?motion=shell&focus=wechat`，不是旧`motion=wechat`消息参数实验。浏览器结果不等于iPhone键盘与真机帧率验收。核对到：2026-11-15。

2026-11-15 加号可见性反馈补强（WECHAT_COMPOSER_MOTION_V2）：实测旧版加号有220ms旋转、面板只有10px内容淡入，不能据此声称面板有连续展开和收起。现在加号420ms旋转至45度并轻过冲，面板380ms从零到自然高度，收起300ms，首屏最多8项错落；业务show立即切换，收起期间仅data-wx-ui-closing保留原面板显示且禁止点击，不克隆输入、不延迟业务。仅此小面板允许短时height布局动画，不扩到整页、媒体和游戏。快速反向从当前实际高度衔接；取消后清除WAAPI、临时显示标记与Set，不留inline height/display。减少动态效果和退后台必须同步去掉收起标记，不能只等异步oncancel。复用实际双端微信测试，新增高度关键帧、加号过冲、即时业务关闭、收起结束不可见、快速反向自然高度恢复、无样式残留与减少动态效果清理断言。草稿/焦点/单次发送定向15项通过；本地预览刷新后体验，不代表手机正式包已更新。

预览缓存更正：2026-11-15用户窗口看不到微信动效，实际不是所有IAB都不可运行。该窗口ServiceWorker仍返回同build旧app.js，实际缺少wxInteractionMount/wxUiPanelMotion，scope与aria-expanded均未挂载；更换HTTP缓存/查询参数不足以刷新核心缓存。只刷新127.0.0.1:8774本地north-shell缓存中精确旧app.js响应后，在同一Codex窗口确认微信scope、加号expanded true及旋转×。正式数据与版本校验不动，测试时须把用户窗口与无ServiceWorker独立浏览器分开记录；无需把预览恢复扩大成生产缓存系统重构。

2026-11-15 通话与支付呈现强化（WECHAT_CALL_PAYMENT_MOTION_V1）：用户认为基础淡入和按钮反馈不明显。共享007的callLayer观察仅增加直接childList，不观察视频内部；019的wxCallInteractionMount按owner/account/session/state/mini判断，只在真实阶段切换时让头像、姓名、状态和控制区分层入场。等待头像用外部box-shadow光环呼吸两轮（共3秒），不改图像裁剪、不加常驻RAF；角色视频容器不缩放，摄像头/共享画面本身和callLayer仅保留原opacity，不变换媒体坐标。相同状态重绘不重播，隐藏/退后台/减少动态效果取消任务，cohab跳过，不改私人伴生/原生桥。callLayer直接子项重绘使挂载在原renderCall之外完成，040原逻辑保持。

转账tfSend：收款人、金额卡片和金额区分层展开，键盘按行错落；transferDetail/groupTransferDetail的状态摘要、记录和操作区轻入场，rpSend只动金额合计及提交按钮，不移动原生输入。由微信路由变化调用wxPaymentInteractionMount，同页重绘不重播，金额/备注与提交仍按原逻辑即时执行，不做假成功、不延迟扣款、无新网络。

预览复用同页面新增“通话动效”“转账页面”。通话为NORTH_PREVIEW且localhost/127.0.0.1限定的outgoing视觉fixture，不调用placeCall/answerCall或计时/模型/麦克风；红色按钮改成本地结束演示，不能写真实通话记录。转账入口使用真实cTransfer但不代用户点提交；从演示转账前先关演示，标注恢复普通预览。已在用户Codex窗口确认通话层和转账data-wx-payment-motion=enter；固定截图复用，无新工作树或截图副本。

验证：双端真实微信测试补金额卡片/键盘关键帧、数字只输入一次、同页不重播、12.34草稿恢复、详情hero入场、通话头像与控制、媒体根无transform、小窗往返、减少动态效果清理、演示取消不写通话记录、active视频元素不动画。首轮旧面板测试在收起中反向展开却断言从0开始，改为先等真实关闭再测从零；另浏览器把scale(.9)规范成scale(0.9)，改用DOMMatrix严格核对36px位移，而不放宽数值。定向28/28、1259项继承守卫通过，双端核心聊天pageErrors=0；末尾演示取消与视频补验另记。未实调收费模型/实际转账/真实摄像头或真机，不发布/安装。

2026-11-15 设置分类闪屏排查与修复（SETTINGS_STEADY_PAINT_V1）：用户明确是“设置页面里面的按钮”，并要求顺查其他页面。当前候选旧实现的真实浏览器回归先失败：进入声音分类的同步时刻，set_chat/set_aux/set_search/set_modeldiag/set_vision/set_image仍可见，等setTimeout(settingsCategoryApply,0)才隐藏；同时设置内部切换套了整页opacity=.25及各section从0错落，可能放大为亮暗闪动。改为render装入DOM后同步settingsCategoryApply，再做滚动恢复/动效；renderSettings只返回HTML，不再排队异步过滤。生产代码只有render一个消费者；两处测试直接装HTML的调用已随57项原回归通过。

设置内部分类前进/返回保持page背景不透明，不克隆/错落隐藏各section，仅settingsscroll水平16px/280ms、标题4px/240ms；设置开关同分类render不重播。主屏图标展开及其他既有软件/媒体/微信专属动效保持，不改设置值、API请求或私人伴生/原生桥。

实际双端回归覆盖8分类同步过滤、整页无opacity淡出、保留内容过渡、同分类重绘不重播、点击真实声音开关即时只显示set_tts；十个常用入口wechat/wxsettings/wxwallet/music/worldbook/gameshub/travel/mail/browser/tasks验证同页重绘后根opacity=1、单业务页/无幽灵、弹窗节点与正在播放的动画不重建，返回和连续导航可操作。原主屏、特殊媒体/画布、微信通话/转账和聊天/已读回归继续通过。定向57项与扩大17项通过，核心双端pageErrors=0；最终全量5297/5297、0失败0跳过（155.46秒）。Codex当前窗口实点声音分类及开关两次恢复原演示设置，分类只有set_tts，已返回设置首页供体验；只用隔离预览，未正式存档/发布/安装，不承诺未测试真机所有页面无闪屏。

## 心声与思考摘要

现在：微信角色私聊的顶部心声通过 toggleChatThought 在原圆角小气泡内部撑开/收起，refreshChatMood 不得改回中央弹窗。普通心声始终独立显示。设置→聊天与媒体的 roleThinkingPreview 默认关闭；关闭时保留原请求协议。开启时仅捕获微信角色私聊本轮被接受的回复摘要；Claude 使用当前角色所选路线 /messages、thinking enabled、默认预算2048（1024～32768），max_tokens 为思考预算加原正文额度。其他模型仅展示接口实际返回的 reasoning_content/reasoning。接口摘要不代表完整内部思维链，不显示签名，不将摘要交给动作解析器。

边界：roleThinkingCapture 暂存候选；roleThinkingCommit 校验当前账号、角色、生成令牌和最终采用文本，空摘要覆盖旧摘要，阻止修复候选、旧账号和过期回复串入。角色后台档案推送使用原字段白名单，不增加摘要上传。预算不是保证长度，平台上限与接口支持决定是否可用；开启遇到接口不支持时可以关闭恢复原协议。

踩坑：仅修改 renderChat 的点击动作会被 refreshChatMood 在新回复后覆盖；两者必须一致。气泡内部按钮阻止冒泡，正文点击仍可收起，避免嵌套按钮误触。仅修改 settings.chat 的测试会漏掉已初始化的角色路线，实际测试必须配置 chatRoutes。不要以元素存在代替可见弹窗检查。不要把 API 返回签名存入心声。自动自适应思考在该线路短测未返回摘要，明确 enabled + budget 才返回；不伪造完整链，不以 prompt 索要隐藏推理替代协议。

补充（2026-11-04，REASONING_ALL_FEATURES_V1）：模型把思考写在正文里（<thinking>…）时，所有功能在 chatResultText 共用出口只去掉思考块，正文一字不动；原样输出 modelOutputUnfiltered() 恒为开、没有开关，也照样去。开着思考摘要时，roleThinkingCapture 在接口没给 reasoning_content 时把正文里的思考原样放进心声。只剩思考时报「思维链暴露未展示」，不写「回复失败」（她的要求）。私人云 phone-role-push 也用 stripReasoningBlocks。

验证：tests/wechat-translation-reasoning-queue.test.mjs 覆盖双端开关、预算、路线、历史图片、正文隔离与过期/账号隔离；scripts/check_chat_authorized_phone.cjs 设置 NORTH_THINKING_PREVIEW=1，执行双端真实HTML回复与原地切换，模型HTTP为明确标注的界面测试摘要。私人iPhone和不同中转平台仍需实际验证。核对到：2026-10-14。

视觉补充（2026-10-14）：气泡内部右上角放小尺寸摘要展开/收起和“关闭”按钮；关闭只收起整颗心声气泡，不关闭设置开关。正文与思考摘要之间使用细分界线，避免中间大按钮打断阅读。

显示补充（2026-10-14）：摘要区域仅展示接口实际返回的思考文字，不显示时间、模型名、解释、截断说明或空内容提示；未返回摘要时保持空白，不伪造内容。相关接口限制与预算说明保留在设置和本小册子中。

## Fish 会员登录（MCP 模式）

现在：设置 → 声音与通话 → 语音平台多了「Fish 会员登录（用套餐点数）」（provider `fishmcp`），原「Fish Audio（API Key）」不动。会员登录不填 Key：fish-mcp.js（两包字节一致）用 OAuth 2.1 + PKCE（S256，自带 SHA-256，因为 iOS 本地页面不一定有 crypto.subtle）、动态注册公开客户端，登录时在 Fish 官方页选团队；之后用 JSON-RPC 调 Fish MCP 的 text_to_speech（参数只有 text、voice_id、language，不能选模型，由 Fish 决定），计费走会员套餐点数（1 点/UTF-8 字节，标签也算；别的团队的专业克隆音色双倍），返回永久音频地址。设置面板用 get_credit_balance 显示套餐和剩余点数。_ttsOnce 里 `provider==='fishmcp'` 直接调 NorthFishMcp.speak，返回值仍是 {buf}/{err}；ttsExternalOn 对 fishmcp 不要求 Key。接口地址仍填 https://api.fish.audio，因此细腻情绪（Drama 3 识别、导演标注、3D）照常生效。

隐私边界：凭证只在本机 localStorage `north_fish_mcp_v1`，不写进 S，所以云备份、导出、分享、推荐角色都带不走；app.js 里不得出现这个键名（测试锁住）。「退出 Fish 登录」清除本机凭证。Fish 的 MCP 服务拒绝一切浏览器来源（2026-10-16 实测：无 Origin 200，github.io 与 `null` 都 403 Origin is not allowed，尽管 CORS 预检放行），所以 MCP 请求和音频下载走自己的中转 license.smallphoneapp.com 的 /fish-mcp 与 /fish-mcp-audio（services/phone-license-relay/worker.mjs）：固定上游、不带 Origin、只放行 initialize/notifications/initialized/tools/list/tools/call 和 text_to_speech/get_credit_balance/search_voices 三个工具，音频只取 https 的 *.fish.audio（实测 platform.r2.fish.audio）且不把凭证发给音频主机；凭证只随请求转发，不存不记。OAuth 登录（注册、授权、换码）仍直连 Fish。

登录流程：网页版同页跳转回来自动完成并清掉地址栏的 code。私人 App 的 WKWebView 会把外链交给 Safari（LocalPhoneWebView.swift），所以回调是 github.io 上的 fish-oauth.html，只显示授权码让用户复制，回小手机「粘贴授权码」（可贴码或整段网址）；不改原生代码。授权码一次有效且离不开本机的 PKCE 校验串。

踩坑：fish-oauth.html 在 /phone/ 下，访问过网页版的 Safari 会被 sw.js 用缓存外壳顶替（实机看到小手机登录页、没有授权码），sw.js 必须对它直接走网络（v1758）。踩坑：直连 Fish MCP 会被 Origin 拦下，CORS 预检通过不代表请求能用，必须带真实凭证实测。挑语音工具时曾把 speech_to_text 误当成生成工具，现在排除 to_text/stt/asr/transcri/clone/list。MCP 回包可能是 JSON 也可能是 SSE，两种都解析；会话号 Mcp-Session-Id 失效（404）时重新 initialize。

踩坑（2026-10-31，FISH_LOGIN_KEEP_V1）：她说会员登录「每一回莫名其妙就掉」。Fish 的凭证约一小时过期，续期时 Fish 会作废旧的续期凭证（轮换）。以前几条语音同时到期会一起去续：第一条成功，其余拿旧凭证被拒 400，refresh 一看到 400/401 就 ls.del(STORE)，把刚换到的新凭证也删了。现在 refresh 同一时间只发一次（_refreshing），其余等结果；被拒时本机若已有更新的凭证就直接用；只有 Fish 回 invalid_grant 之类、而且本机还是同一个续期凭证时才删登录；网络出错一律不删。rpc 遇 401 时若本机已有别的请求换来的新凭证，直接用它重试。saveToken 记 window.__northFishLoginAt，warmVoiceMsg 的 15 秒失败冷却遇到刚登录或刚续上就不等，点语音条立刻重生成。同一天她手机上 Fish 登录页显示「打不开网页」：电脑上同一地址正常打开，是手机连不上 fish.audio（同天 jina 也超时），不是链接坏了；第一次登录必须能打开 Fish 网站。续期仍直连 api.fish.audio，可选改走自己的中转（要改 worker 并重新部署，未做）。验证：tests/fish-login-keep.test.mjs（几条同时续期，旧代码登录被删、失败）。

验证：2026-10-16 用户 Plus 团队（My Team，250000 点）经中转实测：余额查询成功，「你好呀」生成扣 9 点、音频 11KB 下载成功。services/phone-license-relay/worker.test.mjs 锁中转白名单；tests/fish-mcp-v1756.test.mjs（PKCE 对照 Node crypto、粘贴登录、MCP 会话与 SSE、音频提取、两包一致、app 钩子与 Key 模式不变）；permanent-fix-guard v1756 条目。真实账号登录与生成需在有会员的 Fish 团队上实测。核对到：2026-10-16。

## 角色订票进聊天记忆

现在：角色输出 [订机票|…]/[订火车票|…]/[订演唱会|…]/打车指令时，consume 会把指令从角色原话里删掉，订单由各 travel-*-booking.js 的 notify 以 type:'ticket'、role:'assistant'（角色付款时）推进聊天。msgToText 的角色分支对 ticket 复用通用分支的摘要（NorthFlightBooking.summary 等），包成「[我订好并发给你的订单卡：…]」交给角色。

踩坑（2026-10-16 实机）：角色分支以前没有 ticket，直接 return m.content||''，卡片没有 content，于是角色在历史里只看到自己说「我先试试帮你订」、看不到订成功，几轮后坚称没订过；人设、记忆都很短，与上下文长短无关。系统提示里的「新版模拟机票订单」清单虽有这张票，但与历史里的空白矛盾，模型会信历史。新增卡片类型时，必须同时检查 msgToText 的用户分支和角色分支。

v1762 补查全部卡片类型：角色发出的真人店铺外卖（marketfood）、代付成功（paid）、拒绝代付（payreject）、骰子（dice）、一起听歌邀请（musicinvite）同样只在通用分支有文字，角色分支返回空，已一并补上；普通外卖 food/deliveryorder、红包、转账、礼物、酒店本来就有。

验证：tests/role-booked-ticket-history-v1760.test.mjs（两包，旧实现返回空串而失败；含 v1762 补查的五种卡片）。核对到：2026-10-16。

## 抖音记忆不重复追问

现在：dyMemoryPrompt 每轮把抖音私信、群聊、她最近 4 条作品与评论放进角色系统提示（「抖音上最近发生的事」）。v1762 起每条前面带「（多久以前）」，并明确：微信里已经问过、夸过、聊过的作品不要再问，除非她自己又提起或有新作品、评论、私信。

踩坑（2026-10-16 实机）：以前没有时间、标题又写「可以自然提起」，角色问过一次后隔几轮看到同样的提示又问一遍。这是提示词层面的修正，真实模型是否完全不再重复需实机观察。

验证：tests/douyin-memory-no-repeat-v1762.test.mjs（旧实现失败）。核对到：2026-10-16。

## 快捷指令查岗截屏

2026-11-26 600本地候选：DIRECT_SHARE_ORDERED_IMPORT_V1用原时间插入照片/附言，避免pushMsg重置时间和再次接管；回复复用roleServerPushParts、稳定逐泡ID。旧真实HTML同时复现错误顺序/整段气泡/两次多余接管，修后通过。DIRECT_SHARE_SILENT_INPUT_V1为图片指定connectToPreviousIntentResult、成功不返回dialog。DIRECT_SHARE_REPLY_DIAGNOSTICS_V1按标识替换注册文字回复分类并保留其他分类，通知扩展显式保留category/userInfo；本机share.status只返回分类/绑定状态枚举，不读正文。通知根因、敲背自动图链及通知内回复仍待真机验收；手动选相册的测试不能算自动截屏成功。App仍599，600未安装，后台12/53未改，网页未推送。

2026-11-26 随手分享Load failed定向修复（DIRECT_SHARE_CONTEXT_ERRORS_V1）：私人云端11真实日志invalid-context；旧实现长角色上下文误用60000字符上限，异步分派未await使校验拒绝越过JSON/CORS出口。随手分享在原220000字符管理请求预算内完整保留设定，旧自动化上限不变；两处分派await，不增加重试或模型请求。新增长设定保存/刷新、空设定/非法图片CORS及无计费、超预算拒绝行为回归，旧实现3项失败。未采集本人当次正文长度，后台修复不代表真实后台图片通知链路已验收。线上部署与最后检查另记。

2026-11-26 私人快捷指令重排与通用工具（候选598）：PRIVATE_SHORTCUT_TOOLBOX_V1。设置入口进入三个紧凑卡片：我的工具、随手分享、原自动查岗。原长表单在shortcutCheckInSettings，设置步骤移入可随时打开的小本本，关闭保留未保存表单；不改变原每日三个计划、开场和截屏确认。情侣空间添加私人3D开关，关闭后仍有重新开启入口。外置桌宠按本人决定暂停，没有实现PiP。
工具按账号/角色授权，仅本人明确运行请求进入原MCP逐次确认；虚拟本机连接不写入五家真实服务或凭据库。登记系统精确名称、别名、用途、文字输入/返回，支持未保存配置真实测试。原生仅前台打开shortcuts x-callback-url；nonce、账号/scope、状态验证只收一次回执，取消/超时不自动重跑。保存失败不开放工具。不能扫描快捷指令库，也不能保证系统动作都能后台完成。
DIRECT_SHARE_SHORTCUTS_V1 / PRIVATE_DIRECT_SHARE_REPLY_V1：独立AppIntent“交给小手机”接一张图片或文字；后台仅上传本次主动输入，不打开App、不取持续屏幕、不替换原查岗确认。本人先选择角色，明确同意识图服务及模型费用。有限token仅原生Keychain，后台配置/原图AES-GCM加密。输入先本地按scope原子保留，云端稳定事件ID确认后才清暂存，回执不明不重发。原图确认存入聊天和主档后才云ACK移除图片，主动删除、换号/角色、记忆重置、拉黑拒绝迟到结果。后台一次识图、一次角色回复，纯文字不识图；失败系统状态不冒充角色，推理与动作标签不进入通知。通知长按文字回复绑定当前规则/账号/角色，旧通知撤权失效。原手机通知、伴生、时长管控、账户目录与退役同步保持。
本地验证：真实HTML320/430无溢出、小本本保留表单、未保存测试、保存失败不注册、角色隔离、拒绝0次/批准1次原生启动、后台图片导入和回复去重、主动删除不复活均通过，pageErrors0。Swift实际actor回执和URL转义测试通过；模型和原生启动/云网络为受控，不能当真实快捷指令、APNs长按、后台常驻验收。私人现有云函数与仓库有差异，部署必须只把本次patch叠加线上原文，不能整份覆盖私人函数；无需新数据库迁移。完整测试与安装结果另记。

现在：app.js 只有 NorthExtraPages 的受保护路由扩展；phone-shortcuts.js 的 CHECKIN_SHORTCUTS_V1 在双端追加同一组件，PhoneShortcuts.open 进入独立 shortcutSettings，原函数保留为 cloudOpen。开启前明确说明识图服务、额度和聊天图片保留，网页截屏开关禁用；原有云端动作、私人时长导入均保持。角色按当前微信路线写开场白，池按账号/角色隔离、支持删/重写；不使用预设台词，不将生成任务放入聊天。生成时带最近16条聊天和当前时间，角色同时给出想查程度 want 0-3（JSON 对象 {want,lines}，旧数组仍可解析）；超过3小时，或聊了新内容且距上次40分钟，前台自动重写，每天最多8次。「什么时候查」两档：试用（每次都查）/让TA自己决定（默认）。让TA自己决定时，角色同时悄悄定下次查岗时间 next（"HH:MM"，24小时内，离现在不足10分钟顺延到明天），存 planAt，不进聊天也不进角色提示；已有未过期（到点后2小时内）的时间不被新一批覆盖。页面只显示「TA心里已经有打算了」，点「偷看一眼」才显示，离开页面重新藏起。

原生 CheckInStore actor：配置、确认凭据、图片串行处理；小手机·查岗开场清旧凭据，先由 roleWantsNow 决定这次查不查（want 概率 0/10%/30%/65%，want 超过12小时最多按1算，23-5点×1.5封顶90%，45分钟冷却，每天最多5次；有角色定的 planAt 时，没到时间一律不查，到点后2小时内、且上次查岗早于该时间的第一次触发必查；上次查岗时间跨午夜保留，防止同一个时间查两次），不查就返回空、不弹窗；查才请求系统确认，确认后120秒单张有效。交给小手机查岗以 supportedModes [.background,.foreground(.dynamic)] 后台运行，没有确认凭据的截图直接丢弃不写盘；保存成功才 continueInForeground(alwaysConfirm:false) 打开小手机，失败改发本地通知。交给小手机查岗只接受已确认图片，1440像素JPEG、20MB输入上限、6张队列、24小时过期下次使用清理、临时目录不进备份。scope/账号/cid随图片保存，take不删除，ACK须匹配scope。Xcode主App是同步文件夹目标，新Swift自动纳入，不加到扩展。

接收：仅私人前台且App自身已解锁、设置有效时轮询本地队列（15秒及启动/回前台检查，不是夜巡、不对空队列发模型请求）。先imgPut，并像相册选图一样让消息 src 直接是图片本身（登记 _imgCache/_imgRev/_imgReady，存档层写成同一 idb 键），持久化后再ACK；不在该角色聊天就 openChat；receipt防重复与删除后重建。visionAPI只看已保存原图，成功后以本次明确分享事件交给原scheduleReply，遵循占用与角色限制。失败不伪造台词，已中断识图由聊天图片重试；账户/角色/开关/记忆重置变更后不写入新上下文。ACK后仅删除原生临时副本，聊天记录和正常备份保留。

踩坑：交给角色的说明曾只写「本人同意分享的一张截图」，角色不知道是自己发起的查岗，以为她把角色的话抄进了快捷指令（v1777 实机）；现在 Metadata.line 记下弹出的开场白，featureEventNote「你发起的查岗」写明是角色自己的查岗和那句话。点继续后弹窗还没收起就截屏，截图里带着弹窗；开场动作确认后等0.9秒再返回。消息 src 只写 idb: 短引用时，识图后 refreshChatMessages 局部重画直接用原始 src，不走懒加载回填，自己看到空白图（v1771 实机）。只在 cur().p!=='chat' 时跳转，停在别人聊天里不会进入。普通scheduleReply不带note会被默认手动回复挡住，实际只出现生成与识图请求；不要改全局手动开关，应使用featureEventNote表示这一次已确认分享。不能把临时图片“取到”当作已保存，ACK必须晚于持久化。不能把截图仅存本机当真，真实识图会发给设置的服务。不能用全局未分账号的开场白或固定兜底。Windows的文件URL必须fileURLToPath，不能直接.pathname；漂移守护的KNOWN不能放宽。

验证：tests/phone-shortcuts.test.mjs；scripts/check_chat_authorized_phone.cjs 使用 NORTH_CHECKIN_PREVIEW=1，模型HTTP和原生接口受控，prompt/myActivity/visionAPI/普通回复/图片库不替换；NORTH_CHECKIN_BASELINE=1复现原缺模块独立入口失败。门禁会核对截图在角色聊天中真实显示、停在别人聊天也会跳转。原生编译和真实iPhone系统确认/截屏/冷启动仍须Mac验收，不以Windows绿灯代替；continueInForeground 在自动化中是否额外询问、不查时是否完全无感须真机确认。核对到：2026-10-16（v1775/iOS456）。



私人版每天三次（DAILY_CHECKIN_V1，用户 2026-10-17 明确要求，只改私人包 phone-shortcuts.js 与原生）：不再按最近聊天重写、不再有「什么时候查」两档和想查程度。每天第一次打开（autoDue 只看 planDay 是否今天，失败当天最多再试3次）角色写一次：三个不同的查岗时间 times（JSON {times,lines}，提示里不带聊天记录，间隔不足45分钟的只算一个）和8句开场白；存 cfg.plans/planDay，同步给原生 mode:'daily3'、plans。原生 dailyPlanDue：到了某个时间后2小时内、且上次查岗早于它的第一次触发必查，每个时间只查一次，没有随机。页面显示「TA今天打算查你 N 次」，点偷看才出现三个时间框（可直接改，改完立刻同步）；开场白每句可改、可删、可自己加（不超过40字，不能带方括号指令）。手动「让TA重新写今天的」仍可用。快捷指令里必须用「如果 查岗开场 有任何值」把截屏和交给小手机查岗包起来：不查岗时开场返回「没有值」（nil；空文字会被快捷指令当成有值，iOS467 实机仍闪屏），后面的截屏就不执行，屏幕不会闪（用户反馈每次打开 App 都闪一下）。App 不能自己到点运行，必须有「特定时间」或「App 打开时」自动化去触发。网页包 phone-shortcuts.js 保持原来的想查程度逻辑（测试按前缀分开）。

网页版（v1780 起）：查岗截屏只有私人 iPhone App 能做。网页的设置行小字改为「替你发消息、向角色报告事件」，PhoneShortcuts.open 在非私人原生时直接进入云端动作（未连接 North 时显示教程），云端动作窗口与生成结果窗口有「详细教程」（PhoneShortcuts.guide，只在网页 phone-shortcuts.js）。私人版不改。
## 情侣空间锁定到点自动解锁

共同生活 / 线下（COHAB_LOCK_UNTIL_V1，2026-10-21）：cohabApplyPhoneTags 的 [共同生活锁定|App|到07:00] 也先过 lockUntilPrepare、锁完 lockUntilCommit，和聊天同一套；之前这条出口漏了，锁屏没时间、到点不开。锁定成功的回执原生写「XX已经锁定」（LOCK_DONE_TEXT_V1）。

现在：角色锁 App（小手机内置 App 与伴生的真实 iPhone App）必须带解锁时间：[锁定|App名|到07:00]、[锁定|App名|3天]、2小时、30分钟、明晚10点；标签没写时间时依次：lockUntilFromText 从角色这条回复的可见话里找（锁到…/锁你N天/N小时后再给你开/明天中午再给你开，支持中文数字，内心块不算），再 lockUntilAsk 后台问角色一句（不进聊天，roleInterceptStage「锁定解锁时间」，账号或绑定变化则作废，只覆盖仍是默认值的记录），都失败才用下一个至少一小时后的 07:00；最长7天。无上下午词的「N点」取更近的上午或晚上（晚7点说「到十一点」是23点），补零写法 07:00 仍是早上。教角色的四处锁定说明都写了这条。applyControlTags 在执行任何锁定标签前用 lockUntilPrepare 取出时间段并还原标签，原锁定代码不变；执行完 lockUntilCommit 按前后快照只给新锁上（或已有时间的再次锁定）的目标记 S.couple.lockUntil（'int:'+内置键 / 'ext:'+外置ID），外置同时发 device.autoUnlock 给原生。lockUntilSweep 每30秒和回前台检查：到点内置删锁、外置发角色解锁命令；目标已被提前解锁就删记录。情侣空间「管控授权」页「ta锁住的」和打开被锁 App 的提示显示「还剩…·几月几日 HH:MM 自动解锁」。角色看到的锁定状态（buildSystem 内置控制台账与「你现在锁着ta的」、伴生外置状态、companionControlLedgerForParser）都附 lockUntilRoleNote「你定的解锁时间：…，还剩…」，否则角色被问锁到几点会说没设时间（v1779 实机）。「你现在锁着ta的」整段要求授权过内置 App，只用伴生锁真实 iPhone 时根本不出现，外置时间又埋在伴生设备长段里，角色仍说没设（v1781 实机）；现在 buildSystem 在授权判断之前单独加「# 你自己定的自动解锁时间」（lockUntilRoleRows，内置与外置都列）。自动限额锁（auto）不受影响。

原生：CompanionSyncService.scheduleAutoUnlock 把 externalID→解锁秒数和 token 存进 App Group（companion.lock.autoUnlock.v1 / .token.），启动一次性 DeviceActivity「autoUnlock.*」（至少15分钟）。PhoneCompanionMonitor 在该活动 intervalDidEnd 时把 token 从默认屏蔽库和 persistentLockLedger 库及账本移除，记录保留；主 App 在 effectiveLockedTokens 开头 applyDueAutoUnlocks，先把到点条目从 UserDefaults 保存的锁定名单和账本删掉，避免重新补锁。提前解锁（unlock 命令）会 forgetAutoUnlock。屏蔽页只在有未到点的解锁时间时显示一行浅白剩余时间（每次显示屏蔽页时计算，不是实时跳动）。

踩坑：主 App 会用保存的锁定名单（UserDefaults.standard，扩展读不到）把屏蔽补回去，只靠扩展清屏蔽会被重新锁上，所以必须在补锁前清名单。Monitor 原本任何活动开始/结束都清每日限额，新活动必须按前缀跳过。旧测试只抽取 applyControlTags 片段运行，接入点要用 typeof 守卫。旧屏蔽页灰色解释小字（v1113 移除）不能加回，只允许剩余时间一行。升版本号脚本只能改版本号上下文，16进制哈希里可能含有版本号数字（v1777 发布时误改过一次测试里的图片哈希，已撤回）。

验证：tests/role-lock-until.test.mjs（时间解析、默认7点、7天上限、标签还原、双端说明与接入点、原生源码）；核心聊天门禁 roleLockUntil 用真实 applyControlTags 锁「附近的人」2小时、管控授权页显示、到点自动解开、无时间默认7点（旧实现失败已验证）。未真机验证：超过一天的一次性 DeviceActivity 能否按时触发、App 关闭时屏蔽是否真的解开、屏蔽页文字。核对到：2026-10-16（v1783/iOS460）。

## 微信文字自动翻译

现在：角色外语文字消息由 roleTextTranslationHTML 在渲染时标记待翻译，roleTextTranslationSchedule/Flush 把同一聊天的气泡合并成一次编号请求（辅助模型、429 退避、漏号只补问漏掉的）。译文到达或进入“正在翻译”时用 roleTextTranslationPatch 只替换那条气泡（data-message-id）里的 .role-text-trans，并在原本贴底时保持贴底；找不到那一行才整页 refreshChatMessages。

踩坑：以前译文到达和标记“正在翻译”都会整页 refreshChatMessages，正好撞在新气泡出现的动画上，带翻译的消息出来时明显顿一下（v1783 实机）。旧测试只抽取翻译片段运行，调用处要 typeof 守卫。

验证：tests/wechat-translation-reasoning-queue.test.mjs；核心聊天门禁 diaryAndTranslation.translationPatched（译文出现期间整页刷新次数为0，旧实现失败）。核对到：2026-10-17（v1785/iOS461）。

## 查他手机 · 私人日记

现在：日记只在日记 App 解锁并打开时生成（roleDiaryGenerateDay，当天一篇），长度用 letterReplyBudget(c)，与「回复长度（信件）」同一设置，正文上限8000字。日记页顶栏单独为棕色（.spy-diary-nav，#6f5243→#5d4437，浅色文字），右上角刷新调用 spyDiaryRewriteToday：用当天真实记录重写今天这篇，保留收藏和时间，提示里附上上一版让角色换写法；手机整体刷新 spyRefresh 仍不碰日记。

踩坑：生成时 max 写死500、正文截1000，长一点就被截断（v1783 实机）。日记页原来共用“查他手机”的黑色顶栏和 spyRefresh，刷新显示成功但日记不变。

验证：核心聊天门禁 diaryAndTranslation（长度等于信件长度、棕色顶栏且刷新指向重写、重写后今天只有一篇且内容更新；旧实现失败）。未真机验证：顶栏上方安全区颜色。核对到：2026-10-17（v1785/iOS461）。

## 任务便签（按设计图重做：今日、全部、奖励、我的）

现在：task-notes.js（网页与私人共用同一份，TASK_NOTES_V2）覆盖 renderTasks，进入 go('tasks')。底部四个标签：今日、全部、奖励、我的。日历不放进任务便签（用户明确：日历有单独的 App）。自己加的小事存 S.taskNotes.items（text/time/cat/date/done），角色布置的任务仍是 c.tasks（completeTask 与奖惩不变）。旧卡片：未完成3天后、已完成30天后自动删除（prune，k30）。

星星：自己记的小事每天最多2颗（取消完成退回）；角色任务每项3颗（roleStarred 只记一次），原定三项全完成再 +3（roleBonus）。今日礼盒：角色当天原定三项完成可领，额外或惩罚任务、自己记的小事不改变资格。原星星和悄悄话奖励保留，同时抽一张特权卡，每天一次。

奖励屋（v1791）：小猫贴纸包10★、每天一包（packDay），一包最多三张未拥有的贴纸，三选一（packOffer 存着，中途关掉不丢）；稀有约两成机会出现，连续4包没拿到稀有则下一包必有一张稀有；集齐后显示“已集齐”。樱花主题60★、蝴蝶结80★（解锁后在「我的→主题装扮」开关）；神秘礼盒100★：必出一张未拥有的稀有贴纸（稀有全有则退10★），并让情侣角色通过普通 [送礼|…] 亲自挑礼物（boxGift）。兑换后35%机会角色自然回应一句。

聊天表情（v1791）：集到的贴纸自动进双方表情——用户聊天表情面板顶上多一个「小猫贴纸」页（包装 emojiPanel，4列带名字）；角色表情库多「小猫贴纸」文件夹（S.aiStickers，groupId tn-cats），角色只用部分文件夹时自动加上。每张贴纸、每个角色只加一次（chatPack/chatPackRole），用户删掉的不会再被加回。随包贴纸是相对路径，app.js 的 isImg 只放行 assets/task-notes/stickers/*.png，聊天、群聊、查手机都能显示。聊天里发出的表情有图时下面的含义文字隐藏（三个 HTML 外壳 .stickermsg img~.stkm），含义仍交给角色。

樱花主题与蝴蝶结：#tn-page.tn-sakura 换粉色底、卡片粉色并贴和纸胶带、右上角樱花枝（在小猫图后面）、9片花瓣飘落；今日页小猫换成 sakura-cat-calendar。蝴蝶结位置 BOW_AT 由用户在调整页亲手摆好（2026-10-17）；「我的」那只按用户第二次调整戴在右上角趴着的大猫身上（标题区，从右边定位）。「我的」资料卡头像默认用微信头像（是图片时），点头像可从相册换一张或用回微信头像（prefs.avatar）。

喵喵水晶球（SNOW_GLOBE_V1）：集齐30张且累计30天完成过任务（stats.days 里 done>0 的天数）才出现，只出现一次（S.taskNotes.globe）。情侣角色在聊天里发一张礼物卡片（type gift、tnGlobe，包装 buildPart 画成「喵喵水晶球」卡片），并让角色说一两句。点开：礼盒漂浮→点一下摇晃、冒星星→水晶球放大铺满屏幕（光芒旋转、1100粒细沙雪、拖动倾斜、点一下雪飞起来），下方日期；点底座改名字（最多16字，字号自动缩放）；“读 ta 的信”。之后在「我的」顶部卡片和贴纸册最后一格都能再打开。

拍照任务（PHOTO_TASK_PROOF_V1）：布置任务时多了 verify:'photo'（自拍、拍饭、拍手边的东西等），旧的 real 任务里带「拍/照片/自拍/合照/镜头」也算。completeTask 遇到拍照任务交给 openPhotoProof：必须在任务里上传照片才能点「交给 TA 检查」；识图服务看照片并判断是否符合任务，明显无关（风景代替自拍、截图、表情包、网图）会退回并说明原因；符合（或识图不可用）才把照片发进聊天并完成，角色收到“ta 把内容发到聊天里了”。完成提示统一为粉色小提示 taskToast（finishTask、自己的小事、全部完成奖励、今日礼盒）。真心话/交作业回答框也是奶油样式（覆盖 openTruth/openEssay）。

角色的信：writeLetter 先走角色线路，失败、为空或断在半句就换副模型再试一次（complete:true 会自动续写被长度截断的部分，max 1400）；两次都不行就下次打开再试，三轮后用内置信。信存 globe.letter 永久保留；信纸上字号自动缩小到整封放得下。

标题字体：.tn-date/.tn-title/.tn-sub 用 assets/task-notes/tn-title.woff2（站酷快乐体 ZCOOL KuaiLe，OFL，按 task-notes.js 里出现的字做的子集，约52KB）。改了标题文案、加了新字时要重新做子集（pyftsubset，字表取 task-notes.js 全部汉字），否则新字会用系统字体显示。

踩坑：preserve-3d 的翻牌卡片上加 filter/opacity 会压平3D，背面露出来——变暗要加在两个面上。注释里写“某词 (”会被 cross-bundle-helper-drift 当成函数调用。版本号批量替换不要扫素材和 base64 文件。

图片：assets/task-notes/ 与 stickers/（两包各一份），贴纸裁边缩到最长边300；globe-design.jpg 是水晶球设计图。新增文件随 assets/task-notes 目录进私人打包清单；sw.js 有 tasks 校验规则。

时间段截止（TASK_DUE_SLOT_V1，2026-10-18）：角色布置的任务如果写了早上/上午/中午/下午/傍晚/晚上/睡前，必须带 due（"HH:MM"）。genTasks 提示里要求角色自己给，并告诉它现在几点、过去的时间段不要布置；角色没给就由 taskDueFor 按关键词补默认值（早上10:00、上午12:00、中午14:00、下午18:00、傍晚19:30、晚上23:30）；布置时离截止不到20分钟的那条直接丢掉，用备用任务补数。taskOverdue 判逾期：今日页显示「早上 · 已逾期」，圆圈变虚线，completeTask、交作业/真心话、交照片都会拒收并提示。

完成卡片（TASK_DONE_CARD_V1）：交作业和真心话不再是纯文字，消息仍是 type:'text'、content 和以前一字不差（角色和所有读取的地方看到的一样），多一个 tnTask:{kind,id,title}；task-notes.js 包装 buildPart，只在自己发的这种消息上画奶油粉卡片（交作业用写字小猫 cat-study，真心话用趴着的 cat-lying）。任务名只显示一行；回答最多5行（裁剪放在内层 span 上，否则被折掉的一行会从内边距里露出来），超出出现「点开看全部」，打开的是自己挂在 body 上的卡片风格浮层（tn-dfull-ov），不用 openModal——微信页的实色弹窗样式优先级更高，会把它涂成黑底。

没做完的惩罚（TASK_PUNISH_V1）：第二天 checkTaskPenalty 发现昨天有没做完的，让角色自己想一个小惩罚并必须真的执行：扣零花钱 [扣款|金额]（要钱包授权）、锁软件 [锁定|App|时长]（要授权的App）、罚任务 [罚任务|内容|字数|截止时间]（applyControlTags 开头处理，加进今天的任务便签，超出每日条数上限也保留，每天最多2条；还没布置今天任务时先排队，布置时并入）。taskPunishSnap 记下执行前的余额/锁/原生锁命令/小黑屋/罚任务数，taskPunishSweep（checkTasksDaily 每5分钟）对比判断是否真的罚了；3分钟后还没罚就再催一次，还没有就系统以角色名义补一条罚写检讨并插一行灰字。连续3天没做完（taskMiss.streak，相邻日期才累加，做完的一天清零）且情侣空间授权了小黑屋：让角色先用自己的口吻说要关，再 [关小黑屋|…]（原有 roleJailAnnounced 要求先说出口才关）；关不成就改成普通惩罚。罚的任务都有截止时间（taskPunishDue：角色定，不写为4小时后，最晚23:30，至少留1小时，太晚了就是23:59）；taskPunishDeadline 发现过点没做完：授权了小黑屋就先通知再关，没授权就再罚一次；这条记 missed，第二天不再重复算账。

任务提醒（做法一）：保存带时间的小事时 writeLine 让角色悄悄写好提醒话（失败换副模型一次），到点通知用角色的话，并插入聊天；做法二（服务器到点当场写、带语音）待做。

验证：核心聊天门禁 taskNotes（星星上限、礼盒、主题解锁、贴纸包每天一次且三选一、每张都是新的、第5包必有稀有、礼盒稀有、贴纸进双方表情且删掉不回来、聊天里图片能显示且文字隐藏、水晶球只出现一次、信第一次失败换副模型且收尾完整、提醒等）。未真机验证：真模型写信与挑礼物、通知横幅、字体在 iPhone 上的观感。核对到：2026-10-18（网页v1832/私人v1835/iOS484）。

## 共同生活语音模式（COHAB_VOICE_V1）

现在：在 cohab-theater.js 末尾的独立段落（两包同一份）。共同生活输入框没字时「记下」变成 ＋，点开下方是两块玻璃按钮「语音模式」和「多选删除」（顶上原来的「多选」去掉了；共同生活里点消息不再弹出编辑/删除，线下约会照旧）；一输入文字就变回「记下」。只有两人在一起（在家/一起外出）时才有输入框，所以 TA 不在家时看不到入口。进入后 _call.cohab=true（kind 为 video，直接是接通状态，不响铃、不拒接、不主动开口、没有静默续聊）。

界面（COHAB_VOICE_READER_V1，2026-10-18 用户要求“像阅读文章”）：接管 renderCall，换成阅读式页面：顶部「共同生活 · 语音」和名字，左边缩小，右边「结束」；中间旁白（斜体宋体、偏暗）和台词（大号宋体、外语角色带一行翻译）、自己的话靠右小气泡，旧的变淡、正在说的最亮；停在最底下时 TA 每说一句自动往下走，往上翻就停住并出现「回到最新 ↓」，新话不会把人拉回去；等 TA 回话时有三个点。不显示头像、不显示时长，没有摄像头和屏幕共享。缩小后的小条：不显示头像、不计时，按钮写「结束」。原来的 #callSub 字幕保留但隐藏（引擎照常写），updateCallSub 之后刷新阅读页，另有 0.6 秒的轻量检查兜底。颜色跟共同生活页一致：读 offStageAttrs（外观里的气泡色、旁白色、背景图），黑底；玻璃皮肤时自己的话是深色描白边，经典皮肤用外观里的颜色。输入栏左边有「旁白」开关（同共同生活打字时的旁白）：打开后写的是自己的动作，存成【…】，阅读页右侧斜体显示，角色当成你的动作；「说/写」上方有「让TA回」：共同生活开了手动回复时，说的话只记下，点它才回；没开时说完自动回，它用来让 TA 接着说。角色的格式（【】旁白 + 台词，外语角色原文加翻译）不变；线上电话的格式完全不受影响（所有改动只在 _call.cohab 时生效）。

角色那边：callAI 在 _call.cohab 时用 CohabVoice.system（cohabSystem + 共同生活记忆）、CohabVoice.history（共同生活历史 + 这一段语音）和 CohabVoice.frame（当面相处：没有谁打给谁，不说“你打过来了/打电话/挂了”，不提镜头，【】是第三人称旁白，外语角色仍原文一行加翻译一行），不补“看着镜头”的默认动作。踩坑（2026-10-18 实机：角色说“你打过来了”）：这一段在进行中暂存在微信消息里（带 _call），cohabSystem 里的跨渠道统一时间线和连续性锚点把它标成“[视频通话]/[电话]”。现在生成提示前 CohabVoice.hideSession 先把这一段从微信消息里拿出来、建完提示再放回，连续性锚点改用 cohab 渠道。

不串台：结束（含角色写了 [挂断]）不发微信“通话结束”消息、不进电话最近记录、不让角色在微信里对挂断作反应，共同生活聊天里也不加任何提示（用户要求不显示聊了多久）。这一段从微信消息里整段移走：存进共同生活的 voiceLog，并以隐藏条目（_voice）写进共同生活历史（每句记下 hid 对应隐藏条目），页面不显示，但继续文字时角色记得；开了同步时微信看到的是「最近共同生活现场」，不是通话。结束后单独总结一次，写进同一份长期记忆，标【共同生活语音】（线上也记得），共同生活自己的总结不再重复算这段。

语音记录：共同生活设置 →「共同生活语音记录」（在「查看共同生活记忆」旁边），进行中的这一段也在（“正在进行”），每一句都能 ✎改、✕删（进行中改的是暂存消息，结束后改的是记录和对应的隐藏条目），整次也能删除。

期间暂停：cohabAdvance 不推进（作息出门、回家等）、共同生活手机自主行为/每日必做/补查暂停，结束后照常继续；语音模式中不能在共同生活打字（提示先点结束）。后台恢复时 S._activeCall.cohab 保留，恢复后仍是语音模式。

玻璃与防闪（COHAB_VOICE_GLASS_V1，2026-10-18 用户要求“和共同生活一模一样的材质”“现在现有的直接复制过去就可以”）：材质就是共同生活气泡实际生效的那一套（glass-theme.css 把 .offbubble 等压成 7% 白、不磨砂，再加 .offbubble:before 那条细高光环），cohab-theater.js 里 GLASS_BODY/RING 原样复制，不另做。用在：语音页的缩小、结束、回到最新、让TA回、旁白、话筒、说；自己的话是 .offmsg.me .offbubble；共同生活页的旁白/＋、＋ 里两块、设置里的小方块和下面几行、多人剧场卡片和按钮、多选栏的取消、让TA回、右上状态；从共同生活点开的页面（openModal 包一层：_off.mode 为 cohab、在 off 页、皮肤不是经典时给 #modal 加 cohab-glass-modal，closeModal 去掉）：页面本身、里面的分组和按钮；输入框和选择框用 7% 白加细白边（它们画不了高光环）。开着的按钮（旁白、话筒、主按钮）是更亮的白玻璃（30% 白），不用黄色。只有两处多了磨砂：缩小后的小条（浮在别的页面上，不糊字看不清）和点开页面后面那层遮罩。经典皮肤全部不动。踩坑：给「让TA回」加 position:relative 会把它从右上角挤到左边（它本来是 absolute），只给本来不定位的块加。门禁 cvTray 还检查从共同生活点开的页面是 7% 白、关掉后标记去掉。
液态玻璃（私人版玻璃主题、换了背景时，app.js 的 LG_SCENES 用 WebGL 画的镜片，就是她手机上看到的共同生活气泡）：语音页在 cohab-theater.js 里也登记成一页（root .callscreen.cvr-mode .cvr-stage.hasbg，放在共同生活前面），气泡、顶栏、按钮、输入栏和共同生活是同一块镜片；上面那层 CSS 材质加了 :not(.lg-ready)，只在没有镜片时兜底；镜片上开着的按钮用 brightness 整块提亮（底色会被镜片盖住）。白雾（COHAB_SETTINGS_NO_FOG_V1，2026-10-18 实机）：LG_OFF_HOSTS 里原来有整个 .cohab-settings，展开后是一块很高的镜片，边上的高光被拉长成上下两片白雾；现在只让标题行 .cohab-settings>summary 和里面每个小方块各自是一块镜片。tests/liquid-glass-home.test.mjs 守住。
第三轮（2026-10-18 实机：「太透了，字都看不清」「玻璃会掉材质，要重新进页面才出来」「旁白有的大有的小」）：①掉材质的原因：镜片块被 lgStyle 设成全透明，只靠小画布上画好的镜片撑着；手机切后台系统可能清掉画布、局部更新的新块也可能还没画，于是露出全透明。现在共同生活和语音页的每个镜片块底下都垫同样颜色的磨砂（气泡用外观里的颜色、按钮和小方块用深一点的磨砂、顶栏输入栏用条状磨砂），镜片盖在上面；另有 COHAB_GLASS_KEEP_V1：回到前台、pageshow、focus 时清掉「已画」标记整页重画，共同生活/语音页里的块有变化时也重画。②点开的页面和缩小小条改成磨砂（30,30,36,.62 + blur 26px/22px），里面的分组、输入框仍是 7% 白；标记改成看着 #modal 出现（MutationObserver），私人版「查看上一轮拦截内容」用的是原始 openModal，以前包函数套不到。③旁白大小不一：callIsActionLine 只认 80 字以内的【】，长旁白被当成台词（大字、带【】、还可能被念）；共同生活语音里放宽到 800 字（COHAB_VOICE_LONG_NARRATION_V1），线上电话不变。④「让TA回」（和多人剧场的「对谁说」）挪进输入栏，浮在 ＋ 正上方（COHAB_REPLY_ABOVE_PLUS_V1）。⑤外观只剩磨砂玻璃（OFF_GLASS_ONLY_V1）：offTheme 一律 glass，外观里去掉主题选择；没换背景时共同生活和语音页是纯黑。线下约会用同一个外观，一起变。
⑥没换背景时（OFF_BLACK_BG_V1）用一张纯黑的小图当背景，而不是“没有背景”：液态玻璃要有背景图（.hasbg）才画，以前默认背景下玻璃整个不出现，材质明显不一样。⑦我的气泡默认和 ta 一样（OFF_ME_LIKE_TA_V1：#26262a、白字）；还是以前默认浅黄 #d2c9ba/#181614 的迁一次，自己挑过颜色的不动。
第四轮（2026-10-18 实机：「很多按钮只有灰色的色块」「液态玻璃其实没有颜色，是根据背景来换颜色的，你不需要去固定它的颜色」）：COHAB_GLASS_NO_COLOR_V1——共同生活页、点开的页面、删除确认框（#cfm，另一种弹窗，以前漏了）、缩小小条里的块一律不涂底色（background 透明），只用 backdrop-filter 把后面的背景磨砂、压暗（brightness .74，页面 .6，小条 .58）、提饱和，加一条高光环；开着的按钮不填色，改成描亮边（outline）。气泡仍用外观里的颜色。点开的页面不再用 :before 画环（页面会滚，环跟着内容走，屏幕中间会留一条白线），改用 border。核对方法：逐个打开共同生活页、＋、多选、设置、外观、测试控制、记忆、作息、删除聊天记录、语音记录（长到要滚动）、拦截内容、多人剧场、模型诊断、确认框、语音页、小条，读每个可见块的实际底色，涂了颜色的一个都不能有；门禁 cvNoPaint 守住其中设置、记忆页和确认框。小条没拖过时默认放在共同生活顶上几条的下面，不挡标题和时间。语音页 TA 的话改回像微信一样整句弹出（@keyframes cvrPop），不再逐字。笑声第三次没修好，按规矩先不再加规则：VOICE_SEND_DIAG_V1 在 ttsArr 里记下最近 12 句真正交给语音的文字（语音服务、模型、是否中转、细腻情绪开关、语气、她这一轮的话），共同生活语音记录最下面「语音诊断」能看，等她试一次截图再定。
踩坑（实机：文字会闪、上下跳两下）：旧 refresh 每次字幕或翻译一变就整段 innerHTML 重写，最后一句的进场动画跟着重播。现在按每句 id 增量更新（已经在的不动，只改 now/变淡），TA 的话等字幕对上这一句（声音开始）才用 offglyph 一个字一个字出来，等待时 visibility:hidden 占位不顶内容。门禁 cvNoReplay 数每句 animationstart 必须正好一次（旧实现最后一句播 3 次）。
笑声（COHAB_VOICE_ASK_V1）：语音条会把用户这一轮的要求（笑一下…）经 handPerf 交给 performance，通话以前没有；现在共同生活语音把用户这一句作为 ask 交给这一轮第一句会出声的话（prefetch 和 speakWait 都带）。仍然只在「细腻情绪」开着且语音是 Fish/ElevenLabs 时生效，其他语音模型听不到行内笑声。
验证：核心聊天门禁 cvNoReplay/cvTray/cvNoTapMenu/cvMic，以及 cvPrompt（含不出现“[视频通话]/[电话]”）/cvHistory/cvNoCamera（阅读页、结束、无头像无计时）/cvLiveLog/cvStored/cvMoved/cvNoWechatLog/cvMemory/cvNotice（结束后无提示）/cvRestore/cvPaused。未真机验证：真实语音合成和语音输入在共同生活里的体验。核对到：2026-10-18。

## 聊天搜索与网页功能继承核对

角色私聊与角色群的关键词搜索使用 wxSearchChats 按会话分组，wxSearchOpen 展开匹配项；wxSearchJump 设置一次性 _chatJump，扩大旧消息渲染窗口，restoreRenderScroll 消费定位并阻止置底覆盖。返回搜索页保留关键词与列表位置。gsearchRows/gsearchResultHTML 负责群内分类结果的点击定位；私人两个 HTML 入口必须包含 .wxs-page、明暗主题及 msgJumpHit 样式。

已审查并同步的共享行为：聊天翻译批量排队及限流退避；groupReplyPlan 的角色条数覆盖与 aiGroupReplyRun 每轮总预算；手动总结的 summaryPerspectiveIssue；登录角色微信 hisMsgKey/hisCollapseRepeats 防重复；他人群气泡透明边框；私人 CSS 加载失败自动重试定义。

审计不能只比较脚本文件名或打包完整性：旧 v1767 的文件齐全，但 app.js 里仍是旧功能。v1738、v1742 的行为回归现在必须同时跑网页和私人源码，已有旧实现19项失败证据。private-web-feature-parity 对上述关键函数比较实际代码；永久门禁双端守住函数标记。真实 HTML 搜索检查需覆盖超过默认窗口的旧消息、关键词与群命中、返回结果及浅色样式。

刻意保留的差异：私人原生时长/管控/共享屏幕和 HomeKit；角色收件窄入口、后台任务、真人好友分段减负、文件备份与安全恢复合并；私人诊断扩展独立实现。网页 web-hotfix、网页云端额度/停用入口和 webRecovery* 不照抄进私人包。delivery.js 的私人肯德基上下文补判比网页多，保留；phone-shortcuts.js 两端保留各自已有入口并共享查岗追加模块。公共策略脚本和原生桥不为消除差异而覆盖。核对到2026-10-16。

## 抖音：角色编辑主页与纯黑框（DY_USER_EDIT_V1 / DY_SOLID_MODAL_V1）

现在：角色（和别的网友）的抖音主页数字那一行右边有「编辑主页」，右上角「…」也直接进编辑页，不再弹菜单。编辑页 dyUserEditView 用和「我」的编辑主页同一套 dyed-* 样子：换封面、换头像（只有角色能换）、资料完成度、名字/简介/性别/生日/所在地/抖音号、可以自己写的获赞/关注/粉丝/等级牌（留空恢复自动），最下面是原来「…」菜单里的功能（发私信、关注/取消关注、让 TA 自己写简介、让 TA 发一条作品、恢复默认背景、恢复用微信头像）。资料存在 S.dy.users[人]（nick、birth、dyid、likes、follows、fans、level，和原来的 bio、ip、gender、cover 放一起）；抖音名字只改抖音上显示的，微信名字不变（dyPersonFind 读 nick）；dyPersonDyid 优先用自己填的。进别人主页（dyOpenUser）时关掉编辑页。

纯黑框：openModal 在抖音页面（DY_SOLID_PAGES：dy、dydm、dygroup、dypost、dyuser、dywork、dycard）给 #modal 加 dy-solid-modal，uiConfirm 同样给 #cfm 加；dySolidStyle 注入的样式让页面纯黑、里面的块实心灰 #2c2c2e、不磨砂；开着的/主要按钮用抖音粉 #fe2c55，删除类按钮红字。灰色块那条规则用 :where() 降低优先级，否则会盖住粉色（踩过：隐私设置「已开启」变成灰的）。抖音页面上浮在封面上的小框（添加好友、换背景、右上圆钮、创作 AI 作品、别人主页的返回/求更新/搜索/…、编辑页的返回/更换封面）也改成实心灰、图标和字改白。

踩坑：隐私设置每行的按钮是 .btn（默认 width:100%），把左边的字挤成一个字宽的竖排；现在按钮 width:auto。核对方法：脚本逐个打开抖音我的主页、全部功能、我的关注（弹窗和关注页）、消息页、发起、建群聊、私信谁、隐私设置、我的编辑页和改字段、角色主页、角色编辑页上下、改名字、性别、确认框，读每个可见块：半透明底色或磨砂的为 0（只剩自动消失的提示条），字被挤成竖排的为 0（这项检查用旧的隐私设置排版验证过能抓到）。还没查的抖音页面：评论区、群聊、搜索、发作品、作品详情等。核对到：2026-10-18。

微信聊天页名字下面的共同生活状态（COHAB_WX_STATE_BW_V1，样式在 cohab-theater.js）：夜间主题字、圆点、边线白，白色主题（.wxlight）黑，不再是偏黄的灰字和金色圆点。

## 各软件点开的框改成实心（APP_SOLID_MODAL_V1）

现在：微信、电话、音乐、放映室、购物、X、世界书、游戏大厅（含里面各个游戏）、浏览器、抖音里，从 #modal 打开的框和 uiConfirm 的 #cfm 确认框，不再是玻璃主题留下的透明框。appSolidMark 在 openModal / uiConfirm 里判断属于哪个软件（solidAppOf：先看 curAppKey，微信和世界书看导航栈第一页 stack[1]，共同生活 off、线下约会 offline 一律不算），加 dy-solid-modal；白还是黑：微信看 S.me.wxTheme，抖音一律黑，其他软件看弹窗后面那一页实际的底色（solidPageIsLight，取屏幕左边一点往上找第一个不透明底色，亮度>0.6 算浅色，加 dy-solid-light）。黑：纯黑底、实心灰 #2c2c2e；白：白底、浅灰 #f2f2f7、黑字。主要按钮：抖音粉、微信绿、其他蓝；删除类红字。样式都在 dySolidStyle 里，灰色块规则用 :where() 让更具体的颜色盖过它。

核对方法：脚本打开这些软件的页面、能直接打开的弹框（微信加号/群聊/聊天加号/API 路线，电话更多/新信息/回收箱/陌生设置/副卡，音乐菜单/添加/歌单/搜索/唱片颜色，放映室在线/搜索/陪伴/声音/回复数，购物邀请/购物车，X 发推，世界书分类，游戏大厅、浏览器搜索记录）和每个软件的确认框，共 40 多个全部变成实心、没有透明和竖排；微信白色主题也查了；从共同生活点开的框不受影响。门禁 solidApps（上一版在这项失败）。没覆盖到的：页面本身上的框（第二步，一个软件一个软件做）、软件自己画的弹出层（不是 #modal 的，比如朋友圈编辑页、通话里的菜单、音乐播放页面板）、要特定情况才出现的框。补充（v1814/v1817）：设置、查他手机也算（导航栈第一页 settings / spy）；电子宠物不用黑框，用宠物页自己的配色（dy-solid-pet：奶白 #fffaf5 底、浅米色 #f4e9e1 框、咖啡色 #4a3a36 字、粉色 #e98ca8 主要按钮）。踩坑：白色主题的灰框规则漏了 .it 和 .bill，不在 .section 里的列表行（真人好友右上角那个小框）和订单行（购物「我的订单」）还是黑块、深灰字看不清；行里的按钮再深一档。表情包网格空着时那句提示占满一整行。这一轮打开核对了 49 个框（12 个软件，含微信白色主题和各软件的确认框）。刻意保留：微信 API 路线里正在用的那条、音乐「正在播放」那行和小图标的淡色底，是选中提示，底下是实心黑框，看起来不透。核对到：2026-10-18。

## 单次约会：结束后还能看上次记录（OFF_LAST_SESSION_V1）

现在：offEnd 结束时把这一次完整的现场另存为 o.lastSession（场景、时间、结束时间、全部消息的副本），o.msgs 照旧清空，所以记忆总结、「上次没结束」归档都和以前一样。上次约会是一整页（offlast，renderOffLast，和约会现场同一套 offstage 样子、只读，底部只有「再次开启」走 offlineInvite）：首页点这个角色（offlineEnter：没在约会、也没有能继续的，就进这一页）或点「查看上次约会」都进来。她要的是能直接点开的大屏，不是小框。offBeginSession 开始新的一次时才 delete o.lastSession，所以只有点了再次开启、真正开始下一次约会，上次的记录才被换掉。lastSession 不进任何提示词，只给她看。验证：浏览器里结束一次约会后 msgs 为 0、lastSession 4 条、首页出现「查看上次约会」、原文都在；再次开启后 lastSession 没了，也没有被当成「上次没结束」再归档一遍（网页和私人版都跑过）。另：朋友资料里的照片每张右上角有 ✕，确认后删掉这一张（CONTACT_PHOTO_DEL_V1）。核对到：2026-10-18。


## 记仇满八条与小黑屋进入顺序

未解决条数达到8（含8）时，当前情侣角色已获小黑屋授权且尚未进入，buildSystem调用roleGrudgeJailPrompt，要求当轮主动提出进小黑屋逐项处理；自然/原始输出共用规则。已消气的不计入，不由条数直接调用enterJail。角色台词、情绪和指令原因根据人设与真实旧账自己生成，没有固定台词。

GRUDGE_JAIL_ANNOUNCE_V1：roleJailTakeTags将关小黑屋/关禁闭/禁闭指令从提前执行阶段暂存；微信全部气泡送达并persistWechatMessagesNow成功后才执行。通话等本轮台词展示/播放结束后处理，直接主动推送等新消息保存后处理。roleJailAnnounced只认可可见的明确进入表达，排除内心/推理/引用、否定、条件威胁和未来意图；识别表达而非要求逐字匹配台词。未通过则不进入，不合成台词、不因满八条直接兜底关人；下一次真实回复仍带待处理规则。

执行仍需角色输出动作指令，并在延迟执行前复查账号、角色、授权、删除/拉黑和当前禁闭状态。保留原小黑屋测试入口、五分钟放出冷却与原谅逻辑。禁止恢复旧600毫秒抢先执行或自然模式跳过门槛；只改提示词不解决送达时序。

验证：tests/app-control-role-decides.test.mjs对两端执行真实管控函数，旧实现4项失败；scripts/check_chat_authorized_phone.cjs的NORTH_GRUDGE_JAIL=1使用真实buildSystem和回复流程检验先显示后进入；上游模型HTTP为受控，不证明真实模型每次遵从及真机听感。永久门禁收录本标记。核对到：2026-10-18。


## 后台角色通知的苹果环境纠错

2026-11-26 私人通知完整显示候选（PRIVATE_NOTIFICATION_FULL_TEXT_V1）：只在qvu私人项目按原换行发每条消息；取消通知侧10段/160字符截断，长内容按整个JSON UTF8<=4096字节无损拆帧，每帧回复绑定和thread-id保持，整组大小校验后才发。公开预览规则/模型/原存档/预算不改。旧sendAPNs3项回归实际失败，修后1397专项通过。后台固定回复绑定阶段和sent.replyAvailable帮助定位真实无回复按钮，不记录正文或凭据；无按钮仍未验收。本人已确认600自动快捷指令分享成功，不再重配该流程。

APNS_ENV_FALLBACK_V1：phone-role-push的apnsFetch先使用设备登记环境。只有HTTP400且苹果JSON原因为BadDeviceToken时，才向另一个固定官方APNs环境验证同一payload一次；仅alternate.ok替换为成功响应。已接受、网络结果不明、鉴权/限流/其他400或服务端错误不跨环境重发，两边拒绝不循环、不伪造成功。通知先保存outbox再发APNs，前台持久化后ACK仍独立；不重放已确认旧消息、不更新token或全局APNS配置。

部署须只补线上该函数片段，线上可能落后本地其他功能，不得整份部署夹带。开发签名设备用Release构建仍可能持有sandbox token，不能把Release等同生产签名；本方案不依赖旧App再次打包即可纠正明确环境拒绝，token在两个环境均无效仍会保留失败。

验证：tests/apns-key-normalization.test.mjs对真实apnsFetch模拟两个官方端点，旧实现3项失败；覆盖双向恢复、相同payload、成功不重发、其他HTTP不换环境、网络未知不换环境、两边拒绝最多一次。核对到2026-10-18。


## 设置黑底与蓝色操作

SETTINGS_BLACK_BLUE_V1：render仅在settings/shortcutSettings路由为body添加data-settings-appearance、当前page添加settings-appearance；离开后清除。glass-theme.css在该范围把首页/七个分类页/查岗页的底片、滚动区、导航设为#000且background-image:none，分组保留中性深灰；原粉色.btn.p和.sw.on改#0a84ff，表单accent-color同步，设置内弹层底色黑、主按钮蓝。分组图标各自色彩、危险操作红色、其他软件和用户壁纸不变，两包独立追加同一限定规则，不覆盖私人既有CSS差异。

原玻璃settings-glass渐变优先级覆盖黑底；#settingsscroll原透明important含ID，覆盖时需带同一ID的限定选择器。不要用全局.btn.p或全局背景替换波及其他App，也不修改主题/路由保存逻辑。scripts/check_chat_authorized_phone.cjs的NORTH_SETTINGS_BLUE=1实际打开两端首页、七类及私人查岗，检查黑底/蓝按钮/弹层/离开后清除标记并保存截图；其余核心聊天检查继续用正常模式运行。核对到2026-10-18。

## 游戏大厅参考图重排（GAMEHUB_REFERENCE_V1）

2026-10-18 本地候选，网页与私人同时实现。用户要求参照新图重排，不改变游戏规则、邀请同意流程或存档格式。顶部去掉重复中文标题；横幅显示“游戏大厅”，保留PLAY TOGETHER与GAME STUDIO；真实继续存档、四分类、01/04通栏、其他两列、我的画作。原有13项全保留，参考图没有的“你说我猜”排13。筛选只改变展示，随机从当前分类选一个原入口；多人仍走原多人房流程。像素续玩进度来自filled/total，不造假存档、角色或进度；预览截图中的克劳德先生与0/505为隔离测试数据。

用户连续修正细节：第一版横幅只用文字描述生成，出现原图没有的城堡、复杂装饰、背对猫，用户明确说不像，已替换。最终横幅直接以用户原截图为参考生成，恢复短圆朝前猫棋子、简洁棋盘、骰子、旗子、月亮与星/心方块。画笔、透视门、立体骰子等12图标用同一参考生成透明4×3图集，不再用普通线稿冒充。多人按钮统一实心粉色渐变，取消绿色。用户要求心动审判爱心中心为心跳电波，整张横向入口卡片重新生图（HEART_CARD_ECG_V1），左爱心内ECG、右像素心与椭圆虚线轨道；文字、04/热门、点击仍是真实HTML。用户再要求骰子去包边并放大，单独生成透明dice.png，在随机一局与真心话大冒险两处使用（DICE_NO_FRAME_V1），不再套图标方框。

样式限定.page .gamehub-reference，不影响设置黑蓝、其他软件、游戏内页和原生伴生。原私人CSS/app.js周围差异保留，新增区域两包一致。素材四张，根目录assets/game-hub与PhoneWeb.bundle/assets/game-hub逐字节相同：hero-board.png（2053×766 RGB）、game-icons.png（1448×1086 RGBA）、heart-card.png（2200×715 RGB，cover只裁掉上下空白，不拉扁爱心）、dice.png（透明独立骰子）。原图经内置image_gen生成，运行素材均在仓库路径，不依赖.codex/generated_images。私人assets默认忽略，.gitignore仅放行game-hub及这四文件；未来发布须核对已提交树，不能以本机有图代替包内有图。旧唯一包不覆盖，未用未提交内容打包。

复用scripts/check_chat_authorized_phone.cjs的NORTH_GAMEHUB_REFERENCE=1，两端实际页面检查：13项、四分类、随机一局、主副模型切换、设置、邀请、多人数房、真实续玩与画作入口，四图成功加载，骰子无边/无阴影且放大，多人计算颜色为粉色，430/375宽无横溢出和标题越界，pageErrors=0。固定截图gamehub-{private,web}-full.png、gamehub-{private,web}-375.png与gamehub-private-heart.png；多余900高度首屏截图已删。已有全量4348/4348与定向893/893通过，后续纯视觉细调再跑上述实际浏览器，未声称iPhone已安装。

生图均使用内置image_gen，最终提示词以用户原截图为reference，具体如下（首轮被拒绝的无参考生成不再用于页面）：

1. 横幅：The attached full mobile UI screenshot is the authoritative REFERENCE. Produce ONLY the background artwork of its top banner, faithfully matching that specific artwork and geometry; do NOT redesign it. Output a clean wide 2.68:1 landscape production image. Remove all UI, all text, the pink random button and the rounded border, leaving their background intact and the LEFT HALF quiet and nearly black/plum for real HTML to overlay. In the RIGHT HALF reproduce the exact miniature scene seen in the reference banner: a SIMPLE flat black squared board with straight thin grid grooves, a thin white/pale pink dashed path around it. Two SHORT ROUND CHUBBY CAT PAWNS without tails/collars, both facing the viewer, pale ivory cat on the left and charcoal black cat on the right, standing on low pink metallic circular bases. A small blush pink pennant flag just behind and to the left of ivory cat. One upright matte dark dice with pale pink pips in back, upper middle-right. A small pale pink crescent moon lying vertically at upper far right. Simple thick black square game tiles bearing a pink star bottom-left of the board and pink hearts top-middle and bottom-right. Subdued charcoal/plum tones and delicate rose highlights. NO castles, fantasy skyline, ornate carvings, elaborate pedestals, landscape scenery, treasure, planets, necklaces or rear-facing cats.

2. 图标：Authoritative reference: the attached game lobby UI screenshot. Generate a production ICON SPRITE SHEET, not a UI mockup. Reconstruct its 12 small game icons faithfully, in a perfectly regular 4 COLUMN by 3 ROW grid. Overall aspect 4:3, each cell equal square. One centered dark charcoal beveled rounded-square tile per cell with generous equal transparent padding. Muted blush-pink/ivory narrow raised metallic line symbols and subtle pink glow, no text/numbers/letters. Row 1: lit candle in oval holder with tiny stars; bifurcating upward arrows; pink paintbrush with loose paint flourish, not pencil; pink outlined heart. Row 2: steaming shallow soup bowl; 3×3 grid with top-center pink cell; slightly open perspective door emitting lilac threshold light; isometric dark die with pips on three faces. Row 3: circled question mark; open book; spy in rounded hat; slanted lightning bolt. Exact uniform spacing suitable for CSS background-position, transparent between tiles. Note: atlas heart and die cells superseded in final page by the separate ECG card and frameless die.

3. 心动卡片：Generate ONLY a new wide horizontal BACKGROUND ART asset for the featured 心动审判 entry card from the attached authoritative screenshot, not a whole screen. Dark charcoal/plum black, subtle soft pink haze. Leftmost17%: softly beveled dark square with a fine blush-pink outline HEART and clearly recognizable ECG HEARTBEAT WAVE horizontally THROUGH ITS CENTER, sharp up-down-up pulse and flat connecting segments kept INSIDE the outer heart; NO nested smaller heart. Center19–62%: empty near-black/plum for live title and labels. Right66–92%: small pink pixel mosaic heart with a fine dotted elliptical orbital ring tilted up right, tiny hearts and understated four-point sparkles. No text, badges, arrows or outer frame; HTML/CSS provides these. No red or massive bloom.

4. 骰子：Production transparent app icon: ONE isolated three-dimensional black game die, styled exactly like the dark dice in the pink random-game button of the attached reference screenshot. Compact matte charcoal cube with softly rounded edges, three faces visible in elevated3/4 isometric perspective; pale blush-pink inset circular pips and subtle rose rim highlights. Large centered die occupying approximately88% of square canvas, tiny soft contact shadow. Completely transparent background. NO enclosing rounded square tile, badge, frame, overall outline, circular base, pedestal, outer border, text or sparkles. Only cube and natural edges/pips, elegant subdued charcoal and muted pink, legible at32–48px.

本地交互查看：previewRoute新增仅NORTH_PREVIEW生效的northPreview=gamehub直达入口；不改变普通启动或真实数据。2026-10-18已在可见内置浏览器打开http://127.0.0.1:18921/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html?northPreview=gamehub，示例资料、无真实存档时不造续玩卡。8765地址被旧Service Worker返回旧失败页，改为独立18921后刷新确认新大厅可见；已停止本轮8765服务器，只保留供用户浏览的18921服务。

## 游戏弹框跟随大厅风格（GAMEHUB_MODAL_V1）

2026-10-18 用户要求游戏大厅里面所有小弹框跟随新大厅。#modal/#cfm增加gamehub-modal，限当前gameshub/gs/drawguess/heartquiz/beadstudio/uc/wg/mgroom/tale/dread；离开后下一次打开清除。gameHubModal用于明确属于游戏的设置/选人/多人/画画/画作/游戏配置，即使从微信邀请打开也保留游戏风格；bead-studio同样调用该两包均定义的入口。可见游戏弹框上的二次确认继承样式，普通微信框和设置蓝按钮保持；不按旧导航栈第二项直接给所有后续页面套粉色，避免跳设置后样式泄漏。

实心黑紫底与粉细边、22px圆角、标题浅粉、输入深紫、主按钮粉渐变、取消深紫、删除淡红、选中开关粉、禁用与键盘焦点明确。覆盖动态dySolidStyle的通用黑/蓝important规则时限定html body与gamehub-modal，保留不透明、不磨砂，不改全局主题。色板本身的实际颜色不替换，游戏逻辑和数据格式未改。多人label.avline原被表单label规则压成block，头像名字开关竖排，补游戏限定display:flex/行高/头像与开关不收缩，逐张截图核对。sw有transition，测试等待计算色到最终值，不把动画中间色当故障。

复用NORTH_GAMEHUB_MODALS=1，旧实现先在settings marker失败；最终双端各16项实际弹框/确认/嵌套微信来源/375宽检查通过，页错0。包括12类入口、普通确认、来自微信游戏设置、该框二次确认及窄屏；核对粉色主按钮与开关、实心材质、横向行和不溢出，普通微信与设置蓝隔离通过。相关游戏/助手漂移/永久门禁909/909通过。截图gamehub-modal-settings/drawing/multiplayer-soup/confirm.png已复用固定目录，预览18921已刷新并打开新设置框。未提交推送打包，其他26项dirty不动。


## 世界书猫猫档案库（WORLDBOOK_ARCHIVE_V1）

2026-10-18 按用户黑底粉色参考重排世界书，网页和私人包同步。世界书/LORE ARCHIVE、猫猫档案库、真实数量、说明、猫鼻搜索、猫爪分类、常用/其他档案、猫耳图标、尾巴开关、新建与睡猫底线。数字按真实数据计算，系统共享设置不算世界书；不硬写参考图9本6启用。所有已有内容仍来自S.worldbook，分类不改变提示词生效规则。

常用档案是pinned展示标记，与always常驻生效分离；编辑保留原enabled/pinned，复制生成新id且默认停用，避免重复注入。开关、编辑、角色范围/关键词、新建、TXT/MD/JSON追加导入、JSON下载、复制、置顶和删除确认均接真实操作；分类改名/删除保留原内容。共享总开关暂停六应用并保存之前范围，再开启恢复；单应用仍独立设置。worldbookModal与appSolidMark将编辑、分类、范围、说明、更多及二次确认统一实心黑灰/粉边/粉主按钮，离开后清除，不覆盖游戏及设置蓝主题。

首次浏览器操作抓到onclick使用普通esc(JSON.stringify(id))而双引号未转义，导致点击无效；增加worldbookAttr/ActionId，列表/菜单/编辑保存删除/分类操作及属性值使用属性转义，并用带引号id/名称真实操作验证。普通esc只处理文本，不应用于HTML属性。预览load/save有保护，不能用load()在northPreview里判断持久化；QA调用实际saveNowAsync后去掉预览参数真正重开，从启动后的S检查保存内容和置顶。

复用scripts/check_chat_authorized_phone.cjs的NORTH_WORLDBOOK_ARCHIVE=1：双端真实搜索/分类/共享暂停恢复/单档开关/常用/新建编辑/复制默认停用/删除取消确认/分类新增改名删除/真实FileReader导入/真实JSON下载/特殊字符/375无横溢出/重开保存，页错0。固定证据worldbook-preview.log、worldbook-{web,private}-{full,375}.png、worldbook-menu/scope/editor.png。northPreview=worldbook只提供隔离可操作入口，不会读取手机真实存档，不自动造世界书。

必要生图运行素材在两端assets/worldbook-archive：archive-icons.png（1774×887 RGBA，4列2行）、footer-cat.png（2172×724 RGBA），字节一致，真透明；private .gitignore仅放行这两图。通过内置imagegen并使用用户参考生成，未用Python绘图。提示词核心：严格遵循参考的透明银白细线手绘猫档案，4×2等距网格，第一格打开的书与猫，随后猫耳黑色档案袋分别含聊天气泡/电话/面具/爱心/锁/游戏手柄/猫；无文字、无额外装饰；页脚单独超宽透明图，细象牙线、最右侧蜷睡猫与Z、贯穿底部平缓波浪线。CSS按图集格子定位，不把整张参考截图当功能页。

本轮为本地候选，未获世界书发布授权，不提交推送打包；原生伴生/签名/iOS480/桥42与既有世界书注入、导入兼容保持。Mac/iPhone观感与真机下载另需实际验收。

2026-10-18 世界书细节V2：用户反馈开关尾巴、右上角加号形状和统计重叠。两端仅CSS调整：移除尾巴伪元素，29px粉圆按钮采用两条14px细线居中组成加号；档案库改图标/可收缩文案/独立统计三列网格，副标题允许换行并限制在文案列，统计两列不挤压。双端世界书完整实际操作门禁再次通过，375/430截图更新，内置390宽实测尾巴none、加号29px/14px及文案不越界，已刷新用户可见页面。未提交推送打包。

2026-10-18 用户明确不要无用按钮：删除共享设置行中仅装饰的“常驻/系统”标签，不把它们改成另一组假按钮。保留总开关、整行/更多打开六项真实范围设置。普通档案的常驻/关键词与分类仍可点击进入实际编辑。双端世界书完整浏览器门禁再次通过，页错0，截图和可见预览已刷新；未发布。

2026-10-18 世界书发布授权：用户明确“推送”。本轮网页v1822、私人源码v1825，发布世界书猫猫档案库和实际操作/统一弹框，包含去尾巴、参考粉圆细线加号、统计独立布局及删除共享设置假标签的最终修正。仅版本上下文更新APP_VER/入口/SW/缓存标记及现有版本断言，已自动逆变换核对测试改动全为版本身份，没有删功能断言。原生iOS1.0.480/build480/桥42/签名不变；不生成新ZIP，不声称Mac/iPhone已更新。源码素材两端一致，其他工作区26项dirty不带入。最终测试与推送/线上状态以精简交接和固定日志为准；此前未发布描述仅为历史。


## 角色扮演猫咪剧情工作室（ROLEPLAY_STUDIO_V1）

2026-10-18 用户要求参考黑粉猫咪剧场重排，明确按钮有实际用途，全部小窗口同风格。两端renderRPHub改为角色扮演/CAT STORY STUDIO、双猫说明、最近开启的真实进行中剧情、猫耳头像、幕布卡片、搜索、全部/进行中/未开局及真实角色列表。计数来自未删除联系人与rpData.active，不复制示例数字、不捏造幕数；卡片使用真实消息条数和本局时间。多个进行中按startedAt最近一局置顶，其余保留列表。搜索匹配名字/备注/剧情标题，过滤不改存档。

继续/配置均复用rpOpen/rpSaveSetup原路由；角色行、粉按钮和箭头真正进入剧情，存档打开现有memory，更多提供配置/查看存档/进行中结束并存档，刷新重新读取内存状态、不调用模型。独立剧情的人设/成员/日期/开局卡与实际rpAI模型路由、busy/权限/存档边界保留，不更改微信原人设。rpArchiveDelete在删除前确认，捕获记录引用避免异步时索引误删。提示词、多人参演和原有红包redpOpen命名隔离未改。

剧情配置页、rpstage色彩与所有相关框统一黑灰粉色。rpStudioModal和appSolidMark覆盖帮助/更多/存档/动作/消息编辑/结束确认与嵌套删除确认，限rphub/rpset/rp及明确剧情框；从微信打开同样风格，下一次打开其他软件清标记，设置蓝色保持。头像helper实际产物class为avatar，初稿误写av造成图不撑满，已按真实DOM修正；刷新按钮补最小尺寸/box-sizing摆脱通用nav.r约束。原匿名普通esc不作属性转义，新入口使用rpStudioAttr/Id。

内置imagegen生成一张assets/roleplay-studio/theatre-card.png，两端文件逐字节相同，private .gitignore精确放行。无文字/头像/按钮的黑色宽幕布背景，左55%留白，右侧细粉灰幕帘/猫耳拱门和少量吊星；实际内容由HTML叠加。提示词要求2.4:1、近黑#101010、极细粉灰线、没有UI文字/人物/边框/水印/明亮辉光，右半装饰，左侧净空。生图源exec-7620b08b-88ed-448a-acaf-9eb9678e2a2f.png留在当前generated_images会话目录。页面不依赖生成目录。临时代码幕布已从渲染移除。

复用check_chat_authorized_phone.cjs的NORTH_ROLEPLAY_STUDIO=1：双端六角色隔离示例、真实搜索/筛选/继续/帮助/更多/存档删除取消与确认/消息编辑/动作框/结束取消与成功归档/配置直接开局/原微信人设不变/重开保存/375无横溢出及设置蓝隔离通过，pageErrors=0。仅开场模型和结束摘要的HTTP返回受控，实际rpAI正常/失败/账户切换仍由roleplay-open-v1384测试验证，不声称实模或iPhone已验。原角色回复专项及helper漂移8项通过。永久继承门禁已登记标记。固定roleplay-preview.log、roleplay-{web,private}-{full,375}.png和roleplay-help/more/archive/setup.png。northPreview=roleplay明确为六角色隔离预览，带“预览”标题，不读取覆盖用户真实联系人/存档，不把示例计数当手机状态。

本轮本地候选：基于da59146e（网页v1822、私人v1825），未改版本、未提交推送打包。世界书和游戏大厅已发布内容保留；原生/签名/桥/后台不动。后续打包需将这张必要新图纳入准确提交树及既有打包载荷白名单，不直接复跑历史包脚本。

角色扮演最终验收：全量4350/4350、0失败（含新增双端永久标记），双端完整实际UI门禁和真实角色回复/失败/账户边界专项通过，页错0。必要幕布图1942×809、1421380字节，两端一致。可见18921 northPreview=roleplay已打开六位隔离示例并带“预览”剧情标题；非用户手机当前状态。本轮未生成新的脚本/工作树/源码副本，固定日志截图保留作必要证据；原生、其他工作区和旧唯一包未动。

2026-10-18 用户否定首版全部线条和生成图：ROLEPLAY_PINK_LINE_V2。双猫改互不重叠的独立轮廓与圆角端点；头像耳朵不再用旋转/倾斜CSS边框拼接，改完整SVG猫耳外框；猫形搜索图标、卡片/搜索/存档边界及分隔线统一粉色#eca8cc。首版写实灰褐PNG被否定；imagegen以原asset和用户参考图重生简洁粉色线稿PNG，但在手机尺寸实查仍有细线断点，最终改为800×340独立theatre-card.svg连续Bezier曲线/固定线宽，删除台阶/流苏/杂褶，仅两侧幕帘、猫耳拱门和3星。SVG按100%100%适配，避免cover裁切后干扰文字。两版PNG不再是运行素材，已确认与generated_images源一致后仅移除本轮repo副本，源图保留；private .gitignore改精确放行SVG。原PNG说明仅历史，不得恢复。
最终双端实际UI全链路/375截图/新矢量图加载/计算粉色rgb236,168,204/无旧CSS耳伪元素检查通过，角色回复与helper专项8/8通过。没有重跑全量，上一轮4350是功能基线，本次为外观与矢量素材修正。已刷新可见预览、复用固定截图和日志，未提交推送打包。

2026-10-18 角色扮演最终选图以本条为准：用户明确“就使用这个图片”，已将附件codex-clipboard-5547da7d-ed67-4b0b-b98a-dc80392b0afd.png原字节复制为两端theatre-card.png，不再使用SVG幕布替代；CSS用user-choice-4刷新缓存，private精确放行PNG。此前SVG选择仅过程历史，拒绝版SVG两端已确认一致后移除。放大镜猫耳按x=14镜像，耳尖同y=2，端点同y=9。右上刷新图标偏右的实因是通用nav.r的justify-content:flex-end，角色扮演局部显式justify-content:center/align-content:center修正；实际390宽测图标中心与圆按钮中心X/Y偏差均0，双端430实际UI新增圆心误差<0.15px断言通过。搜索/筛选/配置/存档/确认/重开保存/375不溢出继续通过，页错0。浏览器与固定截图已刷新，仍未提交推送打包。

2026-10-18 角色扮演发布授权：用户明确“推送”。网页v1824、私人源码v1827，发布ROLEPLAY_STUDIO_V1与最终用户选定PNG（附件原字节SHA256 e69a60671450f61da9a1154ce40a0eb900661ab3044a4dc956079f5b79de8996）、粉色双猫/猫耳边框、镜像放大镜耳、刷新圆心对齐、全部实际入口和同风格窗口。不要恢复被否定灰褐PNG或临时代码幕布SVG。两个运行PNG完全相同并精确放行private Git；版本更新只动发布上下文，逆变换已核对其余测试变更均为版本身份，永久门禁新增双端标记不移除旧项。原生iOS480/桥42/签名未改；本次不新建ZIP、不声称Mac/iPhone安装。最终全量/核心聊天和线上核验以固定日志与精简交接为准，旧未发布描述均为历史。


## 2026-10-18 银行钱包与亲属卡页面（本地候选）
基线9ea110e5，网页v1824/私人v1827未升版。本轮修改两端app.js、role-family-card.js/css、wechat-me.js；银行钱包改黑绿余额卡、显隐/转入/转给自己/账单、实际近期流水，原黄色情侣云银行卡commerce-ui.js未改。转入复用聊天转账tfSend，不绕过确认直接改余额；转给自己复用原角色微信流程。我的服务银行卡用共用黑金芯片/波纹卡面，最后按用户要求整页与导航纯黑。亲属卡列表、玩家赠角色聊天卡及角色赠玩家月额度邀请用玫瑰卡面，充值/管理/申请弹框同风格。
预付自购卡S.roleFamily整数分账本与角色给玩家的c.family月额度完全独立；未改变事务锁、持久化失败回滚、角色/账户/收款人检查。撤回卡仅列表隐藏，不删除退款/历史/消息。新增撤回回归先在旧实现复现列表仍显示，再修复过滤。未使用参考图的虚构余额、卡号或有效期，显示真实模拟存档金额与标识。
验证复用scripts/check_role_family_card.cjs和eight-chat固定证据，双端实际HTML检查赠送/模型指令收下与自购/重复扣款阻止/跨角色与透支阻止/拒绝退款一次/充值/保存重开；角色赠玩家邀请实际接受和拒绝、个人银行卡充值与转零钱、转入原路径均通过。320/390/430与黑白主题卡片不溢出，页错0。过程中修复卡片footer被aspect-ratio裁切及银行卡标题受通用导航挤压；原购物UI测试旧rf-order选择器改为实际spyShopOrders弹框orderrow，没有修改购物业务。定向检查发现月额度显示接线误放food回退分支，已移至familycard分支并实际接受/拒绝验证。纯黑底首轮受全局重要样式覆盖，增加页面局部精确选择器，浏览器计算色rgb(0,0,0)验证。
隔离预览northPreview=bankwallet/familycards/mybankcards仅示例数据，不读取用户手机实账。未提交/推送/打包，不改原生/签名/后台；其他聊天26项dirty保留。整体回归结果见下方追加。

银行候选测试维护补充：首轮全量4352通过/1失败，失败为four-fixes-v1534旧测试只抽取familyRoleBank，未包含新共用卡面函数且有效卡fixture缺id；补入真实芯片/波纹/卡面函数和稳定fixture id，原旧实现复现及撤回/拒绝/有效卡/历史支出断言全部保留，专项3/3通过。私人新预览在虚拟native-unavailable桥下重新载入触发旧原生图片恢复失败页，撤销该不适用的预览测试方式；无原生桥的实际预览页面wxbank与卡面正常，生产原生恢复逻辑未改。双端原HTML操作门禁及实际保存重开仍在原测试步骤完成并通过。核心聊天发布门禁双端通过：真实提示词/回复投递、授权撤权、自动查看与重开持久化，页错0。

银行钱包/亲属卡候选最终验收：全量4353/4353通过、0失败；双端实际亲属卡/银行操作与320/390/430布局门禁通过、页面错误0；双端核心聊天发布门禁通过。我的银行卡导航和画布纯黑，截图family-private-my-banks.png已更新。情侣云银行卡commerce-ui.js两端逐字节仍等于HEAD；没有修改原生、签名、后台、唯一旧包或其他聊天26项dirty。仍是本地未提交/未推送/未打包，不称已安装iPhone。

2026-10-18 用户纠正亲属卡设计，以此为准：用户要求所有入口使用黑金银行卡，否定粉色旧卡和尺寸不一致。FAMILY_GOLD_UNIFIED_V2删除先前玫瑰色覆盖规则，亲属卡我赠出/我收到、玩家送角色聊天卡、角色送玩家月额度邀请均调用familyBankCardHTML同一真实模板，统一芯片/波纹/细金边/黑底/金字/1.8:1比例。聊天两方向固定相同260px上限，在可用空间内等比缩放；列表按页面宽度等比显示。寄语单行截断保留title全文，金额/状态/管理/接受拒绝仍保留，拒绝卡不改变尺寸，撤回隐藏不删账。亲属卡页面及导航纯黑，标签/新增/弹框改黑金；原黄色情侣云银行卡未动。固定浏览器门禁增加聊天三卡实际同宽与1.8比例、金字计算色，列表320/390/430黑白主题相同比例与无溢出断言。旧玫瑰候选和旧截图仅过程记录，不应恢复。未提交推送打包，原生/签名/后台/其他聊天保持。

黑金尺寸复核：新增320/390/430、黑白微信主题下，双方聊天三张卡实际同宽、1.8:1比例、金字计算色与footer边界断言；初次320发现最小字体使footer越过固定卡高，已降低窄卡字号下限并缩小卡号行边距，保留统一比例和全部状态操作，未放宽尺寸断言。

FAMILY_GOLD_UNIFIED_V2最终验证：全量4353/4353通过、0失败；双端实际赠卡/收拒/消费/充值/退款/持久化与320/390/430黑白主题列表及聊天同宽/比例/无裁切门禁通过，页错0。最终截图已更新为黑金。未提交推送打包，上一轮粉色成品结论已被本次纠正替代。

2026-10-18 银行钱包微信图标细节纠正：用户否定空心线条双气泡。登录微信转给自己入口改独立SVG绿色/白色实心双气泡、四个眼睛、深色细分界，36px居中显示；只替换该入口图标与对齐，两端一致，转账行为和黄色云卡不变，未提交推送。

2026-10-18 微信运动图标与剧情配置头像越界修复（本地候选）：用户确认角色银行绿色/白色双气泡SVG，要求微信运动沿用；两端wxStepsAppIcon直接复用同一spyBankIcon(wechat)图形，去旧绿底和两白气泡，运动入口/聊天行/详情共享；未改变步数采集、传感器授权或启停规则。实际两端wxsteps页面计算绿/白填充色及四眼检查通过。
RP_MEMBER_LAYOUT_V2：用户截图参演角色头像越出右侧。旧页面.field input的width100%同样作用于复选框，宽复选框挤走头像/名字；新增实际UI检查在未修实现失败。配置参演行独立grid列20px/36px/minmax(0,1fr)，checkbox固定18px，头像静态36px、长名字可折行，主角色横排。配置.two改两列minmax(0,1fr)，日期/时间允许缩小，避免原生输入最小内容宽撑破页面。仅配置页局部样式，不改其他复选框/通用field或剧情业务。320/375/430真实头像边界/checkbox宽度/页面无横溢出断言通过，勾选角色直接开局保存并重开仍在成员中；角色原微信人设不变，原搜索/筛选/继续/存档删除确认/设置蓝色隔离继续通过，双端页错0。角色回复/微信运动/双端helper定向9/9通过；永久门禁新增双端CSS标记。固定roleplay-setup.png与roleplay-preview.log已更新，整体回归以随后追加为准。未提交推送打包，原生/签名/后台/旧包/其他聊天不动。

微信运动图标/剧情配置最终验收：全量4355/4355通过、0失败；两端剧情工作室完整UI、320/375/430成员头像边界与无横溢出、勾选参演角色开局保存并重开持久化通过；微信运动实际绿白填充与四眼检查通过，页错0。roleplay-setup.png展示参演列表和日期时间下半页，定向9/9。未提交推送打包；本轮无iPhone新安装验收。

2026-10-18 银行亲属卡与配置修复发布授权：用户明确“推送吧”。网页v1825/私人源码v1828；包含SPY_BANK_STUDIO_V1、FAMILY_GOLD_UNIFIED_V2、纯黑我的银行卡、撤回卡列表隐藏保留账本、两种独立亲属卡的双方聊天共用黑金卡面与同宽等比、用户确认微信标志同步运动入口、RP_MEMBER_LAYOUT_V2与日期时间防溢出。发布缓存v1825-bank-family-1，所有本轮入口资源查询和对应版本断言同步；45个其他测试文件经正向替换验证只有版本身份变动，未改旧业务断言或扩大helper KNOWN。原生iOS480/桥42/签名、情侣云银行卡commerce-ui、后台、其他聊天26项dirty不变；只提交推送仓库及网页，不新打ZIP，不声称Mac或iPhone已更新。最终版本全量/核心聊天、提交与线上文件结果随后追加。

银行亲属卡v1825/v1828发布最终验收：版本更新后全量4355/4355通过、0失败，双端核心聊天实际回复/授权撤权/自动查看/重开持久化通过，双端亲属卡赠送/收拒/消费/充值/退款/独立资金/防重与320/390/430黑白主题同宽比例门禁通过，页错0。此前剧情工作室完整操作与头像布局/微信运动图标检查继续通过。只暂存当前工作区授权源码、缓存版本、定向QA和对应版本断言/维护文档；其他工作区26项dirty保留；无新增ZIP/原生/签名/后台。

2026-10-18 用户纠正微信运动仅换内部图标，不应去绿色底板：两端glass-theme.css移除wx-steps-icon的background:transparent/box-shadow:none覆盖，恢复原#07c160绿色圆角底板和原内高光，保留已确认绿白SVG，尺寸不变。双端实际wxsteps页面计算背景rgb(7,193,96)、内高光非none及SVG绿白填充/四眼核对通过。本次仅本地修正，未提交、未推送、未升版；此前v1825线上仍是未恢复底板版本。


## 2026-10-18 角色扮演、游戏大厅、世界书原图提前准备（本地候选）
用户要求消除进入页面后再等图片加载。核实7张图均已在两端本地assets中：幕布、游戏主图/图集/心动卡/骰子、世界书图集/睡猫，共约9MB；此前CSS仅在页面使用时请求，没有专用持久缓存。保留所有原图、原始透明度与选图SHA，不生成新素材/衍生副本，不以整屏加载遮罩或人工延迟伪装变快。
PAGE_ART_PRELOAD_V1：网页小手机.html及私人两个HTML在head声明7个相同原图URL，以内容SHA前12位作为art查询版本（幕布保留user-choice-4参数），CSS使用精确相同URL。普通启动低优先级提前请求，核心脚本/启动不等这些图；视觉预览支持，常规自动化black-home等隔离预览不批量下载。PAGE_ART_MEMORY_V1：主屏先渲染，再空闲时两路Image预热与decode，保留7个Image引用；同时进行的请求合并，失败不阻塞开机/导航，进入三页可补试。明确不是首次新安装/清空缓存后无需取图，首次仍需准备一次，操作系统也可能清理缓存/解码内存。
PAGE_ART_CACHE_V1：网页SW独立north-page-art-v1仅缓存这7张固定图，跨普通外壳版本更新保留；已命中直接返回，不每次联网校验。不把用户照片/聊天图或全站图片放入该缓存。缺失时限12秒请求，并校验PNG Content-Type、3MB上限和完整SHA256再写入，过期版本和坏图不冒充新图；成功写入后清理非当前7个键。缓存被禁用/满了仍正常请求图片，不阻塞应用。后台warm消息在worker已激活后执行，不让安装/激活等待9MB图片。私人仍用原本随包本地图和解码预热，不引入SW或修改原生桥/签名。
复用cache-integrity.test.mjs：原实现先在缺少head提前准备声明断言失败；补后核对三个HTML清单/CSS URL/原图哈希/两端字节一致，真实SHA校验缓存后模拟断网、新worker/外壳更新可复用，配额失败可回源、坏图不入库、未知版本不拿当前图、旧键有界清理通过。复用check_chat_authorized_phone.cjs的NORTH_PAGE_ART=1：双端实际HTML主屏尚未导航就7张已decode，网页真实worker已缓存7张；断网依次进入rphub/gameshub/worldbook正常，网页再实际fetch七图全部命中，页错0。私人是Windows下私人HTML本地图/内存准备验证，不冒充iPhone实测。固定eight-browser.log合并图片与核心门禁结果，复用三页原固定截图；定向6/6通过，永久门禁增加双端app标记及网页SW标记。最终全量/核心结果后续追加。
本轮保留上一轮未推送的微信运动绿底恢复。版本仍网页1825/私人1828，未提交/推送/打包，不改原生/后台/签名/唯一ZIP或其他工作区；未新建脚本、源码副本或图片文件。后续发布必须同步这三个HTML、两端app/CSS与网页SW，不能只推CSS漏掉准备机制。

三页图片提前准备最终验收：全量4358/4358通过、0失败；缓存/样式/helper定向6/6再次通过，包含完整SHA、跨worker外壳复用、离线、配额失败、坏图和有界旧键清理；双端实际HTML主屏先decode7图、断网三页显示、网页真实SW取7图通过，页错0。双端核心聊天实际回复/授权撤权/自动查看/重开持久化门禁也通过，结果合并在eight-browser.log。7张原图字节未变，无新增图片/代码副本或脚本；保留微信运动绿底恢复，仍本地未提交/未推送/未升版，未打包或iPhone新安装。

## 2026-10-18 角色今日日程与鲜红记仇本（本地候选）

SPY_ORGANIZER_STUDIO_V1：两端角色手机今日日程改为纯黑底、青绿完成环/时间线，分待完成和已完成；新增、编辑、删除确认与勾选复用S.spy[id].todo，保留同日刷新合并与次日生成逻辑。记仇本鲜红#ff2838，全部/未消气/已和好筛选与真实计数，复用c.grudges，支持新增/编辑/和好恢复/删除确认；完成状态/原时间不被编辑覆盖。配套弹窗按页面青绿或鲜红配色，离开页面清除作用域，账号/日期/记录变化后拒绝旧草稿覆盖。

满八条的角色自主说明、先显示落盘再入小黑屋链路未改；没有固定角色话术。roleschedule/grudgenotes仅northPreview隔离示例，不写入真实用户记录。QA复用scripts/check_chat_authorized_phone.cjs，NORTH_ROLE_ORGANIZER=1运行两端真实交互/320～430布局/重开持久化；NORTH_GRUDGE_JAIL=1验证真实发言交付顺序。截图在既有.codex_tmp/eight-chat/role-{todo,grudge}-private.png与*-editor.png、role-grudge-confirm.png。保留此前微信运动绿底与三页图片缓存候选，本轮不提交、不推送、不升版、不打包。

验收补充：全量4360/4360通过；双端NORTH_ROLE_ORGANIZER实际增改勾选/筛选/和好恢复/删除确认/空态/旧草稿拒绝/持久化与320/390/430布局检查通过，页错0；双端NORTH_GRUDGE_JAIL实际角色发言显示后再入小黑屋检查通过，核心聊天授权及重开持久化通过。原生/桥/旧包未改，本轮未提交推送打包。

## 2026-10-18 角色手机约会页（本地候选）

SPY_DATE_STUDIO_V1：两端角色手机约会页采用纯黑/亮粉设计、五天日期条/月日选择、正在约会/待确认/约会回忆真实计数，当前场次显示真实startedAt已见面时长（30秒更新），不伪造结束时间和完成百分比。页面刷新只重读现有数据，不额外调用模型生成或改写记录。

读取S.offline[id]正在进行场次、历史/重点/lastSession，同场多条重点按真实开始时间和地点归组，未知日期的旧字符串记忆继续可见；当前账号accountMessageKey下assistant dateinvite且未同意/拒绝的邀请才显示。邀请先回微信原卡，不从查手机页直接同意或跨账号搜索接受；原offlineStart/acceptDate/共同生活/结束总结流程未改。原未结束归档/总结切片也属于约会回忆，不能称为已完成场次。

卡片展开/全部记录/日期/邀约/重点编辑/重要度/删除确认/原记录管理共用本页粉色弹窗作用域，离开清除；编辑同步原offMemorySyncEdit，删除复用offMemoryRemoveAt以清理对应微信副本；旧字符串与账号/记录变化保护均保留。原记忆管理页的星级在本页进入自定义编辑窗，其他入口不变。约ta见面复用offlineInvite，不新增假的预约流程。

隔离预览northPreview=roledates包含进行中42分钟、未来待确认邀请和昨日回忆示例，不写真实记录。NORTH_ROLE_DATES=1复用既有scripts/check_chat_authorized_phone.cjs；双端日期/筛选/原邀请导航/重点改删与旧账号保护、重开保存、320/390/430不溢出初检通过。截图在既有.codex_tmp/eight-chat/role-date-private.png及role-date-{memory,editor,create,invitation}.png。最终回归结果以后续验收为准；仍不提交推送/升版/打包，保留微信运动绿底、7图缓存及日程/鲜红记仇候选。

约会页最终本地验收：全量4362/4362通过，双端NORTH_ROLE_DATES实际日期/筛选/邀请回微信/重点编辑重要度同步/删除微信副本/账号隔离/旧草稿/持久化/320～430布局检查通过，页错0。仅本地候选，未提交推送升版打包。

约会分类修正：按用户要求移除页面底部重复的待确认邀约区块；正在约会/待确认/回忆各分类只展示本类，全部记录窗口仍用于汇总。双端NORTH_ROLE_DATES实际交互通过并断言正在约会没有待确认卡片；截图与可见预览已刷新。本次小范围修正未重跑全量，前述4362为修正前全量，未推送。

## 2026-10-18 角色手机小事簿蓝色时间线（本地候选）

SPY_LIFE_STUDIO_V1：两端小事簿采用纯黑/蓝色总览、真实总数/今日新增/自动记录状态、原lifeNotesAutoToggle开关、搜索、分类计数、按日期倒序时间线与分页。默认展示4条，查看更多每次增8条；分类保留情绪/约定/偏好并为实际出现的其他标签提供可横滑筛选，不伪造标签或数量。记录来源沿用lifeNoteAuthorship，角色观察/用户手动补充/旧版来源不混写。

页面通过lifeNotesForRole过滤角色和memoryScopeKey账号，旧无归属记录仍按原规则兼容，原数组索引只用于定位；模型用途提示、角色自由判断、原话依据校验、承诺方向/真假、回复实际送达后入库机制不改。关闭自动记录不删内容；页面刷新仅读取已有记录，不调用模型虚构新记录。

添加/编辑/分类/菜单/删除确认均为本页蓝色弹窗，离开清除作用域。spyLifeNoteEditor(i)等原函数入口保留；新手动记录完整保留界面允许的220字，带当前roleId/accountId（不走原90字截断），不裁掉其他角色/账号旧记录。编辑保留id/时间/归属，明确标记manual；删除按确认时的记录对象重新定位，防并发新增使索引变化误删。草稿校验账号、作用域、角色对象、记录引用，旧账号或已替换记录不覆盖新状态。

northPreview=lifebook为隔离6条示例（含自动来源与手动来源），不污染真实数据。复用scripts/check_chat_authorized_phone.cjs的NORTH_ROLE_LIFE=1验证两端搜索/焦点/分类/分页/自动开关保留历史/真实增改删/220字完整/并发删除/来源与角色账号边界/重开持久化、320/390/430无横溢；25项既有小事簿/角色判断/页内编辑定向测试通过。截图固定在.codex_tmp/eight-chat/role-life-private.png、role-life-{editor,actions,confirm}.png。全量与核心授权聊天最终结果以后续补充为准；本轮仍不提交推送升版打包，保留此前全部本地候选。

小事簿最终本地验收：全量4364/4364、既有定向25/25、双端NORTH_ROLE_LIFE实际UI及普通授权聊天/填充记录/双输出模式/可见送达/忙碌释放/自动查手机/重开持久化检查通过，页错0。第一次与全量并行的核心脚本在私人水晶球globeQA单项失败，未修改该功能或放宽断言；全量完成后独立完整重跑两端通过（含globeQA）。根因尚未确认，不将并发争用说成已证实原因。复用既有预览和日志目录，仅保留本轮必要截图，无新源码副本/临时目录/交付包，其他工作区26项dirty原样；未提交推送升版打包。

## 2026-10-18 小事簿角色自动分类接通（修复此前仅页面有分类）

LIFE_NOTE_CATEGORY_V2：原lifeNoteConsumeModelTags只将kind==='约定'保存为promise，其余类型一律emotion，丢掉角色自行给出的真实类型。此前SPY_LIFE_STUDIO_V1只验证展示/手动编辑，不能作为自动分类接通的证据。本次修复自动写入，两端共用lifeNoteCategoryKey：喜好/偏好等合并为preference，承诺/约定为promise，习惯/纪念日/在意等保留独立分类，其他自定义类型原样保留，不兜底塞进情绪。recordedKind另存角色原始类型，tags用于当前标准分类；界面/筛选/编辑复用同一归一化逻辑，朋友恢复显示朋友，不再人为命名社交。

历史已经丢掉原类型的记录无法可靠恢复，保持内容/来源/时间/标签不动，可由本人手动更正分类；不凭关键词批量猜测，不覆盖旧档。自动记录开关、情侣/主号门槛、原话依据/事实校验、承诺方向和真假、去重以及实际正文送达后才写入保持。新分类不是绕过这些规则的通行证，不增加模型请求，不固定角色话术。

lifebook预览不再直接塞偏好/社交等标签，6条隔离例子由真实lifeNoteConsumeModelTags解析示例文本生成，去掉了此前人为追加的朋友/愿望样例，改用确实从解析链路产生的习惯/纪念日。示例仍是受控夹具，不代表在线模型刚刚生成了记录。

回归先行：tests/reply-output-experiment.test.mjs两端12项分类用例在旧代码上失败（均错误归入emotion），修复后26/26通过；含同义词、习惯、纪念日、承诺、自定义类型与不改旧档/承诺依据拒绝。新增永久标记。NORTH_LIFE_CLASSIFY=1复用原QA脚本，在两端各跑原文/普通模式的实际aiReply（只模拟模型HTTP，不替换buildSystem/myActivity），正文可见送达→标签隐藏→分类入库→小事簿筛选→重开持久化全部通过，含自定义类型不能伪造承诺。NORTH_ROLE_LIFE页面完整交互再次通过。分类链路截图.codex_tmp/eight-chat/role-life-auto-classify.png，主页/编辑仍复用role-life-*固定截图。全量/核心门禁最终结果以后续补充为准；仍未提交推送升版打包。

自动分类最终本地验收：全量4380/4380通过；两端×原文/普通模式的实际回复→正文送达→分类入库→页面筛选→重开持久化通过；小事簿完整UI及两端独立普通授权聊天/已有记录/自动查手机/可见送达/忙碌释放/存档恢复门禁通过，页错0。预览已刷新，无新源码副本/临时目录/交付包，旧目录只保留必要截图；其他工作区26dirty保持。HEAD27372d33/网页1825/私人1828未变，未提交推送打包。

## 2026-10-18 角色手机“监控我”金红页面（本地候选）

SPY_MONITOR_STUDIO_V1：两端纯黑/金色概览与使用条、红色被查/点赞卡，页面与展开弹窗同风格。真实显示今日已落盘被查次数/累计时长（概览取整分钟，详情精确秒）、当前保留的抖音/X点赞数；明确统计口径，点赞数不冒充今日新增。被查记录取S.spy[id].viewLog，卡片说明谁查看谁；新spyLogView记录accountId，界面和角色提示词按当前账号过滤，无账号老记录仅主号兼容。

旧页spyUsageSec读取S.me.appUsage、spyDouyinSec读取S.dy.liked，却把主体写成ta；新页明确写本人昵称，避免把本人记录冒充角色行为。App时长只读当日、已授权LOCKABLE应用，沿用timeLimit和bonus额度，不改原计时/管控/私人外部采集。过期日期显示无今日记录，不能用昨天的时长或把无今日记录伪造为一组0；无额度的条形只作相对时长展示，有额度按真实比例且不溢出。

新增X点赞视图，按当前acct与likes包含当前本人姓名筛选；抖音按当前账号及liked数组中未取消的记录筛选，不编造角色点赞。条目和查看全部按钮连接真实dyOpenWork/xtweet原内容。心形只是已点赞状态，不新增假的点赞操作。无记录显示空态。

“ta可查看的手机动态”沿用rolePhoneLocalRead当前账号快照，明确不宣称角色刚刚真正看过；刷新不调用模型、也不推进角色已读账本。d.watchedAccount绑定新快照，旧无账号快照仅主号兼容。删除只清除此处快照，确认时按原数组/记录再次校验账号、权限和对象，不删聊天/原点赞/使用数据。顶部刷新仅重读，不重新生成角色手机。所有直接展开/刷新/原文入口均检查情侣绑定、已授权和解锁。

NORTH_PHONE_MONITOR=1复用既有QA，双端真实页面/来源不变/主体与账号隔离/撤销授权/当日与过期时长/进度条边界/详情全部记录/抖音X原文导航/删除保留源数据/320～430无横溢/重开持久化通过。第一轮发现过期日期仍列出限额行并显示0，修为无当日数据空态后通过，未放宽断言。northPreview=phonemonitor为隔离示例，图片和原始素材未新增；截图在旧.codex_tmp/eight-chat/role-monitor-private.png和role-monitor-{history,confirm}.png。全量与核心聊天最终结果待补充，仍未提交推送升版打包，其他聊天及之前候选保留。

监控页最终本地验收：全量4382/4382通过；双端NORTH_PHONE_MONITOR实际页面/账号归属/授权范围/旧日期/原文导航/快照删除保留源数据/320～430/重开保存通过；独立普通授权聊天/已有记录/双模式/可见送达/忙碌释放/自动查手机/持久化门禁通过，页错0。核心脚本首次直接调用刷新未准备新要求的解锁状态，导致watched未生成，已在该段夹具显式准备并恢复原解锁状态后两端完整通过，未放宽生产入口校验或替换buildSystem/myActivity。复用原目录和必要截图，无新源码副本/临时目录/交付包；其他工作区26dirty未动。HEAD27372d33/网页1825/私人1828未变，未提交推送打包。

监控页被查记录交互修正：查看全部记录与标题箭头改为原卡片内展开/收起，默认3条，超过3条才显示入口；展开状态按账号和角色隔离，仅内存保存，不弹窗、不改原日志。双端实际页面展开4条/无弹窗/收起3条与既有监控权限、账号、来源保护检查通过，页错0；本轮未重跑全量，未提交推送打包。

监控页全部查看更多入口已统一为原卡片向下展开/收起：被查、动态、App、抖音与X点赞；仅超出默认条数才显示入口。箭头改16px SVG向下折线，展开后旋转向上，不用字符箭头。双端定向UI验证各区展开/收起、无弹窗、原内容导航和既有账号授权/源数据保护通过；页错0。本轮未重跑全量，未提交推送打包。

监控概览预览差异已核实：IAB手机容器比430px QA截图窄，四列标签换行；不是另一版本或真实数据差异。统一概览标签不换行和紧凑图标间距，实际IAB已刷新核实。phonemonitor均为隔离示例，非真机事实；当前预览截图复用role-monitor-private.png。未推送。

任务拍照上传入口（PHOTO_TASK_PICKER_V2，本地未推送）：旧pickProof创建未挂载DOM的临时file input。桌面旧版实际选图可成功，因此不能把它断言为用户iPhone本次唯一根因；已确认此兼容隐患，并修为上传窗口内固定挂载的file input，由用户同步点击打开、每次清值以支持重选同图，显示读取状态、成功预览并启用检查，失败明确提示。按窗口/任务原对象/角色/账号和异步读取序号校验，防止关闭/换任务/换号/慢读取覆盖新照片；检查中禁止换图，识图返回后再次复查原窗口和任务再送聊天、完成任务。原识图退回/不可用策略、奖惩及任务数量不变，头像上传等其他消费者未改，原生签名/桥未动。
复用NORTH_TASK_PHOTO=1双端真实页面与filechooser实际选文件：挂载、解码预览、重选同图、延迟读取换任务隔离、识图退回与通过、聊天照片送达通过；识图响应受控，非真实收费服务验证。NORTH_TASK_PHOTO_BASELINE=1仅服务端内存读取HEAD旧task-notes，不改工作区，旧版挂载断言失败，新版通过。旧门禁仅setProof绕过选图，现补上遗漏链路。永久守卫/双端helper定向884通过；核心门禁结果另补，未全量/未Mac编译/未iPhone实测/未提交推送打包。不新增脚本、目录或源码副本；必要截图复用旧目录task-photo-proof.png。

任务照片上传最终本地验收：两端真实选图/预览/同图重选/慢读取换任务隔离/识图退回与通过/照片发聊天通过；884项永久守卫与跨包helper通过；独立核心授权聊天/已存记录/双输出模式/送达/忙碌释放/自动查手机/保存重开与任务奖惩原路径两端完整通过，页错0。旧版基线挂载断言失败，桌面旧版本身能上传，手机故障根因仍属兼容推断，未宣称真机已恢复。未全量/未Mac构建/未iPhone验证/未提交推送打包；无新增临时目录/脚本/源码副本，仅原目录必要截图，其他工作区未动。

2026-10-18 用户授权“现在检查没有问题，全部推送”：发布当前工作区全部已完成候选，网页v1826／私人源码v1829。含微信运动恢复原绿色（只换已认可图标）、7张页面图片内存预热/原字节校验持久缓存、今日日程/鲜红记仇本与风格窗口、约会真实状态分组/邀请入口、小事簿界面和角色自动分类完整链路、监控页真实来源/账号授权/向下展开与窄屏排版、任务照片固定选择器及异步隔离。缓存版本、升级身份与入口同步；版本断言逆变换已核对仅更新版本身份，功能断言未删。此前未推送记录是当时状态，以本次最终提交与远端确认结果为准。原生iOS480/bridge42/签名和其他工作区26dirty保持，不生成新ZIP或安装包，不声称真机已更新。全量/最终核心与定向及线上状态另补。

发布前最终检查：全量4384/4384通过；核心聊天完整独立重跑通过；NORTH_PAGE_ART、NORTH_ROLE_ORGANIZER、NORTH_ROLE_DATES、NORTH_ROLE_LIFE、NORTH_LIFE_CLASSIFY、NORTH_PHONE_MONITOR、NORTH_TASK_PHOTO两端全部通过，页错0。首轮核心私人水晶球globeQA单项失败，记录保留于eight-browser.log；只补失败诊断，不改生产水晶球或放宽断言，随后两端完整独立重跑通过，根因未确认。版本额外涉及的测试逆变换核对均只有发布身份变更。网页1826/私人源码1829，本轮只推送当前工作区66个受控路径；原生480/桥42/其他工作区26dirty/旧包保持。未做Mac/iPhone构建验证，任务照片手机症状仍需新版实测。

## 角色本人日程到点报备（ROLE_OWNER_TODO_REPORT_V1，本地前端候选）
用户要求：查他手机→今日日程，给角色本人添加带时间的安排，到点由角色自然说要去做；退出App/锁屏仍发通知，话术不固定。新建/手动编辑保存的记录附id/source owner/accountId/reportRevision，支持11:00、11点、晚上11点半；空时间仅记事。旧自动生成及无法判定来源的历史项不猜测迁移，编辑保存后才登记。日期/时间按该手机日程页本地日期，与角色作息表时区区分。buildSystem加入当前角色/当前主号的明确本人安排；不把执行人写成玩家。前后台只走同一服务器事件通道，不另在前台生成一次；沿用既有后台消息授权/连接，不默开通知或主动开关。保存/改时/删除/完成后标记同步待办，成功才清pending，失败/离线回前台重试；所有资料同步串行，并在头像解码后复查账号/对象/目标，刷新最新日程和启用状态。私人通知notificationAvatarPreserve及头像失败保留旧照片行为完整保留。
后台automation_config.ownerTodo只收当前主号绑定角色的当天手动日程，带明确dueAt/expiresAt和版本key。到点而未过当天期限、未投递才生成；最多3轮生成尝试（每轮内部模型换线沿用既有规则），失败退避3分钟。付费前、返回后各查新资料，改删/完成/版本变动则旧生成作废；沿用唯一outbox key与原APNs通道，不伪造通知成功。到时生成本人第一人称报备，按人设和情境自选称呼/说法，冲突时自然说明；不把报备当完成。前台收到automation:ownerTodo版本key再次核对本地当前记录，只标reportedAt，不勾done，过期/删改的旧卡不落入新记录。后台每分钟调度，加模型时间，不能承诺秒级准点。
实际浏览QA复用NORTH_OWNER_TODO：真实新增/时间归一→后台资料→角色上下文→真实收件落聊→只报备不完成→收件去重→改时/删除同步与旧版本丢弃，两端通过、页错0；云RPC/模型/APNs边界受控，不是iPhone实测。候选函数/模型自由台词/outbox一次推送/APNs环境保护专项50通过。首轮全量4390中12项失败源于原单函数夹具未加载新依赖，已改为加载实际新增helper而非放宽生产guard，并新增头像解码中换账号不得同步的回归；该回归揭示私人分支因保留头像true参数没有接上新复查，已补齐且52项相关专项及两端UI通过，最终全量/核心结果后补。
部署边界：线上私人46与公开42函数均早于本地其他功能，禁止整份仓库部署。已通过已登录代码编辑器仅在内存读取各自线上源，不建源码副本；以6处最小补丁添加本功能，逆变换逐字还原各自原代码。私人候选SHA256 e14175c4c06773e73293efbe9e391d4e8b608ce27a4430c23e2bb0da7ecb78d3，公开候选94ab76944bcf2b4aa122230ff8c666e46d40e884c7af92906f8954b90cea733e；均已真实TS解析通过，部署及最终状态后补。客户端未提交推送/升版打包，原HEAD ae94dc52、网页1826/私人1829/原生480/桥42不变；QA里之前他处加入的--mute-audio保留且不归本轮所有。

2026-10-19 日程本人到点报备最终状态：全量4393/4393通过；独立核心授权聊天与NORTH_OWNER_TODO双端全流程通过，页错0。旧HEAD基线在真实新增登记断言失败，新版通过；云/模型/APNs边界受控，未真实收费生成或真机锁屏验收。public-north-runtime后台授权包装器保留原授权检查，仅透传原同步函数参数，防止精确时间同步队列嵌套；两端精确时间模式和私人头像保留专项通过。git diff --check通过。
已通过Supabase现有代码编辑器部署6处最小补丁：公开phone-role-push 42→43 ACTIVE，私人46→47 ACTIVE，verify_jwt均保持false；部署前各自原代码无并发变化，逆变换完整还原，部署后重新从编辑器读取与各自候选完整匹配（SHA见上）。_shared、原通知修复、模型路由、作息和既有自动动作保留；未整份覆盖仓库Edge源。截图.codex_tmp/eight-chat/role-todo-backend.png是后台部署证明，非真实日程消息或iPhone通知证明。
前端仍本地候选，未提交/推送/升版/打包，HEAD ae94dc52、网页1826/私人源码1829/原生480/桥42保持；已安装App尚无新同步字段，待后续发布并同步当天手动日程后才能用。后台每分钟调度加模型延迟；既有后台联系/通知授权和连接需有效，不承诺秒级或物理动作执行。任务便签、自动生成日程、原随机主动联系与用户权限不改；报备不自动勾完成。原有未归属--mute-audio及其他工作区保持。


2026-10-19 用户明确授权本次推送加打包：发布网页v1827/私人源码v1830；原生iOS480/bridge42及签名配置不变。复用scripts/package_private_v1533_ios438.py从提交树读取完整私人资源，与ae94dc52基线只允许本轮日程、版本和编译指南差异，并核对上次710ed6c8的v1821覆盖包完整manifest与CRC继承。旧包不覆盖，新增唯一v1830交付包及50MiB分卷属用户本次授权。46份测试文件逆变换确认只改版本身份，没有放宽功能断言；QA脚本未归属mute-audio行留在工作区、不入本次提交。新后台已部署私人47/公开43，ZIP不重复部署后台；不能把源码包或Windows测试当作Mac编译/手机安装证明。最终检查、提交、推送和ZIP结果另补。

发布前最终检查：网页v1827/私人v1830全量4393/4393、独立核心授权聊天和NORTH_OWNER_TODO双端完整流程均通过，页错0；46份仅版本测试逆变换与git diff --cached --check通过。保存后同步/角色本人上下文/可见报备/只报备不勾完成/去重/改删旧版本作废已验证，未真实模型收费或真机锁屏验收。

## 网页版不开梯子很慢（SW_KEEP_BIG_FILES_V1，sw.js）

原因：网页版放在 GitHub Pages，国内慢。以前每次更新版本，activate 把旧的 north-shell 缓存整个删掉，像素少女（约 89MB）、美团店铺数据（约 12MB，?v=BUILD）、图片和声音也跟着删，更新一次就要重新从 GitHub 下一遍。另外点「立即更新」和从桌面图标打开（带 north_update / open）会先去网络要页面，最多等 12 秒。

现在：STATIC_CACHE（north-static-v1）不随版本删除。staticKind 分三类：games/pixel-home/** （pixel，按去掉 session/retry 的完整地址存，素材带版本号所以命中就是对的，只有页面和脚本在后台再要一次）、assets/north-*-shop.js（data）、assets 下的图片和声音（media，旅行图和图标照旧走自己的缓存）。data/media 按路径存（不管 ?v=），存的时候记下版本 x-north-build，命中但版本不同就先给旧的、后台换新。像素少女网络真失败、也没存过时照旧报错，不拿小手机外壳顶替（老测试守着）。预先下载的大文件也存进这里，已是本版本的不再下。点「立即更新」：north_update 等于本版本时直接用装新版本时已核对存好的页面；从桌面打开（open/from）网络 3.5 秒没回就先用存好的。原来的「explicit 绕过旧外壳」那句保留（旧 Service Worker 还在时仍要去网络拿新页面）。默认美颜包按需加载，不进 sw（测试要求）。

验证（浏览器模拟）：先在线打开存好文件，再发一个新版本并让 /games/pixel-home/ 和 /assets/ 全部 503：旧代码 5 个文件全部打不开，新代码全部能用。页面请求每次延迟 10 秒时，点立即更新旧 10.2 秒 → 新 0.2 秒；从桌面打开旧 10.2 秒 → 新 3.7 秒。没解决的：第一次打开还是要能从 GitHub 下载；后台云端（Supabase）照旧直连国外。私人版东西都在 App 里，不受影响。核对到：2026-10-18。

微信运动图标（WX_STEPS_NEW_ICON_V1）：wxStepsAppIcon 改用 spyBankIcon('wechat')——查他手机银行页「登录微信转给自己」旁边那个新的微信图标（绿气泡 + 黑边白气泡），底色是她自己在色板里挑的 #7EE571（夜间、白色主题都一样），图标放大到 92%（glass-theme.css 两包）。聊天列表、微信运动页、角色功能里的入口都用它。第一次误改成给旧图标描边、又误改了银行页那个图标本身，都已撤回。

## 聊天记录长库读不到时不删（MSG_ARCHIVE_NO_WIPE_V1，两包 app.js）

聊天很多时（超过 2 万字），S.messages 存进 IndexedDB 的 `__messages`（长聊天库），核心存档里只留 `{__idb:'messages'}` 记号；开机 bootImages 读长库再合并。

2026-10-18 事故：私人 App 21:46 打开后读长库卡住，21:52 网页进程崩溃；21:57 重开又等了 189 秒，imgGetIDB 出错时返回 null，旧代码把「读不到」当成「没有聊天」。22:00 角色发来消息，persistWechatDrain 看聊天不到 2 万字就 deleteMessageArchive()，把整个长库删了，16:30 之后的 110 条只剩手机数据库空闲页里的残留。不是那次版本改动造成的（1830→1832 只改版本号和图标）。

现在：开机读长库多试 3 次；还读不出来（或读出来坏了）就 msgArchiveMarkLost()：记下 _msgArchiveLost，这期间 deleteMessageArchive / writeMessageArchive 都不动长库，_imgReplacer 保存时留着 `__idb:'messages'` 记号并带上这次的新消息（下次开机 bootImages 会合并），后台每 20 秒重读一次（最多 30 次），读到就 mergeBootMessages 合并回来、清掉标记、再正常保存。她亲自在恢复页确认恢复时（recoveryPersistStateNow / webRecoveryPersistState）清掉标记，按她选的那份写。

测试：tests/message-archive-no-wipe.test.mjs 用两包真实函数复现事故，旧代码在「长库被删」这一步失败。没解决的：长库为什么读了 3 分钟（IndexedDB 约 8.5GB，大部分是空闲页和图片）还没查清；真机上「读不到→重试读到」只在测试里验证过。核对到：2026-10-18。

找回方法（以后再出事可以照做，只读手机）：`xcrun devicectl device copy from --domain-type appDataContainer --domain-identifier com.qianyi.PhoneCompanionTest` 复制 `Library/WebKit/WebsiteData/Default/<来源>/<来源>/IndexedDB/<库>/IndexedDB.sqlite3`（大的那个），数据库没开自动整理（auto_vacuum=0），被删的长库还在空闲页里：按 4KB 页扫 UTF-16 的 `"role":"`，按每页前 4 字节的下一页编号串起来，再逐个解析消息对象；只取「历史完整快照」保存时间之后的消息，更早的散落旧消息多半是她以前自己删的，不要带回来。

恢复页「安全合并」（RECOVERY_MERGE_ALLOW_NEWER_V1，私人包）：App 开着时核心存档、安全快照每十几秒自动保存，合并重读候选时允许它们变成更新的版本（变旧或换了一份仍中止）；以前每次都报「这份物理候选刚有变化」，2026-10-18 她找回聊天时卡在这里。整份恢复仍严格核对。

## 微信表情仓库（STICKER_STORE_V1）与桌宠想你/亲亲/抱抱（DESK_PET_MISS_KISS_HUG_V1）

现在：微信 → 我 → 表情 = 表情仓库，代码在 wechat-me.js（两包同一份，替换了原来的“动态表情开发中”占位页）。首页是封面卡和表情包列表；点开一个包看全部（会动的直接动），两个按钮：「添加到我的表情」（进 S.me.stickers，聊天笑脸里就能发）和「添加给角色」（进 S.aiStickers，文件夹 id 为 ss-包id；选哪几个角色记在 S.stickerStore.roleAccess[文件夹]）。没被选中的角色即使“所有文件夹都能用”也不会发：wechat-me.js 包了一层 aiPickSticker，挑图前临时去掉这些文件夹。角色只按含义挑表情（[表情|含义] → 含义里包含就算），所以每张都要有像“捂脸偷笑”这样的含义。

内置包「桌宠小橘」20 个动态表情：assets/sticker-store/pet/pet-01..20.webp（两包各一份，私人包的 .gitignore 已放行 assets/sticker-store/），透明背景、240 宽、约 12 帧/秒循环。顺序和文字在 SS_PET（第15张原“早安”按她要求改成“哦”）。制作方法：在无界面浏览器里打开小手机、开启桌宠（大号、陶土橙），把桌宠往上挪给文字留位置，所有上层（包括 html，带 !important 的黑底）清成透明，加白描边和文字，用 __deskPet.doCmd 让它做动作，逐帧截图（omitBackground），再用 ffmpeg 的 libwebp_anim（yuva420p）压成动图。生气、晚安、想你、亲亲、抱抱另外叠了一层常驻像素特效（生气符号、zzz、思念泡泡、飞吻红唇、小爱心），因为桌宠自己的特效只在动作开始时冒两次。

导入：「导入表情包」一次多选（JPG/PNG/GIF/WebP，最多120张），GIF/WebP 不超过2MB 原样保留（动图还会动），其余压到 300 宽；文件名没意义时让识图服务给每张写不超过8个字的含义（两张一起问），可以手改；保存为 S.stickerStore.packs 里的一个包（图片按大图规则自动外存）。「怎么从微信存表情」页写了方法：微信不让别的 App 读表情，用电脑版微信右键另存为再传到手机。她不喜欢普通黄脸表情；iMessage 商店的表情是别人的作品，接不了；微软 3D 表情（MIT）做过挑选页，她说先不加。

桌宠新动作：CMDS 加了 想你（眯眼脸红+白色思念泡泡里一颗粉心，FX miss）、亲亲（眨眼+飞出像素红唇，FX kiss）、抱抱（“啊？”那样的圆眼睛，两只小短手同时上下晃 .hug/dpHug，冒爱心）；别名 想你了/好想你、么么哒/亲一个、求抱抱/抱一下。角色提示里的动作清单是 Object.keys(CMDS) 自动列的，加了就会用 [桌宠|抱抱]。

v1834/v1837 改动（她看手机后提的）：
- 「添加到我的表情」不再把图片抄进笑脸里的自定义表情，而是像小猫贴纸一样在表情面板顶上多一个标签（S.stickerStore.mine 记包 id）。标签画法在 task-notes.js 的 emojiPanel 包装里：wechat-me.js 提供 window.emojiPackTabs()，图标用不带字的 assets/sticker-store/pet/icon.png，网格去掉白底（tn-egrid-clear）。v1836 抄进去的副本第一次打开时自动挪回标签（mineMoved）。
- 仓库页面里表情和封面后面的白色圆角底去掉。小橘放大：按每张所有帧的可见范围裁掉空白再做成正方形（最小画面250像素，特效很高的几张略小），见会话脚本 tight_crop 的做法：ffmpeg alphaextract+bbox 取并集。
- 角色会按关键词发：stickerStorePrompt(c) 接在角色表情说明后（app.js 两包各一行 typeof 守卫），列出它能用的包和关键词（图上的字）；给角色的含义改成“关键词：含义”（旧条目在生成提示时自动升级）；aiPickSticker 包装先去掉标点（[表情|哼！] 也能对上）。角色要先在仓库里「添加给角色」才会有这些表情。
v1835/v1838：表情频率选“关闭”时，角色仍会被告知自己有哪些表情包，她点名要就发（STICKER_OFF_ON_REQUEST_V1，app.js 两包）；stickerStorePrompt 也列出小猫贴纸、自建文件夹和未分组表情的关键词。以前频率关闭会把整段表情说明拿掉，角色说“没有表情包”、改发照片。
v1836/v1839 导入动图（她说“只看见图片”）：WKWebView 自带的文件选择从相册取图时会把动图转成静止 JPEG。私人 App 加了原生选图器（NATIVE_IMAGE_PICKER_V1，PhoneNativeBridge.swift：media.pickImages / .read / .clear，经她同意改原生桥；PHPicker 要求原始格式 .current，GIF/WebP/PNG/JPEG 原样，HEIC 转 JPEG；不需要相册读取授权；先回张数和格式，再逐张用 callAsyncJavaScript 参数传图片；可选动作，contractVersion 仍为 42，网页遇到 unsupported_action 退回系统选择）。导入页两个按钮：「从相册选」（私人 App 走原生）和「从“文件”里选」（不限类型，苹果会给“选取文件”）；按后缀也认 gif/webp/png/jpg；GIF/WebP 2MB 以内、PNG 1MB 以内原样保留（PNG 保留透明），其余压缩；每张标“动图/静图”（只在导入页，不存进表情）。未验证：真机上从相册选动图（模拟器要邀请码进不去）。
v1837/v1840（她的要求）：导入时不再用识图，每张名字她自己写（框里提示“写这张的名字”，没写的存为“表情”，角色只能随机发）。自己的表情包可设封面：导入页点任意一张设为封面（默认第一张），或「用别的图当封面」另选；存为 pack.cover，用在仓库列表、详情页和表情面板标签图标；导入后「改名字和封面」可再改。包名就是表情包总名称，角色说明里写「包名」表情包和每张名字；改包名时同步角色表情库文件夹名。
验证：tests/sticker-store.test.mjs（两包同文件、20张都在且是带透明的动图、聊天能显示这个路径、桌宠三个动作）；两包真实页面走完：仓库首页、打开小橘、添加到我的表情20个、只给选中的角色、导入两张自动写含义且动图保留、聊天里发出去能显示；桌宠 [桌宠|抱抱] 执行且不外露、别名、提示里有新动作。未验证：iPhone 上的观感、真识图服务写出的含义质量。

## 发消息时旧消息闪一下（SEND_TOUCH_DEFER_V1，2026-10-20）

现在：发消息后，「通知服务器她刚聊过」（roleServerPushTouchActivity，要整理最近聊天，只对开了服务器推送的角色——她的情侣角色）不在发送那一刻做，等约 900ms（发送和滚动画完）再做，连发合并；App 进后台或关页面时立刻补发。
之前：CHAT_SEND_KEEP_HISTORY_V1 去掉了发送时的整页重画，但闪空还在；聊天背景图已排除（她换默认背景照样闪）。临时记录器 SEND_DIAG_V1 在手机上没写出文件，已删除；真正的证据来自手机自带运行诊断和电脑上载入她设置后的性能分析。
守住它：tests/send-touch-defer.test.mjs、permanent-fix-guard 的 SEND_TOUCH_DEFER_V1。

## 角色发真实照片：五条可选路线（IMG_ROUTES_V1）

现在：设置 → 图片与识别 → AI 真图，多了路线1到路线5，每条单独填名字、接口地址、Key、模型，点选哪条就默认用哪条。实现：S.settings.imgRoutes 存五条，S.settings.imgRoute 是选中的序号；imgBase/imgKey/imgModel 始终是选中路线的值，所以所有生图的地方（聊天发照片、朋友圈配图、形象工作室、你画我猜、婚礼游戏）都不用改。切换时 imgRouteUse 先把输入框里正在填的内容存回原路线，再换进新路线；点“保存”时 imgRouteSync 把当前三项写回选中的路线。第一次打开时路线1继承原来的设置。没有失败自动换线（她只要求“选哪条默认用哪条”）。
验证：两包真实设置页：五个路线按钮、路线1继承旧值、填路线2后来回切不丢、保存写回、genImage 实际用选中路线的地址/Key/模型（截住请求核对）。未验证：真实图片平台出图。

## 微信发送后保留历史消息（CHAT_SEND_KEEP_HISTORY_V1）

2026-10-20：发送瞬间旧聊天消失，上翻消息空白约一两秒，不发送时上翻正常。scheduleReply 在手动回复和角色忙碌等待两条分支调用 render，替换整个聊天 DOM；pushMsg 已经追加新消息，无需再重建。两端改为 replyGenerationRefresh，仅更新回复按钮状态；忙碌消息队列、自动回复定时器、手动等待及回调照旧，不清理历史或减少保留消息。

验证：tests/chat-composer-preservation.test.mjs 用真实两端入口与 sendText，200 条历史及情侣角色，检查原容器、输入框和所有旧消息节点保留、新消息只加一条。覆盖手动、忙碌、自动回复；旧代码在手动分支容器被替换断言失败。未验证 iPhone 实际绘制表现，本轮先不发布安装。

补充：sendText清空引用状态后显式quoteComposerRefresh(id)，不依赖整页重画收起引用栏；测试验证引用栏消失、发送消息保留引用原文，旧消息及输入框节点不变。无新函数或原生接口。

## 情侣空间 · 赴约窗台（COUPLE_WINDOWSILL_V1，私人版）

历史（私人v1846 / iOS495，v1850 起已重新启用）：当时按要求暂时停用3D首页，打开情侣空间直接回到原页面。private-couple-windowsill.js入口提前返回，不包装原渲染、不注册事件或计时器、不显示窗台省电项；CoupleWindowsill.paused=true。场景和第三方源码保留，以下是暂停前的历史做法。重新启用前需先完成独立网页真机测试并与她商量。

现在：私人版打开情侣空间先看到 3D「赴约 · 窗台」（唐幡 TangfanOVO 的开源作品，AGPL-3.0，她说已征得作者同意；网页版当时不接；v1848 起她说明作者同意，网页也接了，见下面「网页版」）。上游源码原样放在 native/private-small-phone/third_party/qiaosi-windowsill（固定在 309508f1，UPSTREAM.md 写出处），我们加的只有 smallphone/shell.js。scripts/build_couple_windowsill.mjs（需要临时装 esbuild@0.24.0 和 three@0.170.0）把 three.js + 场景打成普通脚本 windowsill.js、四件模型打成 models.js，输出到 PhoneWeb.bundle/couple-windowsill/（私人 .gitignore 已放行）；App 是本地文件，不能用模块脚本和 fetch，所以 shell.js 把场景读 ./models/*.gltf.json 的请求换成打包数据。shell.js 还：省电模式（saver=1：像素密度 1、最多 30 帧）、左上角「返回」（postMessage windowsill:back）、去掉「草稿 · 演示数据」、打不开 WebGL 时通知退回旧情侣空间。
private-couple-windowsill.js（只在私人版两个入口加载）：包装 renderCouple 和 render。首页（cur().p==='couple' 且无 list）在 .screen 里挂一个 iframe（z-index 150，在弹窗 200、提示 500、远程操控 550、来电和横幅之下），不跟着小手机重画；离开或 App 进后台就拆掉省电。右上「设置与授权」下面的小玻璃条列出正在锁着的软件和「还剩…自动解锁」（ROLE_LOCK_UNTIL_V1 要求情侣空间能看到解锁时间，核心检查会查；第一次发布前就是因为窗台盖住了这行，核心检查失败后补上的）。「设置与授权」= go('couple',{list:1})，就是原来完整的情侣空间（甜蜜日常、管控授权、伴生设备），最上面多一个窗台省电开关（S.settings.windowsillSaver）。角色远程操控用自己的模拟层，不受窗台影响。
v1842（她第一次在手机上试后的要求）：
- 闪白屏：上游底色是浅米白（--bg:#e6e3dd），画面清空、调整大小、或 iOS 内存紧张回收 WebGL 时露出来；shell.js 把底色改成 #0d0b0a，webglcontextlost 时通知外面重载（最多两次，再不行退回旧情侣空间）。桌宠和图片偶尔变黑推断同因（回收后贴图没重传），重载能恢复；电脑上复现不了，未真机确认。
- 画质：上游「跑不动就降一档」门槛是每秒 34 帧，省电模式限 30 帧必然触发；打包时把它和清晰度上限换成 shell.js 的值（正常上限 2、低于 22 帧才降；省电 1.25、低于 16 帧）。
- 淡入不能等动画帧（隐藏的框不画帧，会死等），改成 load 后 400ms 计时；加载时盖「正在摆好书桌…」。
- 窗台框让出状态栏和底部横条（框里的页面拿不到 safe-area，按钮会和时间叠）。
- 右上「设置与授权」按钮和锁定条都去掉（她要求）；入口改成桌上的手机：点一下翻过来亮起她的锁屏（锁屏壁纸 S.me.lockBg||homeBg、日期、时间，画在上游手机屏幕贴图上，打包时开口 window.__WS_PHONE_SCREEN），屏幕亮着再点一下（打包时开口 window.__WS_PHONE_ENTER）或卡片「进入小手机」= go('couple',{list:1})。
- 返回只是一个小箭头；凑近东西时让位给上游「退回」。
- 核心检查里锁定解锁时间那项改到 go('couple',{list:1}) 读（解锁时间现在在「设置与授权」里，内容和判断不变）。
- 以后加任何气泡、卡片、按钮都要跟上游液态玻璃一致（她要求），照上游仓库的做法。
v1843（她第二次试后的要求）：
- 别处糊、手机刚点开糊一两秒：上游景深虚化很重，打包时乘 window.__WS_DOF（0.45）；降档后清晰度至少 1.5（__WS_LOWQ_PR，省电 1）；凑近手机时镜头推到六成就切清楚，不等停稳。
- 一起听：电脑屏幕放的是小手机「音乐」里真正在放的歌。外层每秒报一次（windowsill:np：歌名、歌手、进度、是否在放；换歌时带一次带时间的歌词），窗台调 fuyue.setNowPlaying。卡片上一首 / 播放暂停 / 下一首（#sp-mc，样式照上游 .go 那一行：无底色、细线、同样的字影，玻璃由场景画）发 windowsill:music，外层直接调 musicPrev / musicToggle / musicNext；离开窗台歌接着放。卡片「打开小手机里的音乐」走 openApp('music')（会被锁的 App 照样受锁）。
- 小橘：20 个小橘动态表情由 scripts/build_couple_windowsill_pet.cjs 在浏览器里拆帧（ImageDecoder 要在 https 页面里才有），每个最多 10 帧、160 像素，拼成一张图写进 couple-windowsill/pet.js（数据地址：App 读本地文件会让 WebGL 贴图出安全错误）。打包时在上游桌宠 tick / next 开口 window.__WS_PET；没加载好时仍是上游颜文字。外层每两秒报桌宠的指令（角色或她让它做的表情）、是否睡着、名字（windowsill:pet）；优先级：指令 > 她点卡片换的（20 秒）> 睡觉 > 放歌时戴耳机 > 场景（凑近信害羞、看书星星眼）> 难过 > 每 30 秒在开心 / 挥手 / 眨眼 / 伸懒腰里换。
- 窗台上那张透卡（上游 key 'pet'）她觉得多余，去掉：打包时在建 BYKEY 之前从 TAGS 删掉 pet、把透卡和它投在窗台上的彩色影子移出场景（window.__WS_NO_SILL_PET）。小橘只在桌上的流麻牌里。小手机里到处走的桌宠不动（她说的不是它）。
v1845：v1844 在她手机上更模糊、也更卡（当时手机本来就有点烫，没开低电量模式），她要求退回 v1843（iOS492）的画质做法，窗台代码原样取回 v1843 的。下面 v1844 那段只作记录，现在不生效。没有手机上的真实帧数之前不要再改画质；下次先做只在开关打开时显示的帧数小字，请她在手机凉的时候截图，商量后再定。

v1844（她在 iPhone 15 上试 v1843：画质和电脑上不一样、动起来明显变慢、有时闪屏）——这是画质第三轮，换思路：
- 慢的原因是 v1842 我把清晰度上限从作者的 1.6 提到 2、降档门槛从每秒 34 帧降到 22：iPhone 15 屏幕是 3 倍，硬撑在二十几帧。改回作者的 1.6 和 34（省电仍 1.25 / 16），降档后 1.25。看着清楚靠少虚化（景深 0.45），不靠加像素。**不要再把上限往上提。**
- 闪屏的原因：每次切清晰度（凑近手机提清晰、退出来降回、自动降档）整张画面重建，手机上会闪一下。现在看的过程中不切（window.__WS_NO_CRISP）；自动降档只在第一次测速时发生，加载层等测速做完（window.__WS_TIER_SET，最多 6.5 秒）才揭开，所以降档藏在加载层后面。代价：打开窗台多等约 2 秒。
- 电脑上的画面一直比手机清楚、顺：Mac 显卡强，手机多半会降档。电脑预览不能代表手机的流畅度。
窗台手机测速（2026-10-20，她同意的做法：单独的测试网页，不进小手机、不进 App）：
- scripts/windowsill_phone_test/：index.html 测试页（自动测速九段约 3～4 分钟：App 设置、清晰度 2/1.6/1.25/1、1.6 下分别关阴影细节/景深/玻璃、再测一次 App 设置看发热；自己试看各画质，顶上显示帧数，窗台小箭头返回）、serve.mjs 局域网小网站（端口 8790，收结果存 results/ 并打印）、test-overrides.js（按地址参数改画质）。
- 测试版窗台：node scripts/build_couple_windowsill.mjs --tools <工具> --test-out scripts/windowsill_phone_test/build，只写测试文件夹（不准写进 native/），额外开口 window.__WS_DEV 并加载 test-overrides.js；App 里那份不变。build/、results/ 不提交。
- 电脑上整套跑过一遍：九段都 60 帧（电脑显卡强，比较要看手机）。
- 第一轮手机结果（她的 iPhone 15，iOS 18.7，在充电）：各种清晰度都只有 10～19 帧，清晰度 1 也只有 16 帧，所以慢不在清晰度；关影子细节（gtao）最好也只 19 帧。「一起听」凑近时她明显觉得卡、「共读」很顺。她要求：充电时也要顺。
- 第二轮测试页：分全景/共读/一起听记帧数，并记每帧程序用时和画的次数（renderer.info，autoReset 关掉手动清零）；新试法：影子只画一次（shadowMap.autoUpdate=false）、去影子细节、去景深、电脑屏幕少刷新（测试版开口 __WS_NP_FOCUS_DT/__WS_NP_DT，地址 npfps）。
- 电脑上第二轮：平常每张画面要画约 5555 次，其中影子每帧重画占了约 5000 次；影子只画一次后约 580 次，程序用时 13ms→4ms。这是手机慢的最大嫌疑，等她手机结果确认。
- 手机第二、三轮（iPhone 15，在充电）：「影子只画一次＋去影子细节＋去景深」最好（全景、共读约 30 帧，App 现设置约 23），她也觉得这个最顺。从共读回来以后所有步骤一起慢 2～3 倍（画的次数不变），像是手机没人碰十来秒后自己降速；真用时有触摸，应比测试好。小橘每帧要 2～4ms（表情每秒换几次、每次重贴整张卡），可以减。iPhone 15 上这个场景到不了 60，目标是稳定 30。
- 测试页「自己试看」加了三种推荐做法（1.6、2、稳定每秒 30 张，地址参数 cap=30）；手动帧数改成数 composer.render 的次数（限 30 张时别的帧回调会被挤掉，旧数法不准）。
现在（v1850，WINDOWSILL_STEADY30_V1，2026-10-20）：窗台重新启用，用她在手机测速网页上选定的「新方案，清晰度 1.6，稳定 30 张」——开关都在 smallphone/shell.js（__WS_SHADOW_FREEZE、__WS_NO_AO、__WS_NO_DOF、__WS_PCF、__WS_NO_CANDLE_SHADOW、__WS_FAKE_AREA，清晰度 1.6/省电 1.25，降档门槛 14 帧），打包脚本把它们接进上游。改画质先在测速网页上量，别回到在电脑上猜（上面 v1842～v1844 的失败）。
桌面功能（v1851，WINDOWSILL_DESK_V1，她定的对照表）：外层 private-couple-windowsill.js 的 deskData() 每 30 秒和回来时把真实内容发给窗台（windowsill:data），shell.js 按卡片标题（DESK 表）改卡片文字、按钮发 windowsill:open 回外层打开对应页面（openDesk）。碎碎念 S.couple.wsNotes（当天）／wsNotesTried（当天已试过，失败也不再调），看窗台满 4 秒才写（为此核心检查曾数到多余的模型调用）。天气 S.couple.wsWeather（半小时）。相册 S.couple.wallPhotos 五格，镜头位置是她用预览窗口里的调整面板自己定的（打包脚本里 __WS_PHOTO_SHOT）。改名 梗库→星星罐、我在哪→他在哪、彩蛋→致谢。千纸鹤「飞走」只藏模型，原处有看不见的点击盒（隐藏的东西不能点）。纸飞机只在有没拆的信时出现。黄铜小壶去掉；手机壳粉色金属（__WS_PHONE_COLOR/BACK/RING/BAND）。
停放（WINDOWSILL_KEEP_V1）：离开窗台 = park()（holder 隐藏、发 windowsill:pause，shell 的限速 rAF 把回调攒着不画），回来 unpark() 立即继续；离开满 10 分钟或 WebGL 被收回才真正 unmount。render() 只换 #app，窗台挂在 .screen 下不会被冲掉。
网页版（v1848，COUPLE_WINDOWSILL_WEB_V1，2026-10-20 她说明作者同意）：网页入口 小手机.html 加载根目录 couple-windowsill.js（私人版外层的复制，改了称呼、健康提示、加开关 S.settings.windowsillOff），iframe 用根目录 couple-windowsill/（打包脚本和私人版同时输出、内容一样，测试会比对）。改外层时两份都要改（私人版 private-couple-windowsill.js 有她的名字 North，网页版不能有）。
v1852 / 网页 v1849：凑近任何东西都切到 2.6（打包脚本 crisp 条件改为 !!focusKey，手机仍要翻过来），全景 1.6；相册照片 emissive 0.55；季节由她调、记在 S.settings.windowsillSeason（打包时在 setSeason 开口 __WS_SEASON_CHANGED 通知外层），不再跟月份。
窗台画面页（v1856 / 网页 v1851，WINDOWSILL_GFX_PAGE_V1）：情侣空间「设置与授权」最上面「窗台画面」，go('couple',{list:1,gfx:1})，外层 gfxPage() 画，CoupleWindowsill.set / bright 改值；画面开关存 S.settings.windowsillGfx，经 iframe 地址 ?g=JSON 交给 shell.js（默认值仍是她选的 1.6、稳定30、省的影子和灯），holder 的 data-gfx 和当前设置不同就拆掉重摆；挂板亮度两条（照片 phBright 管 __WS_WALLPH 三块，其他 miscBright 管打包时收集的 __WS_BOARD_MISC：挂历、碎碎念、纸胶带、车票、花瓣），值随 windowsill:photos 发进去，用 emissiveMap=map 加自发光，0 = 作者原样。凑近清晰度走 window.__WS_ZOOM_PR。
- 注意：shell.js 比 pet.js 先加载，帧图要等 DOMContentLoaded 再读。

后续步骤（v1851 已做，见上面「桌面功能」）：点桌上东西打开对应功能（对照表见聊天：手机=进入真实小手机，电脑=一起听，书=共读，挂历=纪念日，便签=报备，蜡烛=睡眠，茶=健康，千纸鹤=我在哪，透卡/流麻牌=桌宠小橘，风铃=朋友圈，信=信箱，木盒=游戏大厅，手帐=出门，星星罐=表情仓库，盆景=作者致谢），接真实数据，桌宠换小橘；以后可加开关做成整个 App 首页。
验证：tests/couple-windowsill.test.mjs；电脑上私人页面：窗台离线显示（无联网请求、无报错）、设置与授权保留原内容、返回离开并拆掉、远程操控层和弹窗盖在窗台上、网页版情侣空间不变。未验证：iPhone 上速度、发热、WebGL 表现。


2026-11-26 私人版首页开关（PRIVATE_WINDOWSILL_HOME_TOGGLE_V1，本地修改，尚未打包安装）：用户明确要求给私人版补「用 3D 窗台当首页」。仅修改 private-couple-windowsill.js 外层适配，沿用现有甜蜜日常底部 cou_extra_slot 和开关样式；S.settings.windowsillOff 默认未设置时继续显示 3D。关闭后打开情侣空间直接显示原页面，开关和「窗台画面」仍可访问；重新开启后下一次进入情侣空间恢复窗台。使用既有 save() 持久化、park()/unpark() 暂停与恢复，不改场景/画质、照片、伴生权限、原生桥或后台。隔离真实 HTML 回归复用 scripts/check_chat_authorized_phone.cjs 的 NORTH_WINDOWSILL_TOGGLE=1：两端开关点击、默认开启、关闭后入口保留、保存重开、重新开启及320/430宽度；子 iframe 使用隔离空场景，只验证外层生命周期，不代表 WebGL/真机验收。 专项1327项及普通/查岗两组真实HTML核心聊天检查通过；两端页面错误0，320/430宽度内存截图核对完成。无新增临时文件，保留原6张用户预览图。手机仍为597，本轮未提交/发布/安装。

## 网页版形象工作室缺失参考图循环（WEB_STUDIO_MISSING_REF_NO_LOOP_V1）

2026-10-20：个人资料入口在空白账号正常；已保存的身份/衣物参考为idb引用且图片读不到时，roleImageStudioWarm每次读取结束都render，重新安排Warm而无限循环。网页版改为仅确实回填了至少一张图片缓存且仍是原账号本人/角色工作室时重画；读不到时保留引用及页面，不删除记录。私人包不改。

回归在tests/role-image-studio.test.mjs：真实个人资料按钮、已有缺失身份参考，输入草稿后等待检查DOM和草稿保留；旧实现失败。另验正常读图仍刷新、账号切换后不刷新旧界面。仅修复已复现缺陷，不能断言已核实用户实际网页就是此原因。


## 私人小手机与光遇的同一角色接入（SKY_ROLE_SYNC_V1，2026-10-20）

- 只在 PhoneWeb.bundle 加载 private-sky-sync.js。精确匹配「虚空间」账号与「先生」角色，必须唯一；绑定持久化账号 ID、角色 ID，不靠名称持续路由。人设、关系、记忆、总结和聊天均按同一账号隔离，其他角色不读不写。
- 云端只使用独立私人项目 qvuahlqimcfgeoetosnl（small-phone-companion-cloud，新加坡）。新增 phone_sky_roles / phone_sky_events 与 phone_sky_owner / phone_sky_device；沿用已有 owner 认证，电脑仅持有此角色的窄设备连接码。RLS 开启、匿名禁读表；不复用旧全量备份导入，不改推送、备份、机器人、原生控制接口。
- 人设和现有记忆以手机为准。电脑旧角色数据在原 memory.json 的 previous_role_data 中保留但不进入新角色上下文；不产生额外源码/备份目录。电脑聊天列表只显示本地光遇对话，微信近期上下文存在独立 phone_role 中，只给模型读取。
- 手机使用 lastRounds(msgs, S.settings.hist) 截取上下文，记忆检索遵守 onlineMemoryRecallLimits，0 必须保留；电脑不请求全备份、不每轮粘全部记忆。游戏、微信来源只作内部元数据；正常气泡不显示标签，自动/手动总结也知道游戏来源。游戏消息导入不执行 applyControlTags、不补发回复、不回放付款/动作。
- 新的游戏消息通过过滤和去重后，才检查场景/版本。首次会话或手机资料变化才拉资料库；后续只做小响应状态检查和新记录上传。空闲、没有新游戏消息时不轮询云端；本地队列为空也不发请求。云端无此功能的定时调度、模型调用或常驻循环。
- 私人 App 每次回前台检查一次，不结束游戏场景；实际回复微信时才切到 phone。游戏再有新消息才切到 sky。手机实际相关内容变化按 SHA256 比对后合并上传；普通保存、相同快照不反复上传。没有 setInterval 云端轮询。
- 游戏事件有稳定 ID、原时间、会话 ID、本机持久 outbox、云端唯一约束与序号 ACK。手机先保存再发布 phoneCursor；电脑新学记忆在手机确认接收前不得被旧快照冲掉，确认后以手机完整记忆库为准，防止旧记忆复活。失败配对不改变电脑配置、记忆、人设或状态。
- 回归：tests/private-sky-role-sync.test.mjs 实际运行组件与 PGlite SQL，覆盖唯一绑定、去重、后台来源不可见、账号切换、场景、空闲零请求、相同快照零写入、凭证与 RLS；tests/permanent-fix-guard.test.mjs 加私人接入继承项。游戏端 training_tools/test_phone_role_sync.py 验证实际模型构造、人设覆盖、回合/召回上限、0、旧历史隔离、离线队列与记忆确认。
- 当前是私人 App 本地候选。云端已部署并在线事务验收/ROLLBACK，源码函数体哈希与部署一致（浏览器编辑器将 LF 变为 CRLF，按相同换行编码比较）。电脑后台 v41 已按管理员权限加载；手机组件尚未安装/配对，不能称真实先生已经接通。未提交、推送、升私人包版本或打包。

2026-10-20 基线更正：用户确认当前私人版本1852；实核远程5ee8e315为网页1849/私人1852/iOS501。光遇候选合入该完整基线，版本1853，原生501/桥42与签名逐字保持。入口保留private-couple-windowsill并新增private-sky-sync，未覆盖新版通话标签、心率保留、聊天库防清空及素材。电脑最终源码121项回归通过；管理员最终重启被自动审批拒绝，运行进程尚未加载最后改动。打包与最终检查结果见维护记录。

2026-10-20 SKY_ROLE_SYNC_V1 绑定规则更正（1854）：此前把用户说的“虚空间”直接推断成微信账号名，缺乏事实依据；1853 resolveBinding硬编码账号名称导致普通主微信不能配对，甚至可能偏向别的账号。已改读取当前S.me.active（默认main），仅在当前微信作用域唯一确认名称或备注为先生的角色，不查找/切换/新建账号，不跨账号回退；同名歧义仍拒绝。同步仍用绑定的accountId/roleId及原凭证，历史消息/记忆不迁移合并。新回归在旧实现两个场景失败，修正后通过。


## 2026-10-20 共同生活语音触摸/查手机、私人真实时长与自主表情修复
当前基线本地56b55b16含私人v1854/Sky当前微信配对，远端5ee8e315网页1849/私人1852/iOS501。用户明确要求修好检查最新后打包推送，明确Sky仅私人。候选网页1850/私人1855，原生501/桥42/签名保持。不得倒退用旧1830包或只取远端1852覆盖本地Sky；不修改Sky、原生采集或后台函数。
COHAB_VOICE_TOUCH_ROUTE_V1：document捕获的touchstart/pointerdown统一匹配.off-narrate，把语音页触摸拦给了offNarrate，旧门禁直接CohabVoice.narr绕过触摸所以漏测。真实PointerEvent触摸路径旧实现cvNarr断言失败；修正按.cvr-dock路由到语音自身切换并防touch/pointer双触发，不动文字页原行为/玻璃材质。
COHAB_VOICE_PHONE_ACTIONS_V1：callAI在当前共同生活语音中消费原cohabApplyPhoneTags协议，含原已授权微信登录（不挂语音）；普通通话路径保持。语音阅读页新增沿用cohabPhoneProgressHTML的实时状态容器，不重画正文。活跃共同生活语音的查看完成强制留当前共同生活渠道，经CohabVoice.inspection复用原callAI inspected通道、原TTS与消息存档，绑定账号/角色/session，当前句忙时等待，换号结束即取消。标签已排队时跳过普通意图再次排队，避免双查。初次完整门禁发现latest-channel可能路由到普通通话查看，结果继续生成原标签；补当前活跃语音优先与显式动作去重后，双端cvInspection验证动作消费/可见进度/真实结果进当前语音记录通过。真实屏幕查看写“全部逐App”不会扩大成全部手机数据/健康/定位。
PRIVATE_MONITOR_REAL_USAGE_V1：仅私人原生环境的监控App时长展示用当前绑定角色已获准screenTime的真实companion快照，linked/非demo/当天/20分钟有效期/报告可用必须满足；0秒保留，不用内部S.me.appUsage补数；采集时间、系统总时长及明细暂不可用原因明确展示。手动刷新只请求device.snapshot的iPhone屏幕使用时间，返回复查S/账号/角色/原st/授权/解锁后才应用；不调用模型、不推进已读/每日完成标记。不移除私人时长管控或共享屏幕。网页保持内部已授权时长。双端旧监控行为/私人真实明细、0、过期/撤权、不替换内计时、窄屏、原生刷新通过，原生返回为受控边界，非iPhone实测。
STICKER_EXPLICIT_FORMAT_V1：复现“好呀。[表情包：偷笑]”未拆分为表情动作；普通回复默认原样输出又绕过splitChatBubbles，第一版只补归一仍在实际aiReply raw=true失败，因此在角色回复功能动作入口对明确有闭合边界的表情/表情包/发送表情标签统一归一并独立分行，两输出模式复用原aiPickSticker、文件夹与禁发表情授权。后台收件同样只把明确表情动作从本地已授权表情库转图片，不放开其他后台动作；残缺标签不递归。普通提到“表情包”的话不猜测转图，不编造新表情。用户未提供原始错误文字，以上是已复现格式，不能断言覆盖所有未知输出。两端实际未要求发表情的普通聊天、原样/整理输出、背景收件成图均通过。
首轮全量4491项中3失败：2个隔离normTag夹具未加载新归一helper，1个旧源断言要求原deliveryActionSource入口形式。保留原外卖入口与嵌套标题解析，把归一放到原处理之后；夹具加载真实新增helper，无删断言，58项外卖回归通过。最终全量/核心/发布与包核验后补。未用buildSystem/myActivity mock，模型/原生/云边界受控；没有真实收费模型或真机TTS/屏幕采集验收。复用原树/脚本/证据目录，不新建源码副本或工作树，保留未归属mute-audio行，发布时排除。

最终全量4499/4499、失败0/取消0通过；次轮两项仅是新增去重条件改变旧源查找串、诊断隔离夹具未载normalizeStickerTags，已在保持原门禁语义和全部断言下修正，55项定向通过。默认模式也是原样输出，真实aiReply和后台收件两模式表情图/禁用/残缺标签定向已补。语音完成仍保留原整理模式事实校验，本地事实对象不进入模型供应商参数。45份纯版本测试前向变换与原提交逐字相等，未放宽功能断言。最终独立核心第一次遇到已记载的globeQA调用次数偶发差异（卡片/信/内容均有），失败诊断原样保留；全量结束后独立重跑，未改水晶球生产代码或断言，结果后补。

发布前最终验收：全量4499/4499，失败0/取消0；全量结束后独立重跑核心两端完整通过（cvNarr实际触摸、cvInspection动作消费/可见进度/真结果留语音、普通电话、授权撤权/已有记录/两模式/忙状态/持久化均通过）。NORTH_OWNER_TODO、NORTH_STICKER_FORMAT（未主动要求表情、两输出模式、后台收件、禁用和残缺标签）、NORTH_PHONE_MONITOR（网页内部源保持、私人原生源/采集时间/0/过期撤权不回退/刷新）两端全部通过，pageErrors=0；globeQA偶发失败诊断保留，独立重跑成功，生产代码和原断言不改，根因未确认。45份纯版本测试严格前向变换相等。原生501/桥42/签名和private-sky-sync.js逐字保持；公开HTML/app无Sky接入。当前候选网页1850/私人1855，用户本轮已授权打包推送，最终提交/线上/ZIP结果后补。

## 情侣空间页面（COUPLE_REDESIGN_V1，2026-10-21 起）

现在：情侣空间（私人版是窗台后面的「设置与授权」，网页版关掉窗台时也是它）三页是卡片首页，按她的设计图：甜蜜日常（我们的纪念、婚书收藏夹、一起过日子：睡眠 / 报备、共同目标、行为小账本、任务设置 / 屏幕时长导入、窗台画面）、管控授权（我们的约定、已锁应用数和亲属卡状态、ta锁住的列表、应用与聊天、钱包与限额、远程与登录、重点关注、小黑屋、出门审批、解除绑定）、伴生设备（陪在你身边：连接 / 读取设备 / 电量 / 屏幕使用，健康摘要，位置与足迹，App 控制、主动查看规则、角色访问权限、操作记录）。
代码：app.js 的 COUPLE_SUBS（二级页 → 显示哪些区块）、COUPLE_ID_SUB（区块 id → 二级页，coupleJump 用）、coupleOpen、coupleDash1/2/3、COUPLE_CSS；renderCouple 里 P.cou_xxx 是原来的区块，原样未改。二级页是 cur().sub，返回走 back()。
样式：全黑底 #000，卡片 #141315，粉色 #f0a9c1，标题用宋体类衬线字；照片 assets/couple-space/（两份，私人包要 .gitignore 例外）。二级页旧区块的外观只靠 .cs-sub 下的 CSS 覆盖。
注意：核心检查要在 _couTab=2 的首页上看到「自动解锁」，所以 ta锁住的列表（locksHTML）留在管控授权首页。别的文件往 coupage1 开头插内容（屏幕时长面板）、往 cou_extra_slot 插窗台入口。
弹框与颜色（v1858 / 网页 v1853）：couple 页弹框加 cs-modal（纯黑底粉色包边、不透明，COUPLE_MODAL_V1）；情侣空间不许出现黄色（COUPLE_NO_YELLOW_V1，GOLD/AMBER 已改粉，内联黄色用属性选择器盖掉）；右上角没有三个点；冻结用锁图标。


## 电子宠物的情侣权限与删除（PET_COUPLE_ONLY_V1 / PET_DELETE_V1）

2026-10-21：petRolePrompt原先把名字/品种/年龄/心情发给所有角色，只区分共同照顾人。现在先通过petCoupleRole核对主账号当前S.couple.cid及角色有效性，再读取宠物状态；其他角色、旧情侣、其他账号不获得宠物提示。邀请入口只列当前情侣，petSetRole直接调用也校验，旧sharedRoleId若不是当前情侣不再授权照顾。现有取消共同照顾行为保留；当前情侣未被设为照顾人时仍可知道状态，只有已邀请的当前情侣会执行共同照顾。只改共享pet-game.js，两包字节一致，不改私人原生/伴生。

手册底部可删除当前宠物，确认后删除单只；清掉仍在养宠物指向它的mateId，活动宠物回落到下一只，最后一只删完回领养页；库存、叶子币、装扮和照顾日记不清。saveNowAsync成功后才提示完成；失败重新插回原对象及配偶/选中关系。确认期间换账号或状态对象时取消。已开始的玩具计时器在成功后结束，避免继续操作已移除对象。

验证：tests/e-pet.test.mjs：旧代码普通角色状态泄漏、缺失删除函数共三项失败；新代码22/22通过，含两端真实入口、原buildSystem对当前情侣/普通角色的提示、手册取消/删除/最后一只、库存不改及保存失败回滚。最初UI fixture忘记绑定情侣、默认宠物未开箱且按钮名称含图标，已按真实状态纠正测试，没改生产规则。不能从模型现有聊天中抹去历史知道的名字；本次只阻止今后状态注入。尚未发布/装机。

## 微信「对方正在输入」、共同生活编辑删除、满八条小纸条（2026-10-21）
- WX_TITLE_TYPING_V1：微信单聊顶上名字在他回复期间（#typing 存在时）显示「对方正在输入…」，聊天里不显示三个点；只靠 CSS :has，回复流程里 #typing 的增删不变。群聊、抖音私信、短信不变。
- COHAB_MSG_EDIT_V1：共同生活点一句话弹「编辑 / 删除」（offMsgMenu），液态玻璃框；＋ 里的多选删除保留。
- GRUDGE_JAIL_PIN_V1：记仇未解决满 8 条、当前情侣、授权开着、没在小黑屋时，微信和普通电话在最新一句后贴 roleGrudgeJailPin；共同生活不贴。

## 出行日提示与小黑屋「说出口」（2026-10-22）
- TRIP_DAY_WHO_V1 / TRIP_REMIND_DONE_V1：出行日系统提示按票上 people 写谁出行；机票、火车票的角色提醒在他真说出口（scheduleReply 回调为真）后才记 _reminded，每次打开最多请求一次、一天最多三次。
- GRUDGE_JAIL_NATURAL_V1：roleJailAnnounced 原规则不变，另加 roleJailAnnouncedNatural（回复里提到小黑屋＋整句无否定无条件的进来了/门关了/跟我进/走吧）。GRUDGE_JAIL_FORGOT_TAG_V1：满八条、授权开着、当前情侣时，他说出口但没发指令，roleGrudgeJailForgotTag 补一条 [关小黑屋|…]，仍要先送达保存再进入。
- GRUDGE_JAIL_CONTEXT_V1（2026-10-22 01:20 她截图）：满八条时 roleJailRecentTalk 看两小时内最近 16 条聊天（他的和她的，去掉内心和隐藏指令）提到过小黑屋，就算这条回复说的是小黑屋；另认「进来。」「现在进来」「替你/给你开门」「门开了」，「不管/不论/无论」不算否定。roleJailAnnounced(text,c) 第二个参数是角色，所有调用处都要传；不传就不看前文。tests/grudge-jail-natural.test.mjs。

## 一键清空所有数据保留形象工作室（CLEAR_ALL_KEEP_STUDIO_V1，2026-10-22）
- 「我的形象工作室」挂在当前账号（S.me.accounts 里 id 等于 S.me.active 的那个）的 imageStudio 上，userImageStudioContact 找不到账号就返回空，按钮没反应。
- clearAllData 现在保留每个账号的身份资料（id、名字、微信号、头像、人设、签名、城市、年龄、成年确认）和 imageStudio，余额账单照旧清掉；保留当前账号；角色保留字段加 imageStudio；清完立刻 initAccounts。图片清理按 S 里的引用保留，所以照片也留下。
- 改清空时，凡是挂在账号或角色上的设定都要想一下该不该留。tests/clear-all-keeps-image-studio.test.mjs。

## 聊天被拦住、小黑屋、记忆、剧场、外卖等第一批修复（2026-10-30）
- SKY_SYNC_NO_BLOCK_V1（仅私人 app.js）：回复先生前 skyPrepareBeforeReply 调 NorthSkyRoleSync.preparePhone，失败接住、最多等 4 秒，超时后它在后台继续，迟到的失败也接住。以前直接 await，网络断开抛「Load failed」整轮回复放弃，诊断显示「未到模型请求阶段或已被其他流程接管」。任何回复前的附加步骤都不许让回复整轮失败。
- TURN_ERROR_RECORD_V1（两份 request-diagnostics.js）：aiReply 的 catch 调 chatRequestDiagnostic('turnError',…) 把出错原文记到这一轮，诊断显示「还没请求模型就出错：…」。
- JAIL_LATIN_NAME_V1：jailHasLatin/jailBadOutput/jailChineseOnly 带角色参数；她和角色名字、OK/App/iPhone 等不算英文；没有中文或英文词达 4 个才算坏回复；用不了时 toast 让她再说一句，不再塞固定台词。
- MEMORY_MANUAL_ROLE_VIEW_V1：memoryManualAdd/memoryEditAt 按角色视角原文保存（rolePerspective），提示词列记忆用 memoryText。
- THEATER_GUEST_BUDGET_V1：多人剧场其他角色 max 至少 offlineReplyBudget（与主角相同）。
- FOOD_PLAN_LENIENT_V1：northRolePlan 份数默认 1、坏规格丢掉、一定搜角色点的名字，只有完全不可用才失败。
- VISION_NO_SUPPORT_MSG_V1：visionErrKind 认出「不支持图片」返回 no_vision；visionPlainError 统一给聊天显示。
- TRANSFER_NOTE_DETAIL_V1：转账详情收款时间下面加「附言」行（.wx-transfer-detail-note 可换行）。
- MOMENT_LONG_TEXT_V1：cleanMomentBody 改 trimSentence(…,500)，生成 max 700（抖音 cleanDouyinBody 仍 140，未动）。
- PHOTO_ALBUM_IMAGE_RETRY_V1：相册图片 onerror 调 photoAlbumImageRetry，按 data-album-ref 或 data-stored-src 重读一次。

## 第二批：闹钟、音色页、圆形箭头、主屏玻璃、网页图标、生日（2026-10-30）
- ALARM_ROW_V1：闹钟列表行用 .alarm-row/.alarm-tag/.alarm-sw/.alarm-del（glass-theme.css 末尾），不再借用 .tag/.sw；开关是 button role=switch。
- VOICE_TUNE_ROW_V1：音色页「API音色使用上面的语速和音调」改成 label.voice-tune-row，不再用列表行 .it（.it 在弹框里会和下一行重叠）。
- COHAB_TAP_ROUND_V1：.cohab-tap-next 40×40、圆角 20px；液态玻璃按 borderTopLeftRadius 画镜片，写像素不要写百分比。
- HOME_GLASS_KEEP_V1：lgResumeRedraw 在 visibilitychange/pageshow 时清 _lg.cache、清 #homeDesktop 镜片的 lgKey、复位 _lg.failed 再 lgSoon。
- 网页图标：icon.png 换成私人版 AppIcon 缩到 512，小手机.html 里 icon.png?v=337（只改网页壳，私人原生图标不动）。
- BIRTHDAY_V1：c.birthday（编辑角色性别下面，type=date）和 S.me.birthday（个人资料「生日」）；birthdayPrompt 分开写「你自己的生日」「她的生日，不是你的」；birthdayCareTick 在 checkCalendar 末尾：她生日当天、holidayCareWindow('生日') 内，开了主动消息的角色各一次——情侣角色走 holidayCare(…,{birthday,profile})（纪念日里已有生日就不重复），其他角色走 birthdayCare。一键清空保留两种生日。
- 报备按钮（第 4 项）：电脑手机尺寸触屏模拟能正常开始报备，iPhone 模拟器 Safari 能打开页面，需她同意模拟器访问后实点，未修。

## 第三批：生日按钮、共同生活语音记忆与模型、通话语音等待、真实定位（2026-10-30）
- 个人资料「生日」点不动：wechat-me.js 包在函数里，新函数要挂到 window；tests/batch2-ui-birthday.test.mjs 检查个人资料每一行调用的、在本文件里定义的函数都挂了。
- COHAB_VOICE_CHUNK_SUMMARY_V1：共同生活语音结束时 summarize 按每 80 句一段分别总结（末段不足 20 句并入前段），每段一条「【共同生活语音·第k/n段】」记忆；短的仍一条。以前整段一次发、只留一条 320 字，她 10-25 那段 1054 句。原话隐藏条目仍写进共同生活记录，微信能看最近「上下文条数」条；按日期删除共同生活记录会连这些一起删（她现在只剩 10-27 以后），语音记录 voiceLog 不受影响。
- COHAB_VOICE_MODEL_V1：callAI 在 _call.cohab 时用 cohabVoiceModelOpt（共同生活设置的回复模型；路线选了具体路线就用它，跟随时仍用角色微信路线）。单次约会没有自己的路线设置，跟着角色路线。
- TTS_CALL_TIMEOUT_V1：ttsArr 通话中（_call.state active，含共同生活语音）每次 30 秒、最多 2 次，平时 60 秒；fish-mcp.js 的 rpc 和音频下载用 fetchLimit。以前外置每次最多 190 秒×3 次，会员登录完全不限时。
- COUPLE_REAL_LOCATION_V1：companionRealAwayFact——情侣角色、定位授权开、定位 30 分钟内、设了家且不在家时，在 cohabWechatPrompt、roleOnlineLiveStateText、cohabSystem 的共同生活状态后写明她的真实位置。
- 第 12 项虚拟 App 关联变回去：她手机上 11 个关联都对得上 iPhone App；一个小手机 App 只能关联一个 iPhone App，再关联别的会顶掉前一个。原因未确认，未改，等她说具体是哪个 App、变成什么。
- 更正 TTS_CALL_TIMEOUT_V1：她不接受「没声音直接跳过」。最终是每次请求最多 60 秒、到时间自动重试、最多 3 次，不按通话缩短。
- TTS_DOT_V1：通话（renderCall 名字后）和共同生活语音（.cvr-title b 名字后）的小灯 .tts-dot；ttsArr 在通话中计数 _ttsPending，>0 时 .busy 红灯 1 秒一闪，否则绿灯常亮。她不要文字提示。
- COMPANION_MULTI_BIND_V1：一个小手机 App 可以关联多个 iPhone App。companionBindExternal 只去掉同一个 iPhone App 的旧关联；companionDispatchBound 对每个关联调用 companionDispatchBoundOne，小手机那边只改一次（_skipInternal）。companionBindingForInternal 仍返回第一个，供只需要一个的地方用。

## 单次约会模型配置、诊断与点开的框（OFF_MODEL_CONFIG_V1 / OFF_MODAL_GLASS_V1，2026-10-30）
- 约会设定里有「对话模型」（主模型＝原规则 / 跟随微信角色 / 副模型）和「对话 API 路线」（跟随微信角色路线 / 路线一到四），存在 offData(id).settings；offReplyAux、offReplyRouteIndex。纠错候选仍 aux:true，走同一条路线。
- 以前：网页版用 roleChatRouteIndex(c)+主模型；私人版 offAI 根本没传 routeIndex，用的是微信全局当前路线，角色单独设了路线时会走错——这是她说的「换了路线却走另一个」。现在两版都按设置走，默认跟随角色路线。
- 每次请求带 cohabDiagnostic:{hostId:'off:'+id}，cohab-model-diagnostics.js 的 offModelDiagnosticOpen 读这些记录；app.js 里用 offModelDiagnosticShow 转接（onclick 检查要求函数在 app.js 里有）。
- 单次约会里点开的框和共同生活一样套 cohab-glass-modal（cohabGlassSkin 不再要求 _off.mode==='cohab'）。
- WS_HEALTH_LAST_V1（仅私人 private-couple-windowsill.js）：窗台热茶卡片以前只读 companionRoleDataState()（只在角色查手机那一会儿有值），平时永远「没同步过来」；现在回退到 companionState().health（保留上一次心率），并写「心率测于…」。
- SPY_REFRESH_COMPLETE_V1：查他手机刷新的 chatAPI 加 complete:true，被长度上限截断时自动续写一次再解析。私人版同样加。网页版具体是哪个模型写不完未核实（两版代码相同，差在各自设置）。

## 真人好友的流量（PF_LOW_TRAFFIC_V1）

现在：真人好友走 menkou 项目（所有用户共用）。默认省流量：
- 同步间隔 phoneFriendPollDelay：真人好友聊天/群聊页 2.5～8 秒（不变）；好友列表页 30 秒；mgroom 页 30 秒～3 分钟（不变）；其他页面有好友/群/待处理申请时 5 分钟，什么都没有时 30 分钟。
- 在线心跳（上传自己的资料和头像）：私人版 pfEnsureForSync、网页版 pfEnsure，只在真人好友相关页面（pfOnFriendPage）或打开实时接收时上传；第一次注册和主动改资料照常上传。
- 线路探测 pfTransportRoute 缓存 30 分钟（失败会清空重探，所以安全）。
- 真人好友页的「实时接收消息」开关（S.settings.pfRealtime，phoneFriendToggleRealtime）打开后恢复原来的节奏（其他页 30 秒～3 分钟、微信页 6～30 秒、心跳 1～2 分钟、探测 1 分钟）。

踩坑：2026-10-30 查到 menkou 一小时 1.8 万次请求，大头是 phone_friend_sync（每次带全部好友头像）、upsert_profile 心跳、空查询 search 探测；停在微信页也一直在同步。服务器那边「头像没变就不重发」暂未做，先在客户端降频。切回前台只重置「越等越慢」，不会立刻同步。

验证：tests/pf-low-traffic.test.mjs（两版，旧代码失败）；tests/v1732-friend-sync-backoff.test.mjs 改为在实时模式下检查原节奏。核对到：2026-10-30。

## 小黑屋选项、生日主动祝福、查他手机刷新读取（2026-10-30）

- JAIL_CHOICE_HISTORY_V1：jailChoose 把她点的答案存成 {who:'me',text:选项,choiceQ:题目}，jailAI 的历史里写成「（回答你的选择题「题目」）选项」；给角色的提示不再写出选项原文。jailEchoKey 去掉角色开头只是复述选项的那句（全是复述时至少留一句）。以前题目和答案都不进记录，角色只看到「她点了某某」就复述。
- BIRTHDAY_ONLINE_V1：checkCalendar 里 birthdayCareTick 排在 `if(h<9)return;` 前面；情侣角色不看主动消息开关（普通角色仍要开）；roleOnlineProactiveBlocked(id,{ignoreBusy:true}) 只给生日跳过「忙」，roleBusyDeferReply 用 birthdayCareNote 不把生日祝福延后；切回前台 1.5 秒后检查一次。每个角色当天只发一次（_calFired）。线下见面、共同生活在一起、专注模式、通话中仍不发，结束后的下一次检查再发。
- SPY_PARSE_LENIENT_V1：spyRefresh 先严格读，失败再 spyParseLoose（去 <think>、代码块、前后的话；被截断时 spyJsonRepair 切到最后一个完整位置并补齐括号）；JSON 没写完时 spyContinueJson 再接着写最多两次（每次 3000）；仍失败 spyFailWhy 说清是空内容/没写 JSON/只写了思考/写到一半/格式不对，spyRawKeep 留原话，查手机设置里出现「看模型原话」（spyRawShow）。原话只存在内存里，不保存不上传。

验证：tests/jail-birthday-spy-1030.test.mjs（两版，旧代码 14 项全失败）。核对到：2026-10-30。

## 角色写信不重复、朋友圈和 X 不发微信里的话（2026-10-30）

- LETTER_NO_REPEAT_V1：genLetter / genMoodLetter 的提示加 letterPastPrompt（今天的日期，信末日期只能写今天；他最近 3 封信的标题和开头）。genLetter 写完用 letterRepeatOf 和他写过的所有信比对（S.mail 里他的信和回信、发件箱里她回信时存的 originalLetter——所以收件箱删掉的旧信也算）：标题相同或两字片段重合 ≥60% 就重写一次，还像就返回 false（scanMail 把当天次数退回）。按心情拆信写不出来时不再塞固定的话，提示没拆开。
- 原因：mail-outbox.js 的 mailInboxPrompt 每次请求都带上她最近 8 封来信，其中 originalLetter 和 myReply 是他旧信的全文；她回过某封信后，写信时角色照抄那封，连落款日期都抄。删收件箱那封没用，因为发件箱存着副本。**聊天用的 mailInboxPrompt 没有改**（她私人版聊天正常，不动聊天看到的内容；角色回信 mailReply 也另外带了原信全文）。
- SOCIAL_NOT_CHAT_V1：roleMomentGenerate / roleTweetGenerate 的提示加 roleSocialPublicRule（公开动态，不是微信，不要接着聊、不要对她叮嘱或道晚安）；写出来用 roleSocialChatEcho 和他最近 30 条微信回复比对（整段或单句重合 ≥75%，或包含他说过的一整句），像就重写，两次都像就不发。不是逐字照搬、只是语气像聊天的情况挡不住，靠提示。聊天里角色自己发的 [发朋友圈|…] 指令不受影响。

验证：tests/letter-social-repeat-1030.test.mjs（两版，旧代码 10 项失败；「聊天用的来信提示没有改」一项新旧都通过，守住不动聊天）。核对到：2026-10-30。

## 查他手机走角色线路、朋友圈不发拒绝回答（2026-10-30）

- SPY_ROLE_ROUTE_V1（她定的规则）：查他手机刷新、续写和日记用 spyRouteOpt(c,useAux)：routeIndex=roleChatRouteIndex(c)（角色独立路线，没设就是默认路线，和聊天一致），independentRoleModel:true；「查他手机·刷新用副模型」开着就用这条线路的副模型，没填副模型就用它的主模型。以前不传线路，用设置里当前选中那条线路的副模型，角色单独配线路时对不上（群里用户：设了副模型，站子记录却是主模型）。
- SOCIAL_NO_REFUSAL_V1：roleMomentGenerate / roleTweetGenerate 写出来是拒绝回答（isRefusal，比如 I can't discuss that）就重写一次，还拒绝就不发。模型拒绝本身是对方人设内容触发了模型安全限制，程序管不了。

验证：tests/spy-route-social-refusal-1030.test.mjs（两版，旧代码全失败）。核对到：2026-10-30。
- ROLE_ALBUM_SAVED_V1（她要求）：查他手机里的「图库」（photo-album.js 的 renderRolePhotoAlbum，读 photoAlbumRoleLikedRows）以前只收他点过赞的照片；现在他用 [存共同相册] 收藏的（row.savedBy 是他）也收进来。大图里的红心只给点过赞的（photoAlbumRoleLiked）。她自己上传、他没收藏也没点赞的照片不放。旧的文字相册 spyAlbumHTML 已不用，别改错地方。验证：tests/spy-route-social-refusal-1030.test.mjs 末尾一项（两版，旧代码失败）。

## 调用记录与副模型使用清单（MODEL_CALL_LEDGER_V1，2026-10-31）

现在：设置 →「网络连接」最下面「调用记录与副模型清单」。
- 全部调用记录（modelLedgerOpen）：读 request-diagnostics.js 的 listAll()，本机最近 200 次模型请求，每条有功能名、角色、线路、主/副（副模型没填时写「副模型没填·用主模型」）、模型、结果、耗时；可按功能、线路、只看失败筛选；点开 modelLedgerDetail 看明细；顶部可展开「当前线路配置」（每条线路的主/副模型和在用的角色）。
- 功能名：chatAPI 入口 modelFeatureOf 读调用栈，按 MODEL_FEATURES 表（函数名 → 功能）认；同名函数写成「文件名:函数名」；表里没有的记成「其他（函数名）」。写不完自动接着写（chatResultText / spyContinueJson）标「（接着写）」。加了新的调用模型的功能，就往表里加一行。
- 副模型使用清单（modelFeatureListOpen）：每个功能一个开关，打开用副模型、关掉用主模型；只把拨过的存进 S.settings.modelFeatureAux，没拨过的按原来的做法（modelFeatureSeen 记下原来用的是主还是副，见过主模型就算主模型；查他手机跟 spyAux、游戏跟 gameUseAux）。开关在 chatAPI 里排在游戏/线路页面规则之后生效（modelFeatureApply）。
- 功能自己已有主/副切换的不放开关，表里第 5 项写一句「在哪里切换」（她 2026-10-31 定的：里面能切换的不要加）：微信聊天、通话、共同生活、单次约会、查他手机（刷新/日记，设置→角色、时间与消息）、微信/共同生活/单次约会的总结、游戏大厅那组游戏（游戏大厅右上角按钮）、角色扮演对话（单次约会设置 offAux）、小黑屋对话（情侣空间 jailAux）。清单里残留的旧设置对这些不起作用。主模型失败后改用副模型的补救照旧。
- 漏登记检查：tests/model-call-ledger.test.mjs 扫两版所有调用 chatAPI/aiGen/dyAuxChat/offlineReplyChatRequest 的地方，包住它的函数不在表里就报错（发布前必过），并检查两版功能表一模一样。加新的调用模型的功能时，在两版 app.js 的 MODEL_FEATURES 里加一行。
- 2026-12-04：共同记忆功能同时登记 jointMemoryModelRun 与 jointMemoryManualStart；手动询问角色是否愿意查阅也计入原功能，跟随角色模型，不增加副模型开关。
- 辅助模型那段提示字改成指向这个清单。

验证：tests/model-call-ledger.test.mjs（两版，旧代码 12 项全失败）；真开两版截图检查过记录、明细、线路配置、清单。核对到：2026-10-31。

## 公开 North：虚拟 App 关联真实 App 不再变回去（PUBLIC_NORTH_BIND_REPAIR_V1，2026-10-31）

- 公开版（网页 + 公开 North App）读回手机状态走 public-north-runtime.js 的 apply()，它接管了 companionState。以前 apply 直接用新 App 列表顶掉旧的，不像私人版那样调用 companionRepairBindings 按名字/外置编号把关联接回去；North 那边 App 编号一变，关联就对不上，看起来像「变回去」。读到一次 linked=false 还会把 st.bindings 全清空。
- 现在：没连上只暂停 roleAccess 和后台授权、保留关联；连上时先 companionBindingBackupRestore（关联空了才从本机备份补），再 companionRepairBindings(st, 旧 App 列表)。和私人版 companionApplyServerPayloadV7 的做法一致。
- 只改根目录 public-north-runtime.js；私人包里那份同名文件不动（私人原生环境里它不生效）。
- 验证：tests/public-north-bind-repair.test.mjs（编号变了接回去、没连上不清空，旧代码失败；另守私人包那份没动）。核对到：2026-10-31。

## 信箱文件没加载时聊天不卡死（MAIL_FORWARD_GUARD_V1，2026-10-31）

- 群里用户：情侣角色聊天和生成 X 全部报「mailForwardHistory is not defined」，请求故障诊断写「还没请求模型就出错」。mailForwardHistory / mailForwardCard 写在 mail-outbox.js 里，app.js 的 msgToText 和聊天卡片直接调用（2026-10-04 起），没检查在不在。那个文件在他手机上没加载成功（多半是网页更新途中打开或网络断了一下；正常加载时两版都有这个函数），聊天里只要有一封转发的信，整理聊天记录就抛错，聊天、X、朋友圈全卡住。
- 现在两处都先 typeof 检查；不在时 msgToText 用 mailForwardFallbackText（主题、发件人、正文），卡片显示「转发信件：主题」。
- 验证：tests/mail-forward-guard.test.mjs（旧代码失败）；真浏览器里让 mail-outbox.js 返回空，旧代码复现同样报错，新代码两版聊天记录、角色说明、聊天页都正常。核对到：2026-10-31。

## 角色微信设置弹窗按钮分开（HIS_WX_SETTINGS_GAP_V1，2026-10-31）

- 登录角色微信后「我 → 设置」弹窗里「退出登录 / 无痕退出 / 取消」三个按钮直接排着，.btn 没有外边距，看起来三块粘在一起。现在和别的弹窗一样放进 `<div class="btns" style="flex-direction:column;gap:8px">`。两版 app.js 的 hisWxSettings 都改。
- 验证：tests/battery-remind-once-and-exit-gap.test.mjs（旧代码失败）；在私人版真实页面里打开弹窗，按钮间距量出来是 8 像素，截图给她看过。

## 电量低提醒同一次没电只发一次（BATTERY_REMIND_ONCE_V1，2026-10-31）

- 她截图：情侣角色 11:05 和 11:25 各发了一遍一字不差的「宝宝，5%了……」。电量 5% 提醒有两套：手机里的 companionAutomationMaybeSend（同一次没电一次，充电或回到 10% 以上算结束），后台服务器 phone-role-push（一天一次，看手机同步上来的 criticalBatteryLow）。两边互相不认得对方发过的：服务器先发了，手机打开后照样再发；手机发了还没同步上去，服务器也可能再发。而且电量这类设备提醒的说明不是以「这是一次【主动消息】」开头，没走 initiativeRecentlyRepeated 那道「不许照抄」检查，模型照抄上一轮就原样发出。
- 现在：快照里电量回到 10% 以上或充电时记 criticalBatteryOkAt；服务器发来的消息记下 _rolePushTrigger。手机准备发电量提醒前，聊天里若已有这次没电期间服务器发的电量提醒就不发；收服务器电量提醒时，若手机这次已经提醒过就丢掉，否则记作已提醒。设备提醒也走「不许照抄」检查，被拦下的照样算已处理（不会每轮重新调模型）。
- 规则（她确认过）：同一次没电只提醒一次；充上电或回到 10% 以上后又没电，会再提醒；服务器那边仍一天最多一次，同一天第二次没电只有小手机开着时才提醒。
- 服务器代码没改（它本来就看 criticalBatteryLow 和照抄检查），不用重新部署。
- 验证：tests/battery-remind-once-and-exit-gap.test.mjs（旧代码失败）。没在真手机上等到电量 5% 实测。

## 角色点外卖店里没有就编一单（ROLE_FOOD_INVENT_FALLBACK_V1，2026-10-31）

- 她截图：角色要点「南瓜款和幽灵款」两个蛋糕，聊天里出现「外卖暂时没有下单成功：商品或规格方案未通过校验」。编单那条路（northRoleVirtualReceipt）很严：两样东西分属两家模拟店、或者写的价格规格对不上本机菜单，northRoleFoodCard 返回空，整单失败；真人菜单里有相关商品但模型挑不出合规方案，也直接失败。
- 现在：编单时严格卡片做不出来，就用 northRoleLooseFoodCard 按角色写的名字、店名、价格（没写就 28 元）编一张模拟卡片；多样东西分属不同店也合成一张卡。真人下单在挑商品、核对规格这一步没过（stage 为 selection / planning），没付款的话也改为编一单。
- 不改的：网络、超时、接口出错照旧如实报失败（老测试 never converts network errors to virtual orders 守着，让她能重试真实下单）；余额不够、付款中或结果不确定、她分享的真人店铺（catalogOnly）照旧提示。
- 验证：tests/north-market-social-orders.test.mjs 新增 3 条（NORTH_ROLE_TEST_OLD=1 跑旧代码 6 项失败）。

## 生成失败的空语音点一下就重新生成（VOICE_TAP_RETRY_V1，2026-10-31）

- 她说：Fish 登录掉了以后角色语音听不了，也没法重新生成。语音开始生成时会给消息打 _ttsLoading / _ttsTask，这两个字段会跟着聊天存下来（_ttsTask 存成 {}）。生成失败、中途关掉小手机，标记就留着；playVoice 看 voiceTtsPending 为真直接返回，编辑语音也说「还在生成」，空语音再也点不出声。
- 现在：voiceTtsPending 只认这一页里真的在跑的生成（_ttsTask 是 Promise，或 scheduleVoiceWarm 排队中的 _voiceWarmLive）。warmVoiceMsg 遇到旧的 {} 任务对象就丢掉；失败冷却里提前返回时撤掉生成中标记。她亲手点空语音时清掉失败冷却，立刻重新生成；真的正在生成的不会重复发起。
- 验证：tests/voice-tap-retry.test.mjs（存过再读回的空语音，旧代码点了没反应、失败）。

## 语音条放完才静止（VOICE_BAR_FOLLOWS_AUDIO_V1，2026-10-31）

- 她说：角色语音没放完，语音条就不动了。以前点语音时给语音条加 playing，再按 min(9 秒, 估算时长+0.8 秒) 定时去掉，和声音真实播放无关。
- 现在：点语音（playVoice、聊天语音条、短信语音）和生成好后自动播放都先 voiceBarWant(id)；playUrl 的 audio 收到 playing 才 voiceBarStart，ended / pause / error 或被别的 playUrl 顶掉就 voiceBarStop；Web Audio 兜底（playBuf）用 onended，系统朗读用 onstart/onend；生成失败没声音可放也停。兜底 70 秒没结束事件也停。重新画聊天时语音条模板和 refreshVoiceBubble 按 voiceBarActive 保持在动。
- 验证：tests/voice-bar-follows-audio.test.mjs（假音频：开始才动、放完才停、出错或被顶掉停，旧代码失败）。没在真手机上听过长语音。

## 角色拍照风格：生活抓拍·不露脸（ROLE_PHOTO_CANDID_V1，2026-11-01）

- 她说：角色每张露本人的照片都是拿手机拍照挡脸，太死板；不想露脸，想要手、身体局部、背影、侧影这类真实鲜活的随手拍。没开角色形象时旧写法在三层推向手机挡脸：charImgPrompt 的构图锁和「人物构图优先选：手机完全遮脸的自拍/对镜自拍」；sanitizeRolePhotoScene 把描述里的「自拍」改成「手机完全遮住脸的对镜自拍」、「露脸」改成「手机完全遮住脸」；genImage 最后的英文 hidden 规则要求 phone fully covering the face、尽量别裁掉头。聊天照片在没开形象时 genOptions 为 null，genImage 根本不知道是哪个角色（这就是以前「开了开关还走旧写法」那类岔子的来源）。
- 现在：角色功能 → 聊天与主动 →「发送图片频率」下面新增「拍照风格：生活抓拍·不露脸」开关（c.photoStyle='candid'，默认关），开启后出现「身体特征」（c.photoBody，只写手、身材、常穿的衣服，最多 300 字，多行输入框）和「试拍一张」（rolePhotoCandidTest，只弹预览，不进聊天，每次扣一次生图）。
- 开启后的照片说明由 rolePhotoCandidPrompt 单独生成，不经过 charImgPrompt 的旧段落和 sanitizeRolePhotoScene；每张从手部特写、身体局部、背影、逆光侧影、他的视角、影子倒影里挑一种（描述里点名了就用点名的）；带上身体特征、场景逻辑锁、男性人物锁和真实感说明。
- 保险有三层：聊天照片 genOptions 一定带 roleId 和 photoStyle:'candid'；照片说明开头带标记【拍照风格·生活抓拍不露脸】；genImage 只要设置项、标记、角色开关任一命中，就把 faceMode 换成 'candid'（新的英文 CANDID 规则，不靠任何东西挡脸、不对镜自拍），并用 rolePhotoCandidStrip 把正文里残留的旧写法整句删掉（聊天里存着的旧照片说明重试时也一样）。聊天模型的说明（buildSystem 的遮脸硬规则、roleImageStudioRoleLine）开启时换成生活抓拍说明。朋友圈 / X 配图走 genImage 带 roleId，同样被换掉。关掉开关，所有路径与原来逐字一致。
- 没改：形象工作室开启且允许露脸的角色，开启生活抓拍后仍不露脸，但形象参考图照样带上；婚礼游戏的照片有自己的写法，不受这个开关影响。
- 验证：tests/role-photo-candid.test.mjs（经真实 genImage：开了以后哪怕给旧照片说明，发出去的文字里旧写法为 0；只有标记没有角色也认得；80 次至少 5 种构图；关掉与原来一致；旧代码全失败）。私人版真实页面：开关、身体特征保存、试拍弹窗都正常，截住发给出图平台的文字，旧写法 0 处。真实出图效果要她用自己的生图路线试拍确认。

## 角色功能页往下滑不再弹回顶部（ROLE_FEATURES_KEEP_SCROLL_V1，2026-11-01）

- 她说：装了 1.0.520 以后，角色「聊天与主动」一往下滑就弹上去。roleFeatures 页不在 renderScrollTarget 的名单里，任何一次 render() 都把滚动层换成新的、位置归 0；后台链路核验等结束时会对 roleFeatures 页 render()（开关拍照风格会触发 roleServerPushSyncSoon），所以她刚滑下去就被弹回顶部。电脑上用手指滑动模拟复现不出，因为没有那次重画；在页面里滑下去再 render() 一次即可复现（旧版归 0）。
- 现在：角色功能页的滚动层加 id="roleFeatureScroll"，data-render-scroll-key 带角色和分组（roleFeatures:角色:分组），登记进 renderScrollTarget；重画时停在原位置，切到别的分组从顶上开始。
- 验证：tests/role-features-keep-scroll.test.mjs（旧代码失败）；私人版真实页面：手指滑到 1444 后重画仍是 1444（旧版 0），切到「资料与记忆」是 0。

### 生活抓拍第二版（ROLE_PHOTO_CANDID_V2，2026-11-01）

- 她说第一版拍得丑、部位奇怪，以前的照片挺帅；她的人设写的是非常帅、精致、很壮、有肌肉，并给了一份别人写的「GPT 偏精致 2.5D 生图提示词」做参考（文档写明禁止二传二改、只能用在小手机生图上；网页代码公开，所以没有照抄原文，只借鉴思路：强调好看、肌肉线条、手的骨节和青筋、光线有变化、列出要避开的毛病）。
- 第一版丑的原因：丢了「帅气」，主体只写「成年男性」；人设只截前 80 字，写在后面的长相身材进不来（旧路径的 buildImgLock 也只认「高大|肩宽|结实|健身」，不认「壮、肌肉」，会默认「修长偏瘦」，这处旧路径没改）；构图里有「肩膀以下局部、膝盖袖口边缘、影子」这类模型拍不好的画面；还写了「允许虚焦、手抖、噪点、构图不端正」。
- 现在：rolePhotoCandidLook 从人设里整句挑出写长相、身材、手、皮肤的句子带入（最多约 240 字），写五官的句子换成一句「长相非常帅气精致」；构图只留四种（手部特写、下巴以下的上半身、背影、侧身逆光），每种都有中英文说明；主体写成 strikingly handsome、muscular build、大手骨节分明有青筋；画面质感写 iPhone 真实照片、主体清楚、背景轻微虚化、光线随时间地点变化不总是金黄；列出要避开的多指少指短指、手变形、肢体扭曲、奇怪裁切、塑料皮肤、过饱和、一直偏黄、颗粒重、拍糊、僵硬、拼图、文字水印。咖啡、饭菜、花这类不再变成空镜，改成他拿着；夜景、天空、天气、宠物或她明确只要景物时仍只拍景。
- 验证：tests/role-photo-candid.test.mjs 新增第二版检查（写在人设后面的「身材很壮、腹肌」能带入，五官句不带，照片说明里没有「虚焦、手抖」，咖啡有人、夜景无人）。真实出图需她试拍确认。

## 角色把发照片写成一句话时仍发出照片（PHOTO_LINE_RECOVER_V1，2026-11-01）

- 她说：角色发照片容易掉格式，变成一行以「我发了一张照片」开头、后面全是描述的文字。原因有两层：modelOutputUnfiltered() 恒为 true，角色回复（aiReply）和后台服务器消息（roleServerPushParts）都走「原样显示」路径，那里只认行首的 [图片|…]，其余一律当文字；另一条整理路径的 normalizeImageLine 也只认「……照片，画面是……」一种，且后台消息不经过它。
- 现在：normalizeImageLine 认「我发了一张照片，……」「发了一张照片：……」「（发了一张照片：……）」「*发了张照片* ……」「给你拍了张照片：……」「【照片】……」等；mergePhotoIntroLines 把「第一行只说发了照片、第二行是画面」并成一张；rawPhotoLine 在原样显示路径里只把确实是「发了照片+画面」的整行换成 [图片|…]，别的话一个字不动。两条回复路径和后台消息都接上。描述太短、是问句或只是聊天（「我刚发了张照片你看到没？」「给你看看」）仍当文字。
- 验证：tests/photo-line-recover.test.mjs（旧代码失败）；私人版真实页面用假模型走完整 aiReply 和 roleServerPushParts：10 种写法旧版 9 种变文字，新版全是照片，两句普通聊天仍是文字。

## 设置里的一键体检（HEALTH_CHECK_V1，2026-11-01）

- 她要的：出了问题能马上知道哪里坏了。设置首页「授权与数据」和「使用说明」之间加一行「一键体检」（绿色方块 + 心跳线图标，settingsLineIcon('health')），点进 go('healthcheck') 的单独页面；页面里每项不放图标，正常绿、需注意和未通过都标红，红色色块写「原因」和「怎么办」，完整换行。
- 检查项（HEALTH_ITEMS / HEALTH_CHECKS，两版 app.js 同一份）：版本与文件（每个附属 js 用 HEALTH_SCRIPT_MARKS 里一个只在该文件定义、且不是浏览器自带的名字确认已加载；6 个外卖店铺数据文件按 NorthBuiltinShops 里的店名确认）、本机存储（localStorage + 聊天库 imgPut/imgGet 读写、剩余空间）、网络（访问自己的服务器）、聊天主模型、副模型、识图（visionTestImage 四位码）、生图（真出一张 low 质量 1024 图）、角色语音（Fish 会员看登录和点数，再合成一句）、语音输入（麦克风权限）、联网搜索（jina 或用模型；失败时再试自己的服务器，用来说明是哪边连不上）、后台主动消息（只读 phone_role_push_status：推送登记、服务器开关、定时任务）。私人版另查云备份（account.backup.info）、和 iPhone 本体的连接（bridge.info）、伴生数据新旧（companionState 时间）；网页版另查是否从主屏幕打开、线上 sw.js 版本和本地是否一致、浏览器是否承诺长期保存。不适用的显示「跳过」。
- 「开始检查」逐项跑（每项有超时：生图 170 秒、识图和搜索 75 秒、其他 60 秒），每项可「单独测」，「复制结果」把整份报告复制成文字。只读，不改设置；会真的调用一次模型、出一张小图、合成一句语音。结果只存在内存里，不进存档和备份。
- 页面登记进 renderScrollTarget（healthscroll），检查过程中每项结束都会重画，位置不跳。
- 新加附属 js 时，要在 HEALTH_SCRIPT_MARKS 里给它登记一个只在它里面定义的名字；tests/health-check.test.mjs 会扫两个入口页面，漏登记或名字不唯一就失败。
- 验证：tests/health-check.test.mjs（两版真实页面从设置点进去、开始检查：401 原因不重复、搜索连不上的原因、红色原因被完整包住、往下滑后重画不弹回；旧代码失败）。另用假服务器跑过「坏」的情况：主模型 401、Fish 没登录、推送没登记、伴生数据 9 小时和 1 天没更新、一个附属文件没加载，原因都写对。真实线路要她在手机上点一次确认。

## 聊天卡片写歪时仍能认出、联网搜索自动备用（CARD_LINE_RECOVER_V1 / SEARCH_MODEL_FALLBACK_V1，2026-11-01）

- 起因：修照片变文字时，把转账、红包、位置、语音、文件、骰子的各种写歪格式经完整 aiReply 和 roleServerPushParts 跑了一遍（原话不过滤恒开）。大多数本来就认，发现三处：金额写成「¥520」「520元」时 parsePayCardLine 认不出，回退到 CARD_RE 后金额变 0，出一张 0 元转账；单独的「[骰子]」在原样显示路径不认（modelUnfilteredMessages 只认带分隔符的），显示成文字；卡片和话写在同一行（「[转账|520|爱你] 收着」或「收着 [转账|520|爱你]」）整行变文字。
- 现在：parsePayCardLine 允许 ¥/￥ 前缀和 元/块/RMB 后缀；modelUnfilteredMessages 把行首或行尾的卡片和话拆开（卡片照常出、话原样出），单独的 [骰子] 也认。口头说「我给你转了520」不会变成转账（涉及钱，只认卡片格式）。后台服务器发消息前本来就把 [语音|…] 改成文字，所以后台路径不会出现语音标签。
- 联网：webSearch 的 jina 请求失败（连不上、超时、报错）时，若配了聊天模型，用 webSearchModelFallback 让聊天模型查一次，结果前面注明「jina 连不上，以下由聊天模型回答，可能不是最新」；模型也失败就照旧报原来的失败。一键体检里的「联网搜索」仍直接测 jina，好让她知道 jina 本身通不通。
- 验证：tests/card-line-recover.test.mjs（旧代码全失败）；真实页面 20 种写法经完整回复流程核对。
\n
## app.js 由 src/app 拼出（2026-11-01）

- 量过：两个 app.js 各约 4.9MB、两万多行，97% 一模一样，以前每次修改都要两边各写一遍。现在源码放在 src/app/（42 个小文件，按顺序，每个以里面第一个函数命名，manifest.json 记顺序），scripts/build_app.py 把它们拼成两个 app.js：两版相同的行只存一份，不同的约 260 处在同一位置用 //@@ web / //@@ private / //@@ end 并排写。
- 改代码：改 src/app 下的小文件 → python3 scripts/build_app.py → 两个 app.js 一起更新，一起提交。直接改了 app.js 时用 --import 收回（拼回必须一字节不差才写）。tests/app-source-build.test.mjs 跑 --check。bump_version.py 先 --check、改完自动 --import。
- 实际加载的仍是两个 app.js，安装包、网页缓存、加载顺序都没变。小文件的分段和命名是按行数自动切的，以后可以再按功能重新分组。

## 测试共用工具和自动读版本号（2026-11-01）

- 量过：562 个测试文件里 188 个各自写了一份「取函数」小工具，51 个文件共 199 处写死了当前版本号，每次升版本号要改 60 多个文件。
- 现在：tests/_helpers.mjs 提供 read（FIX_TEST_OLD=1 时读 HEAD 旧代码）、fnSource、PRIV_DIR、BUNDLES，以及从程序本身读出的当前版本 REL（web / private / ios / 两个标签）和 vre(String.raw`…{WEB}…`)。50 个测试文件的 198 处写死版本号改成 REL / vre（自动转换；iOS 构建号只在 1.0.N、(N)、VERSION = N 这类写法里替换，\u 编码和 HTTP 状态码 524 不碰）。版本号故意改错一处时，这些测试照样报错。升版本号要改的文件从 63 个降到 13 个。
- 这次会话新写的 8 个测试改用共用工具；更早的测试不批量改，改到哪个区域顺手换。permanent-fix-guard 里的历史版本标签是档案，不改。

## 剧场拦截、挂断名字、主屏组件变黑第二次（2026-11-02，网页 v1875 / 私人 v1879 / iOS 525）
- THEATER_GUEST_INTERCEPT_V1（cohab-theater.js，两包同一份）：多人剧场来客/路人的请求（cohabTheaterActorItems）以前不带拦截记录，被纯英文拦截挡掉后正文无处可看；共同生活主角的 _offAudit 也是 null（life 时不建），主角走 cohabReplyCore 自己的 audit。现在来客请求用 roleInterceptDiagnosticTurn(主角,'cohab',…) 建记录，作为 roleInterceptAudit 带进 chatAPI，失败调 TurnFailure、成功调 TurnFinish（全部原样展示时不写记录，不会盖掉主角那条）。来客提示词原来没有任何语言要求，加了【语言】：简体中文，外语台词后括号附中文翻译。拦截规则本身（roleReplyAssertLanguage）没改。
- HANGUP_REMARK_NAME_V1（src/app/039）：hangupCall 的 endText 用备注名（没有备注用名字），例如「先生主动挂断」。只是显示文字，没有代码按这几个字解析。
- HOME_GLASS_MEMORY_V1（src/app/042）：HOME_GLASS_KEEP_V1 只在切后台回来时重画；她 11-02 又截到组件变黑、刷新就好。判断是 iOS 画布总内存用满：缓存 24 张大镜片加聊天气泡画布，新画布拿不到 2d 画笔，lgDraw 抛错、lgApply 失败，组件没有 lg-ready，露出私人版垫的实心黑底，而且没人再试。现在缓存 12 张、被挤掉/清掉/移除的画布宽高设 0 还内存（还挂在页面上的不动）；缓存复用前确认画布宽高不是 0、还拿得到 2d 画笔，不行就重烤（不读像素：tests 里 v1716 门禁禁止 getImageData，那是以前卡顿的做法）；烤不出来先清缓存再烤一次；lgHomeRefresh 失败后 0.6/1.2/…秒再试，最多 6 次；getContext 拿不到返回 false 不再抛错。没在真机上复现过，这是第二次修这个现象，若再出现，先让她说是在什么操作之后变黑的，再换方向。

## 角色视频「我眼中的你」（ROLE_VIDEO_V1，2026-11-02）
- 2026-12-03 ROLE_VIDEO_PLAYBACK_START_V1：控件/帧循环先就绪，performance单调时钟独立于音频；声音启动4秒上限、两路配音读取每条8秒上限，失败只降级当次声音，不删除/重做已存视频。迟到声音对齐当前镜头偏移；暂停、拖动、重播和无AudioContext仍工作。关闭取消等待/读取，播放器身份及音乐代次挡住旧异步结果。新增两端真实canvas/音频故障和迟到旁白对时回归，旧实现先复现失败。
- 文件：role-video.js（两包同一份，三个入口 HTML 都挂、sw.js 预存、体检标记 RoleVideo）。app.js 只有四处接口：buildPart 画卡片、msgToText / previewOf 的文字、sendText（私人版 wechatContinueUserText）里 RoleVideo.maybeStart(c,t) 命中后 scheduleReply(id,RoleVideo.replyNote()) 照常回一句。
- 触发：她发的话同时含「你眼里/你眼中/眼里的我/在你眼里」和「样子/视频/拍/什么样/怎样」。角色永远不主动发。同一个角色有一部正在做时不重复开。
- 流程：先在聊天里放一条 type:'rolevideo' 的角色消息（m.video 存状态）→ 写剧本（chatAPI，buildSystem(c)+提示词，角色自己的主/副模型，失败或剧本不合格换另一个再试一次）→ 配音（ttsArr，私人版是角色音色，网页版是配好的声音；没配就只有字幕，卡片上写「只有字幕」）→ 完成。进度：写剧本 0～38% 按时间估，配音 40～98% 按句数。失败原因（主模型：…／副模型：…）写在卡片里，有重试；做到一半关掉小手机，卡片显示「被打断」，重试接着做（剧本有了就只补配音）。
- 素材：collect(c) 用 msgs(c.id) 全部聊天（开机后长库已合并进 S.messages）。准确数字（双方条数、认识天数、聊过的日子、在一起天数、双方说「我爱你」「想你」、她的「晚安」「谢谢」「好累」、凌晨消息、通话、图片、转账）；按月份分时期，每个时期她的原话（按月平均挑，带情绪词的优先）、他的话、那个月的总结；全部记忆、小事簿、纪念日、她第一句话。提示词要求每个时期都要挑到、只用给的数字、只引用原话、1～3 分钟长短自己定、片名固定。
- 检查：镜头名不在清单里丢掉；数字跳动的数不在准确数字里丢掉；引用卡片、满屏飘字、记忆碎片、微信消息回放里不是原话的丢掉；第一个镜头必须是开场；少于 6 个镜头算失败。镜头上的字按清单截短。
- 画面：59 个镜头（24 氛围、6 生活片段、23 画面与文字含 3 个开场、7 情绪文字）+ 7 首配乐（去掉了「轻快」）+ 音效，全是 canvas 和 WebAudio，没有素材文件。视角：角色自称我，画面里角色的消息在右、她在左。共用文件里不能写她的名字，用 S.me.name。
- 播放：#rvPlayer 全屏，点画面暂停，进度条能拖，旁白说话时配乐压低。配音存 imgPut('__rolevideo_<消息id>_<第几句>')（两个下划线开头，不会被当成图片）。
- 测试：tests/role-video.test.mjs 两版真实页面走完整流程（含编的数字和非原话被丢、失败原因和重试）。样片页（她挑效果用）：https://claude.ai/artifact/TL1ewZJYAPX7wDf2fTv11A 。
- 2026-11-02 第二版：①提示词单列「开头和结尾」：开头三选一，结尾只能从 ENDINGS（两颗星、光点聚成字、信纸、心动、呼吸、低语、烟花、星空、上浮光点）里选，并说明每个是什么样；最后一个不是收尾镜头时，把剧本里最后出现的收尾镜头挪到最后，一个都没有就补「两颗星」。②角色配音不是普通话（ttsContentLang 不是 zh）时，旁白 say 用那种语言写、另写 zh 中文翻译（不加括号），字幕白色原文、下面一行小号蓝色中文，按宽度换行，放在进度条上面；镜头上的字仍是中文。③播放器左上角细线话筒：关上只停背景音乐（记在 localStorage rvMusicOff），特效声和旁白照常；右上角细线关闭，两个都没有底色。④放完以前不能重播（放完就暂停，再点只是取消暂停，时间还在最后，马上又停）；现在单独记「已放完」，点画面、▶ 或「重新播放」都从头放。⑤踩坑：私人包目录在 .gitignore 里默认不进版本库，role-video.js 前两次提交都漏了（装到手机的是工作目录里的）；已放行，测试里检查它在版本库里。
- 2026-11-02 第三版（ENDING_CHOICE_V2）：她和朋友各生成两次，结尾都是「两颗星」，分不清是他选的还是程序补的。现在：结尾清单每次打乱（ENDING_DESC 带说明），提示词最后加「写之前最后提醒」再说一遍结尾要从哪几个里按情绪挑；剧本里一个结尾镜头都没有时，单独再问他一次（endingAsk，只补结尾这一个镜头，同一条线路）；还没选才由程序补，从不用填字的 ENDING_PLAIN（两颗星、烟花、星空、上浮光点）里随机挑，并把他最后那句旁白挪过去。剧本里记 endingBy：role（他自己放在最后）/ moved（剧本里有结尾镜头但不在最后，挪过去）/ asked（再问一次后他选的）/ added（程序补的）。
- 2026-11-02 MESSAGES_CHANGED_V1：她重开小手机后，做好的视频显示「做到一半被打断」。原因：聊天多时存进大仓库 __messages，_imgReplacer 先比 messageArchiveStamp，指纹没变就不重存；指纹只看每个聊天头一条和最后两条的 id、时间、文字、已读等，看不出 m.video 变了。真实顺序是卡片出现 → 角色先回一句 → 她看到（已读，指纹变，存一次「制作中」）→ 一两分钟后视频做好，什么都没再变 → 没存上。现在 setState 改状态、写完剧本时 delete _heavyStamp.messages，下次保存整包重存。测试用「已读后先存一次」复现，旧代码存的是 making。之前没存上的视频剧本找不回来，重试要重新生成。
- 同样的风险：别的功能改已经存在的旧消息（不加新消息）时，也可能没存进大仓库，这次没查没改。
- 还没做：保存成视频文件到相册；照片缓推（用聊天里的照片）；真实模型写出来的剧本质量要她实测。

## 单次约会按现实时间、AI 群聊能编辑（OFF_REAL_TIME_V1 / GROUP_MSG_EDIT_V1，2026-11-02）
- 单次约会：邀请框去掉日期、时间、时段；约会设定去掉时间、时段两栏。offRealClock() 用 roleTimeParts 取此刻（会跟时区设置走），offRealTimeSync(o) 在 offlineSystem 和 offlineWechatLivePrompt 里每次刷新 o.when / o.daypart，所以聊得越久时间越往后走。o.when 的格式还是「YYYY-MM-DD HH:MM」，offMemLabel、查他手机的约会页照旧能读。时段的分法用原来的 dayPartNow（23 点以后算深夜）。
- AI 群聊：gMsgMenu 加「编辑」（文字和语音文字，角色说的也能改，按钮写「编辑（某某说的）」），gEditMsg/gEditSave 只改 content 并标 edited。菜单的「↗️ 转发」「↩️ 撤回」去掉 emoji。v917（2026-08-14）定过「AI 群的 AI 发言不能编辑」，这次她明确要能改，旧测试 v917-group-permissions 改成检查能编辑、没有 emoji。

## 真人店铺支付密码让情侣角色知道（MARKET_PIN_ROLE_V1，2026-11-02）
- commerce-ui.js（两包同一份）。「真人店铺支付密码」设置框下面多一块「让某某知道这个密码」：输入现在的密码 → northMarketRpc('pin',{p_old:v,p_new:v}) 请云端核对（改成同一个，等于不改；错了云端照常计失败次数）→ 对了才存 S.me.marketPinRole={pin,cid,at}。之后在这里改密码，存的跟着改。可以随时「不让他知道了」。
- 只给绑定的情侣角色。平时不进任何提示词；她在微信里跟情侣角色说的话里问到支付密码（支付/店铺/钱包…密码、密码多少/忘了/找回…），sendText 里 window.northMarketPinRoleNote(c,t) 给这一轮的回复加一条提示，带上密码并要求只在她问时说、不在朋友圈群聊别人面前提。
- 这是小手机里的云端钱包（余额只来自小手机里的发放），不是真实银行卡或支付账户。本机模拟支付密码不在这个功能里。

## 角色写信成功却没收到（LETTER_REPEAT_FAIR_V1，2026-11-02）
- 现象：群里网页用户「全部调用记录」里同一分钟两条「信箱·角色写信」都成功，信箱没信。她设的一天 5 封主动写信。
- 原因：LETTER_NO_REPEAT_V1 的 letterSimilar 用「两字片段重合数 ÷ 两封里短的那封」，只要他以前写过一封很短的信，新信几乎一定含有它大部分两字片段，就判重复；重写一次还「像」就 return false，整封扔掉、没有任何提示。
- 现在：letterRepeatOf 只看新信——新信的两字片段有多少出现在某封旧信里（旧信规范化后不足 60 字不比），或有一段一字不差。像（≥60%、24 字一样、或标题一样）→ 重写一次；重写后只有几乎照抄（≥85%、或 40 字一样）才不发，否则照常发出。不发时 NorthRequestDiagnostics.noteLatest('letter',…) 给那次请求加说明，「全部调用记录」里显示橙色「成功 · 没发出」，点开有「说明」。letterSimilar 本身没改（朋友圈/X 的 roleSocialChatEcho 还在用）。
- 验证：tests/letter-repeat-fair.test.mjs（旧代码 10 项全失败）；旧的 letter-social-repeat-1030 照抄两次不发、重写成新信照发仍通过。

## 主屏组件变黑第三次（HOME_GLASS_BLACK_GUARD_V1，2026-11-02）
- HOME_GLASS_KEEP_V1、HOME_GLASS_MEMORY_V1 两次都没好，按规矩不再猜，先拿证据。私人版组件没贴玻璃时底下是半透明深色（glass-theme.css 的 rgba(24,25,29,.2)），不是黑块，所以黑块应是「玻璃画出来就是黑的」，最可能是壁纸贴图是空的。
- 现在：lgDraw 画完用 GL 画布 readPixels 读正中 1 个像素（不用 getImageData，v1716 门禁不许），纯黑（rgb 和 <6、不透明）就不贴、删掉这张贴图让下次重读，返回 false 走 HOME_GLASS_MEMORY_V1 的自动重试；组件保持半透明。每次失败记 lgLog（localStorage lgDiag，最多 30 条）：black 纯黑、no2d 拿不到 2d 画笔、lost 画布被收走、wall 壁纸读不出。一键体检加「主屏玻璃」：7 天内有失败显示黄色和最近 5 次原因。
- 下一步：她再看到黑块或体检里有失败，截图一键体检这一项，按记录的原因修。

## 发文件给角色：刚发的看 2 万字（CHAT_FILE_FRESH_V1，2026-11-03）
- src/app 的 chatFileContextBody：文件后面还没有角色回复（chatFileFresh 在 S.messages 里找，不新建聊天）就给前 2 万字（CHAT_FILE_FRESH_CTX）；回过之后的轮次仍只带 4000 字（CHAT_FILE_CTX），省钱。存进消息的上限 CHAT_FILE_MAX 从 2 万提到 5 万。能读的格式没变：txt/md/json/csv/代码/Word .docx；PDF、旧 .doc、Excel、图片读不出。
- 验证：tests/chat-file-fresh.test.mjs。

## 真人店铺支付密码忘记后直接设新密码（MARKET_PIN_RESET_V1，2026-11-03）
- 她忘了密码，又因为「让他知道」要先输现在的密码，情侣角色从来没记住过，问他只会说不知道。
- 云端：supabase/migrations/202611030001_north_market_pin_reset.sql 新增 north_market_pin_reset(phone_id,secret,new)，只改调用者自己的钱包，清零失败次数；原 north_market_pin 不变。需要部署到云端才生效。
- commerce-ui.js（两包同一份）：改密码页加「忘记密码，直接设新密码」→ northMarketPinForgot/northMarketPinReset；设新密码、改密码时有「让某某记住新密码」勾选（northMarketPinRoleKeep），她关掉过就默认不勾（S.me.marketPinRoleOff）。问法多认：外卖密码、是几、来着、告诉我、提醒我、还记得……
- 拿到她手机的人也能直接改，但钱包只在小手机里用，用户同意。
- 验证：tests/market-pin-role.test.mjs（含 PGlite 跑云端函数）。

## 原文输出也认心声彩蛋（RAW_CARD_TAGS_V1，2026-11-03）
- modelOutputUnfiltered() 现在一直为 true，回复都走 modelUnfilteredMessages，以前只认语音/转账/红包/位置/图片/文件/骰子，[心声彩蛋|…] 被原样发成一大段文字（用户截图）。现在整行是 [心声彩蛋|…] 或 [要求报备/定位/照片|…] 时交给 lineToMsgs；不该发（三天冷却且不是她要的、和旧卡太像；查岗卡因 traitValue 恒为 0 一直不发）就整条不发。后台推送也走同一函数。
- 验证：tests/raw-card-tags.test.mjs。

## 角色回信收不到（MAIL_REPLY_LOOSE_V1，2026-11-03）
- 网页用户换模型后回信「成功」却收不到：mail-outbox.js 要求模型只回 JSON，模型在正文里直接写英文引号，parseObj 失败就丢掉，并且没有次数上限地每隔 90 秒～15 分钟自动重试，每次请求十几万 token。
- 现在 mailReplyParse 先按 JSON 读，读不出就按字段名（reply/subject/body/wechat）取内容；微信那句去掉方括号标记、限 240 字；最多自动试 3 次（MAIL_REPLY_MAX_TRIES），失败后 replyState='failed'、记 replyError，寄出的信显示「回信没写成」并有「再试一次」（mailReplyRetry）。
- 同一用户截图里的「[不执行]」：是程序私下确认锁/解锁的回答，被当成「微信纠正候选」放进上一轮拦截内容。现在确认请求用 roleInterceptAudit:null（CONTROL_CONFIRM_NO_AUDIT_V1），不进拦截列表。
- 验证：tests/mail-reply-loose.test.mjs。网页用户要等网页上线后才生效。

## 每天几封信又多写一封（MAIL_DAILY_INBOX_COUNT_V1，2026-11-03）
- 她设每天 1 封，他一天主动写来两封（她确认不是回信、礼物、心情信）。2026-09-24 已按「写成了才记账」的原因改成先占坑（cb153dcc），仍复发，说明计数 S._mailCount 还有别的被换掉/清零的路径（云恢复、存档合并等），没再去猜具体哪条。
- 现在 scanMail 在比较上限前，用 mailAutoTodayCount 数信箱里今天这个角色主动写来的信（同账号；不算 replyTo 回信、mood 心情信、type 礼物信），计数取两者大的。新写的主动信带 auto:true。
- 验证：tests/mail-daily-inbox-count.test.mjs（旧代码失败）。

## 通话里念出模型的英文思考（REASONING_TAGS_V2，2026-11-04）
- 用户截图：视频通话记录里一条条是 `<thinking>`、整段英文思考、`</thinking>`，再接正常台词。她现在用的模型把思考写在 `<thinking>` 标签里。
- 原因两处：通话（040 的 callAI → _callChat → callChatWithRetry）拿到回复后从不过滤思考块；微信的 wechatStripReasoningEnvelope 和 wechatReasoningLeak 只认 `<think>`，正则里的 `\b` 让 `<thinking>` 漏过去（微信这次没出事，多半是因为别的检查或模型在微信里没这样写）。
- 现在 roleStripReasoningBlocks（038）统一处理 think/thinking/analysis/reasoning：成对整块删；只有开头没结尾，从开头起都丢；只有结尾没开头，只留结尾后的正文。_callChat 的结果都过它；wechatStripReasoningEnvelope 改为调用它；漏思考检测也认 `<thinking>`。普通英文句子里的 thinking 不受影响。
- 角色扮演另有 rpVisibleReplyText（ROLEPLAY_REASONING_ISOLATE_V1），没改。
- 验证：tests/reasoning-tags-v2.test.mjs（旧代码 4 项全失败）。

## 气泡设置与方案库（BUBBLE_LIBRARY_V1，本地候选）
微信我→设置→气泡设置进入wxbubbles完整页面，不再弹框。wechat-me.js保存F().bubbleLibrary命名方案；编辑草稿与应用分离，深拷贝保存，未选角色应用全局，选择角色批量应用c.bubbleStyle；跟随全局只删除所选角色覆盖，其他角色原样保留。旧头像、形状、小图标、微光与语音翻译配色仍可编辑。原角色入口也跳此页，fallback仅用于模块未加载。tests/bubble-custom-color.test.mjs与NORTH_DAILY_FEATURES_PREVIEW实际双端页面验证。

## 特权卡仓库（TASK_PRIVILEGE_V1，本地候选）
- task-notes.js内维护：原定三项在生成批次时保存c.tasks.dailyRewardTaskIds，旧存档首次从非惩罚/非额外任务取前三个ID锁定。后续加任务、排序、自己勾小事均不改变资格；删除原任务不能冒充完成。额外3星保留，领取原礼盒星星时同时抽卡，每天只领一次。
- 默认和好35%、消气35%、熬夜25%、听话5%，不再提供概率设置页面；连续7次有效抽卡未出听话，第8次必中，抽到清零。移除设置入口不改既有概率数据与保底。
- S.taskNotes.privileges.accounts[actId()]内分owners.me与owners['role:'+id]，draws按自然日，actions按消息ID幂等，effects记录当次用途与期限。用户赠送时扣本人加目标角色；本人不能再使用送出的卡，其他角色和账号也不能越权使用。
- 卡片使用原gift消息类型加privilege元数据，由task-notes的buildPart/消息摘要包装画卡面。modelUnfilteredMessages两端与lineToMsgs调用相同纯解析，兼容全角括号/分隔符、卡片同行台词、多张卡；明确的“我打出一张听话卡，…”可恢复成卡，愿望、假设不扣卡。解析、后台收件预览不扣卡；真实消息已入历史后由显示/下一轮提示核验库存结算，同一消息ID只扣一次，库存不足显示未生效卡。
- 角色提示区分双方库存、说明稀有听话卡与具体用途，按人设决定是否用。和好/消气可缓和角色当下心情但不删记忆；熬夜卡一小时内不重复催睡，不清睡眠不足；听话卡只对应当前一个请求，不永久服从。卡片不操作真实支付或手机权限，不更改私人云。
- 任务到点通知/聊天共用标记；取消额外nudge逾期催促，任务普通提示明确不要每轮重复。原贴纸、星星、水晶球与真实照片验收保留。
- 四张卡面由内置imagegen生成，保存为assets/task-notes/privilege-{reconcile,calm,night,obedience}.jpg，两包相同。设计提示：竖向2:3、奶油水彩猫咪、圆角细金边、轻纸纹、少量星星与蝴蝶结，顶部/底部留白由程序叠加中文；和好粉色双猫捧缝好的爱心，消气薄荷绿递花，熬夜雾蓝月亮毯子热饮，听话香槟金双猫递星徽。生成原图保留在Codex生图目录，项目仅放压缩后的最终素材。
- tests/task-privilege.test.mjs覆盖冻结任务ID、每日一次、保底、赠送转移、越权拒绝、空用途拒绝、重开防重扣、标准与写歪格式；现有核心脚本NORTH_DAILY_FEATURES_PREVIEW=1走真实页面和实际aiReply，模型HTTP受控，非真实付费模型/手机验收。

- 同一确认窗口只可提交一次，重新打开才可继续；按窗口卡种/动作/账号核对，防止连点重复扣卡。旧消息快照的pending状态从持久化账本恢复，不重扣库存。最终全量5095项通过，双端功能页面错误0；私人真机与真实模型待验。

2026-11-07 用户视觉反馈：气泡设置主按钮与角色选中态改微信绿#07c160，颜色输入为32px圆形，含WebKit/Mozilla色块伪元素；不改保存的实际气泡颜色。聊天特权卡188px缩为140px；卡名/数量统一白字、柔和阴影与圆润字体，删除可见底部说明，保留title/aria-label中的用途和结算状态便于识别。四张既有插画不重生成，仓库卡面同步白字与去说明；不改库存、概率、消息结算与私人原生。专项10项通过，双端实际页面核对与预览结果随后记录；未提交/安装/推送。

2026-11-07 页面精简：按用户反馈去掉仓库的抽卡概率编辑区域及未再使用的保存接口/样式，奖励页删除重复的“查看卡片仓库”大按钮；原“我的→卡片仓库”入口保留。抽卡资格、实际概率数据、八次保底、库存和所有权不改。本地修改，未升版/发布。

## 记忆列表、搜索与总结进度（2026-11-09，本地候选）
- 用户暂停小事簿提取算法调整：lifeNotePrompt、lifeTopicOf和原记录选取顺序保持。搜索在中文组合输入期间只更新查询，compositionend后只刷新slResults，保留原输入节点、焦点和光标。
- 共同生活实际滚动容器是[data-cohab-memory-list]；删除/改星/清星恢复该列表位置，并修正top与scrollTop传参不一致。
- CohabVoice.log把已结束记录的删除按钮移到summary标题右侧，取消默认展开及冒泡；仍用原remove与确认，进行中不显示删除整通按钮。
- 微信新增只清2/3/4星，原低星范围按钮保留；共同生活和单次约会新增只清4星。单次约会复用offMemoryRemoveAt同步移除微信对应副本和历史记忆ID；原文不删，5星保留。
- 微信总结保存最近64条已总结消息ID作备用锚点；主锚点丢失先找最新幸存消息，仍无法核实时cursorUncertain暂停自动调用，手动重新整理须明确确认，旧记忆保留。自动/手动按角色+账号互斥；请求源消息及终点快照固定，新消息留给下次。共同生活summarySeq及约会summaryCursor不改，不保证反复聊同一件事永无语义相似条目。
- 解锁时间截图没有原始时间指令，用户找不到原对话；16小时时差原因未定。已核对JS毫秒/原生秒换算和本地Calendar代码，本轮不改锁定、原生或伴生，保留待证据。
- 新行为回归在旧HEAD复现失败，双端实际页面专项已通过：组合输入与节点保持、列表位置、准确星级、折叠通话删除。测试曾因高度相似文本被原有去重合并，已改用独立事实。完整回归结果记维护文档。


## 代码模型独立设置
主屏设置有独立绿色代码图标和“代码模型”一行，进入完整页面。src/app/010 的 codeModelConfig/FormValues/Save/SettingsHTML/Test/Request 使用 S.settings.codeModel，接口、密钥、模型、输出上限、思考开关/强度独立保存，不继承或覆盖聊天路线。保存不调用模型；只有点击测试才发一次请求，连点合并，结果写原状态节点，离页不重建页面。codeModelRequest 使用专属请求与诊断，截断或无正文不作为完整代码返回。微信前台私聊通过 src/app/035 codeTaskPrompt/Extract/Start/Run 接入[写代码|文件名|新建或原文件ID]多行协议，角色用自己的口吻描述需求，代码助手仅接收制作需求和必要原文件；没有部署私人云生成。生成按JSON part/offset/chunk/done分段校验，每段强制沿persistWechatMessagesNow持久化，正文完全独立于普通聊天上下文，仅文件ID/状态/摘要交给角色。单批最多12次调用，30万字符/120段硬上限，不自动重试错误；继续生成从已保存段开始，不在重开时自动付费调用。完成后才设置text，修改另存消息不覆盖旧版，按账号、角色、状态对象及源文件指纹核对迟到返回；同一源消息不重复下单。HTML可在网页文件查看器手动运行；sandbox仅allow-scripts且CSP禁联网/子框架/原生等，关闭弹窗移除iframe。用户看图确认后，私人版通过新增code.game.open入口打开PrivateCodeGameController：独立WKWebView、nonPersistent存储、空WKUserContentController，不注册原生桥。只检查新入口的main frame，原伴生接口权限不改；导航仅about主页面，媒体权限拒绝，关闭释放游戏视图。真实iPhone体验仍需安装后确认。
DeepSeek 官方接口由 src/app/004 chatCompletionBody 显式发送 thinking.enabled/disabled；开启时在正文额度外预留 low4096/high8192/max16384，总上限131072。只对 api.deepseek.com 的 DeepSeek 模型应用这项参数，其他厂商保持原请求。群聊 groupOutput 尊重对应路线的 maxTokens；无正文且 length 报 reasoning-budget，单人/合并不再以同额度自动重试，群里部分成功也显示此失败原因。心声摘要开关与接口思考开关仍分开。
测试：settings-pagination、reasoning-all-features、ai-group-reply-reliability、request-diagnostics、offline-timeout-lifecycle；实际双端页面预览复用 NORTH_CODE_MODEL_PREVIEW。帮助条目必须沿 WX_HELP 的 title/aliases/category/path/scope/answer 格式。

CODE_FILE_WORKFLOW_V1 测试复用 chat-file-fresh 与 NORTH_CODE_FILE_PREVIEW：双端真实aiReply→专用请求→三段文件→修改保留旧版→2.6万字符持久化重开；仅HTTP模型受控。生成代码只给专用模型，普通用户文件原有读取规则保留。浏览器预览没有验证真实付费模型质量或iOS运行隔离。

2026-11-10 本地候选，尚未发布：三个问题一起排查。
- 玻璃：用户证据为后台回前台间歇黑块，体检七天持续报红。确认 lgSwipeFrame 直接重画失败不撤旧画布，lgBake 失败的临时画布未释放。补失败撤图并调度有上限的重绘，回前台先撤旧图；lgHomeRefresh 记本次完成状态，体检区分历史失败与最近成功，不再承诺绝不会黑。未改磨砂/高光配方；真实iPhone长时间后台仍待验。
- 伴生：普通原生“状态”只回实时电量，不含定位/屏幕时间；JS刻意保留旧数据。私人前台沿原队列、授权开关及性能保护，数据超过30分钟才补读已有定位/屏幕接口，失败尝试至少间隔15分钟；不增加HealthKit读取、不改Swift/原生桥/后台。按状态对象隔离冷却。体检尊重关闭权限，不拿电量轮询的lastSync冒充屏幕数据时间，不宣称角色一定看到旧数据；屏幕采样时间变化也要保存。
- 网页切角色卡住：根因未证实。用户诊断为v1908主屏入口与v1850 Safari；旧会话连续11次ReferenceError，原诊断只识别少数脚本且忽略ErrorEvent文件/行号。补Safari错误分类、脚本白名单字符过滤后的文件名/行号回退、输入框点击命中/焦点与切换阶段；不收集错误正文、聊天文本、角色身份、密钥或URL。没有凭猜测解除锁定或重置聊天；仍需故障设备复现的新诊断。
- 旧实现验证：新增玻璃两类行为、Safari来源诊断、前台聊天中伴生补读回归均先失败；修改后专项通过，完整门禁结果随后追加。
- 用户新增但明确低优先级的待办（本轮不混入修复）：收藏增加文件分类，可收藏角色文件/小游戏并运行，需截图；任务便签加小事可指派角色，指定日期时间、合理随机完成、关闭后重开补处理、发文字/照片完成卡；朋友圈右上角+增加按本人/指定角色/全部批量清除并确认。每日原定三任务抽卡资格不可受指派角色任务影响。

2026-11-10 验证补充：坏画布撤除也从_lg.cache移除，滑动恢复最多重试6次。完整5160/5160与普通/查岗双端聊天门禁通过；真实手机后台恢复、原生数据补读及网页故障用户复现待验。本地候选未发布。


## 文件收藏、角色小事与朋友圈批量清除（2026-11-10）

文件收藏：wechat-me.js 的 wxFavoriteAdd 接受完整 file，收藏内独立保存 name/text/size/format，文件正文不拼入普通聊天上下文。未读完、截断、代码任务未完成时不收藏。wxFavoriteFind 导出供 chatFileFind 的 __favorite__ 入口使用，按当前微信账号读取；文件筛选可直接打开、复制全文、下载，HTML 复用 codeFileRun 隔离运行。收藏副本不依赖原消息，修改仍从原聊天发给角色；不改变已有原声收藏和转发来源语义。两个模块及 CSS 同步私人资源，原生窗口与桥不改。

角色小事：task-notes.js 的 S.taskNotes.assigned 独立于 items/c.tasks/每日三任务奖励，保存 account/cid/date/time/runAt/kind。新增表单选择给谁、文字或照片；指定时间后0–30分钟内随机安排，不填时间在当天09:00至23:59范围内（已过部分从当前起）随机安排，时间只抽取一次。保存后普通角色事件确认收到，buildSystem 注入该账号该角色的安排。只在前台 tick/重开时调用角色自己的模型；离线期间不调用、不伪造后台活动。完成卡包含实际文字内容；照片沿用 lineToMsg 图片设置（真图或图文照片卡）。串行、稳定消息ID防重复，取消/切账号/角色删除后丢弃迟到回复；失败15分钟冷却，最多3次自动尝试，之后手动重试。已生成文字保存供重试，未完成不标成功。未完成任务不套用自己待办3天删除规则，关闭数天仍可补。没有新增私人原生/云后台调度。

朋友圈：+ 菜单 momentClearOpen/Confirm 可选本人、指定作者、全部；仅当前账号。二次确认条数，只删除确认时的对象，保留确认期间新发布的内容和其他账号；写入失败恢复删除项。未实际清理用户数据，测试仅操作夹具。

验证入口：tests/wechat-me-suite.test.mjs、task-privilege.test.mjs、social-retention.test.mjs；NORTH_ADDED_FEATURES=1 scripts/run_tests_mac.sh --check scripts/check_chat_authorized_phone.cjs 做双端真实页面、文件运行、重载持久化、任务文字/照片、前后台和去重。模型HTTP与私人游戏窗口原生请求为模拟，不代表真机或真实付费模型验收。固定预览目录已有 favorite-files / role-task-form / role-task-card / moments-clear 四张PNG。

2026-11-10 用户纠正样式并新增电话回放：文件收藏列表改为文件名、类型/大小、作者日期与文件图标，列表没有运行大按钮；点击文件才复用chatFileOpen。角色交回的小事卡复用已有doneCard/DCARD_CSS/全文浮层，照片仍嵌入现有图片卡；不再另造绿色条框。电话新增与视频相同的回放/导出入口，callReplayStoreAudio/ReplaceAudio与speakWait缓存扩展到voice，callReplayRows仍按当前账号、角色和通话session选择，保留私人字幕清洗。导出为含字幕与原声的回放视频，名称/标题区分电话；旧记录无音频不自动配音，用户仍可明确选择付费重新配音。没有原生桥变更。双端真实HTML以本地0.1秒WAV夹具验证MediaRecorder生成非空有声回放文件，未使用付费语音或真实手机分享。专项通过，最终完整回归另记。网页v1909推送因GitHub SSL错误失败，按规则没有重试，线上尚未更新。

电话旧记录缺少_cs时，回放入口传legacy:时间戳，callReplaySessionMatches只取对应时间段；空编号不再选中全部旧记录。电话与视频仅复用导出管线，不改原生音频权限。

2026-11-10 文件长按补齐：消息菜单已有收藏，但buildMsg的longPressable此前遗漏file。加入file，chatFileOpen增加长按释放后的点击保护，避免菜单被文件窗口顶替。NORTH_FILE_MENU_PREVIEW实际鼠标按住650ms再松开，双端菜单可见且点击收藏后完整文件成功保存，pageErrors0。固定file-favorite-menu.png已查看，未安装/推送。

## 模型测试防误报

2026-11-10 MODEL_PROBE_VALIDATION_V1：模型连接测试不能仅以HTTP成功判定可用。主副模型、旧入口、通话规模、联网模型、体检、代码模型测试校验实际正文和正常结束状态；错误网页、空回复、仅思考、错误结构、截断均不绿灯。短测256 token并复用DeepSeek参数。识图完整匹配随机码，生图验证加载，语音验证解码与非空文字，向量验证有效数值，Jina验证搜索结果。成功仅代表本次测试，不保证长期服务或实时联网。失败不保存配置，不自动重试计费。正常聊天和代码文件生成不清洗、不改变；原生桥及私人伴生不改。旧实现HTTP200错误网页误报已复现，新双端函数及实际页面回归通过，全量结果稍后追加。本地未发布；已有未提交功能保留。三份DOCX仍为历史XML损坏，追加同名TXT且保留原件。
入口：011-saveSettings.js的modelProbe系列，010-svgIc.js体检及代码测试；回归chat-model-type-guard与health-check。

## 模型流式按路线独立设置及单次重测

2026-11-10 MODEL_PROBE_MODES_V1 / MODEL_STREAM_ISOLATION_V1：用户确认先补齐双模式测试，再增加独立流式设置。主/副模型每条路线各存streaming；旧已配置槽位缺字段时沿用旧chatStreaming值，新空槽位关闭；全局旧值只保留兼容读取，不再提供全局修改按钮。代码和联网文字模型各自开关，旧行为非流式保持；识图、生图、语音、Jina不硬加。真实chatAPI选择所调用主/副槽位，显式opt.stream仍优先；代码及联网真实请求接入既有完整SSE读取器。模型测试先用对应表单模式，失败提示另一模式未测，用户确认额外调用后才切换单笔请求；成功区分请求模式与实际返回JSON/SSE，取消不重试，双失败分别显示原因、不武断归因站点。切路线使旧测试结果失效，不自动保存开关或重复付费。体检只测已配置模式，不自动弹出重试。代码文件不经过测试正文清洗；原生桥及私人后台不改。双端旧HEAD主副隔离回归失败，新定向33项通过；实际HTML确认前仅1次请求、确认后切另一模式、配置未改、代码及联网完整流读取均通过。维护指南与当前测试继续复用，无新工作树/临时目录；全量及核心结果随后追加，尚未发布。

主要消费者：010-svgIc.js配置/迁移/代码/体检，011-saveSettings.js保存和测试，004-roleImageTimeRangeActive.js真实聊天主副，041-fetchWeather.js联网文字模型。回归复用api-routes、request-diagnostics、chat-model-type-guard、health-check；核心门禁改为保存当前主模型开关并读回同字段，不再要求改全局。

## 2026-11-10 五项本地修改（尚未发布）
用户确认：聊天文件复用黄色收藏文件风格；X加按本人/指定角色/网友/全部清除；锁定需设备回执且暂时失败最多三次；已有锁定可重新设时间；继续修后台回前台玻璃黑块。
实现：034聊天file黄色类型图标，原查看/复制/收藏/隔离运行不变；014 xClearOpen/Confirm捕获账号、X状态和选中对象，确认期间新动态/私信保留，保存失败恢复。010 lockUntilNative串行等待scheduled:true后才保存实际定时，旧时间在失败时保持；失败/待确认通过lockTimeResults给角色看。已锁但无定时允许明确目标更新，移除最后一个目标兜底以免误改其他锁。006/023/029补同目标带新时间的指令说明。029本机锁定最多三次、只重试暂时性错误且新命令替代后停；私人CompanionSyncView远端同一锁命令有限重试，不修改权限/采集/后台唤醒频率。scheduleAutoUnlock检查实际配置中有锁，startMonitoring成功后再记录时间，更新同名活动无需先停止旧活动（Apple官方startMonitoring说明会替换同名schedule）。
后台phone-role-push原样输出分支的畸形锁定协议原来回退为普通提醒，已复现，这会漏出成功候选正文；改为拒绝，不执行、不投递。持久化入口拒绝残余成功/失败标签。awaiting_lock除completed还核对同目标快照locked。设备配置回执不等于已在真机打开目标App验收，不能承诺Apple实际屏蔽绝对成功。
玻璃：此前只清组件画布，GPU壁纸纹理仍缓存；本轮恢复时删除纹理并重传，保留磨砂/高光配方与有限补画。切后台作废旧成功状态；未知/恢复中显示未完成检查，不再用无历史异常冒充当前正常。截图现象未在真实iPhone长时间后台复现，纹理失效为已确认的恢复缺口，不宣称唯一根因。
验证：旧实现X入口缺失、GPU纹理未清、定时不检查回执、锁定仅两次、后台畸形协议按普通消息投递均有失败回归。初次专项共同生活用无返回值假原生且立即读定时，不适用新的异步确认，更新为明确scheduled回执并等待；玻璃旧夹具补texs，旧原样输出预期更新为工具错误拒绝，保留普通文本原样行为。第一次全量4项失败为上述旧夹具/预期及调用签名检查，定向69项已通过，最终全量和页面结果随后追加。Swift语法解析通过，尚未完整Xcode编译、实机验收或后台部署。

2026-11-10 五项修改最终验证：完整5194/5194通过，0失败/跳过。NORTH_FIVE_FIXES双端真实HTML验证黄色file图标、原文件查看入口、X按角色清除，随后普通核心授权聊天全通过、pageErrors=0；NORTH_CHECKIN_PREVIEW双端核心与私人查岗全通过、pageErrors=0。最终保留网页无原生环境的原有本地到点解锁机制，私人更新时间严格等scheduled；差异补完后定向21项含共同生活、定时、跨bundle引用和生成一致性通过。JS/后台TS语法与私人Swift parse通过；未做完整Xcode构建、真实手机长后台恢复或实际目标App屏蔽验收。后台修复尚未部署，网页/私人版本未升版、未提交/安装/推送。对玻璃只能确认恢复缺口修补，不能宣称已根治实机黑块。清理本轮核心测试生成的两张临时证明图及空.codex_tmp目录，保留原.claude和已有固定预览；未新增工作树、源码副本、备份包。

2026-11-11 私人云 phone-role-push：主动消息每次请求的 max_tokens 固定 4096，原每批 1～8 条设置和公开项目预算不变。线上独立页面读回源码与单行补丁一致，后台定向测试通过。三条残句的原始结束原因未记录，未验证真实模型下一次生成。

2026-11-11 本地预览：交给角色的小事复用便签猫咪插画、底色和小标签；取消、重试和完成卡入口保留。微信记忆与总结、约会、共同生活、剧情总结等入口可按关键词过滤；微信和共同生活按现有完整轮数及各自总结进度显示剩余轮数。一次约会和剧情仍按手动或结束时总结。网页和私人页面夹具已验证筛选后编辑对应项、无结果、两种进度。相关回归30项通过，未上传、未安装。


2026-11-11 代码助手设置与多协议路线（本地候选，未升版/提交/安装/发布）
用户反馈接口、密钥、模型、输出上限删除任一项后无法保存，要求停用时回到角色原聊天模型，并尽量兼容第三方中转站。根因：codeModelFormValues将全部字段当必填，codeModelConfig对空地址/模型又补DeepSeek默认值；保存被拒后旧凭证继续留存。旧双端行为回归已复现清空地址保存失败。
CODE_MODEL_ROUTES_V2：五条独立路线，旧单路线配置迁入首条，空值不补旧地址/模型；空上限保留为空，调用使用默认16384。允许保存不完整配置；地址/密钥/模型不全或关闭开关时不注入代码助手提示，不启动/续跑专用任务。关闭后角色继续原聊天路线；不自动把未完成的专用JSON分段任务转给聊天模型，旧文件和已存草稿保留。正在生成时变更配置，已发请求不能撤销计费，迟到结果不写入草稿，也不继续下一段。
自动格式只根据明确端点/官方域名判断，普通中转站默认OpenAI兼容，不根据Claude/Gemini模型名猜原生协议；可手动选Chat Completions、Responses、Claude Messages、Gemini GenerateContent。保留自定义路径前缀，接受完整生成端点；仅官方根域名补其版本前缀。四种协议适配鉴权、系统消息、输出额度、JSON/SSE正文及结束状态；代码原始字符串不做聊天标点清洗，思考不混入原生正文，截断/流中错误/缺失结束状态拒绝。OpenAI推理模型用max_completion_tokens，Responses显式store:false。不同模型的思考参数仍受平台支持范围约束。模型拉取只用本路线凭证，不借角色密钥；平台未提供列表可手填。
消费者核对：010设置/测试/请求与模型拉取，035前台私聊委托/分段/重试；代码调用统计沿原codeModelRequest。普通聊天chatAPI、群聊、联网、私人原生桥/伴生/后台均未改。测试不保存配置，失败后切另一种模式须确认额外调用，不自动轮流尝试其他站点或协议。未对真实付费服务做调用，浏览器跨域/网络/站点权限及非标准私有协议无法由本地适配保证。
协议参考：[Claude Messages/SSE](https://platform.claude.com/docs/en/build-with-claude/streaming)、[Gemini REST](https://ai.google.dev/api)、[Responses](https://developers.openai.com/api/reference/resources/responses/methods/create)。只按这些常见格式适配，非标准网关需针对其文档核验，不宣称所有站点均可用。


## 微信私聊输入会话与切角色（CHAT_COMPOSER_SESSION_V1，2026-11-12，本地候选）
用户现象：iPhone 14 的情侣角色键盘能弹出、按字母却不显示文字；其他角色正常，同份备份迁到安卓可输入。旧1850/1908报告缺少发生当下输入会话证据，不能归因手机性能或宣称本修复已根治该机现象。
确认的代码缺口：render按新cur生成captureChatComposer的key，却读取旧DOM输入框，真实openChat(A→B)会把A草稿和焦点带给B；同一角色整页render会销毁输入框再赋value/selection并focus，原测试只验证字符串恢复及sendText局部刷新，未覆盖输入框本体/组合输入会话。
实现：src/app/007的chatComposerOwnsRoute以DOM上的角色ID、当前账号和S对象身份确认归属；同一私聊通过chatComposerPatchPage保留page、输入栏及textarea的连接，不设置value、不重新focus/selection、不改变其高度/滚动样式，只替换其他内容和按钮并同步原生成属性。角色/账号/状态对象改变时不恢复旧草稿/焦点，旧输入先blur。锁聊、微信被登录和多选仍走移除输入栏的完整渲染；拉黑仍同步disabled。页面HTML/CSS、布局、入口和存储格式不改，音乐等其他页面沿原路径。
035 afterChat只在原节点绑定一次，输入/组合/回车/rAF必须仍属于当前会话；组合输入中的Enter（isComposing/229/本机组合标记）不触发发送，切角色后的旧DOM迟到事件不能把当前文字发给旧角色。消息发送、手动/忙碌队列、引用、表情和模型配置保持，未改私人原生或伴生。
消费者：全局render/capture/restore（只对微信私聊启用保留分支）、afterChat事件、sendText发送入口与原chatComposerReflow；发送按钮和键盘均校验当前输入归属，既有refreshChatMessages/roleServerPushPull/replyGenerationRefresh继续原局部刷新。回归复用tests/chat-composer-preservation.test.mjs与永久守卫，真实双端路由验证DOM不断开、0次重赋值/焦点事件、几何不变、组合态不误发、切角色/账号/S替换隔离、旧事件拒绝及锁聊/拉黑。浏览器使用受控隔离数据，不能代替该用户iPhone键盘与真实站点验收。

CHAT_COMPOSER_SESSION_V1最终本地验证：完整5213/5213及普通/查岗双端核心门禁通过，页面错误0；HTML/CSS/原生工程未改。未提交/升版/安装/发布，iPhone14实际键盘故障是否闭环仍待用户反馈。首轮全量的旧wrapper字符串断言与测试提取函数问题见维护Bug记录；保留原样式类和模型入口要求，未放宽功能边界。


## 安卓主屏全屏启动（ANDROID_HOME_FULLSCREEN_V1，2026-11-12，本地候选）
用户提供sharelife的fullscreen manifest参考，授权收起安卓网页底部系统区，前提苹果正常。小手机没有独立manifest.webmanifest，根小手机.html原有脚本用Blob动态生成manifest；复用该脚本，仅Android且非iPhone/iPad（含MacIntel多触点iPad桌面UA）选择display:fullscreen，其他环境保持standalone。start_url/scope、名称、图标、竖屏、原#111111/#ff8fab配色、Apple meta与全部CSS不改，不套用参考项目浅蓝背景，不改私人两个HTML、私人资源或原生。
消费者检查：Apple home兼容仅iOS生效，维持原逻辑；网页一键体检HEALTH_CHECKS.pwa补认Android全屏窗口（display-mode:fullscreen且没有Fullscreen API元素），避免错误报未从主屏启动，临时视频/元素全屏不算安装信号。授权客户端license-gate.js要求两端完全一致；本轮不改该文件和设备标签，安卓全屏设备列表仍可能沿用原浏览器名称，鉴权/会话/绑定保持；src/app/010用web/private分支保留私人生成app.js原字节。诊断中原standalone媒体字段仍按原定义，不谎报为standalone。
已有主屏图标可能沿用旧模式，需要重新添加主屏图标试验，不清网站数据或用户存档，不以卸载WebAPK代替移除快捷方式。普通浏览器标签页不会因此自动全屏；系统手势横线、键盘/边缘滑动后系统栏是否显现由系统/浏览器决定，不承诺永久隐藏，也可能同时隐藏顶部时间电量。
参考：https://www.w3.org/TR/appmanifest/#display-member 、https://developer.android.com/develop/ui/views/layout/immersive 。后者为安卓原生沉浸式文档，不把原生WindowInsetsController API当成网页可调用的能力。测试复用ios-standalone-viewport/license-gate及永久守卫；旧实现Android两种UA的manifest仍standalone、一键体检fullscreen报warn三项先失败，修改后专项18通过；完整结果随后追加。无独立新文件/工作树/静态manifest、无付费模型调用；未经真实安卓主屏安装及苹果实机验证，不冒充系统导航区已实际隐藏。未升版/提交/发布。

ANDROID_HOME_FULLSCREEN_V1最终范围与验收：不改授权客户端或设备标签，仅改网页manifest与网页体检；完整5220/5220、双端核心聊天通过，页面错误0，私人整个工程与资源未变。未升版/提交/发布，真实安卓新主屏图标效果及苹果实机仍待验收；测试/暂时撤回的附带标签尝试见维护Bug记录。

## 旅行查询组件缺载与普通聊天

NorthTrainBooking与NorthTravelTrain独立加载。缺查询组件时rolePrompt仍读取既有订单、忽略查询；checkDue保护全局及方法存在；明确订票失败且不扣款。tests/travel-train.test.mjs覆盖缺载/空state/缺people/恢复；NORTH_MISSING_TRAIN=1核心聊天脚本真实阻断查询组件并验证双端请求回复与持久化。具体缺载网络原因未确认。

演唱会同样分为NorthConcertBooking订单模块和NorthTravelConcert查询模块。CONCERT_QUERY_OPTIONAL_V1：rolePrompt必须用安全quote读取，校验people数组；查询缺载/空state时保留当前账号角色知情订单，明确订票返回失败、不扣款、不输出虚假订票成功。订单变化定时刷新先验证active方法；组件恢复后原订票正常。tests/travel-concert.test.mjs双端覆盖缺载/畸形查询/旧订单/钱包/恢复，NORTH_MISSING_CONCERT=1核心门禁实际阻断查询脚本、保留真实buildSystem与myActivity并检验回复/忙碌释放/保存刷新。具体缺载网络/缓存原因未确认。


## 外置语音平台错误原因

externalTtsRelay经externalTtsErrorDetail读取detail.code/status/message与旧error格式，先隐藏凭据再显示平台原因；不凭HTTP401判定应充值。tests/tts-test-isolation.test.mjs执行双端真实解析和脱敏；check_tts_test_isolation.cjs执行两版实际设置页的四种错误、表单取值、不改配置和单次请求。ElevenLabs请求仍为固定官方/v1/text-to-speech/{voice}及xi-api-key；音色列表暂不支持ElevenLabs，角色专属路线/音色优先是现有设计。


## 2026-11-15 软件内部标签、局部视图与全目录动效
SHELL_INTERNAL_VIEWS_V1：007负责路由呈现键、有限结构/导航签名、各软件参数和内容轻移；019捕获前只读签名、下一rAF观察原业务结果。全render与局部DOM切换同时覆盖，首页/设置不按结构刷新重播，不读输入或消息正文。包括抖音/X/电话/相册/任务便签/剧情/旅行（含单程/往返/多程、订单筛选）；其余常规页共享反馈。根保持不透明、最多8项，不复制输入/媒体；私人伴生保护保留。
回归复用home-entry-stability：从双端真实render提取网页123/私人124，使用隔离角色/群/订单/授权上下文；3D/像素/小家只核对iframe边界，不代表内部全面验收。七软件实际操作包含相册菜单、任务tn-check作文草稿、剧情存档总结和旅行内部行程。task-notes.js已接管任务页面，不照旧renderTasks模板找按钮。SHELL_PAGE_FALLBACK_NAV_V1修复失效视频、游戏房间及查手机拒绝访问旧nav缺失，不改权限/业务。预览theme-real-preview.html?motion=shell新增软件内页下拉。

2026-11-15 内部动效最终验证：按项目规定显式传tests/*.test.mjs、并发4运行完整5305/5305，0失败0跳过（177.97秒）；最终双端核心授权聊天pageErrors=0，覆盖权限、输出模式、已有笔记、可见回复、busy释放、自动检查及持久化重载。网页123/私人124内部路由逐一实际渲染、停留目标页和单业务页通过，另外强化的无意外跳转目录专项1/1通过。七软件真实深测包含抖音/X/电话、相册菜单、任务tn界面草稿及底栏、剧情存档总结、旅行服务与单程/往返/多程。先前17项局部复核通过；最终完整套件已包含修正后的当帧菜单动画检查。误将--test-concurrency单独传给runner会使Node默认搜额外services/scripts测试，应始终同时显式给tests/*.test.mjs；本轮误扫已停止，仅停止本轮测试进程，8774预览服务保持。Codex真实体验页已加载最终签名函数，实点旅行火车票/往返并保留软件内页下拉，固定截图复用。清理两张本轮可重建测试PNG、空.codex_tmp及三份本轮临时日志，保留原.claude、交接TXT、存档/配置和既有工作树。网页v1927/私人资源v1926/iOS572标签保持；本地候选，未升版、提交、推送、打包或安装，不改私人伴生/原生桥/后台。目录/受控浏览器不等于全部深层状态、收费模型或真机帧率验收。原维护DOCX已有XML损坏，本轮只追加正文、其他ZIP成员原字节不变，未作Word视觉验收。


## 2026-11-15 用户最新动效取舍：标题与正文固定
此条覆盖之前shell内容轻移/图标展开/逐项进场的呈现方案。SHELL_STEADY_CONTENT_V2取消普通导航根容器、标题、正文及行卡片的进入位移，包含首页打开软件，避免祖先带标题动；世界书、火车票、抖音喜欢收藏等不再补内容切换效果。007仍识别路由/局部视图用于隔离和弹层，019保留按钮、开关、底栏指示、加号面板和真实菜单；微信通用正文/社交页入场、通话姓名状态、转账金额及详情不移动，转账键盘按钮原反馈保留。
回归home-entry-stability对123/124实际目标路由检查标题及祖先的活动transform，七软件原业务操作保留但预期正文固定；wechat-contacts-directory保持真实按钮、输入、侧滑、键盘和浮层检查，正文位移预期改为0。真实网络连接标题12帧dx=0/dy=0。旧候选launch而非steady回归已失败，禁止以后为统一覆盖率重新加通用正文位移。

2026-11-15 文字固定最终验收：完整5307/5307，0失败0跳过（175.88秒）；双端核心授权聊天pageErrors=0。网页123/私人124实际目标路由标题及祖先transform检查通过，七软件内部标签/表单业务与正文静止检查通过；世界书/火车票不再进入通用内容位移，抖音个人页小标签退出新增反馈。微信专项确认正文/社交详情静止、按钮/底栏指示/菜单/加号完整展开收起保留，转账数字仅执行一次、草稿/焦点和减少动态效果保持；键盘按钮原430ms节奏保留。真实Codex预览已刷新并停留网络连接，点击后连续12帧标题dx=0/dy=0，固定预览图复用；临时测量变量已移除。三份维护文档及区域指南补充用户最新取舍，旧历史不删除。安全清理本轮药店/衣柜两张可重建证明PNG、空.codex_tmp和三份本轮测试日志，原.claude、交接、用户存档配置及其他工作树保持。源码生成和diff空白检查通过。未升版、提交、推送、打包或安装；网页v1927/私人资源v1926/iOS572保持，私人伴生/原生桥/后台不改。本地浏览器验收不等于全部实机状态保证。原维护DOCX XML损坏保持，仅追加正文且其余ZIP成员原字节核对不变，未作Word视觉验收。


## 2026-11-15 勘误：保留软件动画，只固定顶部标题
2026-11-15 动效范围勘误与恢复：上一条“用户撤回大范围内容动效”把要求扩大为标题和正文都固定，是助手误解，不是用户偏好。用户实际要保留24个软件的打开、内页切换和互动动画，只让顶部名字/页面标题固定；火车票内页、世界书内容和抖音喜欢/收藏等此前点名的例外继续取消。SHELL_ANCHORED_TITLES_V3：不再移动页面根，也不在标题上做反向补偿或复制标题。独立内容分支才动画；保护真实标题节点、整个header/nav、标题祖先和顶部90px区域，遇标题/输入/媒体后向子分支查找，最多96节点/10个可见区域，主屏返回仅图标本体。打开软件内容18px/scale(.96)/440ms，普通内页14px/340ms，标题原位。微信通用内容及社交页恢复独立分支动画，底栏指示/加号/控件与支付键盘保持。世界书、ctn火车票和抖音个人页小标签切换排除内容过渡，独立媒体仍轻淡入；新增识别独立cw-holder窗台轻淡入并保持私人伴生保护。用户不应因只检查标题静止而失去软件动画。
2026-11-15 动效误删修正：用户指出24个软件动画消失，明确“只是不动上面的名字”。根因是助手把标题固定误扩成普通整页/正文动画全部撤除，先前5307通过只验证了错误目标。恢复内容动画并分离标题的几何边界，不恢复会带标题移动的根变换。目录继续查标题及祖先，软件入口新增真实动画创建记录，必须同时满足动画存在和标题静止；世界书等明确例外单独核对。初次专项仍有旧“支付正文静止”断言，按纠正后的用户要求改为支付正文有真实动画，标题固定断言保持。独立窗台动画在DOM外层，改按cw-holder实际淡入与保护边界检查；220ms短动画可能在异步30ms+重排之后已结束，单独复核已过；入口测试用只观察原生Element.animate返回对象的透传记录，并在finally恢复原方法，既不模拟动画也不依赖RPC读取时仍在播放。最终专项17/17，两端23/24入口实际动效及123/124路由标题祖先通过；真实Codex网络连接同一次点击连续12帧标题dx=0/dy=0，7个内容区域有动画、测得内容dy=11.93px。最新预览已打开，临时测量变量移除。最终全量和核心结果随后记录。


## 2026-11-15 最新：旅行内页例外、微信头像与角色左滑
2026-11-15 最新动效追加：用户明确取消酒店、旅游攻略/景点、机票、演唱会等旅行内页的内容动画。现旅行仅ctr-app主页保留内容入场，其他travel内部页面（含原火车票、服务表单、结果/订单）排除通用内容过渡，按钮和必要弹层保留；双端实际酒店/攻略/机票/火车票/演唱会/门票切换及返回主页专项通过。微信“我”页头像资料卡排除通用内容入场，下方菜单继续动画。用户随后明确要求点进角色聊天页从右向左滑入，上方名字自然入场：新增WECHAT_ROLE_SLIDE_ENTRY_V1，仅从微信列表/联系人资料进入chat时整页360ms右至左，名字跟页面同速，无单独标题弹动；这是通用标题固定规则的明确例外，不扩到其他软件。旧页仅临时惰性视觉副本，移除ID/事件、输入控件/可编辑节点，安全替换字段，不复制媒体画布/大页面，按账号/owner/route隔离；结束、返回、减少动态效果及后台清除。相同角色重绘保留进度，必要时在新根上按elapsed续播，不延迟业务/输入。当前真实预览已停角色聊天页供体验，未发布。
2026-11-15 微信我页头像切换不自然：旧候选实际回归首先失败，头像或其祖先有1个通用动画。wechat-me.css原avatar和文字固定translateY(7px)，通用14px→none动画会覆盖原transform，结束又回到7px，出现跳回。SHELL_WECHAT_PROFILE_STEADY_V1让整个wxme-profile-card及祖先退出通用位移；其余内容节点动画终点保留getComputedStyle原transform，不再强置none。双端28帧头像动画0、位置dx/dy<0.1且菜单有动画的回归通过；真实Codex头像dx=0/dy=0、菜单3个动画。新角色左滑专项验证根从正宽度→0、标题自身无第二动画、退场副本无ID/事件/表单、同角色重绘进度保留及自动清理，减少动态效果/账号与输入旧断言继续通过。真实390宽预览根位移376.21px，名字相对根漂移约0.00003px，临时层不安全节点0；临时探针已移除。最终双端联合17/17通过（73.09秒），包括旅行最新例外；最终完整及核心门禁随后记录。未声称真机帧率或真实模型已验收。
实现位置：007选择安全内容分支、旅行例外及静态transform组合；019的wxRoleEntryGhost/Mount/Clear管理专属推页。微信我页外置模块及核心fallback均使用wxme-profile-card，无需改用户头像数据、wechat-me.css或私人伴生/桥。主页软件23/私人24和普通标题目录检查继续保留，角色入场另验名字与根同速，不能再用“所有字不动”否定用户最新角色页要求。

2026-11-15 最终动效验收：最终完整5313/5313，0失败0跳过（并发2，329.29秒），双端核心授权聊天pageErrors=0；普通聊天、笔记/输出模式、输入会话、忙碌释放、自动检查与保存重载通过。联合17/17含23/24软件入口实际动画创建、123/124普通路由标题祖先检查、旅行酒店/攻略/机票/火车票/演唱会/门票内页无内容过渡且主页保留、微信我页头像静止而菜单有动效、角色从右向左整页进入/标题无第二动画/临时层无交互数据/同角色重绘进度/减少动态效果等。首轮完整5312/5313，唯一失败是read-receipt-v1412隔离气泡测试私人dread活跃动画采样；该测试只截取本轮未改的自然气泡源码前缀，120ms跨RPC观察420ms短动画存在负载下读晚风险。未改产品或放宽断言，原样单独24.72秒通过，降低并发后的完整套件通过；不据此虚构恐怖故事业务修复。真实Codex头像28帧dx=0/dy=0、菜单3个动画；角色页从390px右侧进入，名字相对根漂移约0.00003px、无独立标题动画，临时层不安全节点0；探针已移除。固定截图复用，角色页预览已保留。维护指南当前摘要已改为最新规则，历史Bug继续追加，不再将助手曾误撤全部动画当成用户偏好。清理两张本轮可重建证明PNG、空.codex_tmp和三份测试临时日志，保留原.claude、交接、存档配置及其他工作树。源码生成及diff空白检查通过。未升版、提交、推送、打包或安装，网页v1927/私人资源v1926/iOS572保持；私人伴生/原生桥/后台不改。无真实付费模型/支付/预订或手机实机帧率验收。原维护DOCX XML损坏保持，本轮仅追加正文且其余ZIP成员原字节相同，未作Word视觉验收。

2026-11-15 网页v1928发布核验：用户在私人iOS573已安装、设备精确读回并启动后明确要求发布网页。功能提交c9f62e60、安装记录f0919ed8；首次git push origin HEAD:main成功4e451bb0→f0919ed8，未发生推送失败或重试。GitHub Pages运行43814088633（https://github.com/fenglina35-dotcom/phone/actions/runs/43814088633）的build/deploy/report-build-status全部success，head_sha精确为f0919ed8eff0ec65a9b088999fed3b78021a1039。线上https://fenglina35-dotcom.github.io/phone/的index.html、小手机.html、app.js、sw.js、web-hotfix.js、wechat-me.js、wechat-me.css、task-notes.js、travel-train-booking.js、角色唱歌使用教程.html十项与部署提交逐字节一致；app.js SHA256前16位f00a73f569b3f82b。真实HTML入口加载app.js?v=1928&r=v1928-owner-todo-report-1，同样与提交一致。版本v1928·互动动效与微信自然入场。发布前版本/缓存/PWA升级保留数据/生成一致性/双端helper与发布完整性64/64通过（113.11秒），沿用同代码刚通过的完整5313/5313及普通/查岗双端核心门禁四组pageErrors0；本次没有新增运行代码或重新调用收费模型。私人资源v1927/iOS573/桥42及私人音乐和伴生差异保持，未重新编译或安装私人版。补充核验记录不改任何发布运行文件；临时两张可重建测试PNG和空.codex_tmp清理，保留本机.claude、交接、用户配置及签名573产物，不新增工作树/源码副本。线上字节核验不等于所有真实账号/旧浏览器/真机帧率已验收。维护DOCX原有XML损坏保持，仅追加正文且其他ZIP成员原字节相同，未作Word视觉验收。


## 官方卡片逐项核验（2026-11-16，核验完成不等于正式接入）
用户纠正：需要服务原本提供的完整卡片，不接受把返回数据拆出来另画一张冒充官方。优先检查官方嵌入/工具UI资源，缺少时如实说明，不先自制替代。此次没有修改应用源码，没有安装或发布。

| 目录服务 | 本轮证据 | 当前结论 |
| --- | --- | --- |
| Spotify | 官方oEmbed实际返回152px iframe及封面，现有微信独立演示中加载出封面/歌名/歌手/播放键；显示试听 | 官方嵌入确实存在；不是MCP直接返回的UI，不代表Spotify账号连接或完整播放 |
| GitHub | 官方github-mcp-server当前main的context_tools.go，get_me声明_meta.ui.resourceUri=ui://github-mcp-server/get-me | 确认官方源码有原生MCP App；不推广到所有工具或未授权远程端点 |
| Gmail | 既有真实连接正常刷新并只读tools/list，显式声明MCP UI客户端能力后，200，capabilities只有tools，五个工具均无ui或outputTemplate | 当前授权连接的create_draft/list_drafts/get_thread/search_threads/list_labels未声明现成界面；未读信/建草稿 |
| Cloudflare官方文档 | 本机浏览器真实initialize/tools/list，capabilities=tools,prompts，两工具均无ui或outputTemplate | 当前search_cloudflare_documentation、migrate_pages_to_workers_guide未声明现成界面；未调用业务工具 |
| Cloudflare账号 | 真实连接仍auth，浏览器公开探测401；命令行403 | 未授权，界面实际返回待验，不能判定没有 |
| Notion | 官方工具文档核对；公开端点401，当前小手机未配置账号连接 | 未声明通用嵌入的文档证据不等于不存在，真实回包待授权核验 |
| Linear | 官方MCP文档核对；公开端点401，当前小手机未配置账号连接 | 真实回包待授权核验，不能以任务数据或其他客户端截图冒充原生卡 |
| Supabase | 官方MCP文档核对；命令行403，浏览器TypeError，当前小手机未配置账号连接 | 网络/授权阻止实际能力核对，卡片待验 |

发现现有SmallPhone connect仅保留工具name/title/description/inputSchema/annotations，丢弃_meta/outputSchema；handshake capabilities为空，没有resources/read及MCP Apps宿主。因此缓存目录不能用来证明服务没有UI，这是待修复的接入缺口，不是本轮已完成修复。官方协议用_meta.ui.resourceUri、resources/read和隔离宿主加载服务界面。私人原生通用消息handler未统一限制子frame，不能未经隔离直接把任意服务HTML放进有原生桥的WebView；本轮只在无原生桥的本地网页演示显示Spotify官方嵌入，未改Swift或私人伴生。此次是逐项核验和临时官方视觉证明，正式卡片接入未完成；原持续音乐、混音与预算候选保留，官方嵌入跨页/通知混音尚未验证，不能沿用自制播放器通过结论。

来源：https://open.spotify.com/oembed?url=https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC ，https://developer.spotify.com/documentation/embeds/tutorials/creating-an-embed ，https://github.com/github/github-mcp-server/blob/main/pkg/github/context_tools.go ，https://apps.extensions.modelcontextprotocol.io/ ，以及目录各官方docs链接。CLI公共探测未用凭据；Gmail只做正常凭据续期和元数据读取，角色/工具权限未扩大，凭据未输出。演示保留同一固定截图，不新增文件/服务/工作树。


2026-11-16 演示入口清理：用户指出遗留“音乐卡片·站内播放”，已从当前独立体验页移除该自制演示入口和demoCases项，只保留原八个服务示例；未删除用户歌单或修改真实连接。Spotify官方卡之前只临时替换一次DOM，演示重绘会恢复自制外壳；此次仅在无原生桥的本机演示中，按官方Spotify链接持续挂载官方iframe，内部trace重绘后仍恢复官方原卡。实测封面/歌名/歌手/试听/播放键出现、多余入口不再可见。应用源码中的卡片实现尚未替换，私人版/网页均未安装发布，不能把体验页修正当正式接入完成。复用唯一固定截图，无新文件、服务或测试临时产物。


## 密钥显隐与短模型测试（2026-11-16）

2026-11-16 密钥小眼睛与 DeepSeek 体验页测试修正（本地未发布）：SECRET_FIELD_EYE_V1在聊天、副模型、两种联网搜索、备用识图、外置语音、语音转文字、生图、代码助手、角色翻唱、MCP Bearer和网页云连接的密钥栏右侧增加圆角蓝色眼睛。复用原input节点、id、value、事件和保存逻辑，仅切换password/text并保持选区，默认隐藏；不render、不发请求、不写设置、不新增全局DOM观察器。主渲染和openModal挂载同一控件，11个字段标识，设置双列及弹窗均覆盖；MCP只回填用户配置的Bearer，OAuth自动管理的访问/刷新凭据不展示。账号登录和支付数字密码不是本次密钥范围。MODEL_PROBE_SHORT_REPLY_V1仅给未指定规模的短测试添加系统指令“只输出一个汉字在，不要解释”，保留256预算、原有思考开关、停止状态检查、再次计费确认和通话规模测试；不更改用户正常聊天配置。
验证：新增短测回归先在旧提示上失败，修后双端通过；相关设置/模型/路由/语音隔离/源码构建/跨包/永久继承共1300项通过，0失败；两端实际浏览器4项通过，含7种设置栏、4类密钥弹窗的显示隐藏/节点和值/配置不变及320、390、430px按钮不压文字检查，页错0。真实DeepSeek当前配置：明确单字指令返回HTTP200、finish_reason=stop、正文1字；原“说在”指令一次展开438字、250输出tokens，UI曾真实返回length。改后页面测试按钮显示成功，不把截断结果放行为成功。
真实体验续检：发现用户填写的是仍停留v1927的旧预览标签，那里没有MCP模块；将当前模型设置临时保留在该标签sessionStorage，单标签绕过旧SW/cache刷新当前v1928后恢复，立即删除临时快照，未输出密钥。当前实际DeepSeek在普通aiReply中选取已授权的Cloudflare官方文档工具，真实查询并回到微信显示MCP已完成、答案和文档来源，两次均有真实工具结果。首次回复后旧预览未绑定情侣角色的附带流程提示“请先绑定情侣空间角色”；仅在NORTH_PREVIEW内存绑定示例角色后再测，完整回复和busy释放通过且无该提示，查看手机授权仍false，没有修改生产绑定或扩大真实权限。没有读取Gmail邮件/创建草稿/发送邮件，未声称全部服务实连或iPhone验收。
收尾：只在现有工作树和现有文件追加，不启动或停止服务，不新增源码副本/工作树/包。本轮仅一个固定浏览器检查日志，结果入记录后删除，复用固定预览图片；原未提交MCP/原生候选、配置、交接和签名包保留。三份DOCX原有XML解析问题仍在，只追加正文并核对插入外XML和其他ZIP成员原字节相同，未作Word视觉验收。未升版、提交、推送、打包或安装；待本人电脑试用后再进入安装。
维护记录追加过程：首次复用ZipInfo对象写新ZIP后，再用旧ZIP对象验证时出现旧header_offset读取错误；文件本身CRC测试通过。改为copy(ZipInfo)、在内存保存原成员并逐字节核验，未恢复或覆盖原有未提交维护记录。


2026-11-16 iOS574安装准备（尚未装入手机）：用户明确“装手机”。提交10c23348包含MCP/官方隔离卡片/独立预算/密钥显隐与版本，4255d8e4保留原图片恢复顺序；网页候选v1929、私人资源v1928、iOS1.0.574/build574、桥42。复用原DerivedData，从已提交且私人源码无差异的4255d8e4进行Release签名编译，BUILD SUCCEEDED；codesign --verify --deep --strict成功。最终PhoneWeb.bundle全部1915文件与提交Git blob逐文件哈希一致，无缺失或额外资源；Bundle ID和签名Team不变。最终规定tests/*.test.mjs完整5372/5372通过，0失败0取消0跳过，并发2、323413.324625ms；普通及查岗两轮双端核心聊天pageErrors0，真实buildSystem/myActivity、笔记、输出模式、回复可见、busy释放、自动查看和持久化恢复保留。MCP双端实际读取1/批准写1/自动写1/拒绝0/凭据外置和持久化通过；独立预算16普通/4096工具、8192截断恢复、普通配置保持与官方卡片/音乐混音/隔离容器转发受控浏览器检查通过，页错0；不冒充真机WebKit音频验收。
设备与发布边界：devicectl识别原登记0000的iPhone但状态unavailable；USB查询没有iPhone，xcdevice提示正在局域网浏览。实际覆盖安装命令返回CoreDeviceError 1011：无法定位登记设备，因此本轮未安装、未读回手机574、未启动新版本，没有卸载或清空存档。签名574应用保留在原Release目录，待连接并解锁后继续。另经真实浏览器HTTP200及GitHub main核对，线上fish-oauth.html仍旧Fish单码回执，不支持MCP完整链接；只有授权用户单独更新这张回执页后，通用OAuth回连配套才齐全。已明确询问仅更新此页，尚未得到答复，未擅自发布网页或更新后台；Gmail自有服务回执和免登录文档是独立路径，不把它们通过当所有登录均已上线。
本轮检查与修正：初次把--test-concurrency=2作为run_tests_mac.sh唯一参数，导致Node按默认递归发现服务脚本/测试夹具，出现8项范围外失败；另有1项真正前端保护失败：secretFieldsMount插在图片恢复前，使既有WebKit启动守卫900字符范围扩至945。只把控件挂载移到hydrateStoredImageNodes/hydrateRouteCriticalStoredImages之后，保留原加载顺序、所有原保护断言及既有交互，不放宽测试、不改无关服务。修正提交4255d8e4后明确传tests/*.test.mjs重跑，最终5372全通过。升版复用官方bump_version.py，导入后从内存恢复原分块边界，重建两端与升版生成物逐字节一致，没有遗留新分块或源码副本。
安全收尾：保留原.claude/launch.json、交接TXT、用户配置/凭据/存档、其他工作树和唯一签名Release安装应用；本轮可重建药店/衣柜测试图、空.codex_tmp、测试产生的.wrangler/cache/cf.json及固定临时检查日志在结果入维护后清理，不触碰已有服务。没有新增工作树、版本脚本、备份包；三份维护DOCX只追加，插入之外XML和其他ZIP成员原字节保持，原有XML问题未扩大，未宣称Word视觉验收。


2026-11-16 iOS574安装完成与授权回执单页发布：用户确认手机已连接并解锁，并明确“允许只更新授权回执页”。复核既有签名安装包CFBundleIdentifier=com.qianyi.PhoneCompanionTest、1.0.574/build574、1915个PhoneWeb资源与已提交Git blob一致，codesign深度严格验证通过。对登记设备C60D4C47-A377-5232-A791-DC9FC2FC70AB（0000的iPhone）覆盖安装成功，设备apps精确读回1.0.574/574；首次启动被系统锁屏拒绝，用户再次解锁后启动成功，随后只读进程查询确认主进程39797仍在运行。未卸载、清库或改用户模型/存档/签名身份；应用运行源码来自4255d8e4，私人资源v1928、桥42，完整5372/5372及双端核心聊天门禁沿用前轮已通过结果，无新业务源码变更。安装和进程存活不等同全部iPhone交互动效/音乐/外部账号实测验收。
严格单页范围：GitHub contents API只更新main的fish-oauth.html，提交f22f3a5d45530c9cf851bbd18957eb8aa1f29e0b，文件blob=8f444c596e1e552bd9079e7eb4bae379d5c26a67；提交diff仅这一张回执页。Pages run44015473362（pages build and deployment）success。真实HTTPS页面以明确fixture-only假code/state验证，最终标题MCP授权回执、官网授权已返回、完整链接及复制按钮实际可见；URL历史隐藏查询参数而回执区保留完整state。没有真实第三方登录或用户授权码泄露。GitHub CLI未安装，改用已连接GitHub工具完成精准单文件更新与部署核验，未安装额外CLI。线上app.js仍v1928且变更前后Git blob同为a9a309bfa0935133ff489a77d737d82f06ea3c8b，其余网页MCP候选v1929没有发布。
本地保存：取回确切单页提交并合并为3a3737b3，合并前后完整源码树完全相同，不覆盖本地MCP候选或私人差异。源代码和签名Release应用保留，工作区仅原.claude/launch.json和交接TXT未跟踪。此次没有生成新安装包副本、截图、版本脚本或临时日志；没有启动/停止项目服务、改后台或重新运行已完成且源码不变的完整测试。手机MCP授权仍与电脑隔离，不自动迁移电脑令牌；后续在手机设置→MCP工具自行选择服务并授权。


2026-11-16 BUG-MCP-NATIVE-20261116：私人 MCP 手机连接与新手引导，本地候选网页 v1930 / 私人资源 v1929 / iOS575 / 桥42，尚未安装或发布。用户在已装574上反馈全部连接未完成、官网入口不明确，误以为点加号即已连通；用户单独授权仅修改 MCP 连接通道。
确认的客户端缺口：本地 file WKWebView 的通用 MCP 仍用浏览器 fetch，没有专用原生网络通道；官网授权在异步发现完成前没有可见入口，失败只给笼统跨域提示。私人 Gmail 没有自动带入已部署登录服务的公开客户端描述、回执与权限。带 read_only 查询的地址又被误当 OAuth resource；已按官方资源元数据核对并用行为回归复现，保持 RPC 上的只读查询。不能把匿名命令行403或CORS提示当成用户手机的唯一根因。
实现 MCP_NATIVE_HTTP_V1：仅本人已授权的 MCP 请求可以使用新增 mcp.http.request/cancel；限定主文件页面、主frame、当前webView与固定官方/私人Gmail主机，HTTPS且不含账号密码/敏感查询/片段，禁止本地及任意自定义主机、端口、任何跳转和Cookie，临时URLSession无缓存或凭据存储。最多4个进行中请求，45秒、128KiB请求体、1MiB响应，允许的请求头有16KiB单值上限；流式响应按字节限制并在收到匹配JSON-RPC事件后结束，不等SSE永久关闭。请求前选择通道，失败不回退重发；切WebView或取消会释放请求。原角色/账号/工具授权、确认/自动两种模式、独立预算与外部写操作不重放均保留，不改私人伴生其他原生功能或后台。
MCP_CONNECTION_GUIDE_V1：加号创建待连接记录，向导依次说明登录授权、验证工具、选择角色；真实 tools/list 成功才显示已验证。现有未完成记录也可继续向导，保留凭据与角色选择。官网与说明始终可见，准备中/HTTP/手机网络错误留在向导并可重试。GitHub展示官方访问令牌入口；私人Gmail带入已配置服务和CIMD公开客户端、同服务回执、读信/草稿范围，公开Gmail保留开发者预览，不向公开包带入私人服务地址。Spotify无远程服务时只说明条件，不假装可连接。验证后显示独立滚动的角色框、确认方式和自然语言微信示例；向导与下层管理页的筛选/计数同时更新。保持深灰、蓝色、官方图标与圆润按钮，复用固定预览截图。
实网证据：采用生产新增的 Foundation 类匿名读取 Cloudflare、Notion、Linear、Supabase、私人 Gmail 的资源元数据，均HTTP200；不带用户凭据、不读邮件、不创建草稿。实际私人版JS通过该Foundation类完成Cloudflare文档协议协商并读到search_cloudflare_documentation和migrate_pages_to_workers_guide两个真实工具，浏览器fetch调用为0。这是Mac Foundation实网，不冒充iPhone上的账户登录、所有服务授权或真实邮箱调用成功。
排查与测试：新增15项回归在已提交旧实现中14失败、1兼容性保持通过；canonical resource用例在修前实际复现查询参数混入，修后登录/换码/刷新均用元数据资源且RPC只读地址保持。新专项与源码构建/跨包检查81/81通过。首次Swift检查暴露候选中String.contains不能识别组合CRLF，改查Unicode标量并验证拒绝；初期夹具从整个app.js截取误执行后续初始化、Swift脚本转义和private声明错误均修正夹具，不放宽安全限制。首轮完整5385项：5383通过、0失败、2因升版未提交而按既有规则暂跳过的升版dry-run；最终提交后重跑待记录。普通/查岗及MCP基础、预算、官方卡片双端浏览器门禁均通过、pageErrors0；320/390/430宽度及120角色/80工具有界排版和收起管理通过。初次iOS Release编译成功；最终575须从已提交源码重编译、签名和资源逐文件核验后安装。
新维护规则：浏览器或电脑连通不代表 file WKWebView 真机连通；必须区分保存、授权、工具目录验证和角色调用。仅接到OAuth回执不能称工具可用。原生网络适配必须限制主机/来源/跳转/头/字节量/并发/超时，并有取消与不重放；Swift换行拦截检查Unicode标量。OAuth resource优先采用同源资源元数据，服务功能查询继续留在RPC地址；参考 https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/basic/authorization/index.mdx 。三个维护文档已核对并追加，原有DOCX XML问题仅作保留，追加外XML及其他ZIP成员逐字节核对，不冒充Word视觉验收。


2026-11-16 iOS575交付核验完成：业务源码提交ab84873b。提交后完整5387/5387通过，0失败0取消0跳过，耗时313410.756458ms；升版dry-run两项实际执行通过。最终MCP/构建/跨包/永久继承/健康专项1364/1364通过。普通与查岗双端核心门禁，以及最终MCP基础、预算、官方卡片和窄屏布局通过、pageErrors0。实际私人JS加生产Foundation类执行公开文档搜索，返回59858字节结果；不止读取工具目录，没有访问私人账号内容或收费模型。Release从已提交源码重编译成功，新增MCP段没有并发捕获警告；深度严格签名验证通过，1.0.575/build575及全部1915个PhoneWeb资源与Git blob一致。中断后先读回原574，确认未安装才覆盖安装575。设备系统apps精确读回1.0.575/575，启动成功，主进程40134实际在运行。设备标识C60D4C47-A377-5232-A791-DC9FC2FC70AB。未卸载或清库，未改模型配置；桥42，原私人伴生功能保持。本轮没有发布网页或后台，候选网页v1930未推送。安装与进程存活不等同iPhone上全部第三方账号已授权：本人仍须按向导逐个确认。GitHub需访问令牌，Spotify无Host/Premium不能只点加号连接。最终实网回归补充只改测试，不改打包业务源码。维护三份DOCX仅追加并核对历史内容；本轮两张可重建测试图、空测试目录及五个固定临时日志在结果入记录后清理。原配置、交接、既有日志、用户存档、签名Release应用及固定预览图保留。没有新建工作树、源码副本、版本脚本或重复安装包。


## Mac 第二设备：设计沿革（2026-11-16）
用户希望Mac登录同一个私人小手机账号，电脑与手机同步聊天、角色、设置及MCP连接，便于本人使用与复现故障。当前代码仅支持私人App原生账号入口与单份云备份/确认恢复；private_phone_backups按账号保留最新整份payload，不能充当双向实时同步。此次仅完成只读核对和设计，不改后台、账号桥或现有备份。
拟实施范围：增加正式Mac客户端登录；复用私人账号身份与现有媒体存储，独立登记设备会话。聊天消息按稳定ID增量追加，编辑/删除使用版本与删除标记；角色/设置按记录版本同步。同字段并发编辑保留冲突记录，禁止旧整包覆盖新消息；离线改动通过游标补齐，旧备份和恢复前回滚快照保持。
MCP连接按账号加密管理，设备使用各自可撤销会话；访问/刷新凭据不进入公开网页、人设或聊天备份，不把同一个旋转刷新令牌直接复制给两端并发使用。服务器统一续期与去重，继续校验角色/工具/确认策略和允许的服务目标，写操作结果未知不重放。
系统相机、麦克风、定位和通知权限仍由各设备独立授权，不能随账号复制。登录同一个小手机账号也不能绕过第三方服务的最终授权。先用隔离双设备数据验证同时聊天、离线重连、删除冲突、撤销设备、刷新竞争和重复操作，再接本人数据。
预计需要新增必要Mac客户端/同步模块及数据库迁移，并修改私人账号后台和相关连接代码。优先复用当前资源，不自动购买或升级套餐；容量不足先说明。该范围超出“仅修改MCP连接通道”，须单独获得明确允许，当前不实施、不部署。

2026-11-16 范围授权更新：本人已明确允许“Mac正式客户端＋聊天/设置增量同步和冲突保护＋账号级加密管理MCP连接”，包括必要模块、迁移和私人后台/连接代码；要求先完成MCP修复。当前仍只核对设计和Mac运行目标，未改同步后台、未将手机数据自动覆盖到电脑。


2026-11-16 BUG-MCP-PROTOCOL-20261116，本地候选网页v1931/私人资源v1930/iOS576。用户提供Claude Opus4.6泄露mcp_call、DeepSeek V4 Pro只查whoami及重试后否认能力截图；另反馈其他服务只进普通官网。旧版5387通过没有覆盖这些实际模型输出形态，不能作为真实业务都成功的证明。
根因已复现：parseCall只接受整段JSON，开场白夹JSON会走普通聊天回退，回退正文可能直接泄露内部协议；工具说明只留下240字节，完整用法被丢弃；换模型重试同一用户消息而未再调用时，旧MCP状态仍显示为当前完成。普通回退又没有获授权能力提示，可能把缺少具体查询结果写成完全无后台权限。
MCP_PROTOCOL_DISPATCH_V2：混合协议在独立工具阶段最多纠正两次，不从解释、示例或拼接残片里提取执行指令；普通回退和工具后整理也拦截协议泄漏。截断仍只重做模型生成，不重放已提交工具。完整用法/schema保存本轮引用并在选中工具后分步读取，未看完整定义不提交该工具。保持24次模型请求、4次外部提交和原12KB输入预算，不改日常模型配置；仅工具阶段temp0.2。
增加mcp_ask用于具体产品/周期或必填信息澄清，不让工具阶段的问题丢回缺少能力信息的普通模型。普通回退保留原人设、历史、路线与输出上限，仅补当前已授权服务能力说明；不能把身份查询当额度查询，不能猜余额。旧的泄漏助手协议只从本轮工具历史投影排除，原聊天消息不删。重试保留原结果与卡片，但标为上次调用；状态改称调用已完成并说明不等于需求完成。
MCP_AUTH_ENTRY_V2：加号自动准备真正授权地址，普通官网放进可展开帮助，不再并列大按钮；有效待授权地址随本机连接保存，页面重开复用本次流程，不重复注册。已有token优先复验，保留角色/权限。最终服务登录和授权仍由本人确认，不自动授予权限。
MCP_OAUTH_CLIENT_AUTH_V1：实网定位Supabase注册201但返回客户端secret，元数据只支持client_secret_basic/post，旧版一概拒绝。现按服务声明自动选择none/basic/post，支持换码和刷新；自动客户端凭据仅本机MCP独立存储，不进入S、备份、角色提示或回执，原文/URL编码/Basic编码都脱敏；断开清除托管客户端凭据。Gmail原CIMD及公开回调差异保留，未改后台。
验证：上述11项回归在旧HEAD全部失败，修后相关构建/跨包/永久保护/健康共1375项通过。实际私人JS经生产Foundation类逐个准备Notion、Linear、Supabase及私人Gmail授权，全部通过，未登录账号、未换取用户令牌或读取私人内容。真实双端微信注入开场白加JSON后仅执行1次、正文可见且无mcp_call；320/390/430布局、120角色/80工具、收起管理通过。普通/查岗及预算/卡片门禁和提交后完整检查继续进行；尚未安装576。
来源核对：Notion公开客户端注册与CIMD文档、Supabase授权服务器元数据，以及cloudflare/mcp官方README。whoami只返回身份；search/execute是发现并调用业务接口的代码模式，不能据whoami声称查到额度。此次没有把任意JS当成只读工具，写入确认和角色/账号撤权继续生效。
工程规则：协议解析失败不得直接当普通可见内容；兼容不同模型先纠正完整协议，不能从混杂文本中宽松提取并执行。工具摘要必须有可读完整定义，重试状态需要区分历史与本次。测试必须包含实际模型返回形态和未完成业务，不能只测漂亮的标准JSON。
Mac新范围：本人明确允许正式Mac客户端、聊天/设置增量与冲突保护、账号级加密管理MCP连接及必要模块/迁移，要求先完成MCP修复。当前已核对原账号仅单份备份/确认恢复，直接多端整包覆盖不安全；工程已有Mac Designed for iPad/iPhone目标。仅完成设计及只读核对，未部署同步、未改现有云备份、未声称电脑手机已实时同步。


2026-11-16 BUG-MCP-COST-20261116，候选网页v1932／私人资源v1931／iOS577。本人只尝试两三次，截图显示32次模型调用。
已确认内站放大路径：旧任务允许24次模型请求；重复本地读取既不推进资料范围，也未停止循环。模型返回成功只代表请求完成，不代表业务查成。
5项新回归在已提交旧实现全部失败：同一片段重复读取与变化偏移量两例均实际请求24次；长工具说明分片反复请求，且缺少任务级计数。
无法仅凭截图逐条确认这32次的实际参数、归属和费用；没有把全部请求武断归因到某个模型，也没有访问本人模型密钥或收费接口测试。
MCP_REQUEST_COST_V1：一轮最多8次模型请求，判断、格式/容量恢复、普通回退及继承续写共用计数；请求前检查，超出不发送。
重复读取同一范围或读到空片段立即停止；不把停止当模型协议格式错误再修复。终止后不自动另开任务，已提交外部写入不重放。
选中工具的完整定义在预算内整批提供，成功返回并确实看到该片段后才标记已读；普通大小的定义用选择、调用、整理共3次模型请求完成。
诊断沿用现有本机存储，增加任务编号、1～8序号、判断/资料决策/结果整理/普通回复/续写纠正阶段；MCP回执与调用详情显示本轮模型请求数。
全部调用记录中MCP请求成功改称模型已返回，保留普通功能原状态；同一任务可按编号对照，不保存请求正文、工具结果或凭据到调用卡。
验证：相关MCP、源构建、跨包、永久继承、调用清单及诊断共1413项通过。实际双端微信受控流程均8次停止、0新增外部请求、设置未改、同一任务序号1～8、阶段完整、pageErrors0；读取/确认写入/自动写入/拒绝/持久化原路径通过。
先前576完成编译但因本人新报次数问题而未安装；此前一次完整测试被沙箱阻止本机端口/浏览器，不能记为完整通过。577仍待提交后全量、核心门禁、签名与手机安装核验。
Mac增量同步与加密MCP连接仍在已授权范围，按本人要求排在MCP修复之后；未部署同步、未发布网页或后台。
工程规则：本地分页与完整说明不得成为隐形多轮付费循环；每轮必须有进展检测、跨续写共享请求上限与可追溯计数，不能仅用外部工具次数限制代替模型请求限制。


2026-11-16 iOS577交付核验：业务提交8c4337dd，继承38cb9ff2的协议与授权修复；网页v1932／私人资源v1931／iOS1.0.577(577)／桥42。
提交后完整5403/5403通过，0失败0取消0跳过，343543.822709ms；此前1413专项及5项旧实现失败基线保留。
普通/查岗两遍双端核心门禁、最终MCP协议与八次费用上限、预算恢复、官方卡片和窄屏布局全部通过，pageErrors0。测试只使用受控响应，未消耗本人模型额度。
第一次完整运行被沙箱阻止端口/浏览器，不能记通过；正常权限下最终完整通过。核心便签门禁随后复现夹具跨夏令时错误：固定24小时回推使11月1日重复，30条日期只有29个自然日。
只改门禁日期生成用日历setDate回推，保留所有业务断言；旧日期输入29天、新输入30天分别复现，两端水晶球与任务合并检查通过。增加失败前置诊断，未改便签业务。
Release签名编译成功；codesign深度严格验证通过，全部1915个PhoneWeb资源与已提交Git blob逐一相符，无缺失或额外资源。安装前系统读回575；覆盖安装后精确读回1.0.577/577，启动成功，主进程41154实际运行。未卸载或清库，未改模型配置，未发布网页或后台。
普通大小工具定义受控测试为3次模型请求；8次是整轮保护上限，不是每次固定消耗8次。截图32条尚未逐项对账，不声称其全部正常或全部来自同一问题；真实角色的业务查询仍须本人用现有账号验证。
Mac后续只读核对：现有Supabase CLI可以看到私人账号项目。现有My Mac目标试编译被Apple开发账号登录失效及签名未包含本机阻止，已请本人在Xcode账户设置重新登录。未登录小手机账号、未导入手机数据、未部署增量同步或MCP加密托管。
清理：删除本轮可重建便签/衣柜两张测试图并移除空.codex_tmp；无新增工作树、源码副本、版本脚本或重复安装包。原配置、精简交接、用户存档、签名Release应用和固定预览图保留；Mac构建诊断保留供继续处理。


2026-11-16 Mac客户端候选 PRIVATE_MAC_CLIENT_V1：本人指出Xcode界面已登录。没有要求退出或反复登录；在原登录状态加allowProvisioningDeviceRegistration后，Mac开发设备已登记、签名更新，原My Mac编译通过。最初认证报错已不再出现，但不能据此反推其唯一原因。
进一步核验发现My Mac/Designed for iPhone产物仍是iPhone可执行格式，直接open报incorrect executable format，不等于正式Mac客户端已可运行。采用独立macOS目标SmallPhoneMac，复用原PhoneWeb.bundle，不创建第二份网页源码或新工作树。
新增PhoneCompanionMac模块、独立沙箱与Mac账号Keychain。Mac账号仅经原私人账号服务登录，凭据不回到网页/聊天/备份；退出使用scope=local，避免退出手机。刷新合并单飞，换号/退出代数校验防止迟到请求覆盖当前账号。
仅本App主框架、原始index文件能调用Mac原生桥；外部HTTPS授权在系统浏览器打开，子框架不取得桥对象。MCP网络复用原Foundation受限类，不拷贝或扩大允许地址、重定向、长度与并发策略。Mac不登记成私人伴生手机、不复制系统授权。
PhoneNativeBridge以平台编译条件隔开原iOS声明，仅在macOS编译共用网络类与薄适配。去除平台标记并还原import顺序后，整个原iOS段和MCP网络类与85776cd2逐字节相同；iPhone目标重新编译成功。
独立Mac目标首次编译发现WebKit调用标签不符，按本机SDK改为in/in/completionHandler后编译成功。账号受控回归发现Substring公开字段无法按String用于WebKit，已显式转换；URLProtocol夹具补请求体流读取，未放宽断言。
验证：共用MCP/永久继承/跨包1374项通过；新增Mac原生账号测试使用内存Keychain与受控HTTP，核对脱敏可序列化状态、失败登录保留旧凭据、禁止覆盖手机备份、本设备退出、迟到登录隔离与并发一次刷新及轮转保存，1/1通过，无真实账号或模型调用。Mac/手机编译验证通过，最终候选提交后全量及实际Mac启动仍待完成。
版本与手机状态：当前手机仍已交付1.0.577/577、私人资源v1931。Mac候选暂用同一版本身份；Mac新增Xcode版本行按现有格式保存，官方bump_version.py dry-run通过。没有再次安装手机或发布网页。
当前Mac只完成独立客户端与账号接入基础，聊天/设置增量、冲突处理、账号级MCP加密托管、真实账号验证仍未完成；没有把单份云备份当实时同步，没有恢复或覆盖本人数据，没有部署数据库迁移。Supabase现有私人账号项目只读核对仍只有备份相关三表。


Mac手机号首屏修正：本人看到原共享网页的邀请码入口，指出应输入手机号。现由原生窗口先检查账号，未登录直接显示手机号/私人密码与显隐眼睛，Apple账号不参与小手机登录；不再先实例化共享网页壳，也不需要找顶部账号按钮。
登录成功后在原生页说明账号已连接、设备同步尚未启用；同步未完成前不显示空白小手机，不自动下载或上传整份备份。更换/退出账号清除本轮同步就绪状态。后续网页数据存储按真实账号UUID独立建立WKWebsiteDataStore，避免Mac换号共用localStorage/IndexedDB。
785f602e独立Mac可执行文件已通过严格签名并实际打开小手机Mac窗口。随后用户指出首屏问题，本轮为待交付修正；最新入口编译通过。账号MCP基础仍未接增量与加密托管，不能称为已实现多设备同步。
首次新增Mac目标后的完整测试为5404项、5390通过、14失败，全部失败是历史iOS版本检查把新增Mac两处配置也计入12处。未改业务或把12简单改成14：测试共用工具只排除明确SDKROOT=macosx的配置，原14份测试各自的iOS十二处断言保留；新增Mac专项核对两处版本与总十四处。
修正后上述版本、iOS继承与原生Mac账号专项71/71通过，0跳过；普通/查岗双端核心门禁通过，pageErrors0。最新Mac入口本机签名构建通过；完整测试最终重跑待完成，尚未再次安装手机、未发布网页或部署后台。
规则补充：目标可编译、签名包含Mac、Mac可执行格式、窗口启动、账号登录和数据同步分别核验；不得把其中一个当全部完成。新Mac目标的版本需独立检查，保留原iOS发布继承断言。原生登录前不实例化带旧授权入口的空网页壳。


## Mac 私人账号与设备同步底层

**2026-11-19 最新决定（595已安装，页面待本人验收）：** 用户取消设备数据同步及主副管理。原生注入 `__SMALL_PHONE_DEVICE_SYNC_RETIRED__`，客户端仅使用本机存档、已有账号和独立MCP凭据；不再推拉聊天/记忆/设置，不等待同步后聊天或保存。`__SMALL_PHONE_ACCOUNT_SYNC__` 仅为存储命名空间和CAS兼容保留，不能关闭后切回旧目录。云备份只需登录账号所有权及本机读取完整，不依赖主副身份。旧设备记录、凭据、存档及备份不删除。下文同步实现为历史，不能按其重新启用。


接入更新（2026-11-17）：`private-device-sync-client.js` 已接实际状态，手机自动迁移当前角色、逐条消息与设置，新设备等待来源完成后显示内容，不调用旧备份恢复。原生文件及网页存储按账号分开；原手机目录只归原账号，系统授权仍按设备独立。安装标识保存在本机 Keychain，重新密码登录保留来源身份，已替换或撤销的旧会话不能接管。手动微信采用跨设备任务租约，明确自动任务仅来源设备执行，其他原有手动功能保持；冲突保留候选并显示数量。媒体分块写入账号隔离对象目录。

`phone-mcp-vault` 对受限官方连接统一加密保存凭据和续期，准备、激活及确认完成后本机才清除旧凭据；未知外部写入不重放，自定义 Host 仍走本机连接。新增两个函数自行通过 Auth 验证身份及设备，只有这两个函数部署使用 --no-verify-jwt；其他函数不变。已有备份及私人伴生保持。候选专项与原生编译已核对，实际部署、最终完整门禁、提交后安装和本人双设备数据验收继续，不能把受控测试当真实同步完成。

Mac 原生首屏由 `PhoneCompanionMac/MacPhoneApp.swift` 显示手机号和私人账号密码，账号由 `MacPhoneAccount` 经原私人账号服务验证并保存在 Mac 本机 Keychain。登录后共享网页壳受 `hasSyncedData` 保护，按真实账号 UUID 分开 WKWebsiteDataStore；账号连接不能当作聊天与设置已同步。Mac 不登记成私人伴生手机，也不复制系统权限。

`202611170001_private_phone_device_sync.sql` 独立维护设备、来源状态、版本记录、幂等回执与冲突候选；旧备份三表保持原有语义。首次来源只能由手机建立，未提交任何记录不能标记完成，准备期只接受来源设备写入。写入和撤销在同一账号锁下进行，确保游标顺序与提交顺序一致。版本冲突另存候选，不覆盖当前值；删除留下标记，撤销设备不能用同一 Auth 会话重新登记。普通账号没有直连表和 RPC 的权限。

`supabase/functions/phone-device-sync/core.mjs` 验证真实 Auth 身份后才采用 JWT 会话标识。每账号随机密钥由独立后台根密钥包裹，HKDF 分别派生数据加密和摘要密钥，AES-256-GCM 绑定账号和记录。它属于服务器可解密的账号级加密。媒体最多 1 MiB 一块，以内容校验和账号隔离地址写入原私人对象存储的 `device-sync` 路径，不塞入数据库；原备份目录不动。根密钥不得进 Git、日志或参数，不能覆盖未知现有值。

两端原生 `account.sync` 只支持固定服务与操作，长度、超时、重定向和 Cookie 受限；网页子框架没有账号桥。手机与 Mac 续期均单飞，退出本机不退出另一台；迟到响应必须复核账号代数。

`PhoneWeb.bundle/private-device-sync.js` 提供独立的持久化增量日志核心，不自动挂载或启动同步。待发项先落盘，同 UUID 同载荷安全重取回执；接收先写收件日志，再应用数据并推进游标，重启先重放。已有冲突不循环提交。换号后拒绝迟到响应。App 状态、媒体的适配器必须完整保存成功后才提交游标；电脑未完成来源读取时不能把空状态解释成删除。MCP 凭据仍沿原独立本机模块管理，不能借此直接复制轮换令牌；接入账号托管需完成统一续期与外部执行去重。Mac 自动任务治理和状态适配完成前保留网页壳保护。

验证：`tests/private-mac-sync.test.mjs` 使用实际 Swift 方法、实际 SQL/WebCrypto 与双设备日志验证隔离、版本、冲突、丢回执、收件恢复、媒体与来源保护；`tests/private-phone-account.test.mjs` 和 `tests/private-native-file-backup.test.mjs` 保留原账号/备份路径。测试使用受控网络，不代替真实双端数据验收。核对到：2026-11-17。


### 账号同步暂停与恢复约束 2026年11月17日

真实578数据事故后已回退577，九个新同步RPC暂停。未完成真实存档优先级取证前不得再安装578或启用同步。用户允许从固定原始快照恢复，19:12历史主经独立保全、停止App、刷新恢复激活时间、原生主文件单独写回及逐字节回读后才启动；保留原聊天和图片库，未走占位messages的整份导入。启动后再次核对API、壁纸和7朋友圈保持，用户确认三项正确。全部恢复证据保留本机；1条记忆差异未自动合并。扫描allowNewer可重读已变更物理槽，不能把活动列表当不可变备份。完整根因仍待查，不能以受控测试通过宣布迁移安全。


## 私人多设备同步与主设备管理

**2026-11-19 最新决定（595已安装，页面待本人验收）：** 用户取消设备数据同步及主副管理。原生注入 `__SMALL_PHONE_DEVICE_SYNC_RETIRED__`，客户端仅使用本机存档、已有账号和独立MCP凭据；不再推拉聊天/记忆/设置，不等待同步后聊天或保存。`__SMALL_PHONE_ACCOUNT_SYNC__` 仅为存储命名空间和CAS兼容保留，不能关闭后切回旧目录。云备份只需登录账号所有权及本机读取完整，不依赖主副身份。旧设备记录、凭据、存档及备份不删除。下文同步实现为历史，不能按其重新启用。


核对到 2026-11-17。日志核 private-device-sync.js、适配器 private-device-sync-client.js、原生 account.sync 与私人后台共同完成增量。协议 2 使用独立本机缓存及 state/sync2/、blob/sync2/ 命名空间，旧代归档保留。load 的早期 TDZ 也须取得原生账号。未知来源分叉停止；精确 SHA 核准只授权一份内容，首次对齐前保存并读回旧副本。原生 CAS 与经过校验的父指纹允许安全补完中断镜像；删除投影须清除旧逻辑键。

主权与初次 seed 来源分离。主设备可移除其他登录设备；副设备服务端也无此权限。换主设备必须 fresh 验证当前账号密码、按版本原子切换；撤销同时阻断同步、MCP 和旧 JWT 的私人备份访问。系统权限按设备独立授权，Mac 空闲不额外调用模型。媒体覆盖引用图片、相册、音频、音乐、放映室及原始键的通话视频。MCP 凭据走账号加密 vault，不进入 S 或普通同步记录。

回归位于 private-mac-sync、private-native-account-storage、private-account-browser、private-mcp-vault 和 permanent-fix-guard 测试。受控通过不代表真实设备数据、真实 MCP 业务或迁移完成；事故取证和当次进度查维护档案。

2026-11-18 首批确认：已确认的初始逻辑键不必等待持续变化的身体计时等后续修改全部清空。仅在schema、所有初始新键和内容分块已确认、pull无剩余页且无阻挡冲突后结束；较新修改和媒体留在持久发件队列继续CAS同步。媒体泵等seed ready，不能手改云端ready或丢弃pending来绕过等待。真实连续更新回归须在旧实现失败。

2026-11-18 远端首批图片必须主动补载privateBootImageKeys，壁纸在本地没有缓存时可能没有DOM标记；补载按当前context、媒体完整性验证与编辑保护执行，媒体只读GET不被持久写队列阻塞。加入首批和媒体晚到的真实主屏/图标解码回归，不能用手动imgGet成功冒充界面已恢复。

2026-11-18 iOS/Mac581候选追加账号不中断保护：账号只供本人多设备使用，日常聊天、查看、设置不应被同步或认证超时阻断。只读核验iPhone仍为主设备、主权版本1、两端未撤销且Auth会话存在。适配器原先将含“账号”的错误归入authentication，且authentication_required会触发signout。现仅register明确device_revoked才退出；device_revoked_or_unknown先注册确认。认证/网络错误保留身份、本机内容和发件队列。已核实来源或同账号完整缓存先打开、后台验证；已确认移除保留独立access标记，离线缓存不能复活旧登录。降为副设备只改变管理/自动权限，不退出。提示持续可读，登录按钮有忙状态。
本人手动回复在归属核实、认证未完成/网络失败时使用原模型路径并保存本机，重连补传，不重放模型；自动回复仍要求已确认主设备，在线租约保持。真实HTML受控验证认证超时冷启动、持久错误、手动回复、重开保留、重连补传及无重复模型调用；原有MCP和主权/账号隔离继续测。iPhone Keychain原先先删再加，失败可能丢凭证；现SecItemUpdate，仅notFound时Add，失败保留旧值。Swift故障回归旧失败新通过。读取暂被系统拒绝返回可重试错误，不冒充未登录。认证HTTP45秒、外层60秒。后台Auth429/5xx返回503可重试，401仅认证拒绝，不外泄上游详情。无新迁移、不改主权、不整包恢复。27项同步/真实HTML/凭证专项通过，完整回归和真机安装结果另记。Word只追加原XML并验证其他ZIP成员不变，不宣称既有损坏XML可正常排版。

2026-11-18 iOS/Mac582候选：用户明确不要账号服务器异常提示遮挡任何正常页面，只在点开授权与数据后显示。移除全局fixed提示条及其创建代码，持久连接状态/错误仅保留在该页私人账号区域，轮询就地更新文字；主屏/聊天无此提示，原有登录模态错误仍可读。真实HTML回归旧581因出现全局banner失败；新实现验证主屏无banner、打开授权与数据可见超时文字、退出页面不可见，手动聊天、重开保存与重连补传继续通过，27项专项全过。原生能力、主权与同步协议未改，完整回归/签名安装结果后续追加。
581真实安装：42f14607，双端1917资源与Git逐字节一致，iOS六目标entitlements与580相同。手机安装前后最新core SHA均db39a31c7af022785ada2048518e8aa8c821a5005f8ff3d68ac71a0ac61387b6，保全17文件125586956字节，物理quick_check通过。当前缓存21103消息，原21087逐条内容/顺序完全保留，23角色；pending1 blocked1仍留存。Mac1921文件与候选相同，Application Support不变。
581首次启动被iOS开发者验证拦截，系统截图“无法验证App，需要互联网”。与577实际同签名Apple Development N orth、同描述文件，有效至2027-11-17、PPQCheck=true，开发者模式开启；苹果官方说明开发签名首启须PPQ联网，不能把本地codesign成功当作设备许可成功。指导设置验证入口不适用于该付费开发安装，用户页面确实无按钮，已纠正。5G/VPN关闭尝试后用户稍后确认能打开；唯一联网失败根因未证实，不改证书、不删App或数据。Mac实屏已见主屏壁纸、自定义图标和组件照片恢复，音乐封面尚有缺图，不宣称全部媒体完成。

2026-11-18 iOS/Mac583候选：用户连续明确UI设计是长期要求，不能反复交付明显粗糙的页面：主题一致、按钮尺寸克制、留白/对齐/文字可读、不堆多余控件，页面与按钮提供自然轻量反馈。小手机设置原有弹窗为黑底白色细描边包边，本轮账号弹窗按此延续；标题保持单行和充分宽度，右上角36px圆形叉号，无全宽灰色关闭条。设备切主入口收为小型文字操作；只有明确进入密码确认后才强调确认按钮。登录、设备与修改核对弹窗的新增样式局部作用，避免继承无关粉色主按钮；复用现有openModal且:has作用域随内容移除，不污染后续其他弹窗。按钮按压、键盘焦点及禁用反馈遵循减少动态效果偏好。后台异常仅进入授权与数据后可见，不再生成全局提示条。
该要求已写入AGENTS.md、精简交接入口和本轮明确授权的记忆更新便笺，后续工作区域必须继承。真实HTML在320/430宽度检查圆形关闭、标题未换行、无横溢出、黑底/白色细边及紧凑操作；实际截图已检查并展示测试预览，真实账号仍2设备。最新该浏览器全流程通过，保留手动聊天、超时本机使用、保存重开、重连补传、MCP和主副权限；旧自动样式回归执行受到权限审核超时阻止，不能伪报旧测已运行失败，用户旧真机长条/挤压反馈保留为事实。早先582全量5436通过/1动画时序失败/2提交前版本工具跳过，动画原用例单独复验通过，版本工具4/4，双端普通/查岗门禁通过；582没有安装，因用户追加UI要求整合为583。
自动权限审批多次超时；普通沙箱即使取得目录/网络权限仍因macOS MachPort不能启动Chromium，非产品错误，不能改测试绕过。用户已于本轮明确允许运行沙箱外既有静音测试脚本后，583完整回归正式启动，当前日志583-full-tests.log。尚待最终门禁、提交后的签名构建、保全最新存档、覆盖安装和真机核验；当前iPhone/Mac实际仍581。没有新迁移、没有清发件队列、没有覆盖旧存档或回退旧整包。

2026-11-18 iOS/Mac584候选：用户报告额外备份展开后刷新会折叠，账号已变化错误和重连无反应阻断使用，并担心持续调用额度。用户明确选择：手机有实际变更才上传少量增量，电脑关闭不拉取、打开/回前台立即补齐，以便手机已关闭时电脑仍能读取已上传内容。
旧583真实HTML复现privatePhoneAccountRefresh(false)销毁同一账号context；旧实现新增重连保留回归返回context=null失败。根因：状态刷新、备份回调均无条件调用accountChanged，retry也关闭journal/增加epoch，误作真实切账号，取消当前回复与媒体任务；旧请求完成后又把取消错误当网络故障显示。584对同owner刷新/重连保留context、发件队列、权限和可用本机视图；只有真实账号切换/退出/确认移除才失效。取消采用typed标记并静默丢弃旧操作结果，重连合并排队且优先于自动保存，不再用重复重建context重试。设置内展示重连进度；页面不会被取消错误遮住。额外恢复展开状态只存在UI内存，通过稳定details ID与toggle捕获，render/paint后仍展开，不放进S或同步数据。
调度：实际改动先在本地收集成持久增量，无变化通知不发云请求；打开、回前台/重新联网立即同步。无变化前台每5分钟仅一次check，服务端经账号和设备校验后只读取至多一个seq及主权，返回changed布尔，不解密聊天、不读图片、不枚举冲突。后台/pagehide清轮询；失败按30秒/2分钟/5分钟/15分钟退避，最多4轮自动重试，随后等待实际变化/重新前台/手动重连。自动计时等后台细碎变化按分钟合并，聊天与用户交互优先。check使用现有records表的user_id/seq索引及原service_role权限，无新迁移；原生仅增加允许的check动作，不改签名权限。需发布既有phone-device-sync的新后端再安装584；MCP vault、根密钥和旧记录不改。
29项同步与真实HTML专项通过，另可推进时钟验证30分钟无变化只有6个check、20次时间戳保存0云请求、隐藏无同步计时器、自动计时20次变化只上传最终合并状态、重新打开立即上送真实新消息。真实HTML保留旧图与晚到图片、手动聊天/MCP、草稿、账号隔离、主副权限，并新增刷新后context不变与恢复区持续展开断言。调度更改暴露测试源端snapshot只project而未更新codec的旧夹具问题，源端自己在接收其他字段时丢失尚未投影的homeBg；按真实客户端的setLocalProjection更新测试源，全部原断言保留，未调整等待时长或绕过用例。初次把busy检查放入多阶段身份guard存在提交后回滚风险，最终使用独立applyingRemote发布锁，guard仍仅判断账号；普通聊天不等待长网络读写，但等待本机发布临界区。未通过的候选从未装机。
已只读核验phone-ai Pro当前计费周期2026-10-29至11-29实际用量：Edge 68814/2000000，Egress1.779/250GB，Storage平均0.76/100GB，Realtime0/5000000；均未超额，页面显示当前不计超额费、超过可能限制，用量至多延迟1小时。组织仅有当前私人项目。此数值是当时页面快照，不能保证未来用量；初次媒体与实际聊天、原有备份等需另计，不能把状态检查上限说成全部账号调用上限。未购买、升级或更改计费设置。
584完整回归和双端聊天门禁、最终提交/构建安装及真实数据核验另记。目前手机/Mac实际仍583，cc7b0cde；新增低调用check后台尚未部署。原始存档/图片/回退与各次保全证据不删，不清队列或选择40份冲突。

2026-11-18 584发布前验证：完整Node回归5441项，5438通过、2项提交前版本检查跳过，唯一失败为测试开始时编译说明仍旧版本；更新说明后原8项用例全部通过。29项同步专项通过，另新增自动后台变化分钟合并断言单独通过；普通/查岗核心门禁分别32/33条结果，均覆盖网页和私人版、pageErrors=0。当前准备提交后构建，不把测试等同真实安装或全部图片完成。

2026-11-18 584实际交付：业务提交3ae7884e580c554e942508777918ce40f1370b90。iPhone/Mac Release均成功，两端各1917个内置资源逐字节匹配提交，严格签名通过，iOS全部6个目标权限与580相同。普通沙箱首轮Xcode宏插件被系统限制而失败，沙箱外原命令成功；不是源码编译错误。提交后版本工具4/4通过。私人phone-device-sync已部署第4版ACTIVE，MCP vault仍第1版；无新迁移、未动根密钥/原记录，未推送网页。
安装前新保全before584：17文件145707209字节，原生及同步缓存两次元数据稳定、SQLite物理quick_check通过；原21087消息全部仍在，当前21121/23联系人，原文无丢失。一条转账消息从原始来源更新收款与钱包结算字段，保留新状态、不回退旧状态。原生核心SHA db39a31c7af022785ada2048518e8aa8c821a5005f8ff3d68ac71a0ac61387b6安装前后相同；iPhone读回1.0.584并启动PID48837成功。Mac覆盖1921文件完全等于候选、Application Support未被安装器修改，实际显示v1938。真实Mac连续2次点额外恢复刷新仍展开；设备页正常显示2台、iPhone主/Mac副，副机无移除操作；黑底白细边、右上圆叉正常。
真实两端只读核对：Mac已有安装前手机21121条消息，无缺失、23联系人；仅一条消息的翻译状态/译文与时间较早手机快照不同，原文相同；转账新状态已到Mac。媒体清单从583保全152推进至before584的212及Mac实读218，表明补传有进展，仍不能宣称历史图片/音乐全部完成，Mac唱片封面需继续实查。云端135份未解决候选分布6个key，包含584后14份；Mac当前保留roleBody候选，未选择或删除，不能自动用旧整包覆盖它们。后台blob/record分块数量不等于图片数，不应混报。首批历史数据/媒体、真实自动内容变化和旧每日备份仍需调用，5分钟check仅为空闲同步检查，非所有功能总额度上限。
GUI核验一度因异步重绘导致旧AX索引落到清空数据确认页，立即取消，未确认执行；随后的坐标刷新被自动审查以位置不能确认拒绝。重新读取最新完整AX并在同一调用内精确匹配“刷新状态”按钮后安全验证两次成功。后续真实账号UI操作必须即时核实控件，避免跨重绘复用索引，不测试破坏性确认。4张本轮可重建临时PNG已清理；原始存档、唯一SQLite/WAL诊断、签名和577回退继续保留。

2026-11-18 584后续真实界面复核：返回Mac主屏后，壁纸、自定义图标、人物组件和唱片封面均实际可见；此前唱片封面待实查项现已通过，未修改数据来伪造显示。这里只确认当前可见图片，历史媒体整体仍补传中。实际21121条消息与安装前手机快照原文一致（翻译元数据1项不同）。


## 备份文件导出

**2026-11-19 最新决定（595已安装，页面待本人验收）：** 用户取消设备数据同步及主副管理。原生注入 `__SMALL_PHONE_DEVICE_SYNC_RETIRED__`，客户端仅使用本机存档、已有账号和独立MCP凭据；不再推拉聊天/记忆/设置，不等待同步后聊天或保存。`__SMALL_PHONE_ACCOUNT_SYNC__` 仅为存储命名空间和CAS兼容保留，不能关闭后切回旧目录。云备份只需登录账号所有权及本机读取完整，不依赖主副身份。旧设备记录、凭据、存档及备份不删除。下文同步实现为历史，不能按其重新启用。


只读固定快照（PRIVATE_READONLY_SNAPSHOT_V1）：私人 iPhone 的 `PhoneNativeBridge.swift` 用当前账号和既有来源选择器限定原生存档及 WebKit 目录。所有数据库先开启只读事务固定读视图，再用 SQLite backup API 复制到独立目录；不对原库 checkpoint、不恢复、不覆盖。外置媒体先复制并前后哈希核对，数据库输出转独立 DELETE 日志并 quick_check，BlobFiles 指向的原件缺失则失败；结束时重查核心原文与文件清单。失败不发布完整证明。整个 App 只允许一个前台任务，退后台/换号停止，异步状态轮询不占用存档写入队列。系统协调器只压缩已经固定的目录，ZIP 与清单哈希写入完成回执后才允许分享；重开读回核验，未完成旧副本保留且拒绝覆盖。入口在授权与数据现有备份分组；生成、系统保存和手机外副本核验分别验收。原库包并非普通 JSON 导入包，历史已经缺失的应用图片引用不能靠它恢复。`private-native-account-storage` 行为测试、`private-daily-file-backup` 手动入口及既有浏览器检查的 `NORTH_SNAPSHOT_UI_AUDIT` 覆盖此流程。

自动云备份（PRIVATE_BACKUP_PRIMARY_AUTHORITY_V1）：旧浏览器来源标记缺失不能单独把已核验的当前主设备永远挡在确认外。只有账号同步已 ready/authorized、种子 ready、当前账号核心已启动并匹配 owner、主设备权限明确时，自动任务才可绕过旧标记；首次绑定、未知归属和副设备仍拒绝。生成前及原生分块提交前重查权限，缺失原件仍拒绝覆盖旧完整云备份；等待前台、90 秒空闲、性能保护或重试原因只在授权与数据显示，不冒充成功。停止/退后台的 App 不承诺定时上传。


独立验收：给既有 `scripts/check_backup_realistic_browser.cjs` 设置 `NORTH_BACKUP_FILE` 为本机备份绝对路径、`NORTH_BACKUP_REPORT` 为已有 JSON 记录路径，再经 `scripts/run_tests_mac.sh --check` 执行。仅用一次性私人浏览器存储，阻断外部请求；真实导入后到无脚本页面读回实际数据库逐栏目比对，再正常重开确认原有资料保留。报告分开记录 `coreRestorePassed` 与 `completeMediaBackup`；音频引用、本地歌曲和放映室元数据不能当作原件已打包。真实文件与凭据不入仓库。无文件参数仍走原有万条聊天及媒体性能测试。

主设备冷保全先由本人安排暂停聊天，并用 CoreDevice 正式 JSON 进程清单确认 App 真正退出；不能靠表格过滤名称判断。固定源前后清单，同时保全数据库、WAL、外置 blob。单文件复制的本地修改时间可能是复制时刻，应以成功回执、大小、SHA256 及源前后稳定性验收，不能因此放开存档版本保护。只接续本轮副本，不覆盖旧唯一证据。原始库保全包不是一键 JSON 导入包，数据库检查及独立还原结果须分别报告。

已核验冷副本可通过 `NORTH_RAW_PRIMARY_DIR` 指向独立主设备备份目录，再运行同一检查脚本。工具要求目录内 `backup-manifest.json` 明确已验证，并核对当前源钉选、账号、核心/图片库哈希；只展开主存档明确引用的三个聊天归档，未引用的旧 `__messages` 不自动拼回。未知结构、截断字符串、混合未处理尾巴、未核验来源均拒绝。生成的 `core-restore-audit.json` 是隔离验收材料，故意没有普通导入所需的顶层 settings，不能误当一键媒体恢复包。正文只在本机一次性存储处理，记录仅保存栏目哈希与计数。

`src/app/045-momentEditorPeopleJump.js` 的 `exportData` 使用 `fullBackupFileBlob(progress, stats)` 分段生成 JSON，不拼整份超大字符串。显式传入本地导出统计时，缺失/读取抛错的 `idb:` 图片和 `album:` 原件保留原引用，并追加 `_backupMedia` 缺失清单、报告数量及无法完整恢复图片，聊天及其他可读取内容继续导出；不改当前 S、图片引用或原始存储。不能把“读不到”直接认定为原件永久损坏。聊天归档读取/JSON 失败仍中止，不伪造完整聊天。私人云备份只有核实服务端 preservationVersion=1 后才传 stats：缺图时保留原引用和缺失清单，上传到独立 partial 槽位，不替换既有无缺图文件备份或 legacy JSON；旧服务器仍拒绝此上传。公开版和普通严格调用不变。

`beautySaveFile` 区分系统分享、取消、网页下载和原生待保存。Apple 分享失败必须保留失败，不能转网页下载后宣称已导出。iPhone 的 `LocalPhoneWebView.Coordinator` 与 Mac 的 `MacPhoneBridge` 仅接收内置主文档发起的 Blob 下载，使用 WKDownload 将文件落到独立本机临时位置，完成后交给系统分享/保存面板；远端链接与子框架不获得此能力。面板完成或失败只清理该次导出的临时文件，不碰存档。文件生成不等于已保存，必须区分系统面板和真正交付。

保护：`backup-streaming` 验证坏图抛错、相册缺失、好图和原文保留、Apple 分享失败及原生待保存；`ai-relay-project-key` 保留相册原图/缩略图原字节、云备份缺失拒绝。原生导出须 SDK 类型检查，实际 iPhone 系统保存仍要在安装后确认。核对到：2026-11-18。

### 同步与 MCP 公共链路补充

`private-device-sync-client.js` 不再创建全屏同步/登录遮挡层。状态只更新“授权与数据”的账号区域；未核实或其他账号内容仍受 gateAllowed 保护，不能因取消遮挡就绕过账号隔离。首次云数据验证并保存后立即设置本机可信标记，后续手动使用不再等背景网络。

回复占用按账号/微信号/角色由 Web Locks 和本机 Map 防止重复。发起前持久化本机的精确 device/thread/turn/leaseToken，重开后的主动回复只有在获得本机跨窗口锁后才可清理自己留下的精确旧租约。无 Web Locks 时等待原服务端租约失效，不能猜测或抢占；其他设备或本机活窗口的租约不移除。拒绝申请不推断是“另一台设备”，已可见的回复也不因后续上传失败被报成模型未回复。真实页面受控测试保留同消息主动再回复、旧租约恢复、活窗口锁与其他设备续租、MCP、媒体、草稿和账号切换。

MCP 验证分服务握手/工具目录与账号托管同步两阶段。后阶段失败要明确“服务验证已通过，但账号连接同步未完成”，保留已有连接和角色许可；不把本机工具目录当跨端验收。`phone-mcp-vault/core.mjs` 将 Auth 的429/5xx记作临时503，真实认证拒绝仍401。原生 `PrivateDeviceSyncHTTP` 保留受控5xx的错误码及unknown标记；不能丢失未知执行状态后重试写操作。脱敏回执核实 Mac 的 GitHub/Supabase 已读到工具目录后才在公共同步阶段失败；固定端点405只证明可达，不证明本人账号托管完成。核对到：2026-11-18。

已同步MCP连接保留规则：已托管、无待发布配置/迁移/冲突时，重新验证不再强制账号list；临时验证失败保留上次connected、工具目录、角色授权和凭据。只能以真实认证拒绝/明确撤权等结果改变认证可用性，网络故障不冒充断开。对应private-mcp-vault受控回归证明账号list失败仍不阻塞已同步验证，rpc临时故障不改变连接内容。核对到：2026-11-18。

MCP_NONEXPIRING_V1：无到期时间连接在旧元数据更新中被写入裸exp:undefined，导致整个账号连接列表503。新写入遵守JSON有效性；旧密文仅兼容顶层唯一exp字段的该历史格式，不匹配字符串、不接受其他损坏JSON，读取不重写凭据。真实AES夹具旧失败新通过并核对原token/角色/工具保留。核对到：2026-11-18。


## 长库启动竞态与电话事件（2026-11-18候选）

2026-11-23 最终候选：`PRIVATE_CORE_NATIVE_AUTHORITY_V1` 将已核验的原生核心作为单一保存/启动依据，旧IDB核心冻结为恢复参考，不再同步写入或阻断启动；原生原子写、CAS、账号边界与原生保护副本继续。原生正文未确认则仍提示，绝不生成IDB独立核心分支。新标记仅由已验证启动后的保存或本人确认恢复入口建立；未标记的未知分叉不自动选，先双原文归档读回，再本人明确确认原生主档，JSON正文不变、旧IDB不改。前一跨库祖先候选在发布前被放弃，从未安装。下文的镜像对齐属于历史兼容和未标记来源的保护，不可重新作为已确认原生主档的启动门槛。


PRIVATE_CORE_RECEIPT_READBACK_V1：原生保存丢回执时，先以不更新缓存头的primaryOnly读回核验；仅当前账号、正文SHA、完整原文、版本、保存时间及父指纹全部对应同一写入才返回成功。读回不同不能刷新CAS并重试覆盖。真正未确认仍提示并记录固定错误类别；不得将一次回执失败说成全部数据丢失。

PRIVATE_CORE_RUNTIME_REVIEW_V1：原生和WebKit镜像若无可验证直接祖先关系，保持禁止自动选择。完整深比较所有非presence/roleBody字段（含未知字段），仅当其余角色/记忆/设置/索引等全部一致、双份指纹和账号归属验证通过时才显示本人确认入口；绝不靠数量或时间自动放行。确认时重新读两份并核对同一指纹，将双方原文和原启动索引写入当前账号既有journal的不可覆盖配对键、读回核验，再以单事务CAS对齐备用镜像；不写原生主文件、不碰长聊正文。变化期间有任何新存档/换号即停止。逻辑相同但对象键序不同可修复元数据，真实内容差异仍阻断。PRIVATE_CORE_MIRROR_CAS_V1挡住迟到旧镜像；PRIVATE_NATIVE_CAS_GLOBAL_QUEUE_V1让所有原生桥共用读/比/写串行队列，账号与原CAS保持。BOOT_FAIL_TERMINAL_V1保护真实失败原因不被12秒进度或60秒超时覆盖。恢复框使用原生dialog顶层，仍保留原App锁屏/授权，不绕过正常内容访问；320/430居中与对比真实验证。

PRIVATE_CORE_CONFLICT_EVIDENCE_V1：私人启动存档冲突仅追加本机诊断指纹、数量和固定栏目，不记录正文或密钥、不自动选择任何来源。必须区分进程启动成功与页面/真实存档验收；不得按时间戳绕过冲突保护。

MSG_ARCHIVE_BOOT_RACE_V1：长库占位尚未展开时不写删，读后核对同一S/messages并重新计算added。避免读取期间新尾巴删库或误标已入库。message-archive-no-wipe旧四项失败，新9/9通过。

CALL_EVENT_CONSUME_ONCE_V1：明确静默及已显示回复消费精确事件，私人只来电动作也等待执行结果。CALL_MISSED_SESSION_V1要求横幅实际呈现及相同session、账号才记未接。CALL_REAL_FACTS_V1只把系统记录作为来电事实，模型自己说过不作依据。CALL_REDIAL_THREE_V1把原三次上限接到当前入口，显示成功才计数，正常独立重拨允许，既有新用户互动及正常结束清零保留。私人专属伴生和网页审计差异不覆盖。

NORTH_CALL_EVENT_REPLAY=1复用check_chat_authorized_phone：真实双端aiReply（只模拟HTTP模型）核对静默消费、只来电成功、320/430横幅、未接一条、后续聊天无旧事件。incoming-ring-continuity测旧session、无横幅、账号及三次。未声称真机或实模已重现。

2026-11-18最终核验：5460/5460，普通/查岗/MCP/电话事件双端门禁通过。手机和Mac585已安装；手机21250消息逐条原文一致、23联系人保留，新增3家MCP连接已实际取回。没有代选角色；第三方业务未替本人执行。

网页v1940已发布：Pages构建44482368648成功，线上app.js/小手机.html/sw.js/index.html与候选逐字节一致；手机先安装验证后发布网页，私人功能分离保持。

2026-11-19候选586：原生异步备份丢失Web Share手势，改优先WKDownload；同步等待丢失调用栈，改等待前捕获来源；带功能事件的当前用户消息保留原副端许可，后台事件不放行。旧回归失败、新专项通过。C真实文档搜索通过；其余四连接、400原因和实际保存待验，未安装发布，不宣称完成。

BACKUP_SAVE_GESTURE_V1：2026-11-19备份补充：Safari网页采用生成后再次点击保存，防止异步处理消耗系统手势；分享被拒只显示下载入口，不伪报成功，关闭页面不遗留导出忙锁。NORTH_EXPORT_SAVE真实浏览器点击确认userActivation且读回JSON通过。私人版继续直接原生WKDownload，实际系统保存待验。

2026-11-19 MCP 确认规则核对：MCP_CONFIRM_ALL_CALLS_V1 在客户端和账号托管端一并执行，确认模式不豁免只读工具；握手和目录读取不属于角色业务调用。MCP_NO_UNEXECUTED_RESULT_V1 在首个真实调用前只接受结构化决策，无回执自然语言不能当工具结果。MCP_CATALOG_TASK_ORDER_V1 保留全部已授权工具，仅按当前任务中的服务/工具名排序目录预览，不以64项截断授权目录；仍保留12000字节输入、8次模型请求、4次外部调用及重复读取/写重放保护。三项客户端旧实现回归失败，后端只读确认旧回归失败，新专项通过后另记。

2026-11-19 备份缺图保护：Mac实测数据打包完成、177张暂不可读，但没有系统保存窗口，不算导出成功。原生也改为文件生成后新点击保存按钮；未声称真机保存通过。用户指出跳过图片会影响恢复，旧实现把缺图写空确有风险。现保留原idb/album引用并在文件末尾写入缺失清单，明确这不是完整图片备份；不改当前存档。导入缺图文件需单独确认；仅同一非空设备账号owner且稳定记录ID匹配时，保留本机仍可读取的对应图片，不按数组下标串图、不跨账号补图。原引用已可读取时直接沿用。严格云备份遇缺失原件拒绝覆盖旧备份。备份生成不等于保存；原件已不存在则无法凭引用恢复。旧缺图写空与原生无新手势用例失败，新专项结果另记。

2026-11-19 真实验证补充：Cloudflare账号whoami与GitHub get_me均在Mac出现本次确认，批准后才返回真实成功；Supabase在业务提交前握手400，不能推断授权过期。官方MCP规范要求现代请求Mcp-Method及Mcp-Name，现网页、原生白名单、账号托管与Gmail网关同步补齐，名称按UTF8安全编码；Supabase官方现代接口先discover，只有明确协议拒绝才回退旧协议，普通400/网络错误不重放。错误消息保留有限脱敏服务说明。旧回归失败，新专项1411通过。Mac保存系统日志明确缺少User Selected File Read/Write权限，现仅增加用户系统面板选中文件的读写权限，沙箱继续开启；同时纠正非触屏Mac不进入新保存入口。实际落盘及最终安装仍待验。全量前轮5471通过/2旧缺图计数标记失败，标记从add(key)移至recordMissing内add(ref)，按新保留引用行为更新继承登记，不删除历史修复。
协议依据：https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/basic/transports/streamable-http.mdx；Supabase：https://github.com/supabase/mcp；Mac保存权限：https://developer.apple.com/documentation/xcode/configuring-the-macos-app-sandbox

2026-11-19 备份与Gmail阶段证据：Mac系统保存面板实际成功，Downloads/North备份_2026-11-19_修复验证.json为33251065字节，可解析，23联系人、19775线上消息与当前Mac缓存逐条ID/顺序/正文一致，模型设置一致。177唯一缺图引用的211位置与缺失清单全部保留。真实缺失原件未恢复，不能称完整图片备份。核心全量5477通过。本人明确选择正式Gmail API，现有网关和Google OAuth grant不重建，仍仅五项查询/草稿工具，不开放发信/删除。固定正式API users/me路径、默认列表不额外读正文、MIME头部防注入和一次创建草稿；缺少签名设置权限不扩权。受控草稿与实际workerd授权刷新共23项通过，真实只读调用/部署待验。旧npm锁文件15项可选平台元数据缺失导致ci失败，补齐后所有原有有效锁定版本不变。私人MCP托管协议/逐次确认后端已部署，连接凭据及主副账号不重建。

2026-11-19 私人同步输入框补充：Mac与C实测后台同步后输入框有文字却不出现发送按钮，回车只换行。replaceState更换S后仅refreshChatMessages保留编辑器，_chatOwner仍指向旧S，严格路由保护拒绝全部输入/发送。真实HTML远端新增消息后保留同一节点/草稿/焦点，再用真实fill和Enter发送的新回归在旧实现超时失败。现只有账号owner、微信号、角色及旧S对象全部匹配才更新现有编辑器的状态引用，不调用afterChat、不触发主动模型、不重建输入法/草稿；发布失败回退时对应恢复引用。32项真实HTML及Mac同步专项通过，跨账号/微信号/角色拒绝收养；原始路由保护不放宽。最终候选重新编译后再实测Gmail并安装手机。

2026-11-19 MCP_GMAIL_SEND_V1：本人要求角色直接发测试邮件到指定邮箱，不再创建草稿。原网关只有查询/草稿而无发送工具，是角色无法发信的确定缺口。新增send_email，沿用已授权gmail.compose和mcp:write，to/subject/body必填，限制1至10个普通邮箱，固定messages/send一次POST；禁止头部注入、未知字段及自动重试，不开放删除。Google接受发送不代表收件人已收到。两项旧实现失败，25项服务测试通过。实际C调用/确认/发送及投递仍待验。工具说明重复读取已复现但代码根因未证实，未放松循环保护。网页代发不算角色测试通过。已有三个维护DOCX XML不可解析，当前在对应TXT保留记录，原件保留待无损处理。

2026-11-19 发信链路继续核验：全量5481/5481通过，MCP/永久保护1393通过，Gmail服务25通过。提交3deba734已部署现有Worker，版本85688e66-08c1-494f-af27-3838ed504588，原KV与10ms配置不变。发现客户端仍缓存旧Google预览目录：草稿schema约4001字节、搜索约7399字节。正式API迁移后未刷新目录，标签读取成功不能证明写操作签名一致。现已通过验证连接刷新，云修订5保存6个正式工具，草稿schema610字节，发送259字节；仍connected及ask，先生和C原授权保留。同账号手机应拉取该云修订，不重建登录。旧网页邮件地址核对正确，发件箱有记录且当时未发现退信，不代表收件人已收到。Mac在进入C实际发送前锁屏，已请本人解锁；C尚未发送，不能称测试通过，iPhone仍585，未推送网页。八个本轮可重建测试/Worker缓存文件已按明确路径清理，用户备份与恢复证据保留。

2026-11-19 当前事实补记：C 已通过实际 send_email 调用发送指定测试邮件，收件人本人确认已收到。五家服务的只读业务验证已完成；连接测试不等于普通聊天安全。最终设备规则为主设备数据覆盖副设备，副设备打开自动拉取；副设备不得反向覆盖主设备，除本人明确指定某一点。iPhone 主动删除聊天和记忆必须保留删除，禁止将 Mac 旧聊天恢复回主设备。该最终规则已记长期要求；客户端与后台的完整方向约束尚待完成，不把既有双向同步当作已符合要求。Spotify Free 邮箱已验证，公开曲库网关的直接 HTTP 搜索可返回真实歌曲，但尚未接入小手机或完成 C 的歌曲搜索，不能称连接完成。

2026-11-19 普通聊天候选核验：完整5485/5485通过；后补澄清结束语专项118/118通过。双端实际HTML在已授权MCP下各验证普通消息1次模型/0外部请求/wechat来源/设置保留/忙碌释放；循环读取8次保护仅留回执，无内部错误角色气泡。旧HEAD回归失败，当前通过。iOS578为异步来源包装引入点，iOS579为该固定工具报错台词引入点。尚未安装手机或发布网页。

2026-11-19 最终普通核心聊天门禁：网页与私人入口均通过原始buildSystem/myActivity、便签有/无、输出模式、授权与撤销、消息显示、busy释放、自动查岗和存档重载；双方pageErrors=0。回归图片已按固定路径清理，保留现有必要日志与用户恢复证据。

2026-11-19 主副设备方向候选 PRIVATE_PRIMARY_ONLY_DATA_V1 / PRIVATE_PRIMARY_ONLY_WRITES_V1 / PRIVATE_PRIMARY_FOLLOWER_REBASE_V1：最终按主设备所有共享内容为准，副设备打开自动拉取；副设备不向主设备发布聊天、记忆、角色或设置。客户端每轮提交前重新读取身份权限，服务端apply/resolve在与主设备转移相同的账号事务锁内验证主设备，旧客户端绕过界面也会被拒绝。首次来源建立后重新核实主设备身份再上传。主设备已有本机存档不再被自动远端替换；历史CAS冲突仍保留，并以当前主设备内容创建新的合法版本写入。主设备主动删除保留删除，不以旧Mac记录恢复。
副设备首次采用新规则时，旧待发送/确认日志保存在同账号本机suspendedWrites中，不重放；主设备缓存未建立或存在旧待发内容时从服务器重新读取，之后复用已验证缓存增量拉取，每次打开/手动同步应用主设备内容。旧本机源在固定secondary_before_primary位置保留，不建立新目录或复制用户存档回主设备。MCP使用独立托管协议，已有明确授权的单项连接同步不扩大为聊天或全部设置覆盖。
主设备仍可在“查看不同修改”明确确认仅一项；选择前保存本机基线，只按本次确认的字段合并，网络等待期间新编辑保留。副设备只查看不同内容，不提供反向覆盖按钮。账号切换、撤权、首次分批、媒体读取与自动任务权限保持隔离。真实SQL/加密双客户端旧实现把主设备hist32改为旧副设备48，当前通过；受控HTML验证副设备新聊天不上传，主设备身份密码转移、两种单项选择、确认期间编辑、1200000字节媒体及旧通话视频恢复通过。320/430截图实看主题、标题、圆形关闭和布局正常。相关1324项通过。候选网页v1942/私人v1941/iOS与Mac587；尚未部署、安装或发布，真实主设备数据未改动。

2026-11-19 587 实际交付与回归补充
947d3c63从已提交源码编译iPhone/Mac Release成功，严格深度签名通过；两端各1917个PhoneWeb资源逐一匹配提交。覆盖安装前系统读回585，覆盖后系统精确读回1.0.587/587，启动成功PID55547。Mac原应用包覆盖到587并实际打开；UI显示私人资源v1941，登录设备读到iPhone主设备、Mac副设备，账号同步已连接；旧100项不同修改保留，未批量采用任何旧内容。
私人后台仅执行已提交202611190001迁移，线上apply/resolve均读回primary_guard与secondary_denied为true，ACL仍仅postgres/service_role。线上实际主设备为iOS原来源，authority revision1。没有重新部署或改动MCP托管凭据、根密钥、媒体对象或既有云备份。
实际在Mac的C聊天只发送“听听”，C自然回复“嗯？／听听什么，说清楚／你这大清早六点半不睡觉在干嘛呢North”。本轮没有新MCP卡片或确认框；调用记录现场为1次“微信聊天”、C、路线四主模型，7.4万输入/230输出；另有原有“记仇·和好了没有”辅助检查1次，不是MCP。最新MCP记录仍为02:49实际发信轮，未新增工具调用。没有修改模型设置，也没有重发邮件。
最后补跑MCP费用/独立预算实际门禁时，旧预算夹具仍未批准只读工具，120秒后被取消，因此外部调用数量断言失败。按已确认的逐次批准规则补上本次只读确认，保留全部次数/截断不重放断言；双端最终通过普通1次聊天/0外部请求、8次上限、16字原聊天输出/4096工具输出/8192截断恢复、每次批准后只执行1次、配置不变与pageErrors0。只改检查脚本，不改已交付运行代码。提交后版本工具4/4通过，补齐全量中两项待提交自动跳过检查。
本人明确允许在已有恢复目录新增一份固定名称当前读回。初次取到非活动账号文件夹，校验与已保留旧源完全相同后复用同一目标，改读已批准的SmallPhonePrivateStore活动路径；当前原生core为4255460字节，savedAt1795097663452，owner匹配，23联系人；messages为IDB引用，不能据此称聊天数量为0或完整备份。旧8GB镜像DB与WAL的离机组合读报malformed，说明该复制组合未通过一致性核验，不能据此认定手机数据库损坏，也不能作为完整恢复来源。所有原始读回均保留，未恢复旧存档、未清库。
本人回复确认指小手机微信时，删除后记录不回来是正常状态；按该意图维持删除，不按旧Mac数量恢复。记忆删除的逐项本人验收尚未取得，不声称已逐条核对全部数据。网页发布与线上读回另记，Spotify接入仍未完成，不与该次聊天修复混为已交付。

2026-11-19 网页1942发布收尾
按先手机后网页顺序，原iPhone587覆盖安装、系统版本读回与启动核验后，首次git push origin HEAD:main成功，远端e9647405快进至805bf10e。GitHub Pages运行44549186685（pages build and deployment）已completed/success，头提交805bf10e；线上index.html、小手机.html、app.js、sw.js均HTTP200，分别1123/563352/5300402/29355字节，与提交逐字节一致。线上网址https://fenglina35-dotcom.github.io/phone/小手机.html。私人实际资源仍v1941、iPhone/Mac587；该次网页运行资源没有覆盖私人专属功能。
已清理本轮四张可重建回归截图、空.codex_tmp目录、Gmail服务测试安装的node_modules和读取离机镜像时生成的SHM索引；原始数据库/WAL、唯一历史读回、本人刚批准的一份当前状态读回和已签名587应用全部保留。没有新工作树、源码副本、临时目录或按版本重复脚本。当前代码工作区已干净。
本人最新说明：若指小手机微信，则主动删除的记录没有回来是正常状态。按该意图继续保留删除，不做恢复。实际普通“听听”聊天和来源分类已在Mac验收；手机端未代本人点击导出，不将受控导出门禁或Mac成功当作iPhone文件保存的实际验收。公开/私人备份引用保护均随本次资源交付。
Spotify个人账号接入与公开曲库两种路线已向本人询问选择，目前尚未接入或完成角色搜歌；公开匿名网关直接HTTP搜索通过不等于小手机连接成功，不声称会员已购买或个人账户已连接。


## 私人 App 管理图标

PRIVATE_ACTIVITY_ICON_REFRESH_V1：Family Controls 的 Label(token) 保持原令牌。管理页和两组 App 行按可见项目加载，激活页面或点“刷新图标”只更新显示 identity，不修改 selection、手动锁、每日限额、App Group 或伴生指令。仅用于私人版，不能以公开版代码替换私人管控。592的图标空白在系统Safari图标生成后由本人确认恢复；这是缓存/显示链路异常的线索，不能保证永不复发。核对到：2026-11-19。

只读快照补充：显示固定副本生成时间，再次点击不会替换已有副本。用户确认已另存核验后可移除本功能生成的固定目录；分享期间拒绝清理，主库与云备份不在删除路径。空间检查包含固定副本、协调器临时ZIP与目标ZIP。命名账号目录优先小写UUID，只接受同UUID的旧大写目录，不回退默认账号。账号同步模式下，手动和自动整库云备份都要求已验证主设备；副设备只导出本地文件。明确成为主设备的Mac可手动备份，Mac自动上传仍关闭。

2026-11-19 备份保全补充：PRIVATE_SNAPSHOT_HASH_POOL_V1 每个 1MiB Foundation 读取块结束释放 autorelease 对象，并逐块核查取消；256MiB 实际生产 Swift 函数旧实现常驻内存增长约257MiB，修后约2.45MiB、SHA相同。不可只用小文件回归替代大文件内存验证。PRIVATE_SNAPSHOT_RETRY_PRESERVE_V1 只在本人明确点“保留失败副本并重试”后，同一账号原地改名保留一代 FailedSnapshot/FailedJob/FailedArchive，拒绝覆盖已有失败证据或完整证明。云备份与独立备份互斥，不在聊天回复未保存时开始独立复制。
PRIVATE_BACKUP_PRESERVATION_V1 服务端按 JWT session 与既有主设备登记校验，并与主设备转移共用账号事务锁。完整图片 JSON 保留当前和上一代，缺图 JSON 独立保留当前与上一代；legacy JSON 保持只读。仍被任一槽位引用的 Storage 对象不能由客户端清理，防止提交成功但丢回执后误删；只返回已退出保护槽位的文件前缀作尽力清理，不保证网络中断孤儿文件自动清理。云 JSON 范围是聊天/记忆/设置/可读图片，不能称包含本地音频歌曲原件的完整原库备份。新客户端只在服务端规则可用时启用部分图片上传；实际部署、真机生成、手机外文件核验分别验收。PRIVATE_BACKUP_INFO_KNOWN_V1 未查询或查询失败不当作云端为空，同账号保留已知元数据，切账号清除；异步返回重查账号，刷新节流只在授权与数据。

PRIVATE_BACKUP_RESTORE_OWNER_V1：云恢复候选绑定读取时账号；准备保护快照、保存保护副本、读取缺图补偿后均重查owner与当前S引用。只回滚本次仍在当前账号发布的候选，不能用旧账号保护副本覆盖已切换的新账号。private-phone-account实际函数异步切账号回归旧HEAD失败，新实现通过。

提交回执不明时原生端保留已提交分块（PRIVATE_BACKUP_UNKNOWN_COMMIT_V1）；只有尚未提交索引的失败上传才自动清理已上传部分。服务端同账号锁覆盖发布与Storage删除，登记前逐块FOR SHARE确认原件存在；删除策略等锁后用VOLATILE读新快照。实际生产原生提交分支的隔离HTTP测试在旧HEAD未知回执场景删除1次而失败，新实现不删；第二块上传失败仍清理已上传部分。新规则不能回收先前已经丢失的图片，网络回执不明的孤儿上传另行核查。


## 网页手动更新、相册评论与水晶球信重生成（2026-11-26，本地候选）

WEB_MANUAL_UPDATE_V1：src/app/006-hasCN.js复用同源SW通道，网页设置最底部检查更新；desk-pet.js按settings-update-group锚点放在更新前。先无缓存读发布BUILD、等待新版worker确认资源就绪、确认saveNowAsync成功才刷新。离线/未下载完/保存失败留在当前版本，不清缓存或用户库。私人及查岗不显示入口。

PHOTO_ALBUM_COMMENT_REGENERATE_V1：photo-album.js只更新有权限情侣的所选评论；小型↻、旧文保留至新文确认保存。沿用真实描述，不重传/重识图；WeakSet互斥、账号/情侣/epoch/行成员校验。共享glass-theme.css只增评论标题行及按钮反馈。

GLOBE_LETTER_REGENERATE_V1：task-notes.js信纸下方重新写一封，保留赠礼/贴纸/天数/落款。两条原路线均失败不拿fallback覆盖原信；生成和保存整个周期互斥，同S/账号/原globe校验，确认保存后替换。复用update-prompt、photo-album-image-retry、task-privilege测试；NORTH_FOUR_FEATURES=1检查完整HTML与320/430界面，两包pageErrors0。未安装/发布，非实模验收。

## 拉黑后追联模型与动作（2026-11-26，本地候选）

PURSUIT_DELIVERY_TRANSACTION_V1：src/app/030-summarizeJail.js。旧实现到点丢慢决定、动作未完成就预取下一步、异常被吞且先计步，双端四项旧行为回归失败。现在计划绑定S/账号/角色/追联对象/step；等待最多45秒后不付费重问地降级。成功才计步并问下一步。失败保留同次决定并退避，两次暂停；短信部分投递未知立即暂停不重发；电话黑名单不绕过。接听/回复/通过/解黑即结束、8步和情侣强制远程条件保持。跨S/账号不采用旧结果，不改私人伴生/原生桥。block-pursuit-v1396及NORTH_FOUR_FEATURES=1验证实际申请/短信/来电。截图只证实模型回执，未取得当次完整动作日志，不能称已证明11月23日事件全部根因。

2026-11-26 本人看预览后调整入口：相册移除评论旁的重生成按钮，复用底栏爱心和分类调节之间原先禁用的“照片信息”按钮，改为↻；无评论也可由此重试，权限不足或生成中禁用，切图刷新状态。水晶球移除信纸下方按钮，右上新增与关闭同尺寸的“⋯”圆形按钮，“重新写一封”只在其菜单里出现；菜单支持点击外部/ESC收起，生成中禁用。完整HTML验证底栏第二钮、无评论旁控件、信纸无按钮、菜单开合及真实重生成；320/430截图已实看。

最终本地验证：5572/5572完整回归，0失败/0跳过，330.846秒；普通/查岗双端完整HTML门禁和本轮NORTH_FOUR_FEATURES交互通过，pageErrors0；补原赠礼角色已删除或作者ID不符时不消耗模型/不覆盖原信的保护。未升版/提交/安装/发布，仍待本人审阅布局与后续私人iPhone实机验收。ROOT保持acbe路径。

2026-11-26 实际交付：业务6d0fe691，网页v1952/私人v1951/iPhone597，正式5572/5572与普通/查岗双端门禁通过。iPhone覆盖安装后系统读回1.0.597/build597并启动成功；1917资源匹配提交、严格签名和旧596包/权限保护通过。先手机后推网页，Pages45787886140成功，线上四文件HTTP200且字节匹配。本人数据/重开/真实拉黑功能验收待上手，完整备份未验收；本轮未更新Mac。

2026-11-26 安装前页面补查：60字母无空格别名在320窄屏把工具卡片撑至641px，实际HTML旧候选断言失败。PRIVATE_SHORTCUT_WRAP_V1仅为新快捷指令页面添加长词换行和复选框不压缩；管理/连接/分享/查岗四子页320及430、教程展开与ESC关闭纳入既有真实HTML检查。尚未安装598，不把编译成功当页面或真实快捷指令已验收。
补验结果：四个快捷指令子页在320/430共8组scrollWidth均无溢出；60字母别名卡片宽度从641px恢复为294px；小本本展开/ESC关闭、表单保留、保存失败不注册、拒绝不运行与批准一次回执均通过，pageErrors0。

2026-11-26 iPhone598安装与页面验收（业务276fa734、窄屏补修92882fba）
完整tests/*.test.mjs显式并发2：5583/5583通过，0失败/0跳过，354.706秒；普通/查岗真实HTML双端门禁通过，pageErrors0。窄屏补修后追加1360/1360永久继承/构建/快捷指令专项通过；四个子页320/430共8组0溢出，60字母长名称回归由旧641px恢复294px，实际页面回执/删除保护等通过。网络模型与原生启动接口在浏览器门禁中受控，不冒充真实快捷指令操作。
从92882fba已提交干净源码编译签名Release598，严格深度签名通过，4个扩展全部598，1917资源与提交逐字节匹配，签名权限与597相同；系统提取DirectShareToRoleIntent，图片/文字参数可发现、background、openAppWhenRun=false。覆盖前系统读597，覆盖后系统精确读回1.0.598/build598。远程启动因手机自动锁屏被Locked拒绝，并非App崩溃；随后本人解锁手动打开并明确确认“已打开，页面正常”。这只确认本次快捷指令页面，不扩写为全部存档/重开/后台功能验收。
私人云：phone-role-push52→53、phone-shortcuts9→10，verify_jwt仍false。逐字节保留私人role-push与仓库间78行既有差异及原有共享依赖；私人已撤除的屏幕时长上传入口不重新复制。部署后源文哈希匹配：role-push 17dd38e9800d3c77a04817a59c17b92f86447847ff06400893efde5ce4c9a8ec；shortcut index 5201b38e048ca020b3726127b77d7f36e9bc1521933b74c39d72007c48626ef9；core 8967ef5270e759b0aac558f3cbdd722814184c2d422d15952ac4635d8db72542。真实无Authorization原生上传路径使用无效token返回401/share-not-connected，通知服务未授权返回401/unauthorized，证明进入业务处理器，未创建付费模型任务。
部署首次400是遗漏../_shared/public-north-policy.js。ESZIP的sourcesContent只含有源码映射模块，纯JS依赖不一定在其中；补齐目录和与live完全一致的CRLF依赖后bundleOnly预编译通过，读回确认版本仍52/9，再正式部署53/10。不是反复部署未知状态，也未改后台凭据、MCP、备份或旧规则。
当前真实快捷指令联动尚待本人操作：已请本人新建仅“文本→联动成功”的“小手机联动测试”，在工具连接未保存表单运行当前配置，验证系统执行和x-callback真实回传；之后还需随手分享、截图后台回复和通知长按回复。不能凭包内动作存在或受控测试声称全部真机通过。桌宠外置继续暂停；本轮未更新Mac、未推送/发布网页，线上仍上次1952，本地网页1953/私人1952。
清理：移除本轮全量自动生成的4张同步/商城PNG及空eight-chat，移除ShortcutToolkitCheck的Debug产品与中间产物；保留8张已展示/历史预览、最终eight-unit.log、598/597/596签名包、原数据/恢复证据。三份历史损坏DOCX原件保持，当前事实记对应TXT及区域指南。

2026-11-26 候选599：PRIVATE_SHORTCUT_MANAGER_V1，首页整行“已连接的快捷指令”带数量与箭头，可直接点已保存名称编辑；停用项也能找到。保存成功替换编辑页为列表，编辑来自列表时折叠原编辑页，返回不会产生重复列表；每条保留编辑/移除及取消确认，保存失败不导航或注册。PRIVATE_SHORTCUT_LEGACY_RETIRED_V1撤除私人原有云端自动化UI、创建表单与旧轮询，自动查岗原三次计划和新随手分享保持。私人云按服务器项目身份拒绝旧save/list/trigger（410），旧队列在模型请求前停止；网页/公开云旧功能保持。只读统计私人旧规则0条、新分享已启用0条，无数据删除或撤销操作。旧UI回归缺少明确入口失败；旧后台两项实行为回归分别200而非410、仍发模型请求，修后通过。新页面320/430八组无溢出，保存直达/取消移除/实际移除/原生回执隔离及分享导入全部通过。本人已在598确认系统快捷指令跳转并回到小手机；不据此扩大为后台截图/通知回复已验收。599待完整回归与安装，完整备份仍未验收。

2026-11-26 候选599最终交付准备：业务a30179e1、门禁依赖修正b2438252。首轮全量5587项中5586通过/1项跨包命名扫描失败，已使用真实独立声明与私人局部捕获名修正，不扩大KNOWN。最后完整tests/*.test.mjs显式并发2：5587/5587通过、0失败/0跳过、420.323秒；普通/查岗真实HTML双端均退出0，pageErrors0，原buildSystem/myActivity保持；管理器真实HTML320/430、保存直达、取消移除与移除、手册与原生回执隔离通过。已从b2438252编译并严格签名599，1917资源逐字节匹配，全部扩展599，原权限与598相同，598/597/596签名包保留。
私人phone-shortcuts10→11已正式部署，源文读回hash：index 430d319d877a361891f1fda6d14a63415aa0f8bfb10621fde294eba2bf148d87；core保持8967ef5270e759b0aac558f3cbdd722814184c2d422d15952ac4635d8db72542。只叠加4组退役补丁，未复制网页屏幕时长旧入口。真实旧trigger/save/list均410/legacy-shortcuts-retired，新share_trigger无效令牌仍401/share-not-connected，未创建付费任务。旧规则只读核对0条，无数据删除；phone-role-push保持53不重新部署。当前手机仍598，已请本人保存退出并保持解锁亮屏后再覆盖599；尚未写599安装成功。本轮未更新Mac或推送网页，随手分享仍等本人配置。
已清理本轮全量4张可重建测试图与空eight-chat；保留8张已展示/历史预览和最终eight-unit.log、全部签名包与私人数据证据。没有新工作树、源码副本或按版本脚本。

2026-11-26 599实际覆盖交付：本人明确“准备好了”后覆盖安装，iPhone系统读回1.0.599/build599，并远程启动成功。安装包来源b2438252、1917资源与提交匹配、严格签名/原权限保持，现有598/597/596包均保留。已请本人进入随手分享设置，选择角色、确认授权和系统通知；尚未收到开启成功、后台图片/文字或通知长按回复的真实回执，不记为已完成。网页尚未推送，Mac未更新；完整备份验收仍未完成。

2026-11-26 随手分享后台定向修复验证补记：5592/5592完整回归通过，普通/查岗实际双端HTML门禁均通过、pageErrors0；私人线上差异候选16项行为回归通过、仅预编译成功（活动版本11未变）。真实随手分享开启和后台通知链路仍待部署后手机实测；App599不重装，网页不推送。

2026-11-26 随手分享后台已部署：679d60ce的最小patch叠加私人线上原文，phone-shortcuts活动12/ACTIVE，源码读回逐字节一致。App599不重装，phone-role-push不动；真实开启/截图/通知及通知内回复仍待本人按步骤实测。

2026-11-26 600候选检查补记：完整5594/5594、普通与独立复核后的查岗双端HTML门禁、最后私人分享/小本本320/430专项通过。四个扩展及主App严格签名与599权限相同，1917资源匹配4e41f742，实际编译图片为inputConnection2/isInputtrue且输出无dialog。600未安装；自动截图和通知回复根因仍待真机测试/诊断，不将手选相册当成功。

2026-11-26 本人授权并准备后，iPhone600已单次覆盖安装、系统读回1.0.600/600。启动被随后锁屏阻止，请本人解锁手动打开；不能称600真实分享/通知回复已验收。重加发送动作以清除旧手选相册配置，保留敲背绑定。网页/后台/Mac本轮未改。

2026-11-26 通知后台54/ACTIVE已部署：f5e810cd的两段最小补丁保留私人53全CRLF及policy原字节，源码读回一致。完整5602/5602、两组实际聊天门禁、私人变体6项通过。App仍600，自动快捷分享已由本人确认成功；通知实际显示和回复待下一条新通知验证，无额外快捷指令配置。固定绑定阶段及replyAvailable用于查明入口缺失，不扩权限，不读正文/凭据。

2026-11-26 通知54首轮真机反馈：本人称长按回复入口“可以了”；固定后台诊断显示8条独立APNs均被苹果接收、replyAvailable=true。本人仍见“第一句+7个消息”，推测系统通知分组，待本人关闭App通知分组核对。尚未确认完整通知内文字发送/后续答复，不扩写验收范围。

2026-11-26 私人后台通知横幅密集发送定向修复候选（PRIVATE_NOTIFICATION_BANNER_PACING_V1）
本人反馈关闭通知分组仍是“一句+六条通知”，明确发生在顶部新横幅，长按也只见一句和数量；此前仅归因通知中心分组不足，不能继续让本人重配。已核代码普通多句APNs无间隔连续发送，苹果官方排错文档说明短时间密集请求可能覆盖前条；密集发送是已证实实现问题，是否正是这台手机折叠原因仍需新通知实测。
本人最新限定只改后台、不改前台以免聊天变慢。仅phone-role-push后台：私人普通文字首条立即，后续APNs起始尽量间隔6秒，慢请求已耗时间不叠加等待；超长回复按总新增等待不超过60秒缩短间隔，全部原文/头像/绑定/顺序保留。公开版、包含来电或失败的批次不加等待；reply_handoff明确绕过通知间隔，不让前台接管完成回执多等。未改任何前台、原生、模型提示词、生成参数或已成功的快捷指令。
发现原phone-shortcuts调用shortcut_deliver仅等15秒，不能直接延时把原通道拖超时。私人管理入口在原服务端身份/任务完成/规则revision验证后，用EdgeRuntime.waitUntil继续通知和原消耗ACK对账，先回202 notificationQueued=true，不冒充notificationSent；公开仍原同步回执。没有新增模型调用、重试、历史通知重放、数据库或凭据变动。三项行为回归在旧实现失败（7句无阅读间隔、长批次无任何节奏、15秒调用不能先受理）；专项1392/1392通过，覆盖慢APNs、100句不丢/总等待上限、前台handoff无等待、公开/来电/失败即时与鉴权/revision保护。完整回归及线上部署另补，不把受控测试当手机横幅已验收。
官方依据：https://developer.apple.com/documentation/usernotifications/troubleshooting-push-notifications 。没有API能保证每条通知在任意系统状态下依次显示横幅，也不能承诺短横幅容纳无限文字。

2026-11-26 后台横幅节奏候选最终验证：完整5609/5609通过，0失败/0跳过，394.058秒；普通与查岗真实双端HTML聊天门禁均退出0、pageErrors0。私人线上54原文上三个定向补丁逆变换完全还原，12项实际私人变体行为通过、bundleOnly预编译成功且活动版本仍54；候选index SHA256 ed48ff861ea4fac17264d58f8cda22f36f3c8fa366ae30efb5b5c45f2df81b52，共享policy SHA256 73d815219f0531ba606a55d2924581b145d7f277fd6aaf16a8d677f503b9044c。仅后台源/既有回归/维护记录变动，前台、原生和版本未改。部署结果与手机横幅实测另记。清理本轮回归重新生成的4张可重建同步/商城PNG与空目录，保留旧8张设计预览及固定测试日志，不动用户数据、旧签名包或私有恢复证据。

2026-11-26 私人通知后台55/ACTIVE已定向部署：业务4e5b6114，verify_jwt仍false，部署后重新下载index源码与候选逐字节相同（SHA256 ed48ff861ea4fac17264d58f8cda22f36f3c8fa366ae30efb5b5c45f2df81b52），共享policy原字节与SHA256 73d815219f0531ba606a55d2924581b145d7f277fd6aaf16a8d677f503b9044c 保持。实际私人变体12项再次通过。仅后台更新，不重装App600、不改前台、不推网页、不改phone-shortcuts12或Mac；不重发旧通知、没有模型测试计费。下一步本人在其他软件等下一组新角色通知，先不点横幅，核对是否依次显示；系统最终展示和通知内文字发送仍待实测，不宣称全部问题已验收。

2026-11-26 本人通知55真机验收：在提示观察新通知逐句横幅后，本人明确反馈“成功了，成功了”。据此确认本轮后台通知节奏的逐句显示已获本人认可；不扩写为已经确认通知内文字发送、所有网络条件或网页版支持。iPhone600未重装，前台未改，私人后台55/ACTIVE；网页版是否具备同等能力另行只读核对，不因询问就开始网页开发。

2026-11-26 快捷分享内部指令外露定向修复候选（DIRECT_SHARE_HIDDEN_PROTOCOL_V1）
本人截图：记仇、重点、桌宠、共同生活状态等功能协议直接成为聊天气泡，普通后台消息没有同样反馈。真实源码复现普通/原文模式均泄漏四类标签；根因是快捷分享上传完整buildSystem提示词，却只走文字通道，directShareReply原来仅去少数内心/心情标签及推理，其他本地功能指令既不执行也未清理。本人明确“请把它处理掉，可以隐藏”，沿用只改后台、不动前台及聊天速度。
仅phone-shortcuts core/index：已知本地功能元数据在直接分享回复入库前清理，保留普通对白/分句/普通方括号文字；两种输出模式一致隐藏，闭合多行与行末未闭合元数据同样处理。原来明确不支持的来电/礼物/转账等动作拒绝保持，不伪造执行或正常回复。只有内部标签无对白则原有empty-model-reply失败，不补话、不重跑模型。最终提示强调本通道只输出正常对白，不复述内部协议。读取未导入旧回执和同规则后台历史时做只读投影清理，不改旧数据库正文、不改用户输入；已经在手机本地显示的旧气泡不自动删改。
三项新行为回归在旧实现实际失败（四类标签/任务入库/旧回执投影），修后最初69项专项通过；增加用户原文/普通旧通道保持、未闭合/多行标签与纯标签只失败一次等保护，完整验证和实际私人线上最小patch另补。phone-role-push55及已由本人确认成功的逐句通知节奏保持，不重装App600、不改原生或网页，不新增数据库/凭据/模型请求。

2026-11-26 隐藏内部协议候选验证补记：专项1442/1442通过；完整5615项首轮5614通过、1失败，493.985秒。唯一失败为既有home-entry-stability:291静音3秒媒体currentTime推进等待30秒超时，相关前台/测试本轮均未改；原测试单独复核1/1通过，12.609秒，不放宽断言或等待，不把首轮写成全部通过。普通及查岗实际双端HTML聊天门禁退出0、pageErrors0。私人线上12实际core/index保留旧屏幕上传撤除等差异后，五处最小patch可逆还原，11项实际私人变体通过、预编译成功，活动仍12。候选index SHA256 26235d8e487842c45fca45bd79b92b0b8af7144429105385b6d488c667a2aef9，core SHA256 5dfe3a92809b9cfbd5096fbc0117a640ff1f18b590cc34ad2e742e0cc64fae79。部署和本人新分享回执另记；不动phone-role-push55、App600、前台/原生/网页。清理本轮生成4张可重建同步/商城测试PNG与空目录，保留8张既有预览、固定测试日志、用户数据与全部签名包。

2026-11-26 私人快捷分享隐藏协议已上线：业务2e20ffc5，phone-shortcuts13/ACTIVE，verify_jwt保持false。部署后再次下载core/index与实际私人候选逐字节一致：index 26235d8e487842c45fca45bd79b92b0b8af7144429105385b6d488c667a2aef9；core 5dfe3a92809b9cfbd5096fbc0117a640ff1f18b590cc34ad2e742e0cc64fae79。实际私人变体11项再次通过；phone-role-push仍55、iPhone仍600，前台/原生/网页没有改动。新分享的内部元数据入库前隐藏，未导入旧回执只读隐藏，既有手机旧气泡不删改。未主动发送真实测试通知或调用模型，需本人下一张新截图确认实际显示。测试图已清理，固定测试日志及历史产物保护不变。

2026-11-28 本人提供North网页v1953 Mac更新包，并明确选择把星露谷加入现有私人App。包校验通过；本地读取4d9cf27c/base cefe5596，未运行其ff更新脚本、不切分支、不新建工作树。600分支db5dc65a后形成601/私人1955/网页源码1956候选：仅私人星露谷适配、3D保留、私有owner云端，不跨公开云。手机只读查询20秒在启用DDI阶段超时，不把旧600读回冒充今日系统核对；签名profile本次读到主App及4扩展均有效至2027-11-17。
新功能6项身份竞态/去重/真实SQL/320与430真实HTML通过，60项含通知节奏与跨包专项通过；尚待完整回归、提交、编译、签名和手机安装。后台迁移/函数尚未部署，未使用真实角色模型/私有存档演练。本人确认游戏同步有服务地址设置。升版脚本重新分片的源文件已在内存映射恢复原边界，build_app --check确认两端生成字节不变；没有增加版本脚本或源码副本。详见温馨小家区域指南，公开网页不推送。

2026-12-01 私人星露谷游戏日程：接口、详情、增量已查标记与失败/离线保护见[温馨小家](温馨小家.md)的606候选段；公开网页不发布，真机与Windows联合验收待实测。



## 共同记忆自主权

- JOINT_MEMORY_SELECTION_PREVIEW_V1：「多选与查阅记录」按记录日期从新到旧再分页，缺失日期的旧记录在末尾保留彼此原顺序。点正文就地展开完整原文，复选框独立控制勾选；查阅不发模型请求，也不改变记录和决定。

- JOINT_MEMORY_REVIEWED_SINGLE_DELETE_V1：手动多选后，对方请角色从刚才的范围选一条时，继续原卡，记录角色新选的唯一原文及当前指纹，等用户确认。一句有错字或不连续的描述可在卡内对照分开的线索。模糊命中只在与角色已记录的同一条决定吻合时执行；有歧义、原文变化或不在原选择范围时先请辨认。普通聊天不清空已记录的选择。

- JOINT_MEMORY_RETRY_DRAFT_V1：原文已全读、角色已开始出稿的任务，失败后点继续直接续接生成或事实核对，沿用原卡与已读回执。没有开始或主动停止的查阅仍沿用角色决定。核对只需返回条目编号、判断和证据，不要求抄回整份稿；用原候选稿继续，核对通过也要另行确认才保存。

- JOINT_MEMORY_READ_AND_RESULT_STAGE_V1：原文已读数量与实际处理阶段分别显示。整理稿生成、核对及保存中断各自标明步骤，失败时卡面显示原因。继续时沿用已有逐段回执，保存失败后重新准备确认，不自动重试写入。旧卡缺少阶段时只按已读数量显示已确认的进度。

- JOINT_MEMORY_MIXED_PROGRESS_V1：混合清单识别“愿意删”等自然表达。角色只说愿查看时，补问独立清单动作，显示尚未开始查阅；真实创建查阅卡后移除这条等待提示，进度改看卡片。如果角色拒绝、未给出可执行动作或请求失败，明确显示未开始。应用状态通知不进入角色记忆和回复历史。

- JOINT_MEMORY_MIXED_PLAN_V1：对方同一轮明确要求让角色决定哪些整理、哪些删除时，角色可以发起一份清单。每条独立决定整理、删除或保留；长原文须各段意见一致，整理稿仍做事实核对。等对方确认整张卡才在同一保存操作中执行，清单清楚显示覆盖、删除和保留数量；记录或角色决定变化则整张清单停止。确认前可以查看草稿和逐条理由。支持点「确认这份清单」或对最近的待确认清单明确回复确认。

- JOINT_MEMORY_LIVE_REWRITE_V1：覆盖后的结果卡以来源、原始元数据和写回内容核对唯一当前记录。历史原文及其编号保留作审计；查“上一张”或打开完成卡可读取实际当前正文和现用编号。仅显示真正已保存的数据；之后又编辑、删除或存在重复歧义时保留原卡审计，不拿同一时间的另一条顶替。详情分开显示当前正文与覆盖前原文。

- JOINT_MEMORY_CURRENT_TOPIC_V1：用户点名新的查找或整理主题时，先提供匹配的原文编号，隐藏不相关历史卡上下文。角色在同一轮引用历史卡时回传本轮候选；无匹配可以换词，不借旧卡补结果。显式指定历史卡仍可独立查看，整理稿仍要按当前原文和指纹确认后才保存。

- JOINT_MEMORY_DRAFT_FROM_SEARCH_V1：角色搜完后若用旧的「准备记忆整理稿｜上一张」，必须绑定本轮最后一次搜索的唯一完整原文，再沿用既有整理稿流程。无命中、多条、尚未读完或原文已变化时不出稿，回传实际状态让角色继续选择编号。整理稿按原记录核对，用户确认前不覆盖。

- JOINT_MEMORY_PREVIEW_SCOPE_V1：当前主题的原文、编号和数量必须由共同记忆提示一起给出。本机测试转发只转这个指定片段、当前测试对话与真实工具回执。把本轮原文附在该片段外会在预览被裁掉，正常手机请求不经过该裁剪。双端回归按实际预览标记只读取可转发片段。

- JOINT_MEMORY_REPLY_WAIT_V1 / WX_TITLE_TYPING_STEADY_V1：慢模型和后续共同记忆调用期间，微信顶部始终显示「对方正在输入…」，不显示慢模型或记忆阶段提示；仅移除标题替换样式与文案，内部等待阶段及本轮请求预算保持。后续调用只使用首个模型请求开始后的剩余等待预算，超时就说明未记录决定，不能拉成多个漫长请求。明确范围内已保存的删除直接用实际保存回执出结果，不再向模型请求复述。旧标题、输入框、会话切换及保存守卫沿用原路径。

- JOINT_MEMORY_NAMED_DELETE_SCOPE_V1：对方明确指定主题和少量条数时，在角色作答前列出本轮真实候选编号和原文，他可自行换词、选条目、同意或保留。仅当条数、当前原文和角色明确表态一致、对方已确认删除时才保存。候选数量不符时不靠数量猜范围，也不借旧卡来替代本轮结果。短句「删了吧」仅承接同角色最近明确请求。原文有变化、切换账号、取消授权时不借用旧决定。

- JOINT_MEMORY_DELETE_CONVERSATION_V1：接住同一轮协商里的「都删了吧」「执行删除一下」。角色说找到但未调用工具时，把原请求及他实际说过的话交给他自己续查。刚展示的完整原文卡与本轮请求吻合、条数相符时，「三条都删」直接记入原文决定；无对应原文卡时不拿旧卡补数。决定卡注册保存上下文后才显示。再次催执行直接读该卡保存结果，手动选同一原文也沿用已经记录的决定。

当前本地修改：角色在同一轮可自主使用「搜索共同记忆」「读取共同记忆」「发送共同记忆」「打开共同记忆卡片」「整理选中记忆」「决定共同删除」。每一步都回传实际调用参数、候选或原文编号、卡片编号和真实状态。候选支持换词与翻页；未被程序返回、尚未读完或内容已变的记录不能发卡或处理。仅搜索不生成卡、不中途整理。明确的一条才可按同一条协商删除，角色可以保留，用户未同意时只出提案。追问刚发的卡片时给角色聊天中最近真实发出的卡片，而非内部焦点。短条在搜索结果中给出完整原文可直接选择。同一角色对每条原文的明确决定按当前授权、账号、原文编号和指纹保留，可跨重开或隔天沿用；列表标出已经同意删除或想保留。聊天可共同确认准确的多条原文；手动只处理实际选中的条目，已表态的不会再问。手动勾选原文是固定范围，模型只投是否删除；返回未命中时有界补问一次，仍无有效决定则标明未明确决定并保留该条，不冒充角色拒绝。整理只生成指定原文的稿件，沿用核对与覆盖确认。旧卡、手动查阅和批量流程继续兼容。

2026-12-07 当前候选（优先于本节早期流程）：角色可在真实微信回复里主动调用查看已有卡片。返回程序保存的原文、逐条决定与理由、是否实际执行；不用另建查阅卡或再投票。当前真实发言的后续回复读回执，日常话只带近期状态；追问“为什么不同意”会带对应条目。长记录按条目和段号取回，后台事件不会借用旧发言。

一句明确的单条删除请求，定位到当前卡的唯一条目、唯一时间或唯一原文片段后，只请角色审核那一条。同意后保存并按实际结果回话，角色拒绝则保留并反馈理由。用词或时间无法唯一锁定时先给带序号的候选，可以再说“删第二条”；问句不能授权，失败/过期/撤权不扩大范围。明确拒删的台词挡掉冲突删除标签。回执续答只出文字，不能发起另一个动作。读现有回执和少量精确查找可在角色回话前完成，其余旧查阅、继续与整理沿用原队列。重复确认只提交一次，首个命中批次内所有已确认候选都保留。

卡片仅显示操作结果和一行状态。详情显示来源、日期、角色决定和理由，展开原文时隐藏摘要，仅有多种结果才显示筛选，仅有多页才显示翻页。白卡与黑底细描边详情保持，具体回执为准。

JOINT_MEMORY_AUTHORITY_V1。核心在 src/app/003-imgMany.js；设置在012，口头/微信真实语音识别后的文字入口在038，卡片走原聊天消息渲染。003由统一生成器输出两包，不能直接改生成app.js。44/42等历史记忆测试仍保留。

- 设置→授权与数据→将记忆交于Ta，按角色、当前微信账号独立授权，默认关闭；开启后手动单条、多选、低星清理都先请角色独立决定。人和角色都有否决权，只有交集可以删除；关闭回到原操作。
- 平常记忆读取条数不改。角色明确选择查找/看全部后枚举当前角色当前账号的完整记忆，包含微信长期记忆/总结、主账号共同生活总结、约会重点、导入文件的每个片段、记仇重要小事及早期总结；约会镜像按明确offlineId归并，不能按近似文字合并不同记录。原聊天及可继续存档不参加删除。
- 模型用角色当前路线及原人设，最多8段/约11000字符一批；单条超过4800字符分段但一字不丢。每段都得到有效逐条回执后才算读完一条；未知ID、遗漏、重复、失败、切账号/角色/授权变化都停止，完整查阅前不执行删除。理由由角色决定；不强迫同意。普通话不需要标签。“只查找、不删除”永远只看；指定日期默认先发候选卡；“你自己…把过时琐事清理一下”可处理双方同意的部分，“先给我看、等我确认”不能提前删除。
- 卡片按程序实测统计总数/已读/命中/删除与保留。白色卡面、灰阶细分和柔和纸边阴影是用户本轮明确要求；点整张卡展开黑底细边详情，10条分页、限定高度、原文/原日期/来源/角色理由/执行结果均可查。无时间不补造。审核原文只供查看，不进入日常回忆或msgToText上下文。
- 删除前校验原内容指纹和上下文；保存失败撤回自己的删除且保护并发新增。多选等待确认同样绑定原账号和授权代次。自动容量清理、去重、覆盖约会旧重点在开启时保留原条目。角色扮演原存档和记忆副本分开；已共同删除的副本有准确来源标记，不能被同步账务无声补回。5星容量保护及关闭授权时全部旧行为保持。
- 本地演示 northPreview=joint-memory 每次使用独立演示角色ID，13条线上线下假记忆；真实免费测试模型只存页面内存。演示删除只改内存，不落真实存档。不得把模拟成功当作真实私人角色已授权或已安装。测试 tests/cohab-memory-controls.test.mjs 覆盖纯行为与双包真实页面，普通聊天门禁另验。当前未升版、编译、安装、推送。

- 已完成卡片的重复确认只回显已处理；明确继续商量“剩下的”才在原卡范围内对尚存记录新建审核，继续尊重角色的保留决定。口头入口为微信输入（包括识别后的真实语音），可跨线上/线下记忆来源查阅。

- 手动删除真实HTML补验见tests/cohab-memory-controls.test.mjs：单条取消/拒删/同意、混合来源多选只删交集、勾选计数与完成后父页条数、关闭授权原流程。完成后才刷新非聊天父页，正在查阅时不反复刷新；多选计数原位更新，重开清除已删勾选。

- 整理重写：角色同意微信口头整理请求后，先用只读查找产生targets候选卡；确认对象后才整理并覆盖，明确“先给我看稿”则产生ready草稿，再同意覆盖才写入。手动管理支持单选、多选及全选当前范围，确认按钮写明“整理并覆盖”。每条分别压缩重复表达，不擅自删除其他条目或混合不同来源/日期的经历；角色可保留原文。
- 重写沿用原对象ID、时间、星级和其他元数据；约会明确offlineId副本及历史重点同步更新，但原始聊天/可继续存档不动。结果卡保留原文、整理后正文、理由、执行结果。原文只放审计，不重新给日常回忆模型。事务按本轮覆盖的具体值回滚；并发新增和不同的新编辑保留。
- 大量原文按Unicode完整边界分段，完成所有批次/分段后才保存。单条各段整理稿会有界合并；任一段不愿改、稿件不完整/不简洁就保留原文。超上下文或单次请求过大可以有界拆小；明确短时限流最多等待重试3次，等待可停止、切号/撤权停止，日额度不重试。重开丢失运行上下文的reading/ready/targets标记中断，不自动继续修改。

- 覆盖前按原文核对候选稿的人物、具体地点、日期、数字、颜色、约定与否定，缺失仅补原文事实句并重验，矛盾或不确定保留原文。写回使用稳定位置令牌，避免逐条重扫全部来源。展开详情隐藏操作原话，保留请求数据供流程使用。原文独立折叠。按保存时段查找传真实Unix毫秒和带时区时分秒；保存时间不冒充事件时间，缺时间不补造；同刻与相似记录分别列候选，不据此合并。


- JOINT_MEMORY_ROLE_CHOICE_V1：输入入口不再以关键词拦截。口头沟通始终先走原微信回复，角色可拒绝、暂不查看，只有角色本轮生成的可选记忆工具动作、且已有真实文字/语音发送后才在回复收尾独立执行。普通聊天无额外判定请求，手动回复模式不绕过。主动事件不借用上一条用户消息的删除授权。
- 手动删除/多选/查看全部也先由同一角色决定是否打开原文；这一阶段只发送请求与范围数量，不发送记忆正文。拒绝仅保留角色自然答复，不建查阅卡、不扫描。授权、账号或角色变化时取消待决定请求。
- 角色能用只读工具查看卡片中的原文和真实逐条决定，包括已删除项目的审计原文；平常只带最近卡片状态，不把审计正文塞入日常记忆。卡面和详情都隐藏对方的操作原话。
- JOINT_MEMORY_FOLLOWUP_V1：先由角色选择工具，再按本轮口头整理目的产生targets，不能把“现在整理一份”悄悄执行成普通只查阅。可沿用同账号/角色/授权代次的完整已读快照；有原文变化时不静默回退全查，新增数量明确提示。展示候选/旧卡只重发真实卡片引用，无模型调用和新扫描。候选卡有实际条目编号，默认详情只列命中；完成整理卡明确显示处理对象/实际覆盖/保留数量。明确确认“就是这两条，现在整理”且角色选择处理后，仅将这两条传入原重写/事实核对，先看稿用独立[准备记忆整理稿|卡片id]动作，分别出每条的实际草稿与核对结果；尚未同意覆盖时绝不保存原文，不以普通聊天里口头拟稿代替结果卡。
- JOINT_MEMORY_TARGETED_SEARCH_V1：普通单条/少量请求本地按查询相关性排序，模型核对首个有命中的批次后停止；只有明确全量才遍历。结果卡只保存/展示命中范围，未检查的行不能算已读；检查范围和实际核对数在详情说明。相关性排序只定顺序，matched仍由角色判断，不把排序第一当确切命中。精确记录时间优先定位已读缓存，无缓存时明确角色动作才按本机时间索引定位，不调用全库模型；同刻多条保留为候选，不替对方选择。当前明确追问时间，或明确追问最近少量候选的原文/整理稿，且已读记录存在时，主回复只读带入对应原文/卡片来源/已有决定，最多5条、正文总预算10000字符、单条6000字符，省略部分明确partial；普通聊天没有审计正文或额外请求。只读keep只是原文没被改，不表示角色正式拒删，隐藏只读卡的同意删除/决定保留分类。

- JOINT_MEMORY_JSON_ENVELOPE_V1：先提取唯一完整JSON容器，再严格核对全部逐条回执；兼容角色在JSON围栏前后写自然说明，手动是否查看的决定使用同一解析。扫描尊重字符串/转义与嵌套边界，不截取半个对象、不拼补截断、不选多个结果中的一个，不猜测漏项/错ID/角色决定。不增加模型调用，不改正常聊天解析。
- JOINT_MEMORY_CHECKPOINT_V1：每个有效分段回执保存在任务checkpoint中，失败、停止或重开保留已读进度。继续沿用同一任务/卡片，只请求缺失或损坏的分段，长条显示分段进度。兼容610已有的read/review整条回执恢复（例如56/73），不补造旧版已丢失的重写分段稿。继续时不继承自动删除授权，完成后重新确认；原文指纹/授权代次变化时先保留原结果并重新确认范围。旧请求迟到不得改写新恢复上下文。

- 手动“继续查阅”也先由角色决定是否继续。拒绝时同一卡片、已读回执与计数不变；角色自己从正常聊天发出继续工具动作时，沿用他本轮已作出的决定。


- JOINT_MEMORY_BOUND_RECORD_V1（共同记忆）：实际展示卡保存focusCardId，口头“就是这条”和准备草稿解析同一张卡；不得跳过lookup去找早期整理候选。只读定位卡可确认对象后出稿，口头未明确覆盖则先看稿；保存任务带boundCardId，并核对完整ID集合和原文指纹。明确记录日期优先，无年份不补年，多条歧义或找不到不能以最近一条代替。新主题仍由模型查找，不能被旧卡展示兜底截走。
- 记忆回执保持严格schema；格式失败可带原决定向同角色请求一次补全，仍失败停止并记录脱敏结构码，断点与原文保留，不补造ID/同意。有效回执和普通聊天不增加调用；手动与分批处理跟随角色原主/副模型。真实人设/记忆未经授权不得外发诊断，真实API联调用虚构资料。

- 角色可直接用[整理共同记忆|卡片id或上一张]选择已有对象出稿，程序不要求对方使用固定整理关键词。明确查找无结果后不得沿用旧焦点；旧查询晚返回也不能夺走后来已经选定的卡片。最终是否保存仍绑定原文指纹、当前账号/授权和双方同意；问句与否定不算口头覆盖许可。

- JOINT_MEMORY_REQUEST_SCOPE_V1：自动事件没有本轮真实发言时，记忆动作在提取、排队、执行三层均不接收。已有角色动作遇到纯“发卡片／宝宝发出来”追问，只重发当前焦点卡，不另开全库搜索或改选对象；新增主题仍正常查找。完整的按日期定位targets是已完成的只读结果，渲染时不能因为没有运行上下文而误标中断；出稿与保存仍另建、核对真实运行上下文。
- JOINT_MEMORY_MANUAL_QUEUE_V1：手动选择遇到旧任务占用时不丢弃。暂停旧查阅、保留已读回执，等待当前HTTP返回后，再请角色独立决定新范围；没有两个模型请求同时占用。等待可取消，连续改选只保留最后一次；换账号、撤权、改动所选原文均失效，不重放旧的修改许可。等待弹窗复用jm-modal，320/430宽度不得溢出。
- JOINT_MEMORY_LITERAL_RECEIPT_V1：真实模型的JSON字符串可能含未转义引号。正常合法JSON路径不变；既有的一次格式补全机会允许同角色改用version=1的严格XML/CDATA片段承载原来的逐条决定、理由及正文。容器必须完整唯一，未知/重复字段、缺项、错ID、不合法布尔值都拒绝；再走原matched/decision/核对字段验证。不得用宽松修补猜引号、ID或同意，不能把格式转换变成默认同意。非核对阶段不提示missing，避免根节点之外附加无关字段。守卫与行为见cohab-memory-controls，真实存档测试仅显式传入外部路径时运行，不能把密钥或原文写入仓库。

- JOINT_MEMORY_MISSING_ACTION_V1：只有当前明确操作的已送达回复缺执行动作时，才异步向同角色补一次严格execute布尔值/action/target决定。介绍、闲聊和明确拒绝均不补；角色可暂缓，不强迫同意。当前发言、账号、角色或授权变化使迟到动作失效。issued只表示已选择动作，不能冒充执行完成。只查找不提升为整理删除，不绕过双方覆盖确认。
- JOINT_MEMORY_USER_OPEN_DETAILS_V1：整理开始与完成都只更新聊天卡；只有本人已经打开同任务详情才就地更新。整理被拒绝也不另弹决定框；手动队列等待页在真实开始时关闭。结果测试需主动点击卡片后再核对正文，不能依赖自动弹窗。

## 转账格式与礼物标题
2026-12-05 TRANSFER_DESCRIPTION_CARD_V1：msgToText给模型的历史转账为“[我给你转了 ¥金额，备注「附言」]”。parsePayCardLine兼容这一明确完整格式，modelUnfilteredMessages送回原lineToMsgs卡片路径；原标签继续保留。普通正文、疑问、想转账、第三方叙述不执行，不自动转换旧文字或重新结算。消费者包括前台原文/普通模式及后台回执解析，后台动作限制不放宽。
GIFT_LONG_TITLE_WRAP_V1：礼盒长标题卡内换行，三个HTML入口和双端gift-effects.js延迟样式一致；保留210px卡宽、字体、礼盒和点击特效。gift-bouquet-effect测320/390/430、脚本载入前后及长中英混排。

2026-12-05 工程补充：bump_version.py原位同步已有分片里的版本行并--check，禁止升版自动--import重切源码；共享行双端替换冲突在写前拒绝。bump-version-tool覆盖双端、web-only和冲突保护。

2026-12-05 发布边界：私人616旧云端动作UI已退役，公开1959对旧云端动作的独立文字快照与排版修复只在公开分支phone-shortcuts.js，不得为同步复制回当前私人模块。公开原生仍旧基线，不得用于本人覆盖打包。当前已安装私人616无需再装，公开1959已完成部署及八文件字节核验。

## 情侣圣诞树彩蛋

- 入口：`src/app/017-holidayGreet.js` 的 `christmasTick / christmasReplayRequest / christmasTreeOpen`；原日历检查负责启动与回到前台检查。只给当前主账号的情侣空间绑定角色，12月25日本机零点起至26日零点前自动一次，按年、账号及角色去重。
- 当前用户真实文字或语音转写完整包含“圣诞节快乐”即可任意日期重温，前后都允许加字；缺字、助手消息和文件描述不触发。同一消息合并请求，不吞掉后续独立消息。范围或账号变化、模型跨到26号才返回时不写入。
- 祝福使用原 `buildSystem`、情侣角色自己的主/副模型线路及最近最多12轮文字历史。没有固定祝福回退。模型出错、空回包或保存失败不标记成功；保存成功后，祝福后面真实追加 `我们的圣诞树.html` 文件卡片。
- 圣诞祝福沿用所选线路的回复长度，不额外固定为900；思考型模型输出length且无正文时明确提示额度不足，不用同额度盲目重试。实际请求期间显示“对方正在输入”，重开聊天保持；成功、失败或本轮过期后释放，避免手动重复请求。
- 消息只保存年份、角色及账号等元数据，不读取或推断播放页姓名；400KB左右HTML留在同包 `christmas-tree.html`，不给模型塞入代码。网页沙箱阻止联网；私人版沿用现有 `code.game.open`，仅圣诞树窗口按明确授权使用可选hideTitleBar隐藏原生栏、左边缘返回，其他文件默认false，原权限及播放器保留。file页面通过同包受信iframe探针读取模板，避免依赖WKWebView的fetch(file:)。
- 设计：流动水光／柔波漫光，粉、蓝、绿、白；绿树装饰保持，粉蓝装饰同色阶且保持亮度。两个标题均为Name，姓名手动填写，第一框在前、第二框在后；不读取角色或本人姓名，空白不启动。固定高度竖屏，按实际宽高适配取景，装饰与树共用投影；落款等比缩放。点亮时名卡760毫秒虚焦淡出，与同一星景开场衔接；返回可取消过渡。仅左上返回名卡，不显示底部控制排。
- 失败教训：安全沙箱没有allow-forms时，submit按钮无法开始动画；改成本地点按及Enter处理，保持安全限制。文件卡固定215px、row-reverse使左侧多余留白，只有圣诞树卡改为fit-content。
- 回归：`tests/holiday-care-v1408.test.mjs`、永久修复守卫；实页 `NORTH_CHRISTMAS_TREE=1 scripts/run_tests_mac.sh --check scripts/check_chat_authorized_phone.cjs`。日期边界、情侣/账号隔离、并发去重、保存失败、任意日期关键词、真实文件播放与重开均须保留断言。真实模型或手机结果按维护记录单独陈述。

核对到：2026-12-08（本机时区）。


## iPhone 主屏幕网页版顶部雾层（iOS 27.2.1，v1965 已发布）
- 当前交付：用户授权后公开分支63fdf9fa19ea03d8695d14680b5595ea2b12d59a单次推main成功，Pages48295763500 completed/success，线上11文件逐字节匹配。全新空存储/阻外域静音浏览器读回1965，Mac格式iPhone环境三轮设置/首页导航及整体reload后顶边自动存在，页面错误0、真实模型请求0。正式手机重开后的系统外观待本人体验；先前同一临时规则的真实多页切换已本人确认清晰。私人622未编译/安装，另一聊天网易云提交完整保留。
- 2026-12-09：本人当时确认主屏幕入口v1964顶部仍糊，旧版修复未完成。本轮在原主屏幕PWA实读standalone=true、Macintosh UA、MacIntel、5触点、物理屏幕393×852及视口393×793；旧appleHomeStatusEdgeSync额外要求iPhone/iPod UA，导致顶边不创建，手工补上的节点会被原render移除。不能再归因旧缓存。
- 同日隔离诊断：两次短暂清晰后复发；远程检查连接曾失去响应并断开，恢复后实读临时函数与节点均已消失，页面环境重新建立，不能拿检查器旧DOM证明当时状态。重新建立同一临时规则并记录生命周期后，实际x/phoneapp/微信/聊天/首页多页切换顶边始终保留，本人确认清晰。未证实theme-color更新是根因，本轮不改meta、布局或动画，也不加轮询/重建补丁。
- WEB_IOS_STATUS_EDGE_DESKTOP_UA_V1发布前核验记录：仅网页增加手机判定；保留iPhone/iPod，Mac UA须MacIntel、多点触控、非显式iPad、物理屏幕最短边大于0且不超过480。物理尺寸只作设备判定，不用于页面高度；iPad窄窗口、无触摸桌面、普通Safari、安卓、私人App、无裁剪支持仍不启用。私人app.js构建前后字节相同。新实页回归在旧实现以iPhone desktop UA home失败，修后连同外壳/生成/跨包/永久守卫1373/1373通过、无跳过；曾发现Chromium把screen=0回退为视口，测试显式提供零尺寸后保留禁用断言。随后公开完整5944项中5942通过、0失败、2项版本工具按midRelease条件跳过；提交后原bump-version-tool整份5/5通过、无跳过。普通及查手机双包实页门禁通过、页面错误0。公开已交付，私人不安装。


- 截图为iOS27.2.1，时间/电量下的黑色区域向壁纸边界扩散出雾感；WebKit公开问题301994有同版本、仅主屏幕网页出现的报告。截图相符不等于已取得本项目系统层复现。
- 原v950稳定外壳仍保持：default状态栏、无viewport-fit=cover、100%布局及原底部规则。此候选不回退整页，不改HTML/meta/高度/安全区，不增加实体黑遮罩。
- 入口：src/app/010-musicBlobEdgeSignature.js，仅//@@ web的appleHomeStatusEdgeSync，经applyAppleHomeCompat调用。只在匹配手机判定的iPhone独立主屏幕（含受限Mac UA）、非私人宿主、支持background-clip:text时创建一个空的11px固定顶边元素。它保留现有--north-shell-status-color供WebKit取色；背景裁剪到空文字，页面绘制零像素，pointer-events:none。重复调用不复制，不匹配环境或禁用时移除。iPad、安卓、Safari普通标签、私人包均不启用。
- 新变量是WebKit的系统scroll-pocket及固定容器取色机制，不同于旧失败的“涂黑固定遮罩/抬高内容/采样底栏”。上游源码阅读与真机实验见https://zenn.dev/uakihir0/articles/260920-ios27-pwa-blur 和 https://github.com/rexdotsh/ios-pwa-top-blur 。这些是实验依据，不是苹果保证的公开控制API，发行版可能不同。
- 验证：tests/ios-standalone-viewport.test.mjs的实际HTML环境矩阵、内存截图逐字节相同（无绘制覆盖）、点击穿透、390/430宽度外壳几何、颜色变量、去重及移除；v950-shell-rollback、跨包/生成和永久守卫一起保留。本机只有iOS26.5模拟器，Chromium不产生iOS27系统雾层，因此自动化通过只能证明隔离、页面无覆盖与旧外壳保持，不能宣称27.2.1已经消雾。
- 当前网页1965已发布，私人不安装；正式更新后系统视觉仍待本人体验。不要要求删除现有主屏幕图标或清浏览器数据来试验；原资料和上一项未发标题候选均保护。若安装时系统缓存的元数据影响结果，另行设计不覆盖原存档的验证。


## 网易云陪听（私人 iPhone）
- 同角色上下文、十秒换歌回应、原话回流、扫码登录及独立后台见[网易云陪听](网易云陪听.md)。当前是本地候选，真实账号和新包尚未验收；主动邀请尚未打通。


## 双方绘画

核对到：2026-12-09。共享前端绘画，不涉及私人伴生、原生桥或后台。

- `src/app/039-roleFileHistoryText.js`：角色自主用 `[画画|标题|宽×高|创作说明]` 选择内容、风格和配色，独立代码模型生成静态SVG，白名单过滤后转PNG。`roleDrawingPrompt` 优先1024×1024方形；`drawingPaperSize` 限制新纸张长边不超过短边两倍，手绘自定义尺寸同样校验。历史长画的读取、显示和重渲染仍走原 `drawingRasterSize`，不裁图或改写旧记录。
- `cDraw` 保留任意RGB选色、纸色、笔宽、橡皮、撤销/重做和账号/角色内存草稿；不是只能选六个色块。发送后走原识图路径并明确是亲手画的作品，不能当照片或现实凭据。
- `roleDrawingExtract` 将本轮绘画动作放到文字之前；`041` 的真实 `aiReply` 等 `_drawingTask` 成功，失败或无效纸张停止剩余正文，迟到结果复核账号、角色、消息和配置，不自动付费重试或重开续画。图片完成状态、保存成功后才放行；不靠识别“画好了”几个关键词。
- `chatDrawingImageHTML` 供双方图片使用：宽度受实际父容器限制，等比缩放，最大高度兼顾小屏，不用裁切或点开查看全图。禁止只改img而保留父容器限高；`width:fit-content` 配独立260px图片曾在256px气泡中溢出4px，现用父容器百分比约束。
- `src/app/012-roleTweetTopics.js` 的 `codeModelRequest(...,'role_drawing')` 只为本次绘画关闭配置中的思考；DeepSeek按官方协议明确发送disabled。响应头和正文共用60秒，非流式正文也有等待界限，超时不接收迟到作品、不释放完成台词。普通代码任务保留原190秒和原思考配置。该上限不代表真实接口保证一分钟出图，聊天规划、栅格化和保存另有耗时。
- 回归复用 `tests/chat-file-fresh.test.mjs`：真实双包HTML、受控模型返回，4.5秒挂起时无完成台词，完成才显示；失败不放后文、释放busy；任意颜色/手绘/识图语义/草稿及撤销重做；320×568下双方方图、1:2竖图、2:1横图完整显示；单次思考隔离、响应预算、超时晚回。永久守卫在 `tests/permanent-fix-guard.test.mjs`。

失败记录：132–151秒的真实绘画发生在旧思考配置；本轮未真实收费复测，不把受控回包耗时作为真实速度。任何新展示先保全旧预览中已生成及未发送画作，不自动刷新用户现场。

绘画兼容补充：公开包不得加入可选链；SVG描述、绘画任务与观察器均显式判断存在。closeModal的画板清理放在原modal存在检查之后，不能破坏其他弹窗的既有入口契约。旧断言保持，测试见 `role-app-lock-and-cohab-entry.test.mjs`。


2026-12-09 真实验证更新（替代本节前述未收费复测状态）：首轮整轮chat13.082秒、code47.819秒、整轮60.975秒，SVG完整性拒收，后文未发且busy释放，因测试脚本漏留原文而未定因。本人另批准一次单独绘画，DeepSeek38.476秒返回，38.555秒完成1024方形PNG。不能相加两个独立样本冒充整轮52秒实测。原8781已不在运行，未重启、未刷新原页。DRAWING_FAILED_SOURCE_KEEP_V1在校验前保留最多240000字符rawSVG惰性文本，成功删除，失败按原路径保存，不执行、不进正文。新增断言旧代码失败、新专项1386/1386通过；这项源码补正在6039全量通过后，未再次跑完整套。


2026-12-09 外观补充：双方绘画消息卡片、图片及绘制中/失败占位统一20px圆角。只改变展示边角，保留父容器自适应、图片等比contain与最大高度；不改PNG、画纸比例、生成和消息等待逻辑。


2026-12-09 绘画预览验收补充：同URL正常reload可能仍加载旧app.js。源码或新开的独立浏览器20px不能证明本人右侧已更新；检查本人实际DOM内联样式与截图。对本人已允许的刷新，必要时跳过旧缓存重新加载，等待聊天恢复，确认图片实际20px、原画与聊天保留，再交本人验证。


2026-12-09 私人绘画候选基线：629继承另一工作区已提交628全部修复；仅包内资源/版本及绘画变化。编译和安装前检查其他工作区的最新交付、版本与并行原生进程。独立分支尚有未提交改动时不复制其现场，不能用绘画旧623覆盖已交付627/628。


2026-12-09 绘画私人交付更新：1.0.629/629（私人资源1983、桥42）已覆盖读回并启动，从cc3ae53a提交构建，继承628所有交付功能。完整6056、74补验及三类双包门禁通过，六目标签名/原628权限与1924资源验证。此后私人打包必须继承629绘画及永久守卫，避免另一工作区较旧分支覆盖丢失。原生编译/系统安装成功与本人真机绘画验收分别记录。
