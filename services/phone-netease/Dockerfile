FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb AS upstream
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/ncm
RUN curl -fsSL https://codeload.github.com/yanceydaisy/ncm-resonance/tar.gz/3dea79b446fc4f49dbddf5b94df967596f90a7a6 | tar -xz --strip-components=1 \
    && npm ci --registry=https://registry.npmmirror.com \
    && npm run build && npm prune --omit=dev
RUN node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';

const path = 'dist/src/bridge/replyDelivery.js';
const source = readFileSync(path, 'utf8');
const delay = 'await new Promise(resolve => setTimeout(resolve, 350));';
if (source.split(delay).length !== 2) throw Error('NetEase reply pacing code has changed upstream');
writeFileSync(path, source.replace(delay, 'await new Promise(resolve => setTimeout(resolve, 2000));'));
const workerPath = 'dist/src/netease/togetherWorker.js';
let worker = readFileSync(workerPath, 'utf8');
function changeOnce(before, after) {
    if (worker.split(before).length !== 2) throw Error('NetEase chat sender code has changed upstream');
    worker = worker.replace(before, after);
}
changeOnce('emitEvent(source, text, modelContext, eventId, replyTarget = this.roomId && this.chatRoomId\n        ? { roomId: this.roomId, chatRoomId: this.chatRoomId } : undefined) {',
    'emitEvent(source, text, modelContext, eventId, replyTarget = this.roomId && this.chatRoomId\n        ? { roomId: this.roomId, chatRoomId: this.chatRoomId } : undefined, senderId, messageSentAt) {');
changeOnce('replyTarget, { conversationKey, stateFingerprint });',
    'replyTarget, { conversationKey, stateFingerprint, ...(senderId ? { senderId } : {}), ...(Number.isSafeInteger(messageSentAt) ? { messageSentAt } : {}) });');
const chatEvent = worker.split('\n').find(line => line.includes('this.emitEvent("netease.chatroom", message.text,'));
if (!chatEvent?.endsWith(' : undefined);')) throw Error('NetEase chat event code has changed upstream');
changeOnce(chatEvent, chatEvent.replace(' : undefined);', ' : undefined, message.senderId, message.timetagMs);'));
changeOnce('async leaveTogether() {', 'async leaveTogether(expectedRoomId) {');
changeOnce('const roomId = remote.roomId;\n        await this.client.endRoom(roomId);',
    'const roomId = remote.roomId;\n        if (expectedRoomId && roomId !== expectedRoomId) {\n            return { ok: true, ended: false, alreadyOut: false, roomId, confirmedAt: new Date().toISOString() };\n        }\n        await this.client.endRoom(roomId);');
changeOnce('async gotoPlayback(songId) {', 'async gotoPlayback(songId, expectedRoomId, expectedCurrentSongId) {');
changeOnce('return await this.controlPlayback("GOTO", targetSongId);',
    'return await this.controlPlayback("GOTO", targetSongId, expectedRoomId, expectedCurrentSongId);');
changeOnce('async controlPlayback(commandType, requestedTargetSongId) {',
    'async controlPlayback(commandType, requestedTargetSongId, expectedRoomId, expectedCurrentSongId) {');
const scope = 'if ((expectedRoomId && this.roomId !== expectedRoomId) || (expectedCurrentSongId && currentSongId !== expectedCurrentSongId)) throw new Error("NetEase playback scope changed.");';
changeOnce('const targetSongId = commandType === "GOTO"', scope + '\n        const targetSongId = commandType === "GOTO"');
changeOnce('async enqueueNext(songId) {', 'async enqueueNext(songId, expectedRoomId, expectedCurrentSongId) {');
changeOnce('if (targetSongId === currentSongId) {', scope + '\n        if (targetSongId === currentSongId) {');
changeOnce('if (stillCurrentSongId !== currentSongId) {\n                throw new Error("NetEase playback changed while resolving ENQUEUE_NEXT;',
    'if (this.roomId !== roomId || stillCurrentSongId !== currentSongId) {\n                throw new Error("NetEase playback changed while resolving ENQUEUE_NEXT;');
writeFileSync(workerPath, worker);

const leaveToolsPath = 'dist/src/netease/registerTogetherTools.js';
const leaveTools = readFileSync(leaveToolsPath, 'utf8');
const leaveStart = leaveTools.indexOf('server.registerTool("netease_together_leave",');
const leaveEnd = leaveTools.indexOf('const playbackControlOutputSchema', leaveStart);
if (leaveStart < 0 || leaveEnd < 0) throw Error('NetEase leave registration has changed upstream');
const leaveTool = leaveTools.slice(leaveStart, leaveEnd);
const leaveHandler = '}, async () => {\n        const result = await togetherWorker.leaveTogether();';
if (!leaveTool.includes('inputSchema: {},') || !leaveTool.includes(leaveHandler)) throw Error('NetEase leave tool has changed upstream');
const scopedLeaveTool = leaveTool.replace('inputSchema: {},', 'inputSchema: { expectedRoomId: z.string().min(1).optional() },')
    .replace(leaveHandler, '}, async ({ expectedRoomId }) => {\n        const result = await togetherWorker.leaveTogether(expectedRoomId);');
let scopedTools = leaveTools.slice(0, leaveStart) + scopedLeaveTool + leaveTools.slice(leaveEnd);
for (const [tool, method] of [['goto', 'gotoPlayback'], ['enqueue_next', 'enqueueNext']]) {
    const index = scopedTools.indexOf('server.registerTool("netease_together_' + tool + '",');
    const args = 'async ({ songId }) => {\n        const result = await togetherWorker.' + method + '(songId);';
    const handler = scopedTools.indexOf(args, index);
    const input = scopedTools.indexOf('songId: z.string().trim().regex(', index);
    if (index < 0 || input < 0 || handler < input) throw Error('NetEase scoped playback tool has changed upstream');
    scopedTools = scopedTools.slice(0, input) +
        'expectedRoomId: z.string().min(1).optional(), expectedCurrentSongId: z.string().min(1).optional(), ' +
        scopedTools.slice(input, handler) +
        args.replace('{ songId }', '{ songId, expectedRoomId, expectedCurrentSongId }').replace('(songId)', '(songId, expectedRoomId, expectedCurrentSongId)') +
        scopedTools.slice(handler + args.length);
}
writeFileSync(leaveToolsPath, scopedTools);

JS

FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=upstream /opt/ncm/dist /opt/ncm/dist
COPY --from=upstream /opt/ncm/node_modules /opt/ncm/node_modules
COPY --from=upstream /opt/ncm/package.json /opt/ncm/package.json
COPY --from=upstream /opt/ncm/LICENSE /opt/ncm/LICENSE
WORKDIR /opt/phone
COPY services/phone-netease/*.mjs services/phone-netease/
COPY netease-listen-data.js ./
ENV NODE_ENV=production
USER node
EXPOSE 8080
CMD ["node", "services/phone-netease/entry.mjs"]
