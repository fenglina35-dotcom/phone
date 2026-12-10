# 网页网易云陪听

每个部署服务一个小手机账号。网页输入自己部署的 HTTPS 地址和连接凭据，任选一位角色，分别绑定角色的网易云账号和自己听歌的网易云账号。网易云登录和模型资料交给自己的后台，连接凭据留在本机。已确认的陪听聊天会同步回所选角色。

## 部署自己的后台

准备 Docker、Node.js 和可创建容器的 Cloudflare Workers Paid 账号。命令在包含小手机网页和 services 目录的仓库根目录运行。首次部署可参考 [Cloudflare Containers 部署指南](https://developers.cloudflare.com/containers/get-started/)。

1. 在 services/phone-netease/wrangler.jsonc 中把 Worker 名改成自己的唯一名称。每个人使用自己的 Cloudflare 账号和 Worker。
2. 运行下方的命令。把示例模型地址改成自己角色所用模型接口的来源，只填协议和域名，多条线路用逗号分开。脚本生成的连接凭据只填到小手机网页，快捷指令凭据只填到自己的 iPhone。保留加密密钥供自己的后台升级使用，旁人无需拿到这份配置。

~~~sh
node --input-type=module - <<'JS'
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const phoneToken = randomBytes(32).toString('hex');
const stateToken = randomBytes(32).toString('hex');
writeFileSync('services/phone-netease/.dev.vars.deploy.json', JSON.stringify({
  PHONE_TOKEN_SHA256: createHash('sha256').update(phoneToken).digest('hex'),
  STATE_TOKEN: stateToken,
  STATE_KEY: randomBytes(32).toString('base64'),
  MODEL_ALLOWED_ORIGINS: 'https://你的模型接口域名'
}, null, 2), { mode: 0o600, flag: 'wx' });
console.log('网页连接凭据', phoneToken);
console.log('可选的 iPhone 快捷指令凭据',
  createHmac('sha256', stateToken).update('smallphone-netease:foreground:v1').digest('hex'));
JS
npx wrangler login
npx wrangler deploy --config services/phone-netease/wrangler.jsonc --secrets-file services/phone-netease/.dev.vars.deploy.json
~~~

点歌默认开启。需要共享歌单时，双方先加入同一张由自己建的共享歌单，再在部署配置的 vars 里填写 NETEASE_SHARED_PLAYLIST_ID。需要每日笔记时，在 vars 里明确设置 NETEASE_DAILY_NOTE 为字符串 1 并重新部署。笔记按手机时区整理，确认双方互关后尝试仅互关好友可见；明确拒绝时只重试一次。

## 在小手机连接

1. 网页打开「MCP 工具 → 网易云陪听 → 连接与陪听状态」，填自己的后台 HTTPS 根地址、网页连接凭据，选角色并验证。
2. 「角色登录」生成二维码。单台手机可以保存二维码，再在网易云里切到角色账号，从「扫一扫」的相册入口识别。回网页核对登录，填自己平常听歌账号的数字 ID，再在网易云切回自己的号。
3. 选「准备陪听」或跟角色说「我想听歌」。网易云打开一起听，邀请角色账号。角色进房后可在房间里发文字。结束一起听后返回小手机会同步已送达的对话。可在同一页看后台确认的睡前定时。

## iPhone 可选的快捷指令

网页无法判断网易云 App 是否显示在屏幕上。iPhone 可用苹果快捷指令，安卓继续使用房间文字对话。

分别在快捷指令里设置网易云音乐「已打开」和「已关闭」两条自动化，选择立即运行。两条都添加「获取 URL 内容」，对自己的后台 /api/foreground 发送 POST。请求头 Authorization 填 Bearer 加快捷指令凭据。请求体用 JSON，opened 的 visible 填布尔值 true，closed 填 false，observedAt 取运行时「当前日期」格式化成 ISO 8601。整个自动化无需跳转网页或弹出通知。 [苹果 App 触发器说明](https://support.apple.com/guide/shortcuts/setting-triggers-apde31e9638b/ios)

## 验证状态

自建后台镜像已在本机成功构建，Cloudflare 部署预演通过。使用 iPhone 和安卓浏览器配置检查了 320、390、430 像素下的网页绑定、角色调用、进房开场、房间回复、对话同步和退出。后台换歌不会触发模型，iPhone 侧收到有效快捷指令前台信号后才允许主动点评。真实 HTTPS 后台连接验证通过。真实手机扫码、完整的真实房间及发布权限仍需在自建部署上验收。
