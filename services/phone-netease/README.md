# 网页网易云陪听

每个部署服务一个小手机账号。网页输入自己部署的 HTTPS 地址和连接凭据，任选一位角色，分别绑定角色的网易云账号和自己听歌的网易云账号。网易云登录和模型资料交给自己的后台，连接凭据留在本机。已确认的陪听聊天会同步回所选角色。

## 选部署方式

两条路都使用自己的 Cloudflare Workers Paid 账号，部署结果一样。部署后手机即可单独一起听。

- 电脑部署使用 Docker Desktop 和 Wrangler。
- 手机部署使用手机浏览器的 GitHub 与 Cloudflare Workers Builds，让云端构建 Docker 镜像。
- 国内网络先用平时的网络试试小手机网页、GitHub、Cloudflare 控制台以及部署完成后的后台 HTTPS 地址。能正常访问就可以直接用。若几个入口实际不可达，先别为当前教程开通套餐。腾讯云轻量应用服务器、阿里云 ECS 可跑 Docker，但当前项目还没有单独的 VPS 存储与定时部署包，不能直接用当前命令替代。 [Cloudflare 中国网络说明](https://developers.cloudflare.com/china-network/) · [腾讯云 Docker 说明](https://cloud.tencent.com/document/product/1207/60423)

## 手机浏览器部署

1. 打开[小手机网页版](https://fenglina35-dotcom.github.io/phone/小手机.html)，正常完成网页授权。在「MCP 工具 → 网易云陪听 → 连接与陪听状态」点「手机部署密钥」，填角色模型接口地址并生成。把网页连接凭据、可选的快捷指令凭据和四个部署变量保存到自己的密码管理器。
2. 在手机浏览器打开 [小手机源码库](https://github.com/fenglina35-dotcom/phone)，点 Fork 复制到自己的 GitHub 账号。如果菜单折叠，可在浏览器里请求桌面网站。
3. 进自己的 [Cloudflare 控制台](https://dash.cloudflare.com/)，选择「Workers & Pages → 创建应用 → 从 Git 导入」，授权选择刚复制的仓库。分支选 main，Worker 名填写 smallphone-netease-bridge，根目录保持仓库根目录。构建命令可留空，部署命令填写下方一行，让云端编译和上传。 [Workers Builds 部署说明](https://developers.cloudflare.com/containers/guides/deploy/)

~~~sh
npx --yes wrangler@4.151.0 deploy --config services/phone-netease/wrangler.jsonc --keep-vars
~~~

4. 打开创建的 Worker，进入「Settings → Variables and Secrets」。把 PHONE_TOKEN_SHA256、STATE_TOKEN、STATE_KEY、MODEL_ALLOWED_ORIGINS 四个名称和对应值逐个添加为 **Secret**，保存并部署。需要接共享歌单或开启每日笔记时，也在这里加下方列出的变量。回 Worker 首页复制 workers.dev 的 HTTPS 地址，用网页连接凭据验证。打开后台地址加 /health，看到 configured 为 true 才代表凭据已配置。第一次构建和启动可能需要几分钟。

## 电脑部署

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

## 陪听连接恢复

网络暂时无响应时保留已验证的账号设置，房间状态待确认。旧场次编号失效、进度越界或准备请求回包丢失时，客户端通过 recover 查找同一账号、角色和记忆版本的会话，不自动重复创建。回到前台可继续核对，也可点“同步对话”。凭据失效或身份不一致时仍需核对设置。
