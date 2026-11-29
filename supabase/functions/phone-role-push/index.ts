import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import "../_shared/public-north-policy.js";

// Server-owned project identity, never a client flag, controls public capability limits.
function publicNorthCloud() {
  return typeof Deno !== "undefined" && String(Deno.env.get("SUPABASE_URL") || "").includes("lkhlyfpssmrjkkzhuzag.supabase.co");
}
function publicNorthFacts(snapshot: Record<string, unknown>, config: Record<string, unknown>, kind = "") {
  const policy = (globalThis as any).NorthPublicPolicy;
  const permissions = (config.permissions || {}) as Record<string, unknown>;
  if (["morningSleep", "emotionCare", "manualUnlock"].includes(kind)) return "";
  const required: Record<string, string[]> = {eveningScreen:["screenTime"],criticalBattery:["battery"],absenceBattery:["battery","location"]};
  if (kind && (!required[kind] || required[kind].some(key=>permissions[key]!==true))) return "";
  const facts = policy.normalize({linked:true,snapshot});
  if (kind === "eveningScreen" && (!facts.screen.available || !facts.screen.fresh)) return "";
  if (["criticalBattery","absenceBattery"].includes(kind) && !facts.battery?.fresh) return "";
  if(kind === "criticalBattery" && /charging|full|充电中|已充满/i.test(facts.battery?.state||""))return "";
  const lead = permissions.battery === true && facts.battery ? `电量${Math.round(facts.battery.level*100)}%，${facts.battery.state}。` : "";
  return lead + policy.prompt(facts,{roleAccess:true,permissions});
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function base64url(value: Uint8Array | string) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

function pemBytes(pem: string) {
  let value = String(pem || "").replace(/^\uFEFF/, "").trim();
  for (let depth = 0; depth < 3; depth += 1) {
    if (value.startsWith('"') && value.endsWith('"')) {
      try { value = JSON.parse(value); } catch (_) { /* keep the original text */ }
    }
    value = value.replaceAll("\\r\\n", "\n").replaceAll("\\n", "\n").replaceAll("\\r", "\n").trim();
    const block = value.match(/-----BEGIN(?: EC)? PRIVATE KEY-----([\s\S]*?)-----END(?: EC)? PRIVATE KEY-----/);
    const body = (block?.[1] || value).replace(/\s+/g, "").replaceAll("-", "+").replaceAll("_", "/");
    const bytes = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
    if (bytes[0] === 0x30) return bytes;
    const nested = new TextDecoder().decode(bytes).replace(/^\uFEFF/, "").trim();
    if (nested.includes("PRIVATE KEY-----") || (nested.startsWith('"') && nested.endsWith('"'))) {
      value = nested;
      continue;
    }
    throw new Error("invalid-apns-private-key-der");
  }
  throw new Error("invalid-apns-private-key-wrapper");
}

function derToRaw(signature: Uint8Array) {
  if (signature.length === 64) return signature;
  let offset = signature[1] & 0x80 ? 2 + (signature[1] & 0x7f) : 2;
  if (signature[0] !== 0x30 || signature[offset++] !== 0x02) throw new Error("invalid-es256-signature");
  const rLength = signature[offset++];
  const r = signature.slice(offset, offset + rLength);
  offset += rLength;
  if (signature[offset++] !== 0x02) throw new Error("invalid-es256-signature");
  const sLength = signature[offset++];
  const s = signature.slice(offset, offset + sLength);
  const raw = new Uint8Array(64);
  raw.set(r.slice(Math.max(0, r.length - 32)), 32 - Math.min(32, r.length));
  raw.set(s.slice(Math.max(0, s.length - 32)), 64 - Math.min(32, s.length));
  return raw;
}

async function apnsJWT(teamId: string, keyId: string, privateKey: string) {
  const header = base64url(JSON.stringify({ alg: "ES256", kid: keyId }));
  const claims = base64url(JSON.stringify({ iss: teamId, iat: Math.floor(Date.now() / 1000) }));
  const input = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    "pkcs8", pemBytes(privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"],
  );
  const signed = new Uint8Array(await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(input),
  ));
  return `${input}.${base64url(derToRaw(signed))}`;
}

function localClock(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone || "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const value = (kind: string) => parts.find((part) => part.type === kind)?.value || "00";
  return {
    day: `${value("year")}-${value("month")}-${value("day")}`,
    hour: Number(value("hour")) || 0,
    minute: Number(value("minute")) || 0,
  };
}

function randomDueMinutes(profile: Record<string, unknown>) {
  const daily = Math.max(1, Math.min(24, Number(profile.daily_limit || 1)));
  const maxMinutes = Math.max(45, Math.min(360, Math.round(720 / daily)));
  return Math.round(15 + Math.random() * (maxMinutes - 15));
}

function nextDue(profile: Record<string, unknown>, waitMinutes?: number) {
  const fixed = Math.max(0, Math.min(1440, Number(profile.idle_minutes || 0)));
  const minutes = waitMinutes == null
    ? (fixed > 0 ? fixed : randomDueMinutes(profile))
    : Math.max(1, Number(waitMinutes) || 1);
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

// PRECISE_ROLE_TIME_TEST_V1: separate opt-in event facts, never random inactivity.
function rolePreciseTimeFacts(profile: Record<string, unknown>, now = Date.now()) {
  const config = (profile.automation_config || {}) as Record<string, any>, trial = config.preciseTime;
  if (profile.time_aware === false || !trial || trial.enabled !== true) return "";
  const event = trial.departure, at = Number(event?.at || 0), returned = Number(event?.returnedAt || 0);
  if (!Number.isFinite(at) || at <= 0 || at > now || now - at > 24 * 3600_000) return "";
  const end = Number.isFinite(returned) && returned >= at && returned <= now ? returned : now;
  const seconds = Math.floor((end - at) / 1000);
  return `精准事件事实（内部参考，不要求报时）：用户在${new Date(at).toISOString()}交代「${String(event.text || "").slice(0, 120)}」，距这条交代${Math.floor(seconds / 60)}分${seconds % 60}秒。${end === returned ? "用户已经明确回来。" : "没有明确的回来说明。"}这是交代时间，不是持续位置或实际行为证明；不能用最近消息时间重置这个起点。表达由你按人设决定，不复述内部核对。`;
}
function rolePreciseTimeCandidate(profile: Record<string, unknown>, now = Date.now(), allowAttemptKey = "") {
  const config = (profile.automation_config || {}) as Record<string, any>, trial = config.preciseTime, state = (profile.automation_state || {}) as Record<string, any>;
  if (!profile.enabled || profile.time_aware === false || !trial || trial.enabled !== true || profileTemporarilySuspended(profile) || !profileQuietPeriodEnded(profile)) return null;
  const promise = trial.promise, since = Number(trial.since), at = Number(promise?.at), due = Number(promise?.dueAt), epoch = String(trial.epoch || ""), latest = Number(trial.latestActivityAt), user = Number(trial.lastUserAt || 0);
  if (!epoch || epoch.length > 80 || !Number.isFinite(since) || since <= 0 || since > now || !Number.isFinite(at) || at < since || at > now || !Number.isFinite(due) || due - at < 60_000 || due - at > 2 * 3600_000 || due > now || now - due > 10 * 60_000 || !Number.isFinite(latest) || latest < at || user > at) return null;
  // A newer touch makes a stale snapshot unusable, even before the full profile sync.
  if (snapshotTime(profile.last_user_at) > latest + 1000 || Number(trial.departure?.returnedAt || 0) > at) return null;
  const key = `preciseTime:${epoch}:${at}:${due}`;
  if (String(promise.key || "") !== `${epoch}:${at}:${due}` || state.preciseTimeRuns?.[key] && key !== allowAttemptKey || state.runs?.[key]) return null;
  const seconds = Math.floor((now - at) / 1000), late = Math.floor((now - due) / 1000);
  return { kind: "preciseTime", key, facts: `你在${new Date(at).toISOString()}明确说过「${String(promise.text || "").slice(0, 160)}」。约定到期时间${new Date(due).toISOString()}，实际距承诺${Math.floor(seconds / 60)}分${seconds % 60}秒，已超过到期${late}秒。不要把迟到说成刚好准点。\n${rolePreciseTimeFacts(profile, now)}` };
}
// END_PRECISE_ROLE_TIME_TEST_V1

function activityQuietForThirtyMinutes(profile: Record<string, unknown>) {
  const activity = Date.parse(String(profile.last_user_at || ""));
  return Number.isFinite(activity) && Date.now() - activity >= 30 * 60_000;
}

function profileQuietPeriodEnded(profile: Record<string, unknown>) {
  const until = Date.parse(String(profile.quiet_until_at || ""));
  return !Number.isFinite(until) || until <= Date.now();
}

function supabaseAdmin() {
  const url = Deno.env.get("SUPABASE_URL") || Deno.env.get("PHONE_SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("PHONE_SERVICE_ROLE_KEY") || "";
  return { url, client: createClient(url, serviceKey, { auth: { persistSession: false } }) };
}

function avatarURL(base: string, outboxId: string, token: string) {
  if (!base || !outboxId || !token) return "";
  const url = new URL(`${base.replace(/\/$/, "")}/functions/v1/phone-role-push/avatar`);
  url.searchParams.set("id", outboxId);
  url.searchParams.set("token", token);
  return url.toString();
}

function avatarBytes(value: string) {
  const match = value.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match || value.length > 50000) return null;
  try {
    const bytes = Uint8Array.from(atob(match[2]), (char) => char.charCodeAt(0));
    if (!bytes.length || bytes.length > 40000) return null;
    return { bytes, type: `image/${match[1]}` };
  } catch (_) {
    return null;
  }
}

async function serveAvatar(request: Request) {
  const requestURL = new URL(request.url);
  const id = requestURL.searchParams.get("id") || "";
  const token = requestURL.searchParams.get("token") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(token)) {
    return new Response("not-found", { status: 404 });
  }
  const { client } = supabaseAdmin();
  const cutoff = new Date(Date.now() - 7 * 86400_000).toISOString();
  const { data: outbox } = await client.from("phone_role_push_outbox")
    .select("target,role_id").eq("id", id).eq("avatar_token", token)
    .gte("created_at", cutoff).maybeSingle();
  if (!outbox?.target || !outbox?.role_id) return new Response("not-found", { status: 404 });
  const { data: profile } = await client.from("phone_role_push_profiles")
    .select("avatar_data").eq("target", outbox.target).eq("role_id", outbox.role_id).maybeSingle();
  const avatar = avatarBytes(String(profile?.avatar_data || ""));
  if (!avatar) return new Response("not-found", { status: 404 });
  return new Response(avatar.bytes, {
    headers: {
      "Content-Type": avatar.type,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function roleTextKey(value: unknown) {
  return String(value || "").toLowerCase().replace(/\s+/g, "").replace(/[，。！？、,.!?~～：:；;“”"'（）()【】\[\]]/g, "");
}

function roleRepeatThreshold(length: number) {
  if (length < 2) return 1;
  if (length === 2) return 1;
  if (length < 8) return (length - 1) / length;
  if (length < 12) return 0.72;
  return 0.84;
}

function roleTextRepeated(current: string, previous: string) {
  let a = roleTextKey(current).slice(0, 240);
  let b = roleTextKey(previous).slice(0, 240);
  if (!a || !b) return false;
  if (a === b) return true;
  const min = Math.min(a.length, b.length);
  if (min >= 2 && (a.includes(b) || b.includes(a))) return true;
  if (a.length > b.length) [a, b] = [b, a];
  let prior = new Uint16Array(a.length + 1);
  let next = new Uint16Array(a.length + 1);
  for (let i = 0; i < b.length; i += 1) {
    for (let j = 0; j < a.length; j += 1) {
      next[j + 1] = b[i] === a[j] ? prior[j] + 1 : Math.max(prior[j + 1], next[j]);
    }
    [prior, next] = [next, prior];
    next.fill(0);
  }
  return a.length >= 2 && prior[a.length] / a.length >= roleRepeatThreshold(a.length);
}

function rolePushFailureWaitMinutes(profile: Record<string, unknown>) {
  const failures = Math.max(0, Math.floor(Number(profile.consecutive_unavailable || 0))) + 1;
  return [10, 20, 40, 60][Math.min(3, failures - 1)];
}

function rolePushRouteSummary(profile: Record<string, unknown>) {
  const rows: Array<Record<string, string>> = [];
  const add = (name: string, baseValue: unknown, modelValue: unknown) => {
    const base = profileModelBase(baseValue);
    const model = String(modelValue || "").trim().slice(0, 200);
    if (!base || !model) return;
    let host = "invalid-host";
    try { host = new URL(base).host; } catch (_) {}
    rows.push({ name, host, model });
  };
  const automation = (profile.automation_config && typeof profile.automation_config === "object"
    ? profile.automation_config : {}) as Record<string, unknown>;
  const syncedRoutes = Array.isArray(automation.modelRoutes)
    ? automation.modelRoutes.slice(0, 2)
    : [automation.modelRoute];
  syncedRoutes.forEach((value, index) => {
    const route = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
    if (String(route.key || "").trim()) add(index === 0 ? "profile-current" : "profile-secondary", route.base, route.model);
  });
  if (Deno.env.get("OPENAI_API_KEY")) add(
    "configured",
    Deno.env.get("OPENAI_BASE_URL") || "https://api.openai.com/v1",
    Deno.env.get("ROLE_PUSH_MODEL") || Deno.env.get("CHAT_MODEL") || "gpt-4o-mini",
  );
  if (Deno.env.get("DASHSCOPE_API_KEY")) add(
    "dashscope",
    Deno.env.get("DASHSCOPE_BASE_URL") || "https://dashscope.aliyuncs.com/compatible-mode/v1",
    Deno.env.get("ROLE_PUSH_DASHSCOPE_MODEL") || "qwen-plus",
  );
  if (Deno.env.get("MINIMAX_API_KEY")) add(
    "minimax",
    Deno.env.get("ROLE_PUSH_MINIMAX_BASE_URL") || "https://api.minimaxi.com/v1",
    Deno.env.get("ROLE_PUSH_MINIMAX_MODEL") || "MiniMax-M2.7",
  );
  return rows;
}

async function recordRolePushAttempt(
  client: ReturnType<typeof createClient>,
  profile: Record<string, unknown>,
  outcome: "message" | "silent" | "unavailable" | "superseded",
  reason: string,
  startedAt: number,
  nextDueAt: string | null,
  outboxId = "",
  pushStatus = "",
) {
  try {
    const { error } = await client.from("phone_role_push_attempts").insert({
      target: profile.target,
      role_id: profile.role_id,
      attempted_at: new Date(startedAt).toISOString(),
      outcome,
      reason: String(reason || "").slice(0, 600),
      duration_ms: Math.max(0, Date.now() - startedAt),
      next_due_at: nextDueAt,
      route_summary: rolePushRouteSummary(profile),
      outbox_id: outboxId || null,
      push_status: String(pushStatus || "").slice(0, 80),
    });
    if (error) console.warn("role-push-attempt-record-failed", String(error.message || error).slice(0, 180));
  } catch (error) {
    console.warn("role-push-attempt-record-failed", String(error?.message || error).slice(0, 180));
  }
}

function roleNormalizeGeneratedText(value: string, roleName = "") {
  const escapedName = String(roleName || "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return String(value || "").split(/\r?\n/).map((raw) => {
    let line = String(raw || "").trim();
    /* The recent-context transcript contains date, time and speaker labels.
       Some OpenAI-compatible models copied that wrapper into the answer,
       which also prevented a following [图片|...] tag from being parsed. */
    line = line.replace(/^\[?(?:\d{4}年\d{1,2}月\d{1,2}日|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})[ T\s]+\d{1,2}:\d{2}(?::\d{2})?\]?\s*[^：:\n]{1,48}[：:]\s*/, "");
    if (escapedName) line = line.replace(new RegExp(`^${escapedName}[：:]\\s*`), "");
    return line;
  }).filter(Boolean).join("\n").trim();
}

function roleMessageParts(value: string, maxParts = 4) {
  const limit = Math.max(1, Math.min(10, Number(maxParts) || 4));
  const out: string[] = [];
  for (const raw of String(value || "").split(/\r?\n+/)) {
    const line = raw.trim();
    if (!line || out.length >= limit) continue;
    if (/^[\[【](?:(?:图片|位置|来电|送礼|一起听|放映邀请|约会|角色扮演)[|｜]|你画我猜[\]】])/.test(line)) {
      out.push(line);
      continue;
    }
    const sentences = line.match(/[^。！？!?~～…]+[。！？!?~～…]+|[^。！？!?~～…]+$/g) || [line];
    for (const sentence of sentences) {
      const part = sentence.trim();
      if (part && out.length < limit) out.push(part);
    }
  }
  return out;
}

function roleRecentAssistantMessages(profile) {
  const roleName = String(profile?.role_name || "角色").trim();
  if (!roleName) return [];
  const marker = `${roleName}：`;
  const automation = profile?.automation_config && typeof profile.automation_config === "object"
    ? profile.automation_config as Record<string, unknown> : {};
  const structured = Array.isArray(automation.recentAssistantMessages)
    ? automation.recentAssistantMessages.map((value) => String(value || "").trim()).filter(Boolean)
    : [];
  const parsed = String(profile?.recent_context || "").split(/\r?\n/).map((line) => String(line || "").trim()
    .replace(/^(?:\d{4}年\d{1,2}月\d{1,2}日|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})\s+\d{1,2}:\d{2}(?::\d{2})?\s+/, "")
    .replace(/^\[(?:微信|共同生活|电话(?:·已发生)?)\]\s*/, ""))
    .filter((line) => line.startsWith(marker))
    .map((line) => line.slice(marker.length).trim()).filter(Boolean);
  const seen = new Set<string>();
  return [...parsed, ...structured].filter((value) => {
    const key = roleTextKey(value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(-30);
}

function roleTranscriptConversationBoundary(profile: Record<string, unknown>) {
  const raw = String(profile?.recent_context || "");
  const userName = String(profile?.user_name || "你").trim();
  const roleName = String(profile?.role_name || "角色").trim();
  const turns: Array<{ speaker: string; channel: string; text: string }> = [];
  for (const source of raw.split(/\r?\n/)) {
    const line = String(source || "").trim()
      .replace(/^(?:\d{4}年\d{1,2}月\d{1,2}日|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})\s+\d{1,2}:\d{2}(?::\d{2})?\s+/, "");
    const channelMatch = line.match(/^\[(微信|共同生活|电话(?:·已发生)?)\]\s*/);
    if (!channelMatch) continue;
    const channel = String(channelMatch[1]).startsWith("电话") ? "电话" : channelMatch[1];
    const body = line.slice(channelMatch[0].length);
    if (userName && body.startsWith(`${userName}：`)) turns.push({ speaker: "user", channel, text: body.slice(userName.length + 1).trim() });
    else if (roleName && body.startsWith(`${roleName}：`)) turns.push({ speaker: "assistant", channel, text: body.slice(roleName.length + 1).trim() });
  }
  let lastUser = -1;
  for (let i = turns.length - 1; i >= 0; i -= 1) if (turns[i].speaker === "user") { lastUser = i; break; }
  if (lastUser < 0) return null;
  const user = turns[lastUser];
  const assistants = turns.slice(lastUser + 1).filter((turn) => turn.speaker === "assistant" && turn.channel === user.channel);
  const explicitAnswered = /\[对话边界\]\s*用户最近一条(?:微信|共同生活|电话)?消息已经得到角色回复/.test(raw);
  const explicitPending = /\[对话边界\]\s*用户最近一条(?:微信|共同生活|电话)?消息尚未得到角色回复/.test(raw);
  return {
    hasUser: true,
    answered: explicitAnswered || !explicitPending && assistants.length > 0,
    userText: user.text.slice(0, 320),
    assistantMessages: assistants.slice(-6).map((turn) => turn.text.slice(0, 320)),
  };
}

function roleVerifiedConversationBoundary(profile) {
  const raw = profile?.automation_config?.conversationBoundary;
  const userAt = Number(raw?.userAt || 0), recordedAt = typeof profile?.last_user_at === "number" ? profile.last_user_at : Date.parse(String(profile?.last_user_at || ""));
  if (!raw || raw.hasUser !== true || !Number.isFinite(userAt) || !Number.isFinite(recordedAt) || userAt <= 0 || Math.abs(userAt - recordedAt) > 1000 || userAt > Date.now() + 60000) return null;
  return { hasUser: true, answered: raw.answered === true, userText: String(raw.userText || "").trim().slice(0, 320), assistantMessages: Array.isArray(raw.assistantMessages) ? raw.assistantMessages.map(value => String(value || "").trim()).filter(Boolean).slice(-6) : [], userAt };
}

function roleOldThoughtRecencyText(value, profile) {
  const text = String(value || "");
  if (!/(?:你|她|他|对方|ta).{0,6}(?:刚才|刚刚|方才).{0,8}(?:让我|叫我|喊我).{0,4}(?:滚|走开|别烦)/i.test(text)) return text;
  const current = roleVerifiedConversationBoundary(profile);
  if (current && Date.now() - current.userAt < 600000 && /滚|走开|别烦/.test(current.userText)) return text;
  return text.replace(/(?:你|她|他|对方|ta).{0,6}(?:刚才|刚刚|方才).{0,8}(?:让我|叫我|喊我).{0,4}(?:滚|走开|别烦)/gi, clause => clause.replace(/刚才|刚刚|方才/g, "之前"));
}

function roleStructuredConversationBoundary(profile: Record<string, unknown>) {
  const current = typeof roleVerifiedConversationBoundary === "function" ? roleVerifiedConversationBoundary(profile) : null;
  if (current) return current;
  const transcript = roleTranscriptConversationBoundary(profile);
  if (transcript) return transcript;
  const automation = profile?.automation_config && typeof profile.automation_config === "object"
    ? profile.automation_config as Record<string, unknown> : {};
  const raw = automation.conversationBoundary;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const boundary = raw as Record<string, unknown>;
  if (boundary.hasUser !== true) return { hasUser: false, answered: false, userText: "", assistantMessages: [] as string[] };
  return {
    hasUser: true,
    answered: boundary.answered === true,
    userText: String(boundary.userText || "").trim().slice(0, 320),
    assistantMessages: Array.isArray(boundary.assistantMessages)
      ? boundary.assistantMessages.map((value) => String(value || "").trim()).filter(Boolean).slice(-6)
      : [] as string[],
  };
}

function roleCompletedTurnReanswer(value: string, profile: Record<string, unknown>) {
  const boundary = roleStructuredConversationBoundary(profile);
  if (!boundary?.hasUser || !boundary.answered) return false;
  const userText = String(boundary.userText || "").trim();
  if (roleTextKey(userText).length < 3) return false;
  const parts = roleMessageParts(roleVisibleMessageText(value), 10);
  return parts.some((part) => roleTextKey(part).length >= 3 && roleMessageRepeated(part, userText));
}

function roleMealProgressInvalid(value: string, recentContext: string) {
  const context = String(recentContext || "");
  const finished = /最近关心事项进度[\s\S]{0,420}用户已经明确吃完或吃好了/.test(context);
  const started = !finished && /最近关心事项进度[\s\S]{0,420}用户已经明确准备去吃、正在吃或刚开始吃/.test(context);
  if (!finished && !started) return false;
  const text = roleVisibleMessageText(value).replace(/\s+/g, "");
  const baseline = /(?:吃|用)过?(?:饭|早饭|早餐|午饭|晚饭)(?:了)?(?:吗|么|没|没有)|(?:吃了没|吃过了吗|吃过了没|吃了吗|吃过没|有没有吃(?:饭|早饭|早餐|午饭|晚饭)?)|(?:面|面条|粥|东西)(?:吃|喝)(?:了)?(?:吗|没|没有)/.test(text);
  const asksFinished = /(?:吃好|吃完)(?:了)?(?:吗|没|没有)|(?:面|面条|粥)(?:吃|喝)(?:好|完)(?:了)?(?:吗|没|没有)/.test(text);
  return finished ? baseline || asksFinished : baseline;
}

function roleVisibleMessageText(value: string) {
  return roleMessageParts(value, 10).filter((part) => !/^[\[【](?:(?:图片|位置|来电|送礼|一起听|放映邀请|约会|角色扮演)[|｜]|你画我猜[\]】])/.test(part)).join(" ");
}

function roleMessageRepeated(current: string, previous: string) {
  if (roleTextRepeated(current, previous)) return true;
  const oldParts = roleMessageParts(previous, 10);
  return roleMessageParts(current, 10).some((part) => oldParts.some((old) => roleTextRepeated(part, old)));
}

function roleUserFactClaims(value: string) {
  return roleMessageParts(roleVisibleMessageText(value), 10).filter((part) => {
    if (/[吗呢？?]$/.test(part) || /是不是|有没有|能不能|要不要/.test(part)) return false;
    return /(?:刚|今早|今天|昨晚|刚才)?[^。！？]{0,8}(?:看见|看到|看了|翻到|翻了|摸到|摸了|注意到|发现|记得)[^。！？]{0,16}(?:你|你的)|(?:你|你的)[^。！？]{0,18}(?:自拍|照片|睡衣|衣领|领口|扣子|登机牌|位置|心率|睡眠记录|去了|拍了|发了|穿了|留在|落在|做了)/.test(part);
  });
}

function roleFactGrounded(claim: string, context: string) {
  const norm = (text: string) => String(text || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const a = norm(claim), b = norm(context);
  if (!a || !b) return false;
  if (a.length >= 8 && b.includes(a.slice(0, Math.min(16, a.length)))) return true;
  const grams = new Set<string>();
  for (let i = 0; i < a.length - 1; i += 1) {
    const gram = a.slice(i, i + 2);
    if (!/^(?:你的?|刚才|今天|今早|昨晚|看到|发现)$/.test(gram)) grams.add(gram);
  }
  let hits = 0;
  grams.forEach((gram) => { if (b.includes(gram)) hits += 1; });
  return grams.size >= 3 && hits / grams.size >= 0.42;
}

function roleUserFactUnsupported(value: string, context: string) {
  return roleUserFactClaims(value).some((claim) => !roleFactGrounded(claim, context));
}

// Notification projection only: the outbox must retain mood metadata for client sync.
// Strip before splitting, so punctuation inside a thought cannot become an alert.
function roleNotificationBody(value: string) {
  return String(value || "").replace(/[\[【]\s*(?:保持安静|不说话|沉默|不回)\s*[\]】]/g, "").replace(/[\[【]\s*应用处理\s*[|｜]\s*(?:提醒|锁定)\s*[\]】]/g,'').replace(/[\[【]\s*(?:内心|心情|心情值)\s*[|｜:：][^\]】]*[\]】]/g, "").trim();
}

function roleNotificationPreview(value: string) {
  const text = String(value || "").trim();
  const call = text.match(/^[\[【]来电[|｜](语音|视频)[\]】]$/);
  if (call) return `${call[1]}通话邀请`;
  let action = text.match(/^[\[【]送礼[|｜]([^|｜\]】]+)/);if(action)return `给你准备了「${action[1].trim()}」`;
  action = text.match(/^[\[【]一起听[|｜]([^\]】]+)/);if(action)return `邀请你一起听「${action[1].trim()}」`;
  action = text.match(/^[\[【]放映邀请[|｜]([^\]】]+)/);if(action)return `邀请你一起看「${action[1].trim()}」`;
  action = text.match(/^[\[【]约会[|｜]([^|｜\]】]+)/);if(action)return `邀请你去「${action[1].trim()}」见面`;
  action = text.match(/^[\[【]角色扮演[|｜]([^\]】]+)/);if(action)return `邀请你玩角色扮演「${action[1].trim()}」`;
  if(/^[\[【]你画我猜[\]】]$/.test(text))return "邀请你一起玩你画我猜";
  const visible = roleVisibleMessageText(value).replace(/\s+/g, " ").trim();
  return Array.from(visible || "发来了一条消息").slice(0, 160).join("");
}

function roleMessageStyleInvalid(value: string, maxParts = 4) {
  const text = String(value || "").trim(), parts = roleMessageParts(text, maxParts);
  const actions = parts.filter((part) => /^[\[【](?:(?:来电|送礼|一起听|放映邀请|约会|角色扮演)[|｜]|你画我猜[\]】])/.test(part));
  const hasCall = actions.some((part) => /^[\[【]来电[|｜]/.test(part));
  return !parts.length || /[—–―]/.test(text) || /-{2,}/.test(text) || parts.length > maxParts
    || actions.length > 1 || (hasCall && parts.length !== 1)
    || parts.some((part) => /^[\[【]/.test(part) && !/^[\[【](?:(?:图片|位置)[|｜][^\]】]+|来电[|｜](?:语音|视频)|送礼[|｜][^\]】]+|一起听[|｜][^\]】]+|放映邀请[|｜][^\]】]+|约会[|｜][^\]】]+|角色扮演[|｜][^\]】]+|你画我猜)[\]】]$/.test(part));
}

function roleReplyEnglishOnly(value: unknown): boolean{
  const pick=(node: unknown,depth: number): string=>{if(depth>6||node==null)return '';if(typeof node==='string')return node;if(Array.isArray(node))return node.map(x=>pick(x,depth+1)).join('\n');if(typeof node!=='object')return '';const item=node as Record<string,unknown>;return ['content','text','reply','message','answer','output','response','body','bubbles','messages','translation','trans'].filter(k=>item[k]!=null).map(k=>pick(item[k],depth+1)).join('\n');};
  let text=typeof value==='string'?value:pick(value,0);
  const json=String(text||'').trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'');
  if(/^(?:\x7b|\[)/.test(json)){try{text=pick(JSON.parse(json),0);}catch(_){}}
  text=String(text||'');
  text=text.replace(/[\[【]\s*(?:内心|心情|心情值|小事簿|记住|记忆|闹钟|日程|来电|挂断|联网|发推|发朋友圈|锁定|解锁|禁言|解禁|限时|加时|记仇|消气|控制|改备注|换头像|共同生活状态|同居状态|共同生活位置|同居位置)\s*(?:[|｜:：][^\]】]*)?[\]】]/g,'');
  text=text.replace(/[\[【]\s*([\u3400-\u9fff]{1,20})\s*[|｜:：]\s*([^\]】]*)[\]】]/g,(tag: string,name: string,body: string)=>/^(?:语音|翻译|中文翻译)$/.test(name)?body:'').replace(/(?:^|\n)\s*(?:翻译|中文翻译|中文|原文|英文)\s*[:：]\s*/g,'\n');
  const outside=text.replace(/<(?:think|analysis|reasoning)>[\s\S]*?<\/(?:think|analysis|reasoning)>/gi,'');
  text=outside.trim()?outside:text.replace(/<\/?(?:think|analysis|reasoning)>/gi,'');
  return /[A-Za-z]/.test(text)&&!/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af\u0370-\u052f\u0590-\u08ff\u0900-\u0fff]/.test(text);
}
function roleThoughtFormatPrompt(){return '\n\n# 心情标签格式检查\n如果本轮使用内心或心情标签，必须采用当前场景指定的名称，使用半角方括号与半角竖线，完整写成 [内心|简短想法] 或 [心情|简短想法]，单独一行。不要省略闭合括号，不要写成解释、引用、代码块或把标签混进聊天正文；想法内不要再嵌套括号或换行。标签是界面元数据，不是发给对方的话，不要在可见正文复述它，也不要把格式示例当作对白。需要回复时，标签之后另起一行写真实聊天正文；原有不使用标签或要求JSON的场景保持原协议。';}

function privateBackgroundModelRefusal(value: unknown){const text=String(value||'').replace(/[\u2018\u2019]/g,"'").trim();if(!text)return false;const speaker=/(?:^|\n)\s*(?:(?:sorry|抱歉|对不起)[,，:： ]*)?(?:I (?:cannot|can't|am|was)|I'm|As an? (?:AI|artificial intelligence|language model)|My safety (?:guidelines|polic)|作为(?:一个|一名)?\s*(?:AI|人工智能|语言模型|大语言模型)|我是(?:一个|一名)?\s*(?:AI|人工智能|语言模型|大语言模型))/i.test(text);const identity=/\b(?:AI assistant|artificial intelligence|language model|programmed to be|safety guidelines|safety polic(?:y|ies))\b|(?:AI|人工智能|语言模型|大语言模型)(?:助手)?/i.test(text);const refusal=/\b(?:cannot|can't|unable to|prohibit|not allowed|cannot adopt|cannot fulfill)\b|(?:无法|不能|不允许|禁止|安全准则|安全政策)/i.test(text);return speaker&&identity&&refusal;}

// REASONING_ALL_FEATURES_V1: drop only a <think>/<thinking>/<analysis>/<reasoning> block (closed, unclosed or
// starting before the reply); the rest of the reply is kept word for word. Raw output mode still applies to the reply.
function stripReasoningBlocks(value: string) {
  let text = String(value || "").trim();
  const T = "(?:think(?:ing)?|analysis|reasoning)";
  text = text.replace(new RegExp(`<(${T})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, "gi"), "");
  const close = new RegExp(`<\\/${T}\\s*>`, "gi");
  let last = -1, m: RegExpExecArray | null;
  while ((m = close.exec(text))) last = m.index + m[0].length;
  const open = text.search(new RegExp(`<${T}\\b[^>]*>`, "i"));
  if (last >= 0 && (open < 0 || open > last)) text = text.slice(last);
  const open2 = text.search(new RegExp(`<${T}\\b[^>]*>`, "i"));
  if (open2 >= 0) text = text.slice(0, open2);
  return text.replace(close, "").trim();
}

function roleModelOutputLeak(value: string) {
  const text = String(value || "").trim();
  if (!text) return false;
  if (/<\/?(?:think|analysis)\b|[<＜]\s*(?:指令解析|思考过程|推理过程|分析过程)\s*[>＞]|\b(?:I need to carefully analyze|The user's last message|But the instruction says|The key instruction|looking at the chat log|I must stay quiet|system prompt|developer message|chain[ -]of[ -]thought|assistant analysis)\b|(?:本次对话边界|\[对话边界\]|正式随机主动联系必须保持安静|用户(?:最后|最近)一条(?:微信|共同生活|电话)?消息(?:仍在等待正常回复|尚未得到角色回复)|只供内部思考，?绝不能照抄|不要解释(?:本次|上述)?规则)/i.test(text)) return true;
  let score = 0;
  if (/(?:^|\n)\s*(?:用户输入|当前输入|用户当前输入)\s*[:：]/m.test(text)) score += 1;
  if (/(?:^|\n)\s*(?:结合上下文|上下文分析|对话分析)\s*[:：]?/m.test(text)) score += 1;
  if (/(?:^|\n)\s*(?:分析|推理|思考|指令解析|任务分析|回复策略)\s*[:：]/m.test(text)) score += 1;
  if (/(?:系统提示|开发者消息|提示词|指令要求|模型应当|作为(?:AI|助手|角色模型))/i.test(text)) score += 1;
  return score >= 2;
}

function roleOnlineNarrationInvalid(value: string, roleName = "") {
  const text = roleVisibleMessageText(value).replace(/\s+/g, " ").trim();
  if (!text) return false;
  const escapedName = String(roleName || "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const actor = escapedName ? `(?:他|她|${escapedName})` : "(?:他|她)";
  return /^(?:动作|旁白|神态|心理|镜头|画面|场景)(?:描写)?\s*[:：]?\s*[^。！？!?]{0,80}(?:顿了顿|眼神|视线|眸色|眉头|嘴角|呼吸|指尖|手指|喉结|肩膀|抬手|伸手|转身|看向|望向|低头|抬眼|沉默)/.test(text)
    || /^[（(【][\s\S]*[）)】]$/.test(text)
    || new RegExp(`^${actor}[^。！？?]{0,36}(?:走|坐|站|看|抬|低|伸|按|靠|笑|说|问|盯|转身|拿|放|回到|走进|走出|躺|抱|吻|摸|呼吸)`).test(text) && !/[你您][^。！？?]{0,30}[吗呢呀啊？?]/.test(text);
}

function roleManualUnlockPerspectiveInvalid(
  value: string,
  eventInstruction: string,
) {
  if (!String(eventInstruction || "").includes("亲自成功解锁App")) return false;
  const text = roleVisibleMessageText(value).replace(/\s+/g, " ").trim();
  if (!text) return false;
  // The event source calls the owner "用户". In the private chat that owner
  // is the role's current conversation partner, never an observed third
  // person. Reject narration such as "她把抖音解锁了" before delivery.
  return /(?:^|[，。！？；;\s])(?:她|他|用户)(?:刚|又|已经|亲自|自己|把|解锁|以为|没有|没|在|说|做|要|会|想)/.test(text);
}

function roleManualUnlockFallback(eventContext: string, recent: string[]) {
  const match = String(eventContext || "").match(/手动解锁了([^，；\n]{1,80})/);
  const app = String(match?.[1] || "这个App").trim();
  const rows = [
    `我看到你刚刚解锁「${app}」了。`,
    `你刚才把「${app}」解锁了，我知道了。`,
    `刚刚「${app}」是你自己解锁的，我看到了。`,
    `你把「${app}」解开了，这次我收到了。`,
  ];
  const prior = new Set(recent.map(roleTextKey).filter(Boolean));
  return rows.find((row) => !prior.has(roleTextKey(row))) || rows[0];
}

function roleManualUnlockFailureResult(eventContext: string, recent: string[]) {
  if (String(eventContext || "").includes("本次批量解锁")) {
    return { kind: "unavailable" as const, body: "", reason: "batch-unlock-model-unavailable" };
  }
  return { kind: "message" as const, body: roleManualUnlockFallback(eventContext, recent) };
}

function profileModelBase(value: unknown) {
  try {
    const url = new URL(String(value || "").trim());
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || !host || host === "localhost" || host === "::1" ||
      /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) || /^172\.(?:1[6-9]|2\d|3[01])\./.test(host)) return "";
    url.hash = "";
    url.search = "";
    url.pathname = url.pathname.replace(/\/+$/, "").replace(/\/chat\/completions$/i, "");
    return url.toString().replace(/\/$/, "").slice(0, 500);
  } catch (_) {
    return "";
  }
}

function parseRoleAppDecision(value: unknown) {
  const text = String(value || "").trim();
  const head = text.match(/^\s*[\[【]\s*应用处理\s*[|｜]\s*(锁定|提醒)\s*[\]】]\s*/);
  if (!head) return null;
  const action = head[1] === "锁定" ? "lock" : "remind";
  const rest = text.slice(head[0].length).trim();
  if (action === "remind") return rest ? { action, body: rest, failureBody: "" } : null;
  const success = rest.match(/[\[【]\s*锁定成功\s*[\]】]([\s\S]*?)(?=[\[【]\s*锁定失败\s*[\]】])/);
  const failure = rest.match(/[\[【]\s*锁定失败\s*[\]】]([\s\S]*)$/);
  const body = String(success?.[1] || "").trim();
  const failureBody = String(failure?.[1] || "").trim();
  return body && failureBody ? { action, body, failureBody } : null;
}

async function roleMessage(
  profile: Record<string, unknown>,
  recentBodies: string[],
  eventInstruction = "",
  eventContext = "",
  allowSilent = true,
  ordinaryProactive = false,
  appDecision = false,
) {
  const manualUnlockEvent = String(eventInstruction || "").includes("亲自成功解锁App");
  const batchManualUnlockEvent = manualUnlockEvent && !publicNorthCloud() && eventContext.includes("本次批量解锁");
  const replyHandoffEvent = /同一轮回复的服务器接管|直接回应payload里的最新用户消息/.test(String(eventInstruction || ""));
  /* A background handoff must always finish inside the two-minute claim lease.
     Without a hard deadline a slow OpenAI-compatible endpoint can leave the
     task claimed until cron reclaims it, repeatedly occupying the same model
     route that the foreground WeChat reply uses. */
  const decisionDeadline = Date.now() + 58_000;
  const providers: Array<{ name: string; key: string; base: string; model: string }> = [];
  const providerFailures: string[] = [];
  const automation = (profile.automation_config && typeof profile.automation_config === "object"
    ? profile.automation_config : {}) as Record<string, unknown>;
  const syncedRoutes = Array.isArray(automation.modelRoutes)
    ? automation.modelRoutes.slice(0, 2)
    : [automation.modelRoute];
  syncedRoutes.forEach((value, index) => {
    const route = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
    const base = profileModelBase(route.base);
    const key = String(route.key || "").trim().slice(0, 2000);
    const model = String(route.model || "").trim().slice(0, 200);
    if (base && key && model && !providers.some((row) => row.base === base && row.key === key && row.model === model)) providers.push({
      name: index === 0 ? "profile-current" : "profile-secondary",
      key,
      base,
      model,
    });
  });
  const key = Deno.env.get("OPENAI_API_KEY") || "";
  if (key) providers.push({
    name: "configured",
    key,
    base: (Deno.env.get("OPENAI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, ""),
    model: Deno.env.get("ROLE_PUSH_MODEL") || Deno.env.get("CHAT_MODEL") || "gpt-4o-mini",
  });
  const dashscopeKey = Deno.env.get("DASHSCOPE_API_KEY") || "";
  if (dashscopeKey) providers.push({
    name: "dashscope",
    key: dashscopeKey,
    base: (Deno.env.get("DASHSCOPE_BASE_URL") || "https://dashscope.aliyuncs.com/compatible-mode/v1").replace(/\/$/, ""),
    model: Deno.env.get("ROLE_PUSH_DASHSCOPE_MODEL") || "qwen-plus",
  });
  const minimaxKey = Deno.env.get("MINIMAX_API_KEY") || "";
  if (minimaxKey) providers.push({
    name: "minimax",
    key: minimaxKey,
    base: (Deno.env.get("ROLE_PUSH_MINIMAX_BASE_URL") || "https://api.minimaxi.com/v1").replace(/\/$/, ""),
    model: Deno.env.get("ROLE_PUSH_MINIMAX_MODEL") || "MiniMax-M2.7",
  });
  if (!providers.length) return manualUnlockEvent
    ? roleManualUnlockFailureResult(eventContext, recentBodies)
    : { kind: "unavailable", body: "", reason: "no-provider" };
  const clock = localClock(String(profile.timezone || "Asia/Shanghai"));
  const timeAware = profile.time_aware !== false;
  const recent = recentBodies.map((body, index) => `${index + 1}. ${body}`).join("\n");
  const recentContextRaw = String(profile.recent_context || "").slice(-8000).trim();
  const recentContext = timeAware ? recentContextRaw : recentContextRaw.replace(/^\d{4}[/-]\d{1,2}[/-]\d{1,2}[ T]\d{1,2}:\d{2}(?::\d{2})?\s*/gm, "");
  const memoryContext = String(profile.memory_context || "").slice(-16000).trim();
  const lastUserAt = snapshotTime(profile.last_user_at);
  const silenceMinutes = timeAware && lastUserAt ? Math.max(0, Math.floor((Date.now() - lastUserAt) / 60_000)) : 0;
  const userSleeping = /预计仍在休息|睡眠计时显示正在睡觉|现在必须保持安静，不能发消息/.test(recentContext);
  const repeatCandidates = [...recentBodies, ...roleRecentAssistantMessages(profile)];
  const unfilteredOutput = automation.modelOutputUnfiltered === true;
  const turnBoundary = roleRecentTurnBoundary(profile);
  /* A scheduled check-in must not spend a model call merely to ask the model
     to stay quiet. A genuine foreground/background reply handoff is a
     different task and still reaches the model through ordinaryProactive=false. */
  if (ordinaryProactive && turnBoundary.pending) return { kind: "silent", body: "" };
  const proactiveCallChance = Math.max(0, Math.min(100, Number(automation.proactiveCallChance) || 0));
  if (ordinaryProactive && !userSleeping && proactiveCallChance > 0 && Math.random() * 100 < proactiveCallChance) {
    return { kind: "message", body: Math.random() < 0.25 ? "[来电|视频]" : "[来电|语音]" };
  }
  const effectiveAllowSilent = allowSilent;
  const messageMin = batchManualUnlockEvent ? 1 : Math.max(1, Math.min(10, Number(profile.message_min) || 1));
  const messageMax = batchManualUnlockEvent ? 1 : Math.max(messageMin, Math.min(10, Number(profile.message_max) || 4));
  const prompt = [
    `角色名：${String(profile.role_name || "角色").slice(0, 40)}`,
    `与用户关系：${String(profile.relation || "").slice(0, 80)}`,
    `角色设定摘要：${String(profile.persona || "").slice(0, 1200)}`,
    `用户称呼：${String(profile.user_name || "你").slice(0, 40)}`,
    `当地时间：${clock.day} ${String(clock.hour).padStart(2, "0")}:${String(clock.minute).padStart(2, "0")}`,
    memoryContext ? `同步的长期记忆、对话总结与世界设定：\n${memoryContext}` : "没有可用的长期记忆。",
    recentContext ? `你与用户最近的真实聊天（按时间顺序）：\n${recentContext}` : "最近没有可用的聊天上下文。",
    recent ? `你最近通过这条后台主动联系通道发过：\n${recent}` : "这条后台主动联系通道暂时没有近期消息。",
    timeAware && lastUserAt ? `距离同一角色最近一次真实互动约 ${silenceMinutes} 分钟。` : "不提供用户沉默时长。",
    `本次对话边界：${turnBoundary.text}`,
    ordinaryProactive ? '本轮是独立主动联系，已结束的旧图片、旧争执和旧请求只当历史，不能重播成刚发生；只有真实未完成的交代可以自然关心下一步。不要只把已经问过的问题换个说法再问。仅沉默时长增加、手机仍满电或位置未变不算新的进展，也不证明用户在躲避你。可以分享新的想法、具体日常或自然换话题；没有新内容时按本轮静默规则决定。' : '',
  ];
  const preciseFacts = rolePreciseTimeFacts(profile);
  if (preciseFacts) prompt.push(preciseFacts);
  const currentFocus = roleStructuredConversationBoundary(profile);
  if (currentFocus?.hasUser) prompt.push(`最近一轮真实用户输入：${currentFocus.userText}。这一轮${currentFocus.answered ? "已经回答完，只是背景，不能再次回答" : "仍在等待正常回复"}。已给出的回答：${currentFocus.assistantMessages.join("；")}。不要把历史图片当新上传，也不要把旧话说成刚才的新话；是否另开新话题由你本人决定。`);
  if (!timeAware) {
    prompt[4] = "时间感知已关闭：不知道当前日期、时间、星期、时段或间隔，不得推测。";
  }
  if (eventContext) {
    const safeEventContext = timeAware ? eventContext : eventContext
      .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/g, "（时间隐藏）")
      .replace(/\d{4}[/-]\d{1,2}[/-]\d{1,2}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?/g, "（时间隐藏）")
      .replace(/(?:快照|数据|更新|记录|位置)时间[^，；\n]*/g, "时间已隐藏")
      .replace(/(?:新增使用|使用时长)\s*\d+\s*分钟/g, "正在使用");
    prompt.push(`本次事件的真实数据：\n${safeEventContext.slice(0, 12000)}`);
  }
  prompt.push(roleThoughtFormatPrompt());
  const promptText = prompt.filter(Boolean).join("\n");
  const baseMessages = [
    { role: "system", content: turnBoundary.pending ? "最近真实聊天仍停在一条尚未完成正常回复的用户消息。本次是正式随机主动联系，必须只输出 [保持安静]，不能抢答、补答或另开话题。" : "这是与上一轮分开的独立主动联系事件。最近真实聊天只用于理解已经发生的事实、关系、情绪和用户明确交代的去向，不是等待你继续作答的当前回合。可以自然关心交代过的事情后来怎么样，或开启符合本人生活的新话题，但禁止再次回答用户最后一句，禁止复述或改写角色已经给过的回答。" },
    { role: "system", content: "本次输出只会进入线上微信。共同生活片段只作已经发生的事实背景；绝不能续写第三人称旁白、动作描写或现场场景，只能以角色本人第一人称直接对当前聊天对象说话。" },
    { role: "system", content: `这是恋人或亲密关系里的私人微信聊天，要像真实恋人的日常聊天，不是文案创作，也不是系统命令。必须按以下优先顺序理解：1.角色基础人设、身份与说话习惯；2.世界书中的真实设定和明确规则；3.当前真实事件、长期记忆、对话总结和最近真实聊天；4.角色本人自主判断与自然表达；5.可用功能及权限边界。功能只告诉你能做什么，不替你决定情绪或行动。\n先完整阅读同步内容，再以角色本人身份决定此刻是否真的想联系用户、带着什么情绪、想说什么或想做什么。只有本轮随机等待的30至60分钟安静期已经结束、当前没有正在聊天生成、通话或线下互动时，这次任务才会出现；不要把它描述成刚刚还在对话。若用户很久没出现且没有交代去向，可以按角色性格自然担心、询问、想念或焦虑；若用户已经说过去做什么，就承接那条真实交代，正常想念、报备或分享自己的日常。不要把这些选项当固定流程，也不要每次都问同一句。若最近上下文包含“最近关心事项进度”，那是从真实聊天提取的当前阶段：可以不提这件事；但一旦关心就必须沿用阶段，只能询问下一步，不能退回去重问已经得到答案的基础问题。\n你不是只能发文字，也不要总等用户先要求。符合本人性格、关系、记忆、当前事实和权限时，可以主动打电话 [来电|语音] / [来电|视频]、送礼 [送礼|礼物名|价格|附言]、邀请一起听 [一起听|歌名]、邀请看当前可用作品 [放映邀请|作品名]、邀请见面 [约会|地点|时间]、邀请玩 [你画我猜] 或 [角色扮演|主题]。也可以发普通文字、[图片|具体画面描述] 或 [位置|地点|地址]。这些都是可用能力，不是本轮任务；是否使用、使用哪一种、何时使用全由角色本人决定。除电话必须单独发送外，其他动作可以配一两句自然的话；每轮最多一个主要功能动作，所有消息和动作都计入 ${messageMin} 到 ${messageMax} 条范围。\n只输出角色此刻真正要发送的消息正文，每条单独一行；绝对不要抄写聊天记录中的日期、时间、角色名、用户称呼或“某某：”说话人前缀。图片必须把 [图片|具体画面描述] 完整单独放在一行。\n只允许根据上下文陈述用户做过、发过、穿过、去过或身体发生过的事。没有明确依据时，绝不能声称翻过用户自拍、看见用户衣着、知道用户位置、动作、身体、睡眠或心率；可以改成询问，但不能把猜测写成事实。角色可以分享符合本人设定的普通日常，但不能捏造涉及用户的共同事件。不得复述近期已经发过的话或只换几个字重复原意。口语要自然、有生活感，不像诗、小说、广告或AI范文，不要悬空比喻，不要每次直呼用户全名；严禁使用破折号或横杠字符（—、——、–、―、--），不提AI、系统、定时、通知或后台。如果本人此刻不想联系，只输出 [保持安静]。` },
    { role: "user", content: promptText },
  ];
  if (eventInstruction) baseMessages[0].content = eventInstruction;
  if (batchManualUnlockEvent) baseMessages.push({
    role: "system",
    content: "本轮是同一次批量解锁，只回应一次：用一句符合本人性格的自然短句回应整体解锁，不要逐个报 App 名字，不要重复历史单项解锁提醒，不要机械照抄事件说明。心情标签仍按规定单独输出。",
  });
  if (manualUnlockEvent) {
    baseMessages.splice(1, 0, {
      role: "system",
      content: "这是一次新的真实手动解锁事件，必须给当前聊天对象发出至少一条可见消息；不得保持安静，不得复述最近一次解锁回复，也不得把对方写成她、他或用户。",
    });
  }
  if (ordinaryProactive) {
    baseMessages.splice(1, 0, {
      role: "system",
      content: turnBoundary.pending
        ? "最新用户回合仍未得到正常回复，本次普通主动联系必须只输出 [保持安静]，不能抢答或另开话题。"
        : userSleeping
        ? "用户已经明确在睡觉且预计仍未醒来。本次必须只输出 [保持安静]，不能用通知打扰，也不能另开话题。"
        : silenceMinutes < 60
        ? "距离同一角色在微信、电话或共同生活里的最后一次真实互动尚未超过一小时。若上一条用户消息已经得到角色回复，本次只能推进到回复后的下一阶段，例如询问事情后来怎么样、分享真正新增的相关想法，或自然结束；绝不能重新确认、重新回答、下同一条命令，或换几个字复述那条用户消息。若没有自然且不重复的下一句话，只输出 [保持安静]。用户若明确说了换个话题，可以按其要求换。"
        : "距离最后一次真实互动已经超过一小时，可以按角色本人意愿自然换话题，但仍必须沿用最新事实、关系、情绪、共同生活状态和真实时间；绝不能把已经答完的最后一条用户消息当成待回复消息重新回答。若此刻没有自然且不重复的新内容，可以只输出 [保持安静]。",
    });
  }
  if (!allowSilent) {
    baseMessages.splice(2, 0, {
      role: "system",
      content: "这是用户明确发起且正在等待结果的任务，必须生成一条真实、自然的角色消息；本次不允许输出 [保持安静]、[不说话] 或空内容。普通随机主动联系是否保持安静的规则不适用于本次任务。",
    });
  }
  if (appDecision) {
    baseMessages.splice(1, 0, {
      role: "system",
      content: "这是一次真实软件使用事件，必须自主二选一，不能保持安静，也不能给第三种结果。若只提醒，第一行输出 [应用处理|提醒]，后面直接写要发给对方的自然提醒。若决定锁定，第一行输出 [应用处理|锁定]，随后依次输出 [锁定成功] 和确认手机真实锁定后要发的话、[锁定失败] 和手机未锁成功时要发的话。两段都必须是角色本人第一人称、直接对当前聊天对象说；成功段必须明确是自己锁的且不是今日限额，失败段必须如实说没有锁成功并改为提醒。不要提系统、任务、模型、标签或技术。",
    });
  }
  try {
    let sawGeneratedCandidate = false;
    // PROACTIVE_CALL_BUDGET_V1: an ordinary scheduled check-in spends at most two model calls
    // (first try + one rewrite or fallback). Reply handoffs and explicit tasks keep their full retry policy.
    let ordinaryModelCalls = 0;
    for (const provider of providers) {
      let attemptMessages = baseMessages;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const remaining = decisionDeadline - Date.now();
        if (remaining <= 1_000) {
          providerFailures.push("decision:timeout");
          return { kind: "unavailable", body: "", reason: providerFailures.join(",") };
        }
        if (ordinaryProactive && ordinaryModelCalls >= 2) {
          return { kind: "silent", body: "", reason: "proactive-call-budget" };
        }
        if (ordinaryProactive) ordinaryModelCalls += 1;
        const controller = new AbortController();
        const requestTimer = setTimeout(() => controller.abort(), Math.min(18_000, remaining));
        try {
          const response = await fetch(`${provider.base}/chat/completions`, {
            method: "POST",
            headers: { Authorization: `Bearer ${provider.key}`, "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              model: provider.model,
              temperature: 0.95,
              max_tokens: publicNorthCloud() ? Math.min(700, 120 + messageMax * 70) : 4096,
              messages: attemptMessages,
            }),
          });
          if (!response.ok) {
            const failureText = await response.text();
            let failureCode = "provider-error";
            try {
              const failure = JSON.parse(failureText);
              failureCode = String(failure?.error?.code || failure?.error?.type || failure?.base_resp?.status_code || failureCode);
            } catch (_) {}
            console.warn("role-message-provider-failed", provider.name, response.status, failureCode);
            providerFailures.push(`${provider.name}:http-${response.status}:${failureCode}`);
            if (manualUnlockEvent) return roleManualUnlockFailureResult(eventContext, repeatCandidates);
            break;
          }
          const data = await response.json();
          const rawText = String(data?.choices?.[0]?.message?.content || "");
          // Private opt-in only: a provider refusal is an error, not a persona message.
          // Stop before raw output, retries, action execution, outbox persistence or APNs.
          if (automation.privateBackgroundModelErrorGuard === true && (
            privateBackgroundModelRefusal(rawText) ||
            String(data?.choices?.[0]?.message?.refusal || "").trim() ||
            /^(?:content[_ -]?filter|refusal)$/i.test(String(data?.choices?.[0]?.finish_reason || ""))
          )) return { kind: "unavailable", body: "", reason: "private-model-refusal" };
          const languageDecision = appDecision ? parseRoleAppDecision(rawText) : null;
          if (roleReplyEnglishOnly(rawText) || languageDecision && (roleReplyEnglishOnly(languageDecision.body) || roleReplyEnglishOnly(languageDecision.failureBody))) return { kind: "unavailable", body: "", reason: "english-only-output" };
          const reasoningFree = stripReasoningBlocks(rawText);
          let text = unfilteredOutput ? reasoningFree : reasoningFree
            .trim().replace(/^[“\"']|[”\"']$/g, "");
          if (!unfilteredOutput) text = roleOldThoughtRecencyText(text, profile);
          if (!text) return manualUnlockEvent
            ? roleManualUnlockFailureResult(eventContext, repeatCandidates)
            : { kind: "unavailable", body: "", reason: reasoningFree !== rawText.trim() ? "reasoning-only" : "empty-model-output" };
          /* Never send model deliberation, copied prompt text, or a cohabitation
             scene narration as a private WeChat proactive message. Do not ask
             the model to rewrite it: scheduled contact stays silent, while an
             explicit task may retry later under its existing bounded policy. */
          if (unfilteredOutput) {
            // Text policy does not grant app-lock authority: only a valid structured
            // decision may select a lock branch. Malformed output remains plain text.
            if (appDecision) {
              const decision = parseRoleAppDecision(text);
              if (decision) return { kind: "message", body: decision.body,
                failureBody: decision.failureBody, appAction: decision.action };
              // ROLE_LOCK_RECEIPT_V1: malformed tool output is not a reminder or a lock receipt.
              return { kind: "unavailable", body: "", reason: "invalid-app-decision" };
            }
            if (effectiveAllowSilent && /^[\[【]\s*(?:保持安静|不说话)\s*[\]】]$/.test(text.trim())) return { kind: "silent", body: "" };
            return { kind: "message", body: text };
          }
          if (roleModelOutputLeak(text)) {
            if (attempt === 0) {
              attemptMessages = [
                ...baseMessages,
                { role: "assistant", content: text },
                { role: "user", content: "上一版泄露了内部分析、指令解析或推理过程。重新生成同一轮真实微信，只输出角色直接发送的正文和允许的功能标签；禁止分析步骤、用户输入复述、规则解释、第三人称旁白和思维链。不要新增事实。" },
              ];
              continue;
            }
            return manualUnlockEvent
              ? roleManualUnlockFailureResult(eventContext, repeatCandidates)
              : ordinaryProactive
              ? { kind: "silent", body: "" }
              : { kind: "unavailable", body: "", reason: "unsafe-model-output" };
          }
          sawGeneratedCandidate = true;
          if (appDecision) {
            const parsed = parseRoleAppDecision(text);
            if (!parsed) {
              attemptMessages = [
                ...baseMessages,
                { role: "assistant", content: text },
                { role: "user", content: "格式不完整。必须严格二选一：提醒用 [应用处理|提醒] 加正文；锁定用 [应用处理|锁定]、[锁定成功] 正文、[锁定失败] 正文。不要解释格式。" },
              ];
              continue;
            }
            const normalizedBody = roleNormalizeGeneratedText(parsed.body.slice(0, 900), String(profile.role_name || "角色"));
            const body = roleMessageParts(normalizedBody, messageMax).join("\n").trim();
            const normalizedFailure = parsed.action === "lock"
              ? roleNormalizeGeneratedText(parsed.failureBody.slice(0, 900), String(profile.role_name || "角色"))
              : "";
            const failureBody = normalizedFailure ? roleMessageParts(normalizedFailure, messageMax).join("\n").trim() : "";
            const candidates = [body, failureBody].filter(Boolean);
            const invalid = !body || parsed.action === "lock" && !failureBody || candidates.some((candidate) => {
              const bodyKey = roleTextKey(candidate);
              return !bodyKey || repeatCandidates.some((old) => roleMessageRepeated(candidate, old)) ||
                (!replyHandoffEvent && !turnBoundary.pending && roleCompletedTurnReanswer(candidate, profile)) ||
                roleUserFactUnsupported(candidate, `${recentContext}\n${memoryContext}`) ||
                roleMessageStyleInvalid(candidate, messageMax) ||
                roleOnlineNarrationInvalid(candidate, String(profile.role_name || "角色")) ||
                roleMealProgressInvalid(candidate, recentContext);
            });
            if (!invalid) return {
              kind: "message",
              body,
              failureBody,
              appAction: parsed.action,
            };
            attemptMessages = [
              ...baseMessages,
              { role: "assistant", content: text },
              { role: "user", content: "上一版重复近期话语、编造了没有依据的事实、像旁白，或消息格式不合格。保持同一个二选一决定，重写成不重复的真人微信口吻；锁定时成功和失败两段都必须完整。不要解释纠正过程。" },
            ];
            continue;
          }
          if (/^[\[【]\s*(?:保持安静|不说话)\s*[\]】]$/.test(text)) {
            if (manualUnlockEvent) return roleManualUnlockFailureResult(eventContext, repeatCandidates);
            if (effectiveAllowSilent) return { kind: "silent", body: "" };
            attemptMessages = [
              ...baseMessages,
              { role: "assistant", content: text },
              { role: "user", content: ordinaryProactive ? "用户没有在睡觉。按本轮30至60分钟或一小时以上的话题规则，生成一条自然消息，不能保持安静；不要解释规则。" : "这次是用户明确发起并等待结果的任务，不能保持安静。请根据本次真实事件和角色设定，直接生成一条自然的新消息。" },
            ];
            continue;
          }
          const normalizedText = roleNormalizeGeneratedText(text.slice(0, 1200), String(profile.role_name || "角色"));
          const body = roleMessageParts(normalizedText, messageMax).join("\n").trim();
          const bodyKey = roleTextKey(body);
          const repeated = !!bodyKey && repeatCandidates.some((old) => roleMessageRepeated(body, old));
          const ungrounded = roleUserFactUnsupported(body, `${recentContext}\n${memoryContext}`);
          const styleInvalid = roleMessageStyleInvalid(body, messageMax);
          const eventPerspectiveInvalid = roleManualUnlockPerspectiveInvalid(body, eventInstruction);
          const onlineNarrationInvalid = roleOnlineNarrationInvalid(body, String(profile.role_name || "角色"));
          const reanswersCompleted = !replyHandoffEvent && !turnBoundary.pending && roleCompletedTurnReanswer(body, profile);
          const mealProgressInvalid = roleMealProgressInvalid(body, recentContext);
          if (bodyKey && !repeated && !ungrounded && !styleInvalid && !eventPerspectiveInvalid && !onlineNarrationInvalid && !reanswersCompleted && !mealProgressInvalid) {
            return { kind: "message", body };
          }
          // A manual-unlock event must remain visible, but an invalid first
          // result is repaired locally so it never spends a second model call.
          // Other repeated proactive events may still stay silent.
          if (manualUnlockEvent) return roleManualUnlockFailureResult(eventContext, repeatCandidates);
          if (reanswersCompleted && attempt === 0) {
            const boundary = roleStructuredConversationBoundary(profile);
            const answered = boundary?.assistantMessages?.join(" / ") || "（已回复）";
            attemptMessages = [
              ...baseMessages,
              { role: "assistant", content: body },
              { role: "user", content: `上一版又把已经完成的用户回合当成待回复消息了。用户当时说的是「${String(boundary?.userText || "").slice(0, 160)}」，角色已经回答过「${answered.slice(0, 320)}」。不要再回应、复述或改写这句话；只能说真正发生在回答之后的下一步。若没有自然的新内容，只输出 [保持安静]。不要解释纠正过程。` },
            ];
            continue;
          }
          if (mealProgressInvalid && attempt === 0) {
            attemptMessages = [
              ...baseMessages,
              { role: "assistant", content: body },
              { role: "user", content: "上一版把用户已经说清楚的吃饭进度倒退了。若上下文写明已经吃完，禁止再问吃了吗、面吃了吗、吃完了吗；若写明已经开始吃，禁止再问吃饭了吗。可以不谈吃饭，或只问味道、吃了什么、现在感觉如何。重新生成一轮真正的新消息，不要解释纠正过程。" },
            ];
            continue;
          }
          if (repeated || eventPerspectiveInvalid || onlineNarrationInvalid || reanswersCompleted || mealProgressInvalid) {
            return effectiveAllowSilent
              ? { kind: "silent", body: "" }
              : { kind: "unavailable", body: "", reason: reanswersCompleted ? "completed-turn-reanswer" : "invalid-model-output" };
          }
          attemptMessages = [
            ...baseMessages,
            { role: "assistant", content: body },
            { role: "user", content: eventPerspectiveInvalid
              ? "上一版把当前聊天对象写成了她、他或用户，像旁白和内心独白。解锁App的人就是你正在对话的亲密对象；保持角色本人第一人称，直接用你或平时的昵称对ta说话。不要解释纠正过程，也不要默认审问或指控。"
              : ungrounded
              ? "上一版编造了聊天和记忆里没有发生过的用户自拍、衣着、位置、动作、身体状态或其他具体事件。删除所有没有真实依据的用户事实，只使用已经给出的上下文；可以按人设表达想念、担心、询问，或分享你自己的普通日常。不要解释纠正过程。"
              : styleInvalid
              ? `上一版格式不像真人微信聊天，或使用了破折号、横杠、错误标签。请保持角色本人身份，在 ${messageMin} 到 ${messageMax} 条之间自由决定，每条单独一行；不要为了凑数拆句，不要使用任何破折号或横杠。${effectiveAllowSilent ? "也可以只输出 [保持安静]。" : "不能保持安静。"}`
              : effectiveAllowSilent ? "这次内容与近期已经发过的话过于相似。仍由你本人决定：换一个真正不同的话题、事实和句式，或者只输出 [保持安静]；不要只改几个字重复原意。" : "这次内容与近期已经发过的话过于相似。请遵守本轮话题窗口，换一个不重复但仍然相关的角度和句式；不能保持安静，也不能跳到无关话题。" },
          ];
        } catch (error) {
          console.warn("role-message-provider-error", provider.name, String(error?.message || error).slice(0, 160));
          providerFailures.push(`${provider.name}:${controller.signal.aborted ? "timeout" : "network-error"}`);
          if (manualUnlockEvent) return roleManualUnlockFailureResult(eventContext, repeatCandidates);
          break;
        } finally {
          clearTimeout(requestTimer);
        }
      }
    }
    if (manualUnlockEvent) return roleManualUnlockFailureResult(eventContext, repeatCandidates);
    return sawGeneratedCandidate && effectiveAllowSilent
      ? { kind: "silent", body: "" }
      : { kind: "unavailable", body: "", reason: providerFailures.join(",") || "empty-provider-response" };
  } catch (_) {
    return { kind: "unavailable", body: "", reason: "decision-error" };
  }
}

function pushException(error: unknown) {
  const value = error instanceof Error ? `${error.name}: ${error.message}` : String(error || "unknown-error");
  return value.replace(/https?:\/\/\S+/g, "[endpoint]").slice(0, 240);
}

async function apnsFetch(url: string, init: RequestInit) {
  const failures: string[] = [];
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort("apns-timeout"), 12_000);
    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timeout);
      // APNS_ENV_FALLBACK_V1: only a definitive token/environment rejection is safe to retry elsewhere.
      if (response.status === 400) {
        const detail = await response.clone().json().catch(() => ({}));
        const other = url.startsWith("https://api.push.apple.com/")
          ? url.replace("https://api.push.apple.com/", "https://api.sandbox.push.apple.com/")
          : url.startsWith("https://api.sandbox.push.apple.com/")
          ? url.replace("https://api.sandbox.push.apple.com/", "https://api.push.apple.com/") : "";
        if (detail?.reason === "BadDeviceToken" && other) {
          try {
            const alternate = await fetch(other, { ...init, signal: AbortSignal.timeout(12_000) });
            if (alternate.ok) return { response: alternate, attempt: attempt + 1, failures, environmentFallback: true };
            failures.push(`alternate-environment-http-${alternate.status}`);
          } catch (error) { failures.push(pushException(error)); }
        }
      }
      return { response, attempt, failures };
    } catch (error) {
      clearTimeout(timeout);
      failures.push(pushException(error));
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }
  return { response: null, attempt: 2, failures };
}

// PRIVATE_NOTIFICATION_FULL_TEXT_V1: private notification projection preserves every chat line.
function privateRoleNotifications() {
  return String(Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "") === "https://qvuahlqimcfgeoetosnl.supabase.co";
}
function roleNotificationPayload(roleId: string, roleName: string, text: string, outboxId: string, roleAvatarURL: string, directReply: Record<string, string> | null, index: number, count: number, callKind = "") {
  return {
    aps: {
      alert: {title: callKind ? `${roleName || "角色"}${callKind}来电` : (roleName || "小手机"), body: text},
      sound: "default", badge: 1, "content-available": 1, "mutable-content": 1,
      ...(!callKind && directReply && directReply.mode !== "failure" ? {category: "SMALL_PHONE_DIRECT_REPLY_V1"} : {}),
      "thread-id": `role-${roleId}-${outboxId}-${index}`,
    },
    ...(directReply?.mode === "failure" ? {directShareFailure: {roleId, ...directReply}} : {rolePush: {
      outboxId, roleId, roleName, avatarURL: roleAvatarURL,
      ...(directReply ? {directShare: directReply} : {}),
      kind: callKind ? "call" : "message", callKind, messageIndex: index, messageCount: count,
    }}),
  };
}
function privateRoleNotificationFrames(roleId: string, roleName: string, body: string, outboxId: string, roleAvatarURL: string, directReply: Record<string, string> | null) {
  const rows: {text: string; callKind: string}[] = [], encoder = new TextEncoder();
  for (const raw of roleNotificationBody(body).split(/\r?\n+/)) {
    const line = raw.trim(); if (!line) continue;
    const call = line.match(/^[\[【]来电[|｜](语音|视频)[\]】]$/), callKind = call?.[1] || "";
    const action = /^[\[【](?:(?:图片|位置|来电|送礼|一起听|放映邀请|约会|角色扮演)[|｜]|你画我猜[\]】])/.test(line);
    const text = action ? roleNotificationPreview(line) : line.replace(/\s+/g, " ");
    const chars = Array.from(text);
    for (let at = 0; at < chars.length;) {
      let low = 1, high = Math.min(chars.length - at, 4096), fitting = 0;
      while (low <= high) {
        const length = Math.floor((low + high) / 2), candidate = chars.slice(at, at + length).join("");
        // Reserve count digits before the final number of frames is known.
        const payload = roleNotificationPayload(roleId, roleName, candidate, outboxId, roleAvatarURL, directReply, rows.length, 999999999, callKind);
        if (encoder.encode(JSON.stringify(payload)).byteLength <= 4096) { fitting = length; low = length + 1; }
        else high = length - 1;
      }
      if (!fitting) throw new Error("notification-metadata-too-large");
      rows.push({text: chars.slice(at, at + fitting).join(""), callKind}); at += fitting;
    }
  }
  return rows.map((row, index) => roleNotificationPayload(roleId, roleName, row.text, outboxId, roleAvatarURL, directReply, index, rows.length, row.callKind));
}

// PRIVATE_DIRECT_SHARE_REPLY_V1: the notification action is bound to the currently enabled private rule.
async function privateShortcutReplyBinding(client: ReturnType<typeof createClient>, target: string, roleId: string) {
  let stage = "rule-lookup";
  const trace = (value: string) => { if (String(Deno.env.get("SUPABASE_URL") || "").includes("qvuahlqimcfgeoetosnl.supabase.co")) console.info("private-reply-binding:" + value); };
  try {
    const {data: rule, error} = await client.from("phone_shortcut_rules").select("id,config_cipher")
      .eq("owner_id", target).eq("role_id", roleId).eq("enabled", true)
      .eq("preset", "[private-direct-share:v1]").order("created_at", {ascending: false}).limit(1).maybeSingle();
    if (error) { trace("rule-lookup-failed"); return null; }
    if (!rule?.config_cipher) { trace("not-enabled"); return null; }
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!secret) { trace("configuration-missing"); return null; }
    stage = "config-decrypt";
    const bytes = Uint8Array.from(atob(rule.config_cipher), x => x.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode("phone-shortcuts:v1:" + secret)), "AES-GCM", false, ["decrypt"]);
    const config = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: "AES-GCM", iv: bytes.slice(0, 12)}, key, bytes.slice(12))));
    if (config.directShare !== 1 || !/^[A-Za-z0-9:_-]{8,180}$/.test(String(config.scope || ""))) { trace("config-invalid"); return null; }
    trace("ready"); return {target, ruleId: String(rule.id), scope: String(config.scope)};
  } catch (_) { trace(stage + "-failed"); return null; }
}

async function sendAPNs(
  deviceToken: string,
  environment: string,
  roleId: string,
  roleName: string,
  body: string,
  outboxId: string,
  roleAvatarURL: string,
  directReply: Record<string, string> | null = null,
  paceBanners = true,
) {
  const parts = roleMessageParts(roleNotificationBody(body), 10);
  if (!parts.length) {
    // No alert, sound, badge or invented fallback. Still keep the original outbox.
    if (String(body || "").trim()) return { status: "suppressed-metadata", error: "", diagnostic: { stage: "notification-projection" } };
    return { status: "failed-empty", error: "empty-notification" };
  }
  const privateProject = privateRoleNotifications();
  let frames: ReturnType<typeof roleNotificationPayload>[];
  try {
    frames = privateProject ? privateRoleNotificationFrames(roleId, roleName, body, outboxId, roleAvatarURL, directReply)
      : parts.map((part, index) => roleNotificationPayload(roleId, roleName, roleNotificationPreview(part), outboxId, roleAvatarURL, directReply, index, parts.length, part.match(/^[\[【]来电[|｜](语音|视频)[\]】]$/)?.[1] || ""));
  } catch (_) { return {status: "failed-payload-size", error: "notification-metadata-too-large", diagnostic: {stage: "notification-projection"}}; }
  const keyId = Deno.env.get("APNS_KEY_ID") || "";
  const teamId = Deno.env.get("APNS_TEAM_ID") || "";
  const privateKey = Deno.env.get("APNS_PRIVATE_KEY") || "";
  const bundleId = Deno.env.get("APNS_BUNDLE_ID") || "";
  if (!deviceToken) return { status: "no-token", error: "" };
  if (!keyId || !teamId || !privateKey || !bundleId) return { status: "apns-not-configured", error: "" };
  let jwt = "";
  try {
    jwt = await apnsJWT(teamId, keyId, privateKey);
  } catch (error) {
    return { status: "failed-apns-jwt", error: pushException(error), diagnostic: { stage: "jwt" } };
  }
  const host = environment === "production" ? "https://api.push.apple.com" : "https://api.sandbox.push.apple.com";
  const acceptedIds: string[] = [];
  // PRIVATE_NOTIFICATION_BANNER_PACING_V1: preserve reading time between ordinary
  // private messages. Bound added waiting to one minute for unusually long replies;
  // no text is dropped and calls/failure alerts keep their immediate path.
  const readingGap = privateProject && paceBanners && frames.length > 1
    && frames.every(frame => frame.rolePush?.kind === "message")
    ? Math.min(6000, 60000 / (frames.length - 1)) : 0;
  let previousStartedAt = 0;
  for (let index = 0; index < frames.length; index += 1) {
    if (index > 0 && readingGap > 0) {
      const wait = Math.max(0, readingGap - (Date.now() - previousStartedAt));
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
    }
    previousStartedAt = Date.now();
    const requestId = crypto.randomUUID();
    const request = await apnsFetch(`${host}/3/device/${encodeURIComponent(deviceToken)}`, {
      method: "POST",
      headers: {
        authorization: `bearer ${jwt}`, "apns-topic": bundleId, "apns-push-type": "alert", "apns-priority": "10",
        "apns-id": requestId, "apns-expiration": String(Math.floor(Date.now() / 1000) + 3600), "content-type": "application/json",
      },
      body: JSON.stringify(frames[index]),
    });
    const response = request.response;
    if (!response) {
      return {
        status: "failed-apns-network",
        error: request.failures.at(-1) || "apns-network-error",
        diagnostic: { stage: "alert-network", attempts: request.attempt, failures: request.failures },
      };
    }
    if (!response.ok) {
      const apnsId = response.headers.get("apns-id") || "";
      const detail = (await response.text()).slice(0, 320);
      return {
        status: `failed-${response.status}`,
        error: detail,
        diagnostic: { stage: "alert", httpStatus: response.status, apnsId, attempts: request.attempt },
      };
    }
    const apnsId = response.headers.get("apns-id") || "";
    if (apnsId) acceptedIds.push(apnsId);
  }
  return {
    status: "sent",
    error: "",
    diagnostic: { stage: "alert", acceptedIds, ...(privateProject ? {notificationCount: frames.length, replyAvailable: frames.some(frame => frame.aps.category === "SMALL_PHONE_DIRECT_REPLY_V1")} : {}) },
  };
}

async function sendCompanionWake(deviceToken: string, environment: string, commandId: string) {
  const keyId = Deno.env.get("APNS_KEY_ID") || "";
  const teamId = Deno.env.get("APNS_TEAM_ID") || "";
  const privateKey = Deno.env.get("APNS_PRIVATE_KEY") || "";
  const bundleId = Deno.env.get("APNS_BUNDLE_ID") || "";
  if (!deviceToken) return { ok: false, status: "no-token", apnsId: "", error: "" };
  if (!keyId || !teamId || !privateKey || !bundleId) {
    return { ok: false, status: "apns-not-configured", apnsId: "", error: "" };
  }
  let jwt = "";
  try {
    jwt = await apnsJWT(teamId, keyId, privateKey);
  } catch (error) {
    return { ok: false, status: "failed-apns-jwt", apnsId: "", error: pushException(error) };
  }
  const host = environment === "production" ? "https://api.push.apple.com" : "https://api.sandbox.push.apple.com";
  const request = await apnsFetch(`${host}/3/device/${encodeURIComponent(deviceToken)}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${jwt}`,
      "apns-topic": bundleId,
      "apns-push-type": "background",
      "apns-priority": "5",
      "apns-id": crypto.randomUUID(),
      "apns-collapse-id": "phone-companion-commands",
      "apns-expiration": String(Math.floor(Date.now() / 1000) + 900),
      "content-type": "application/json",
    },
    body: JSON.stringify({ aps: { "content-available": 1 }, companion: { commandId } }),
  });
  const response = request.response;
  if (!response) {
    return {
      ok: false,
      status: "failed-apns-network",
      apnsId: "",
      error: request.failures.at(-1) || "apns-network-error",
    };
  }
  const apnsId = response.headers.get("apns-id") || "";
  const detail = response.ok ? "" : (await response.text()).slice(0, 240);
  return {
    ok: response.ok,
    status: response.ok ? "accepted" : `failed-${response.status}`,
    apnsId,
    error: detail,
  };
}

async function enqueueCompanionCommand(
  client: ReturnType<typeof createClient>, target: string, command: Record<string, unknown>,
) {
  const { data, error } = await client.from("phone_companion_commands").insert({ target, command }).select("id").single();
  if (error || !data?.id) return "";
  const link = (await client.from("phone_companion_links").select("apns_device_token,apns_environment").eq("target", target).maybeSingle()).data;
  const wake = await sendCompanionWake(
    String(link?.apns_device_token || ""),
    String(link?.apns_environment || "sandbox"),
    String(data.id),
  );
  await client.from("phone_companion_commands").update({
    result: {
      wake: {
        status: wake.status,
        apnsId: wake.apnsId,
        error: wake.error,
        requestedAt: new Date().toISOString(),
      },
    },
  }).eq("id", data.id);
  return String(data.id);
}

async function latestAutomationRefreshCommand(
  client: ReturnType<typeof createClient>, target: string,
) {
  const { data } = await client.from("phone_companion_commands")
    .select("id,status,created_at")
    .eq("target", target)
    .contains("command", { requestedFocus: "后台自动规则所需的已授权数据" })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data || null;
}

function snapshotTime(value: unknown) {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 1_000_000_000) return numeric < 10_000_000_000 ? numeric * 1000 : numeric;
  const n = Date.parse(String(value || ""));
  return Number.isFinite(n) ? n : 0;
}

function snapshotScreenTime(snapshot: Record<string, unknown>) {
  const screen = (snapshot.screenTime && typeof snapshot.screenTime === "object"
    ? snapshot.screenTime
    : {}) as Record<string, unknown>;
  return Math.max(
    snapshotTime(screen.generatedAt),
    snapshotTime(screen.capturedAt),
    snapshotTime(screen.requestedAt),
    snapshotTime(screen.updatedAt),
    snapshotTime(screen.usageRevision),
    snapshotTime(snapshot.capturedAt),
    snapshotTime(snapshot.generatedAt),
  );
}

function snapshotLatestTime(snapshot: Record<string, unknown>) {
  const health = (snapshot.health && typeof snapshot.health === "object" ? snapshot.health : {}) as Record<string, unknown>;
  const telemetry = (snapshot.deviceTelemetry && typeof snapshot.deviceTelemetry === "object" ? snapshot.deviceTelemetry : {}) as Record<string, unknown>;
  const location = (snapshot.location && typeof snapshot.location === "object" ? snapshot.location : {}) as Record<string, unknown>;
  return Math.max(
    snapshotScreenTime(snapshot),
    snapshotTime(snapshot.ts),
    snapshotTime(snapshot.readFinishedAt),
    snapshotTime(health.generatedAt),
    snapshotTime(health.capturedAt),
    snapshotTime(health.ts),
    snapshotTime(telemetry.generatedAt),
    snapshotTime(telemetry.capturedAt),
    snapshotTime(telemetry.updatedAt),
    snapshotTime(location.generatedAt),
    snapshotTime(location.capturedAt),
    snapshotTime(location.ts),
  );
}

function snapshotLocationPlace(config: Record<string, unknown>, location: Record<string, unknown>) {
  const fallback = String(location.place || location.address || "无可用新鲜位置").trim().slice(0, 120);
  const rawHome = config.homeLocation;
  if (!rawHome || typeof rawHome !== "object") return fallback;
  const home = rawHome as Record<string, unknown>;
  const lat = Number(location.lat), lng = Number(location.lng), homeLat = Number(home.lat), homeLng = Number(home.lng);
  if (![lat, lng, homeLat, homeLng].every(Number.isFinite)) return fallback;
  const rad = Math.PI / 180, lat1 = homeLat * rad, lat2 = lat * rad;
  const dLat = (lat - homeLat) * rad, dLng = (lng - homeLng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const distance = 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  const radius = Math.max(100, Math.min(1000, Number(home.radius) || 250));
  const accuracy = Math.max(0, Math.min(2000, Number(location.accuracy) || 0));
  return distance - accuracy <= radius ? "家" : fallback;
}

function snapshotAutomationFacts(snapshot: Record<string, unknown>, kind: string, config: Record<string, unknown>) {
  if(publicNorthCloud())return publicNorthFacts(snapshot,config,kind);
  const health = (snapshot.health && typeof snapshot.health === "object" ? snapshot.health : {}) as Record<string, unknown>;
  const telemetry = (snapshot.deviceTelemetry && typeof snapshot.deviceTelemetry === "object" ? snapshot.deviceTelemetry : {}) as Record<string, unknown>;
  const battery = snapshot.battery && typeof snapshot.battery === "object"
    ? snapshot.battery as Record<string, unknown>
    : { level: telemetry.batteryLevel, state: telemetry.batteryState, ts: telemetry.updatedAt };
  const footprints = Array.isArray(snapshot.footprints) ? snapshot.footprints as Array<Record<string, unknown>> : [];
  const rawLocation = snapshot.location && typeof snapshot.location === "object"
    ? snapshot.location as Record<string, unknown>
    : (footprints.at(-1) || {});
  const locationAt = snapshotTime(rawLocation.ts || rawLocation.generatedAt);
  const location = locationAt && Date.now() - locationAt <= 30 * 60_000 ? rawLocation : {};
  const screen = (snapshot.screenTime && typeof snapshot.screenTime === "object" ? snapshot.screenTime : snapshot) as Record<string, unknown>;
  const apps = Array.isArray(screen.apps) ? screen.apps as Array<Record<string, unknown>> : [];
  if (kind === "morningSleep") {
    if (!(Number(health.sleepSeconds) > 0)) return "";
    return `HealthKit最近睡眠时长${Math.round(Number(health.sleepSeconds) / 60)}分钟，今日步数${Math.max(0, Math.round(Number(health.steps) || 0))}步，数据时间${String(health.generatedAt || health.ts || "")}`;
  }
  if (kind === "eveningScreen") {
    if (!apps.length) return "";
    const rows = apps.slice().sort((a, b) => Number(b.usedSeconds || b.usedSec || 0) - Number(a.usedSeconds || a.usedSec || 0))
      .map((app) => `${String(app.name || "App")} ${Math.round(Number(app.usedSeconds || app.usedSec || 0) / 60)}分钟`).join("；");
    return `iPhone今日总屏幕使用${Math.round(Number(screen.totalSeconds || 0) / 60)}分钟，全部已授权App：${rows}，快照时间${String(screen.generatedAt || screen.capturedAt || snapshot.capturedAt || snapshot.generatedAt || "")}`;
  }
  if (kind === "absenceBattery" || kind === "criticalBattery") {
    if (!Number.isFinite(Number(battery.level))) return "";
    const level = Number(battery.level) <= 1 ? Math.round(Number(battery.level) * 100) : Math.round(Number(battery.level));
    return `iPhone电量${level}%，充电状态${String(battery.state || "未知")}，更新${String(battery.generatedAt || battery.ts || "")}；最近授权位置${snapshotLocationPlace(config, location)}，位置时间${String(location.ts || "")}`;
  }
  if (kind === "emotionCare") {
    if (!(Number(health.heartRateBpm) > 0)) return "";
    return `HealthKit最新心率${Math.round(Number(health.heartRateBpm))}次/分，记录时间${String(health.heartRateAt || health.generatedAt || health.ts || "")}`;
  }
  if (kind === "manualUnlock") {
    const events = Array.isArray(snapshot.automationEvents) ? snapshot.automationEvents as Array<Record<string, unknown>> : [];
    const event = [...events].reverse().find((row) => row.kind === "manualUnlock" && row.explicit === true);
    if (!publicNorthCloud() && event?.source === "native-management-batch") {
      return `本次批量解锁：用户亲自手动解锁了本次批量解除的全部 App，成功记录${String(event.ts || "")}。这是同一次操作，只回应一次，用一句符合人设的自然短句回应整体解锁；不要逐个报 App 名字，不要展开旧解锁记录。不代表每日限额或其他锁定也已解除。`;
    }
    return event ? `用户亲自手动解锁了${String(event.appName || "某个App")}，成功记录${String(event.ts || "")}` : "";
  }
  return "";
}

function roleRecentTurnBoundary(profile: Record<string, unknown>) {
  const current = typeof roleVerifiedConversationBoundary === "function" ? roleVerifiedConversationBoundary(profile) : null;
  if (current) return current.answered ? {pending:false,text:"用户最近一条消息已经得到回复，上一轮已经结束；这次只能独立主动联系，不能重播旧图片或旧话题。"} : {pending:true,text:"最新用户消息尚未得到正常回复，本次正式主动联系保持安静。"};
  const raw = String(profile?.recent_context || "");
  if (/\[对话边界\]\s*用户最近一条(?:微信|共同生活|电话)?消息已经得到角色回复/.test(raw)) {
    return { pending: false, text: "用户最后一条消息已经由角色回复，上一轮已经结束；不得再次回答、复述或改写那一轮。" };
  }
  const userName = String(profile?.user_name || "你").trim();
  const roleName = String(profile?.role_name || "角色").trim();
  const turns: Array<{ speaker: string; channel: string }> = [];
  for (const source of raw.split(/\r?\n/)) {
    const line = String(source || "").trim()
      .replace(/^(?:\d{4}年\d{1,2}月\d{1,2}日|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})\s+\d{1,2}:\d{2}(?::\d{2})?\s+/, "");
    const channelMatch = line.match(/^\[(微信|共同生活|电话(?:·已发生)?)\]\s*/);
    const channel = channelMatch ? String(channelMatch[1]).startsWith("电话") ? "电话" : channelMatch[1] : "";
    const body = channelMatch ? line.slice(channelMatch[0].length) : line;
    if (userName && body.startsWith(`${userName}：`)) turns.push({ speaker: "user", channel });
    else if (roleName && body.startsWith(`${roleName}：`)) turns.push({ speaker: "assistant", channel });
  }
  let lastUser = -1;
  for (let i = turns.length - 1; i >= 0; i -= 1) if (turns[i].speaker === "user") { lastUser = i; break; }
  if (lastUser >= 0 && turns.slice(lastUser + 1).some((turn) => turn.speaker === "assistant" && (!turns[lastUser].channel || turn.channel === turns[lastUser].channel))) {
    return { pending: false, text: "用户最后一条消息已经由角色回复，上一轮已经结束；不得再次回答、复述或改写那一轮。" };
  }
  if (/\[对话边界\]\s*用户最近一条(?:微信|共同生活|电话)?消息尚未得到角色回复/.test(raw)) {
    return { pending: true, text: "用户最后一条消息仍在等待正常回复；本次正式随机主动联系必须保持安静。" };
  }
  return lastUser >= 0 && turns[lastUser].speaker === "user"
    ? { pending: true, text: "最近聊天停在用户消息，尚未看到角色回复；本次正式随机主动联系必须保持安静。" }
    : { pending: false, text: "最近聊天没有待回答的用户回合；这是与上一轮分开的独立主动联系事件。" };
}

function replyHandoffAlreadyCompleted(profile: Record<string, unknown> | null | undefined, baseline: number) {
  if (!profile) return false;
  const latestActivity = snapshotTime(profile.last_user_at);
  if (baseline && latestActivity > baseline + 1000) return true;
  return /\[对话边界\]\s*用户最近一条(?:微信|共同生活|电话)?消息已经得到角色回复/.test(String(profile.recent_context || ""));
}

function profileTemporarilySuspended(profile: Record<string, unknown> | null | undefined) {
  const config = profile?.automation_config;
  if (!config || typeof config !== "object") return false;
  const value = config as Record<string, unknown>;
  if (value.suspended !== true) return false;
  // A live call/date/cinema state is only a renewable lease. Older clients
  // persisted a bare `suspended: true`; treating that as permanent could
  // silence background contact forever after the app closed in that state.
  const until = snapshotTime(value.suspendedUntil);
  return until > Date.now();
}

function snapshotAmbientFacts(profile: Record<string, unknown>, snapshot: Record<string, unknown>) {
  if(publicNorthCloud())return publicNorthFacts(snapshot,(profile.automation_config||{}) as Record<string,unknown>);
  const config = (profile.automation_config && typeof profile.automation_config === "object"
    ? profile.automation_config : {}) as Record<string, unknown>;
  const permissions = (config.permissions && typeof config.permissions === "object"
    ? config.permissions : {}) as Record<string, unknown>;
  const telemetry = (snapshot.deviceTelemetry && typeof snapshot.deviceTelemetry === "object"
    ? snapshot.deviceTelemetry : {}) as Record<string, unknown>;
  const health = (snapshot.health && typeof snapshot.health === "object"
    ? snapshot.health : {}) as Record<string, unknown>;
  const screen = (snapshot.screenTime && typeof snapshot.screenTime === "object"
    ? snapshot.screenTime : {}) as Record<string, unknown>;
  const location = (snapshot.location && typeof snapshot.location === "object"
    ? snapshot.location : {}) as Record<string, unknown>;
  const fresh = (value: unknown, maxAge: number) => {
    const at = snapshotTime(value);
    return at > 0 && Date.now() - at >= 0 && Date.now() - at <= maxAge;
  };
  const clock = localClock(String(profile.timezone || "Asia/Shanghai"));
  const facts: string[] = [];
  if (permissions.battery === true && fresh(telemetry.generatedAt, 20 * 60_000)) {
    const raw = Number(telemetry.batteryLevel);
    const level = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
    const state = String(telemetry.batteryState || "");
    if (Number.isFinite(level) && level <= 20 && !/充电中|已充满|charging|full/i.test(state)) {
      facts.push(`当前电量${level}%${telemetry.lowPowerMode === true ? "，已开低电量模式" : ""}`);
    }
  }
  if (permissions.health === true && fresh(health.generatedAt, 30 * 60_000)) {
    if (clock.hour >= 5 && clock.hour < 13 && Number(health.sleepSeconds) > 0) {
      facts.push(`最近睡眠${Math.round(Number(health.sleepSeconds) / 60)}分钟`);
    }
    if (clock.hour >= 12 && clock.hour < 23 && Number(health.steps) >= 1000) {
      facts.push(`今天已走${Math.round(Number(health.steps))}步`);
    }
  }
  if (permissions.screenTime === true && clock.hour >= 18 && screen.reportFresh === true &&
      fresh(screen.generatedAt, 30 * 60_000) && Number(screen.totalSeconds) > 0) {
    facts.push(`今天屏幕总使用${Math.round(Number(screen.totalSeconds) / 60)}分钟`);
  }
  const recent = String(profile.recent_context || "").split(/\r?\n/).slice(-4).join("\n");
  if (permissions.location === true && /出门|到了|到家|在路上|回家|上班|下班|通勤/.test(recent) &&
      fresh(location.ts || location.generatedAt, 30 * 60_000) && String(location.place || "").trim()) {
    facts.push(`最近位置${snapshotLocationPlace(config, location)}`);
  }
  return facts.slice(0, 3).join("；");
}

// ROLE_OWNER_TODO_REPORT_V1: one server-owned event lane, independent of idle chat and device snapshots.
function ownerTodoCandidate(profile: Record<string, any>, now = Date.now(), allowKey = "") {
  if (!profile.enabled || profileTemporarilySuspended(profile)) return null;
  const config = profile.automation_config?.ownerTodo;
  if (!config || config.schema !== 1 || config.accountId !== "main" || String(config.roleId) !== String(profile.role_id) || !/^\d{4}-\d{2}-\d{2}$/.test(String(config.day || "")) || !Number.isFinite(config.expiresAt) || now > config.expiresAt) return null;
  const state = profile.automation_state || {}, runs = state.runs || {}, attempts = state.ownerTodoAttempts || {};
  const rows = (Array.isArray(config.items) ? config.items : []).slice(0, 24).filter((row: any) => row && typeof row.id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(row.id) && Number.isSafeInteger(row.revision) && row.revision >= 0 && row.key === `ownerTodo:${config.day}:${row.id}:${row.revision}` && typeof row.text === "string" && row.text.trim() && row.text.length <= 220 && /^\d{2}:\d{2}$/.test(String(row.time)) && Number.isFinite(row.dueAt) && row.dueAt <= now && row.dueAt < config.expiresAt && row.dueAt >= config.expiresAt - 86400_000 && !runs[row.key]).sort((a: any, b: any) => a.dueAt - b.dueAt);
  for (const row of rows) {
    const attempt = attempts[row.key] || {};
    if (row.key !== allowKey && (Number(attempt.count || 0) >= 3 || Number(attempt.nextAt || 0) > now)) continue;
    const late = Math.max(0, Math.floor((now - row.dueAt) / 60000));
    return { kind: "ownerTodo", key: row.key, facts: `对方给你本人安排的今日日程（执行人是你，不是对方）：${config.day} ${row.time}，${row.text}。${late ? `已过约定时间约${late}分钟，不要假装准点。` : "现在已经到约定时间。"}这只是到了开始做的时间，不能声称已经完成整件事。`, text: row.text };
  }
  return null;
}
// END_ROLE_OWNER_TODO_REPORT_V1
function automationCandidate(profile: Record<string, unknown>, snapshot: Record<string, unknown>) {
  const ownerTodo = ownerTodoCandidate(profile);if (ownerTodo) return ownerTodo;
  if(publicNorthCloud())snapshot={...snapshot,automationEvents:[]};
  const config = (profile.automation_config && typeof profile.automation_config === "object" ? profile.automation_config : {}) as Record<string, unknown>;
  const configUnlockEvents = Array.isArray(config.automationEvents)
    ? config.automationEvents as Array<Record<string, unknown>> : [];
  const snapshotUnlockEvents = Array.isArray(snapshot.automationEvents)
    ? snapshot.automationEvents as Array<Record<string, unknown>> : [];
  if (configUnlockEvents.length && !publicNorthCloud()) {
    const events = new Map<string, Record<string, unknown>>();
    for (const row of [...snapshotUnlockEvents, ...configUnlockEvents]) {
      const id = String(row?.id || "").trim();
      const at = snapshotTime(row?.ts);
      if (!id || row?.kind !== "manualUnlock" || row?.explicit !== true ||
          !at || Date.now() - at < 0 || Date.now() - at >= 24 * 3600_000) continue;
      events.set(id, row);
    }
    snapshot = { ...snapshot, automationEvents: [...events.values()] };
  }
  const state = (profile.automation_state && typeof profile.automation_state === "object" ? profile.automation_state : {}) as Record<string, unknown>;
  const localRuns = (config.localRuns && typeof config.localRuns === "object" ? config.localRuns : {}) as Record<string, unknown>;
  const flags = (config.flags && typeof config.flags === "object" ? config.flags : {}) as Record<string, unknown>;
  const runs = state.runs && typeof state.runs === "object" ? state.runs as Record<string, unknown> : {};
  const pendingManualUnlock = [...(Array.isArray(snapshot.automationEvents) ? snapshot.automationEvents : [])]
    .reverse()
    .find((row) => {
      if (!row || typeof row !== "object") return false;
      const event = row as Record<string, unknown>;
      const id = String(event.id || "").trim(), at = snapshotTime(event.ts);
      return event.kind === "manualUnlock" && event.explicit === true && !!id && !!at &&
        Date.now() - at >= 0 && Date.now() - at < 24 * 3600_000 &&
        !runs[`manualUnlock:${id}`] && String(localRuns.manualUnlock || "") !== id;
    });
  // Ordinary proactive chat must respect a live-call/date suspension. A real,
  // explicit owner unlock is an already completed device event, not a random
  // proactive message, so it must still be consumed once instead of becoming
  // a permanently ignored "立即告诉角色" record.
  if (profileTemporarilySuspended(profile) && !pendingManualUnlock) return null;
  const windows = (config.windows && typeof config.windows === "object" ? config.windows : {}) as Record<string, unknown>;
  const clock = localClock(String(config.timezone || profile.timezone || "Asia/Shanghai"));
  const minute = clock.hour * 60 + clock.minute;
  const parse = (value: unknown, fallback: number) => {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
    return match ? Math.min(1439, Number(match[1]) * 60 + Number(match[2])) : fallback;
  };
  const inside = (start: number, end: number) => start <= end ? minute >= start && minute <= end : minute >= start || minute <= end;
  const roleSchedule = (config.roleSchedule && typeof config.roleSchedule === "object"
    ? config.roleSchedule : {}) as Record<string, unknown>;
  if (roleSchedule.enabled === true) {
    const weekday = new Date(`${clock.day}T12:00:00Z`).getUTCDay();
    const weekdays = Array.isArray(roleSchedule.weekdays)
      ? roleSchedule.weekdays.map(Number).filter((value) => value >= 0 && value <= 6)
      : [1, 2, 3, 4, 5];
    const leaves = Array.isArray(roleSchedule.leaves)
      ? roleSchedule.leaves as Array<Record<string, unknown>> : [];
    const leave = leaves.find((row) => String(row.start || "") <= clock.day && String(row.end || "") >= clock.day);
    if (weekdays.includes(weekday) && !leave) {
      const start = parse(roleSchedule.amS, 480), end = parse(roleSchedule.pmE, 1080);
      const events: Array<{ kind: string; at: number }> = [
        { kind: "roleWorkStart", at: start },
        { kind: "roleWorkEnd", at: end },
      ];
      const runs = state.runs && typeof state.runs === "object" ? state.runs as Record<string, unknown> : {};
      for (const event of events) {
        const elapsed = minute - event.at;
        const key = `${event.kind}:${clock.day}`;
        if (elapsed < 0 || elapsed > 30 || runs[key]) continue;
        const place = event.kind === "roleWorkStart"
          ? String(roleSchedule.work || "工作地点").slice(0, 80)
          : String(roleSchedule.home || "家").slice(0, 80);
        const facts = event.kind === "roleWorkStart"
          ? `真实作息事件：今天是已设置的工作日，现在已经到了${String(roleSchedule.amS || "08:00")}上班节点；你本人开始上班，工作地点为${place}。`
          : `真实作息事件：今天是已设置的工作日，现在已经到了${String(roleSchedule.pmE || "18:00")}下班节点；你本人结束今天的工作，之后是否直接回${place}、在路上做什么以及怎样告诉对方，由你自己决定。`;
        return { kind: event.kind, facts, key };
      }
    }
  }
  const precise = rolePreciseTimeCandidate(profile);
  if (precise) return precise;
  const lastUser = snapshotTime(profile.last_user_at);
  const snapAt = snapshotLatestTime(snapshot);
  const hasRecentManualUnlock = (Array.isArray(snapshot.automationEvents) ? snapshot.automationEvents : [])
    .some((row) => row && typeof row === "object" &&
      (row as Record<string, unknown>).kind === "manualUnlock" &&
      (row as Record<string, unknown>).explicit === true &&
      Date.now() - snapshotTime((row as Record<string, unknown>).ts) >= 0 &&
      Date.now() - snapshotTime((row as Record<string, unknown>).ts) < 24 * 3600_000);
  if (snapAt && Date.now() - snapAt > 36 * 3600_000 && !hasRecentManualUnlock) return null;
  const health = (snapshot.health && typeof snapshot.health === "object" ? snapshot.health : {}) as Record<string, unknown>;
  const telemetry = (snapshot.deviceTelemetry && typeof snapshot.deviceTelemetry === "object" ? snapshot.deviceTelemetry : {}) as Record<string, unknown>;
  const screen = (snapshot.screenTime && typeof snapshot.screenTime === "object" ? snapshot.screenTime : {}) as Record<string, unknown>;
  const freshWithin = (value: unknown, milliseconds: number) => {
    const at = snapshotTime(value);
    return at > 0 && Date.now() - at >= 0 && Date.now() - at <= milliseconds;
  };
  const checks: Array<[string, boolean]> = [
    ["manualUnlock", flags.manualUnlockAlert === true],
    ["criticalBattery", flags.criticalBattery === true],
    ["emotionCare", flags.emotionCare === true && Date.now() - lastUser <= 30 * 60_000 && /难过|伤心|委屈|想哭|哭了|崩溃|心慌|害怕|焦虑|不舒服|喘不过气|胸闷|心跳|心率|我没骗你|我没有骗你|我没撒谎|我说的是真的|你不信我|真没骗|没有瞒你/.test(String((config.lastUser as Record<string, unknown> | undefined)?.text || ""))],
    ["morningSleep", flags.morningSleep === true && inside(parse(windows.sleepStart, 420), parse(windows.sleepEnd, 720))],
    ["eveningScreen", flags.eveningScreen === true && inside(parse(windows.usageStart, 1290), parse(windows.usageEnd, 1439))],
    ["absenceBattery", flags.absenceBattery === true && Date.now() - lastUser >= 3 * 3600_000],
  ];
  for (const [kind, allowed] of checks) {
    if (!allowed) continue;
    if ((kind === "criticalBattery" || kind === "absenceBattery") && !freshWithin(telemetry.generatedAt, 10 * 60_000)) continue;
    // A newly completed HealthKit read may legitimately return the newest
    // Watch sample with an older sample timestamp.  Freshness belongs to the
    // device read itself; the sample time remains visible in the facts.
    if (kind === "emotionCare" && !freshWithin(health.generatedAt, 20 * 60_000)) continue;
    if (kind === "morningSleep" && !freshWithin(health.generatedAt, 20 * 60_000)) continue;
    if (kind === "eveningScreen" && (!freshWithin(screen.generatedAt, 20 * 60_000) || screen.reportFresh !== true)) continue;
    const facts = snapshotAutomationFacts(snapshot, kind, config);
    if (!facts) continue;
    let key = `${kind}:${clock.day}`;
    if (kind === "manualUnlock") {
      const events = Array.isArray(snapshot.automationEvents) ? snapshot.automationEvents as Array<Record<string, unknown>> : [];
      const event = [...events].reverse().find((row) => row.kind === "manualUnlock" && row.explicit === true);
      key = `manualUnlock:${String(event?.id || event?.ts || clock.day)}`;
    }
    if (runs[key]) continue;
    if (kind === "morningSleep" && String(localRuns.morningSleep || "") === clock.day) continue;
    if (kind === "eveningScreen" && String(localRuns.eveningScreen || "") === clock.day) continue;
    if (kind === "criticalBattery" && localRuns.criticalBatteryLow === true) continue;
    if (kind === "emotionCare" && String(localRuns.emotionCareUser || "") === String((config.lastUser as Record<string, unknown> | undefined)?.id || "")) continue;
    if (kind === "manualUnlock" && String(localRuns.manualUnlock || "") === key.slice("manualUnlock:".length)) continue;
    if (kind === "criticalBattery" && !/电量[0-5]%/.test(facts)) continue;
    if (kind === "criticalBattery" && /充电中|已充满/.test(String(telemetry.batteryState || ""))) continue;
    if (kind === "absenceBattery") {
      const last = Math.max(snapshotTime(state.absenceBatteryAt), Number(localRuns.absenceBatteryAt || 0));
      const serverCount = String(state.absenceBatteryDay || "") === clock.day ? Number(state.absenceBatteryCount || 0) : 0;
      const localCount = String(localRuns.absenceBatteryDay || "") === clock.day ? Number(localRuns.absenceBatteryCount || 0) : 0;
      const count = Math.max(serverCount, localCount);
      if (Date.now() - last < 6 * 3600_000 || count >= 2) continue;
    }
    return { kind, facts, key };
  }
  return null;
}

function snapshotApps(snapshot: Record<string, unknown>) {
  const screen = snapshot.screenTime && typeof snapshot.screenTime === "object" ? snapshot.screenTime as Record<string, unknown> : snapshot;
  return Array.isArray(screen.apps) ? screen.apps as Array<Record<string, unknown>> : [];
}

function appUsageMap(snapshot: Record<string, unknown>) {
  const out: Record<string, { used: number; name: string }> = {};
  for (const app of snapshotApps(snapshot)) {
    const id = String(app.id || "");
    if (id) out[id] = {
      used: Math.max(0, Number(app.usedSeconds || app.usedSec || 0)),
      name: String(app.name || "").trim(),
    };
  }
  return out;
}

function appWatchDetected(snapshot: Record<string, unknown>, baseline: Record<string, unknown>) {
  const rows = snapshotApps(snapshot).map((app) => {
    const id = String(app.id || ""), old = baseline[id];
    const prior = old && typeof old === "object" ? old as Record<string, unknown> : {};
    return {
      id, name: String(app.name || prior.name || "").trim(),
      used: Math.max(0, Number(app.usedSeconds || app.usedSec || 0)),
      before: Math.max(0, Number(prior.used ?? old ?? 0)),
    };
  }).filter((app) => app.id && app.name && app.used > app.before);
  rows.sort((a, b) => (b.used - b.before) - (a.used - a.before));
  return rows[0] || null;
}

async function stardewSessionActive(client: ReturnType<typeof createClient>, profile: Record<string, unknown>) {
  const { data, error } = await client.rpc("phone_stardew_active", {
    p_target: profile.target, p_role: profile.role_id,
  });
  if (error && error.code !== "PGRST202") throw error;
  return data === true;
}

async function persistAndPush(
  client: ReturnType<typeof createClient>, url: string, profile: Record<string, unknown>,
  body: string, triggerKind: string, dedupe: string,
) {
  // App-decision protocol is never chat content, even when a model puts it last.
  // Keep mood metadata in the outbox; APNs strips it separately.
  if (/[\[【]\s*锁定(?:成功|失败)\s*[\]】]/.test(String(body || ""))) return false;
  body = String(body || "").replace(/[\[【]\s*(?:保持安静|不说话|沉默|不回)\s*[\]】]/g, "").replace(/[\[【]\s*应用处理\s*[|｜]\s*(?:提醒|锁定)\s*[\]】]/g,'').trim();
  if (!body) return true;
  const { data: outbox, error } = await client.from("phone_role_push_outbox").upsert({
    target: profile.target, role_id: profile.role_id, role_name: profile.role_name || "Role",
    body, trigger_kind: triggerKind, dedupe_key: dedupe,
  }, { onConflict: "dedupe_key", ignoreDuplicates: true }).select("id,push_status,avatar_token").maybeSingle();
  if (error) throw error;
  let row = outbox;
  if (!row?.id) row = (await client.from("phone_role_push_outbox").select("id,push_status,avatar_token").eq("dedupe_key", dedupe).maybeSingle()).data;
  if (!row?.id) return false;
  /* A retry can observe the same dedupe row after APNs already accepted it.
     That is successful idempotent delivery, not a reason to retry generation
     and leave the background task spinning in pending/claimed state. */
  if (row.push_status === "sent") return true;
  if (row.push_status === "suppressed-metadata") return true;
  const link = (await client.from("phone_companion_links").select("apns_device_token,apns_environment").eq("target", profile.target).maybeSingle()).data;
  const push = await sendAPNs(String(link?.apns_device_token || ""), String(link?.apns_environment || "sandbox"), String(profile.role_id || ""), String(profile.role_name || "Role"), body, String(row.id), avatarURL(url, String(row.id), String(row.avatar_token || "")), await privateShortcutReplyBinding(client, String(profile.target || ""), String(profile.role_id || "")), triggerKind !== "reply_handoff");
  await client.from("phone_role_push_outbox").update({
    push_status: push.status,
    push_error: push.error || null,
    push_diagnostic: push.diagnostic || {},
  }).eq("id", row.id);
  return push.status === "sent" || push.status === "suppressed-metadata";
}

async function backgroundTaskStatus(
  client: ReturnType<typeof createClient>,
  input: Record<string, unknown>,
) {
  const target = String(input.target || "").trim();
  const ownerSecret = String(input.ownerSecret || "");
  const roleId = String(input.roleId || "").trim().slice(0, 120);
  const taskId = String(input.taskId || "").trim();
  if (!target || !ownerSecret || !roleId || !/^[0-9a-f-]{36}$/i.test(taskId)) {
    return reply({ error: "invalid-task-status-request" }, 400);
  }
  const { data: owner, error: ownerError } = await client.rpc("phone_role_push_status", {
    p_target: target, p_owner_secret: ownerSecret, p_role_id: roleId,
  });
  if (ownerError || !owner || owner.ok !== true) return reply({ error: "owner-not-linked" }, 403);
  const { data: task } = await client.from("phone_role_background_tasks")
    .select("id,status,attempts,due_at,completed_at,payload")
    .eq("id", taskId).eq("target", target).eq("role_id", roleId).maybeSingle();
  if (!task?.id) return reply({ error: "task-not-found" }, 404);
  const { data: outbox } = await client.from("phone_role_push_outbox")
    .select("id,push_status,push_error,push_diagnostic,created_at")
    .eq("target", target).eq("role_id", roleId).eq("dedupe_key", `task:${taskId}`).maybeSingle();
  const payload = task.payload && typeof task.payload === "object"
    ? task.payload as Record<string, unknown> : {};
  const delivery = payload.delivery && typeof payload.delivery === "object"
    ? payload.delivery as Record<string, unknown> : {};
  return reply({
    ok: true,
    taskStatus: String(task.status || ""),
    attempts: Number(task.attempts || 0),
    dueAt: task.due_at || null,
    completedAt: task.completed_at || null,
    providerReason: String(delivery.providerReason || ""),
    pushStatus: String(outbox?.push_status || delivery.pushStatus || ""),
    pushError: String(outbox?.push_error || delivery.pushError || "").slice(0, 320),
    pushDiagnostic: outbox?.push_diagnostic || delivery.pushDiagnostic || {},
    outboxCreatedAt: outbox?.created_at || null,
  });
}

const EMPATHY_DOLL_EVENTS = new Set([
  "DEVICE_ONLINE",
  "HAND_TOUCH",
  "HUG_STARTED",
  "HUG_HELD",
  "HUG_ENDED",
]);

function empathyDollAuthorized(request: Request) {
  const expected = String(Deno.env.get("EMPATHY_DOLL_TOKEN") || "");
  const supplied = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  return expected.length >= 32 && supplied.length === expected.length && supplied === expected;
}

async function empathyDollProfiles(client: ReturnType<typeof createClient>) {
  const target = String(Deno.env.get("EMPATHY_DOLL_TARGET") || "").trim();
  const roleId = String(Deno.env.get("EMPATHY_DOLL_ROLE_ID") || "").trim();
  if (target && roleId) {
    const { data } = await client.from("phone_role_push_profiles")
      .select("*").eq("target", target).eq("role_id", roleId).maybeSingle();
    return data ? [data as Record<string, unknown>] : [];
  }
  const { data, error } = await client.from("phone_role_push_profiles")
    .select("*").order("updated_at", { ascending: false }).limit(20);
  if (error) throw error;
  return (Array.isArray(data) ? data : []) as Array<Record<string, unknown>>;
}

function empathyDollFacts(eventType: string, state: Record<string, unknown>) {
  if (eventType === "HAND_TOUCH") {
    return "娃娃左手臂的独立压力片确认感应到用户持续触碰约一秒。这是真实传感事件，只能理解为用户正在摸或握你的手，不能改说成脚、头或其他部位。";
  }
  if (eventType === "HUG_STARTED") {
    return state.hugActive === true
      ? "娃娃至少两个有效压力区域同时持续约一秒，确认用户现在正在抱住你。这是真实传感事件。"
      : "娃娃刚刚确认用户抱住过你，但云端随后已经收到松手事件；现在不能继续声称用户仍抱着你。";
  }
  return "";
}

async function empathyDollRequest(
  request: Request,
  client: ReturnType<typeof createClient>,
  input: Record<string, unknown>,
) {
  if (!empathyDollAuthorized(request)) return reply({ error: "unauthorized" }, 401);
  const profiles = await empathyDollProfiles(client);
  if (input.action === "empathy_doll_probe") {
    return reply({
      ok: true,
      paired: profiles.length === 1 && !!Deno.env.get("EMPATHY_DOLL_TARGET") && !!Deno.env.get("EMPATHY_DOLL_ROLE_ID"),
      profiles: profiles.map((row) => ({
        ...(() => {
          const automation = row.automation_state && typeof row.automation_state === "object"
            ? row.automation_state as Record<string, unknown> : {};
          const doll = automation.empathyDoll && typeof automation.empathyDoll === "object"
            ? automation.empathyDoll as Record<string, unknown> : {};
          return {
            deviceId: String(doll.deviceId || ""),
            lastSeenAt: String(doll.lastSeenAt || ""),
            lastEventType: String(doll.lastEventType || ""),
            hugActive: doll.hugActive === true,
          };
        })(),
        target: String(row.target || ""),
        roleId: String(row.role_id || ""),
        roleName: String(row.role_name || "角色"),
        enabled: row.enabled === true,
      })),
    });
  }
  if (profiles.length !== 1) return reply({ error: "empathy-doll-not-paired" }, 409);
  const profile = profiles[0];
  const eventType = String(input.type || "").trim();
  const eventId = String(input.eventId || "").trim();
  const deviceId = String(input.deviceId || "").trim();
  if (!EMPATHY_DOLL_EVENTS.has(eventType) || !/^[A-Za-z0-9._:-]{1,160}$/.test(eventId) ||
      !/^[A-Za-z0-9._:-]{1,120}$/.test(deviceId)) {
    return reply({ error: "invalid-empathy-doll-event" }, 400);
  }

  const externalKey = `empathy:${deviceId}:${eventId}`;
  const { data: duplicate } = await client.from("phone_role_background_tasks")
    .select("id,status").eq("external_key", externalKey).maybeSingle();
  if (duplicate?.id) return reply({ ok: true, accepted: false, duplicate: true });

  const automation = profile.automation_state && typeof profile.automation_state === "object"
    ? profile.automation_state as Record<string, unknown> : {};
  const previous = automation.empathyDoll && typeof automation.empathyDoll === "object"
    ? automation.empathyDoll as Record<string, unknown> : {};
  const now = new Date();
  const nowIso = now.toISOString();
  const state: Record<string, unknown> = {
    ...previous,
    deviceId,
    lastEventId: eventId,
    lastEventType: eventType,
    lastSeenAt: nowIso,
  };
  if (eventType === "HAND_TOUCH") state.lastHandTouchAt = nowIso;
  if (eventType === "HUG_STARTED") {
    state.hugActive = true;
    state.hugStartedAt = nowIso;
    state.lastHeldAt = nowIso;
  } else if (eventType === "HUG_HELD") {
    state.hugActive = true;
    state.lastHeldAt = nowIso;
  } else if (eventType === "HUG_ENDED") {
    state.hugActive = false;
    state.hugEndedAt = nowIso;
  }

  const lastReplyAt = Date.parse(String(previous.lastRoleReplyAt || ""));
  const replyEdge = eventType === "HAND_TOUCH" || eventType === "HUG_STARTED";
  const cooldownMs = Math.max(30_000, Math.min(3600_000,
    Number(Deno.env.get("EMPATHY_DOLL_REPLY_COOLDOWN_SECONDS") || 180) * 1000));
  const roleReplyAllowed = replyEdge && (!Number.isFinite(lastReplyAt) || now.getTime() - lastReplyAt >= cooldownMs);
  if (roleReplyAllowed) state.lastRoleReplyAt = nowIso;

  const payload = {
    empathyDoll: true,
    eventType,
    eventId,
    deviceId,
    activeCount: Math.max(0, Math.min(3, Number(input.activeCount || 0))),
    channels: input.channels && typeof input.channels === "object" ? input.channels : {},
    facts: empathyDollFacts(eventType, state),
    receivedAt: nowIso,
  };
  const taskRow: Record<string, unknown> = {
    target: profile.target,
    role_id: profile.role_id,
    kind: "device_handoff",
    payload,
    baseline_user_at: profile.last_user_at || null,
    due_at: nowIso,
    status: roleReplyAllowed ? "pending" : "completed",
    completed_at: roleReplyAllowed ? null : nowIso,
    external_key: externalKey,
  };
  const { error: taskError } = await client.from("phone_role_background_tasks").insert(taskRow);
  if (taskError) {
    if (String(taskError.code || "") === "23505") return reply({ ok: true, accepted: false, duplicate: true });
    throw taskError;
  }
  const { error: stateError } = await client.from("phone_role_push_profiles")
    .update({ automation_state: { ...automation, empathyDoll: state } })
    .eq("target", profile.target).eq("role_id", profile.role_id);
  if (stateError) throw stateError;
  return reply({ ok: true, accepted: true, roleReplyAllowed, state: {
    hugActive: state.hugActive === true,
    lastSeenAt: state.lastSeenAt,
    lastEventType: state.lastEventType,
  } });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method === "GET") return serveAvatar(request);
  if (request.method !== "POST") return reply({ error: "method-not-allowed" }, 405);
  try {
    const input = await request.json().catch(() => ({}));
    const { url, client } = supabaseAdmin();
    if (input?.action === "shortcut_failed") {
      const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      if (!key || request.headers.get("authorization") !== `Bearer ${key}`) return reply({error: "unauthorized"}, 401);
      const job = (await client.from("phone_shortcut_jobs").select("*").eq("id", String(input.jobId || "")).eq("status", "failed").maybeSingle()).data;
      if (!job || !String(job.input_text || "").startsWith("private-share:v1:")) return reply({error: "share-not-failed"}, 404);
      const rule = (await client.from("phone_shortcut_rules").select("enabled,revision").eq("id", job.rule_id).maybeSingle()).data;
      if (!rule?.enabled || rule.revision !== job.revision) return reply({error: "rule-revoked"}, 409);
      const binding = await privateShortcutReplyBinding(client, String(job.owner_id), String(job.role_id));
      if (!binding || binding.ruleId !== job.rule_id) return reply({error: "rule-revoked"}, 409);
      const link = (await client.from("phone_companion_links").select("apns_device_token,apns_environment").eq("target", job.owner_id).maybeSingle()).data;
      const result = await sendAPNs(String(link?.apns_device_token || ""), String(link?.apns_environment || "sandbox"), String(job.role_id), "小手机 · 分享未完成", "这次分享没有取得可确认的角色回复，原内容已保留。可以回小手机查看；不会自动重发。", String(job.id), "", {...binding, mode: "failure"});
      return reply({ok: result.status === "sent", status: result.status});
    }
    if(input?.action === "shortcut_deliver") {
      const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
      if(!key||request.headers.get("authorization")!==`Bearer ${key}`)return reply({error:"unauthorized"},401);
      const job=(await client.from("phone_shortcut_jobs").select("*").eq("id",String(input.jobId||"")).eq("status","completed").maybeSingle()).data;
      if(!job?.reply_text)return reply({error:"job-not-completed"},404);
      const rule=(await client.from("phone_shortcut_rules").select("enabled,revision").eq("id",job.rule_id).maybeSingle()).data;
      if(!rule?.enabled||rule.revision!==job.revision)return reply({error:"rule-revoked"},409);
      const deliver = async () => {
        const sent=await persistAndPush(client,url,{target:job.owner_id,role_id:job.role_id,role_name:job.role_name},job.reply_text,"shortcut",`shortcut:${job.id}`);
        // A direct-share job is imported through its image/text ledger, not the ordinary outbox.
        // The app may acknowledge while APNs is still returning; retire that projection after delivery too.
        if (String(job.input_text || "").startsWith("private-share:v1:")) {
          const fresh = (await client.from("phone_shortcut_jobs").select("consumed_at").eq("id", job.id).maybeSingle()).data;
          if (fresh?.consumed_at) await client.from("phone_role_push_outbox").update({consumed_at: fresh.consumed_at}).eq("target", job.owner_id).eq("dedupe_key", `shortcut:${job.id}`).is("consumed_at", null);
        }
        return sent;
      };
      // The existing shortcut worker waits only 15s. Keep paced APNs in the
      // supported background lifetime; accepted is not a delivered receipt.
      if (privateRoleNotifications() && typeof EdgeRuntime !== "undefined") {
        EdgeRuntime.waitUntil(deliver().catch(() => { console.info("private-notification-delivery:failed"); }));
        return reply({ok:true,notificationQueued:true},202);
      }
      return reply({ok:true,notificationSent:await deliver()});
    }
    if (input?.action === "task_status") return backgroundTaskStatus(client, input);
    if (input?.action === "empathy_doll_probe" || input?.action === "empathy_doll_event") {
      return empathyDollRequest(request, client, input);
    }
    if (input?.action !== "dispatch_due") return reply({ error: "invalid-action" }, 400);
    // Reuse the existing cloud heartbeat, not a browser timer; no model retry.
    if(typeof EdgeRuntime!=="undefined")EdgeRuntime.waitUntil(fetch(url+"/functions/v1/phone-shortcuts",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"")},body:JSON.stringify({action:"dispatch"}),signal:AbortSignal.timeout(10000)}).catch(()=>{}));
    let backgroundSent = 0, automationSent = 0;

    const { data: taskRows, error: taskError } = await client.rpc("phone_role_background_claim_due", { p_limit: 20 });
    if (taskError && !/Could not find|schema cache/i.test(String(taskError.message || ""))) throw taskError;
    for (const task of Array.isArray(taskRows) ? taskRows : []) {
      const profile = (await client.from("phone_role_push_profiles").select("*").eq("target", task.target).eq("role_id", task.role_id).maybeSingle()).data;
      const baseline = snapshotTime(task.baseline_user_at);
      const latestUser = snapshotTime(profile?.last_user_at);
      const explicitHandoff = ["reply_handoff", "device_handoff", "one_minute_test", "app_watch_test", "delivery_status"].includes(String(task.kind || ""));
      /* 这些任务由用户操作直接创建，不能因页面退后台后 profile.enabled 的瞬时变化被取消。
         正式主动消息仍保持原来的 enabled 与新消息基线限制。 */
      if (!profile || (!explicitHandoff && (!profile.enabled || profileTemporarilySuspended(profile))) || (!explicitHandoff && baseline && latestUser > baseline + 1000) || task.kind === "reply_handoff" && replyHandoffAlreadyCompleted(profile, baseline)) {
        await client.from("phone_role_background_tasks").update({ status: "canceled", completed_at: new Date().toISOString() }).eq("id", task.id);
        continue;
      }
      if (!explicitHandoff && await stardewSessionActive(client, profile)) {
        await client.from("phone_role_background_tasks").update({
          status: "pending", due_at: new Date(Date.now() + 60_000).toISOString(), claimed_until: null,
          attempts: Math.max(0, Number(task.attempts || 1) - 1),
        }).eq("id", task.id);
        continue;
      }
      const payload = (task.payload && typeof task.payload === "object" ? task.payload : {}) as Record<string, unknown>;
      let instruction = "", context = String(payload.context || payload.facts || "");
      let appTestDetected: { id: string; name: string; used: number; before: number } | null = null;
      if (task.kind === "app_watch_test") {
        const link = (await client.from("phone_companion_links").select("snapshot").eq("target", task.target).maybeSingle()).data;
        const snapshot = (link?.snapshot || {}) as Record<string, unknown>;
        const stage = String(payload.stage || "start");
        if (stage === "start") {
          const startedAt = new Date().toISOString();
          await client.from("phone_role_background_tasks").update({
            status: "pending", due_at: new Date(Date.now() + 60_000).toISOString(), claimed_until: null,
            payload: { stage: "request_snapshot", startedAt, baseline: appUsageMap(snapshot), test: true, diagnostic: { state: "waiting_for_real_usage" } },
          }).eq("id", task.id);
          continue;
        }
        if (stage === "request_snapshot") {
          const requestedAt = new Date().toISOString();
          const commandId = await enqueueCompanionCommand(client, String(task.target), {
            schema: 1, action: "view", externalAppId: "", externalAppName: "", scope: "external",
            actor: String(profile.role_name || "角色"), requestedFocus: "立即测试当前正在使用的软件",
            createdAt: requestedAt,
          });
          if (commandId) {
            await client.from("phone_role_background_tasks").update({
              status: "pending", due_at: new Date(Date.now() + 20_000).toISOString(), claimed_until: null,
              payload: { ...payload, stage: "awaiting", requestedAt, commandId, test: true, diagnostic: { state: "fresh_snapshot_requested", commandId } },
            }).eq("id", task.id);
          } else {
            await client.from("phone_role_background_tasks").update({
              status: Number(task.attempts || 0) < 5 ? "pending" : "failed",
              due_at: new Date(Date.now() + 60_000).toISOString(), claimed_until: null,
            }).eq("id", task.id);
          }
          continue;
        }
        const started = snapshotTime(payload.startedAt), requested = snapshotTime(payload.requestedAt);
        const captured = snapshotScreenTime(snapshot);
        appTestDetected = captured >= requested && Date.now() - captured <= 5 * 60_000
          ? appWatchDetected(snapshot, (payload.baseline || {}) as Record<string, unknown>) : null;
        if (!appTestDetected && Date.now() - started < 3 * 60_000) {
          await client.from("phone_role_background_tasks").update({
            status: "pending", due_at: new Date(Date.now() + 40_000).toISOString(), claimed_until: null,
            payload: { ...payload, stage: "request_snapshot", diagnostic: { state: captured >= requested ? "fresh_snapshot_no_usage_delta" : "waiting_for_fresh_snapshot", requestedAt: payload.requestedAt, capturedAt: captured || null } },
          }).eq("id", task.id);
          continue;
        }
        if (appTestDetected) {
          instruction = "这是用户明确点击的查看当前软件真实测试。你刚取得本次新的已授权App使用变化，只依据真实软件名自然发消息；必须让用户知道你看到了哪个软件，不提监控、系统或技术，也不能编造App里的具体内容。";
          context = `本次真实识别的软件：${appTestDetected.name}\n本次观察窗口新增使用：${Math.max(1, Math.round((appTestDetected.used - appTestDetected.before) / 60))}分钟`;
        } else {
          instruction = "这是用户明确点击的查看当前软件真实测试，但本次三分钟内没有取得可确认的新软件使用变化。以角色本人口吻如实告诉用户这次没看清，不得猜测软件名，不得引用旧快照。";
          context = `本次真实测试没有识别到新的已授权软件使用变化。最后快照时间：${captured || "无"}；最后请求时间：${requested || "无"}。`;
        }
      }
      if (task.kind === "one_minute_test") {
        instruction = "这是用户明确点击的一分钟后台通知真实测试：必须以角色本人的口吻发一到两句新话，表明你的消息已经真正到达；不要回答上一句，不提系统或技术词。";
      } else if (task.kind === "reply_handoff") {
        instruction = "用户在你正在回复时退到了后台。这是同一轮回复的服务器接管，必须直接回应payload里的最新用户消息，不得复述旧回答，不提后台或任务。";
        context = `最新用户消息：${String(payload.userText || "")}\n${context}`;
      } else if (task.kind === "device_handoff") {
        if (payload.empathyDoll === true) {
          const current = (await client.from("phone_role_push_profiles").select("automation_state")
            .eq("target", task.target).eq("role_id", task.role_id).maybeSingle()).data;
          const currentAutomation = current?.automation_state && typeof current.automation_state === "object"
            ? current.automation_state as Record<string, unknown> : {};
          const currentState = currentAutomation.empathyDoll && typeof currentAutomation.empathyDoll === "object"
            ? currentAutomation.empathyDoll as Record<string, unknown> : {};
          const eventType = String(payload.eventType || "");
          instruction = eventType === "HAND_TOUCH"
            ? "这是娃娃刚刚确认收到的真实摸手事件。只依据事件事实，以角色本人的第一人称自然回应对方正在摸或握你的手；禁止改写成脚、头等其他部位，禁止提传感器、系统、数据或技术。"
            : "这是娃娃刚刚确认收到的真实拥抱事件。只依据事件和当前云端状态，以角色本人的第一人称自然回应；若当前仍在拥抱，可以感受到对方正在抱你；若随后已经松手，只能说刚刚被抱过，不能声称现在还抱着。禁止提传感器、系统、数据或技术。";
          context = `${String(payload.facts || "")}\n当前拥抱状态：${currentState.hugActive === true ? "仍在拥抱" : "已经松手"}\n事件接收时间：${String(payload.receivedAt || "")}`;
        } else {
          instruction = "这是一次已经开始的真实iPhone数据查看的后台接管，只能使用事件数据里的事实，以角色本人语气自然说出看到了什么；没有新鲜事实就如实说这次没有取得新数据，不使用旧快照冒充。";
          const link = (await client.from("phone_companion_links").select("snapshot").eq("target", task.target).maybeSingle()).data;
          const snapshot = (link?.snapshot || {}) as Record<string, unknown>;
          const captured = snapshotLatestTime(snapshot);
          context = captured && Date.now() - captured <= 5 * 60_000
            ? `查看目标：${String(payload.focus || "已授权设备数据")}\n本次新鲜快照：${JSON.stringify(snapshot).slice(0, 12000)}`
            : `查看目标：${String(payload.focus || "已授权设备数据")}\n本次没有取得5分钟内的新鲜快照。`;
        }
      } else if (task.kind === "app_followup") {
        instruction = "这是旧版本留下的一次软件查看后续。只能再发一次自然提醒并结束，绝不能声称已经锁定，也不能再创建锁定命令。";
        context = `软件：${String(payload.appName || "已授权App")}\n软件稳定ID：${String(payload.appId || "")}\n${context}`;
      } else if (task.kind === "delivery_status") {
        instruction = "这是一笔由你创建的真实外卖订单刚收到的平台状态回执。只依据payload里的真实字段，按你自己的完整人设、关系和说话习惯决定怎样提醒用户；不得照抄模板，不得编造优惠、骑手位置、到达时间或其他未提供事实。订单进入已付款、配送中、已送达、已退款或失败等重要状态时应明确提醒。";
        context = String(payload.facts || context || "真实外卖订单状态已更新");
      }
      const recentRows = (await client.from("phone_role_push_outbox").select("body").eq("target", task.target).eq("role_id", task.role_id).order("created_at", { ascending: false }).limit(6)).data || [];
      const decision = await roleMessage(
        profile,
        recentRows.map((row) => String(row.body || "")),
        instruction,
        context,
        !explicitHandoff,
      );
      const currentTask = (await client.from("phone_role_background_tasks").select("status").eq("id", task.id).maybeSingle()).data;
      const currentProfile = task.kind === "reply_handoff"
        ? (await client.from("phone_role_push_profiles").select("last_user_at,recent_context").eq("target", task.target).eq("role_id", task.role_id).maybeSingle()).data
        : null;
      if (currentTask?.status === "canceled" || task.kind === "reply_handoff" && replyHandoffAlreadyCompleted(currentProfile, baseline)) {
        if (currentTask?.status !== "canceled") {
          await client.from("phone_role_background_tasks").update({ status: "canceled", completed_at: new Date().toISOString(), claimed_until: null }).eq("id", task.id);
        }
        continue;
      }
      if (!explicitHandoff && await stardewSessionActive(client, profile)) {
        await client.from("phone_role_background_tasks").update({
          status: "pending", due_at: new Date(Date.now() + 60_000).toISOString(), claimed_until: null,
          attempts: Math.max(0, Number(task.attempts || 1) - 1),
        }).eq("id", task.id);
        continue;
      }
      const backgroundDelivered = decision.kind === "message"
        ? await persistAndPush(client, url, profile, decision.body, payload.empathyDoll === true ? "empathy-doll" : task.kind, `task:${task.id}`)
        : false;
      const { data: deliveryOutbox } = decision.kind === "message"
        ? await client.from("phone_role_push_outbox")
          .select("push_status,push_error,push_diagnostic").eq("dedupe_key", `task:${task.id}`).maybeSingle()
        : { data: null };
      const delivery = {
        providerReason: decision.kind === "unavailable" ? String(decision.reason || "unknown").slice(0, 600) : "",
        pushStatus: String(deliveryOutbox?.push_status || (backgroundDelivered ? "sent" : "")),
        pushError: String(deliveryOutbox?.push_error || "").slice(0, 320),
        pushDiagnostic: deliveryOutbox?.push_diagnostic || {},
        checkedAt: new Date().toISOString(),
      };
      if (backgroundDelivered) backgroundSent += 1;
      /* Explicit tests and reply handoffs must yield quickly to real chat.
         A transient 503 is useful diagnostic evidence, not permission to keep
         six concurrent generations alive for more than ten minutes. */
      const maxAttempts = task.kind === "one_minute_test" || task.kind === "app_watch_test"
        ? 1
        : task.kind === "reply_handoff" ? 2
        : task.kind === "device_handoff" || task.kind === "app_followup" ? 3 : 5;
      const terminalModelRefusal = decision.kind === "unavailable" && ["private-model-refusal", "english-only-output"].includes(decision.reason || "");
      const shouldRetry = !terminalModelRefusal && (decision.kind === "unavailable" || decision.kind === "message" && !backgroundDelivered) && Number(task.attempts || 0) < maxAttempts;
      const taskUpdate = shouldRetry
        ? { status: "pending", due_at: new Date(Date.now() + 60_000).toISOString(), claimed_until: null, payload: { ...payload, delivery } }
        : decision.kind === "unavailable" || decision.kind === "message" && !backgroundDelivered
        ? { status: "failed", completed_at: new Date().toISOString(), claimed_until: null, payload: { ...payload, delivery } }
        : { status: decision.kind === "message" ? "completed" : "canceled", completed_at: new Date().toISOString(), claimed_until: null, payload: { ...payload, delivery } };
      await client.from("phone_role_background_tasks").update(taskUpdate).eq("id", task.id);
    }

    const { data: automationRows, error: automationError } = await client.rpc("phone_role_automation_claim", { p_limit: 20 });
    if (automationError && !/Could not find|schema cache/i.test(String(automationError.message || ""))) throw automationError;
    for (const profile of Array.isArray(automationRows) ? automationRows : []) {
      if (await stardewSessionActive(client, profile)) {
        await client.from("phone_role_push_profiles").update({ claimed_until: null })
          .eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      const autoState = profile.automation_state && typeof profile.automation_state === "object" ? profile.automation_state as Record<string, unknown> : {};
      const automationConfig = profile.automation_config && typeof profile.automation_config === "object" ? profile.automation_config as Record<string, unknown> : {};
      // 角色本人真实的上下班作息不依赖伴生设备读数，必须先判断；否则每次十五分钟设备刷新
      // 都会把到点通知推迟到下一轮 cron，甚至在尚未接管设备时永远无法触发。
      let candidate = automationCandidate(profile, {});
      if (!candidate) {
        // 手动解锁事件和已经新鲜的电量、位置、健康快照不需要先再排一条
        // 全设备刷新。先消费服务器已经收到的真实快照，避免“立即告知”被
        // 固定十五分钟刷新节流推迟，也避免新鲜数据白白多等一轮 cron。
        const currentLink = (await client.from("phone_companion_links").select("snapshot")
          .eq("target", profile.target).maybeSingle()).data;
        candidate = automationCandidate(profile, (currentLink?.snapshot || {}) as Record<string, unknown>);
      }
      if (!candidate && profileTemporarilySuspended(profile)) {
        await client.from("phone_role_push_profiles").update({ claimed_until: null }).eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      if (!candidate) {
        // Profile sync can legitimately replace automation_state while the
        // iPhone is processing a command.  The command table is the durable
        // source of truth for refresh throttling, otherwise cron can enqueue a
        // new view every minute and supersede the one the phone is handling.
        const recentRefresh = await latestAutomationRefreshCommand(client, String(profile.target));
        const lastRefresh = Math.max(
          snapshotTime(autoState.backgroundRefreshAt),
          snapshotTime(recentRefresh?.created_at),
        );
        if (Date.now() - lastRefresh >= 15 * 60_000) {
          const commandId = await enqueueCompanionCommand(client, String(profile.target), {
            schema: 1, action: "view", externalAppId: "", externalAppName: "", scope: "external",
            actor: String(profile.role_name || "角色"), requestedFocus: "后台自动规则所需的已授权数据",
            createdAt: new Date().toISOString(),
          });
          await client.from("phone_role_push_profiles").update({
            automation_state: { ...autoState, backgroundRefreshAt: new Date().toISOString(), backgroundRefreshCommand: commandId },
            claimed_until: null,
          }).eq("target", profile.target).eq("role_id", profile.role_id);
          continue;
        }
      }
      if (!candidate) {
        await client.from("phone_role_push_profiles").update({ claimed_until: null }).eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      if (candidate.kind === "ownerTodo") {
        const fresh = (await client.from("phone_role_push_profiles").select("*").eq("target", profile.target).eq("role_id", profile.role_id).maybeSingle()).data;
        const current = fresh && ownerTodoCandidate(fresh);
        if (!current || current.key !== candidate.key) {await client.from("phone_role_push_profiles").update({claimed_until:null}).eq("target",profile.target).eq("role_id",profile.role_id);continue;}
        Object.assign(profile, fresh);candidate = current;
        const state = profile.automation_state || {}, attempts = {...(state.ownerTodoAttempts || {})}, old = attempts[candidate.key] || {};
        attempts[candidate.key] = {count:Number(old.count || 0)+1,nextAt:Date.now()+180_000};
        profile.automation_state = {...state,ownerTodoAttempts:Object.fromEntries(Object.entries(attempts).slice(-72))};
        const reserved = await client.from("phone_role_push_profiles").update({automation_state:profile.automation_state}).eq("target",profile.target).eq("role_id",profile.role_id);
        if(reserved.error)throw reserved.error;
      }
      if (candidate.kind === "preciseTime") {
        const fresh = (await client.from("phone_role_push_profiles").select("*").eq("target", profile.target).eq("role_id", profile.role_id).maybeSingle()).data;
        const current = fresh && rolePreciseTimeCandidate(fresh);
        if (!current || current.key !== candidate.key) {
          await client.from("phone_role_push_profiles").update({ claimed_until: null }).eq("target", profile.target).eq("role_id", profile.role_id);
          continue;
        }
        Object.assign(profile, fresh);
        candidate = current;
        const beforeState = (profile.automation_state || {}) as Record<string, any>;
        const attempts = Object.fromEntries(Object.entries(beforeState.preciseTimeRuns || {}).slice(-15));
        attempts[candidate.key] = new Date().toISOString();
        profile.automation_state = { ...beforeState, preciseTimeRuns: attempts };
        // Consume once before the paid call: no hidden repeated generation on failure/silence.
        const claimResult = await client.from("phone_role_push_profiles").update({ automation_state: profile.automation_state }).eq("target", profile.target).eq("role_id", profile.role_id);
        if (claimResult.error) throw claimResult.error;
      }
      const instructions: Record<string, string> = {
        ownerTodo: "这是对方给你本人安排的日程到点了。你现在准备去做或刚开始做这件事，以你本人的第一人称自然向对方报备一两句；根据人设、当前关系和真实上下文自行选择称呼、语气和说法。如果现场有明确冲突就自然说明需要稍等，不编造已经完成或新地点人物。不要提醒或命令对方替你做，不要念系统、日程触发、后台或固定模板。本轮要发出对方可见的文字报备，不输出保持安静。",
        preciseTime: "这是你本人明确说过的联系约定到期，和随机主动消息分开。依据实际经过时间、当前事件、人设与关系，自主决定现在是否自然联系、怎么说，也可以保持安静。不要输出内部事实、机械报时、重复催促或伪造用户去向，不要把迟到假装成准点。",
        roleWorkStart: "这是你本人已明确设置的真实上班事件。请以角色本人的口吻主动、自然地告诉对方你去上班或已经开始工作；具体说法、情绪、是否附带位置或邀请由你按人设、世界书、记忆和关系自行决定。不要提系统、日程触发或后台，也不要编造同事、会议等未提供细节。",
        roleWorkEnd: "这是你本人已明确设置的真实下班事件。请以角色本人的口吻主动、自然地告诉对方你下班了；之后想回家、想见对方、想打电话或邀请一起做事，都由你按人设、世界书、记忆和关系自行决定。不要提系统、日程触发或后台，也不要编造未提供的加班或行程。",
        morningSleep: "你按用户开启的每日必查规则看到了睡眠和步数。只使用提供的真实数据自然关心，不做医疗判断，不提系统。",
        eveningScreen: "你按每日必查规则看到了今日总时长和所有已授权App记录。按人设自然反应，数字原样使用，不把各App相加成新的总时长。",
        absenceBattery: "用户至少3小时没有回复后，你因为担心而查看了已授权的电量和最近位置。这些只是真实事实；查完必须马上采取一种对方可见的行动：发1到2句消息，或发起来电。禁止保持安静，也不要把最近位置说成持续跟踪。",
        criticalBattery: "你发现已授权iPhone电量为5%或更低。按人设立即提醒充电，不提系统通知或持续监控。",
        emotionCare: "用户刚才表达难过或当前对话正在谈是否相信对方。你只把最新心率作为关心线索，不得据此证明撒谎、哭泣、疾病或作医疗诊断。",
        manualUnlock: "你收到了当前聊天对象本人亲自成功解锁App的真实记录。若决定发消息，必须以角色本人第一人称直接对ta说，用你或平时昵称称呼；禁止写成她、他、用户等第三人称旁白，也不要写成内心独白或观察报告。按人设自然反应，可以关心、调侃、询问、不满或不追究，但不得默认审问，更不能凭空认定欺骗、背叛或做坏事。",
      };
      const decision = await roleMessage(profile, [], instructions[candidate.kind] || "", candidate.facts, candidate.kind !== "ownerTodo");
      if (candidate.kind === "preciseTime") {
        const fresh = (await client.from("phone_role_push_profiles").select("*").eq("target", profile.target).eq("role_id", profile.role_id).maybeSingle()).data;
        const current = fresh && rolePreciseTimeCandidate(fresh, Date.now(), candidate.key);
        if (!current || current.key !== candidate.key) {
          await client.from("phone_role_push_profiles").update({ claimed_until: null }).eq("target", profile.target).eq("role_id", profile.role_id);
          continue;
        }
      }
      if (candidate.kind === "ownerTodo") {
        const fresh = (await client.from("phone_role_push_profiles").select("*").eq("target", profile.target).eq("role_id", profile.role_id).maybeSingle()).data;
        const current = fresh && ownerTodoCandidate(fresh,Date.now(),candidate.key);
        if(!current || current.key!==candidate.key){await client.from("phone_role_push_profiles").update({claimed_until:null}).eq("target",profile.target).eq("role_id",profile.role_id);continue;}
        Object.assign(profile,fresh);
      }
      const automationDelivered = decision.kind === "message" && !await stardewSessionActive(client, profile)
        ? await persistAndPush(client, url, profile, decision.body, candidate.kind === "ownerTodo" ? `automation:${candidate.key}` : `automation:${candidate.kind}`, `automation:${profile.target}:${profile.role_id}:${candidate.key}`)
        : false;
      if (!automationDelivered) {
        await client.from("phone_role_push_profiles").update({ claimed_until: null }).eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      automationSent += 1;
      const oldState = profile.automation_state && typeof profile.automation_state === "object" ? profile.automation_state as Record<string, unknown> : {};
      const runs = oldState.runs && typeof oldState.runs === "object" ? { ...(oldState.runs as Record<string, unknown>) } : {};
      runs[candidate.key] = new Date().toISOString();
      const clock = localClock(String(automationConfig.timezone || profile.timezone || "Asia/Shanghai"));
      const nextState: Record<string, unknown> = { ...oldState, runs, lastKind: candidate.kind, lastAt: new Date().toISOString() };
      if (candidate.kind === "absenceBattery") {
        nextState.absenceBatteryAt = new Date().toISOString();
        nextState.absenceBatteryDay = clock.day;
        nextState.absenceBatteryCount = String(oldState.absenceBatteryDay || "") === clock.day ? Number(oldState.absenceBatteryCount || 0) + 1 : 1;
      }
      await client.from("phone_role_push_profiles").update({ automation_state: nextState, claimed_until: null, ...(candidate.kind === "preciseTime" ? { next_due_at: new Date(Date.now() + 60_000).toISOString() } : {}) }).eq("target", profile.target).eq("role_id", profile.role_id);
    }

    const { data: due, error } = await client.rpc("phone_role_push_claim_due", { p_limit: 20 });
    if (error) throw error;
    const profiles = Array.isArray(due) ? due : [];
    let sent = 0, silent = 0, unavailable = 0;
    const unavailableReasons: Record<string, number> = {};
    for (const profile of profiles) {
      const { data: freshProfile } = await client.from("phone_role_push_profiles")
        .select("*").eq("target", profile.target).eq("role_id", profile.role_id).maybeSingle();
      if (!freshProfile) {
        await client.from("phone_role_push_profiles").update({ claimed_until: null, updated_at: new Date().toISOString() })
          .eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      Object.assign(profile, freshProfile);
      if (await stardewSessionActive(client, profile)) {
        await client.from("phone_role_push_profiles").update({
          claimed_until: null, next_due_at: new Date(Date.now() + 60_000).toISOString(),
        }).eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      const earlyAppState = profile.automation_state && typeof profile.automation_state === "object"
        ? profile.automation_state as Record<string, unknown> : {};
      const earlyInspect = earlyAppState.appInspect && typeof earlyAppState.appInspect === "object"
        ? earlyAppState.appInspect as Record<string, unknown> : null;
      /* A device lock already happened (or failed) outside the ordinary
         proactive-message cadence.  Its truthful result must not be stranded
         behind the 30-minute idle gate or the ordinary daily message limit. */
      if (earlyInspect?.stage === "awaiting_lock") {
        if (profileTemporarilySuspended(freshProfile)) {
          await client.from("phone_role_push_profiles").update({
            claimed_until: null, next_due_at: nextDue(profile, 1), updated_at: new Date().toISOString(),
          }).eq("target", profile.target).eq("role_id", profile.role_id);
          continue;
        }
        const commandId = String(earlyInspect.commandId || "");
        const command = commandId
          ? (await client.from("phone_companion_commands").select("id,status,created_at,result").eq("id", commandId).eq("target", profile.target).maybeSingle()).data
          : null;
        const commandStatus = String(command?.status || "");
        const elapsed = Date.now() - snapshotTime(command?.created_at || earlyInspect.startedAt);
        const receiptLink = commandStatus === "completed"
          ? (await client.from("phone_companion_links").select("snapshot").eq("target", profile.target).maybeSingle()).data : null;
        const completed = commandStatus === "completed" && snapshotApps((receiptLink?.snapshot || {}) as Record<string, unknown>)
          .some(app => String(app.id || "") === String(earlyInspect.appId || "") && app.locked === true);
        const failed = commandStatus === "completed" && !completed || ["failed", "expired", "canceled", "superseded"].includes(commandStatus) || elapsed >= 15 * 60_000;
        if (!completed && !failed) {
          await client.from("phone_role_push_profiles").update({
            claimed_until: null, next_due_at: nextDue(profile, 1), updated_at: new Date().toISOString(),
          }).eq("target", profile.target).eq("role_id", profile.role_id);
          continue;
        }
        const outcomeBody = String(completed ? earlyInspect.body || "" : earlyInspect.failureBody || "").trim();
        if (outcomeBody) {
          sent += await persistAndPush(
            client, url, profile, outcomeBody, completed ? "app-lock" : "app-lock-failed",
            `app-lock:${commandId || String(earlyInspect.startedAt || "missing")}`,
          ) ? 1 : 0;
        }
        await client.from("phone_role_push_profiles").update({
          claimed_until: null, automation_state: { ...earlyAppState, appInspect: null },
          next_due_at: nextDue(profile, 90), updated_at: new Date().toISOString(),
        }).eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      if (!freshProfile.enabled || !activityQuietForThirtyMinutes(freshProfile) || !profileQuietPeriodEnded(freshProfile) || Date.parse(String(freshProfile.next_due_at || "")) > Date.now()) {
        await client.from("phone_role_push_profiles").update({ claimed_until: null, updated_at: new Date().toISOString() })
          .eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      if (profileTemporarilySuspended(freshProfile)) {
        await client.from("phone_role_push_profiles").update({
          claimed_until: null,
          next_due_at: new Date(Date.now() + 10 * 60_000).toISOString(),
          updated_at: new Date().toISOString(),
        }).eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      const automationConfig = profile.automation_config && typeof profile.automation_config === "object"
        ? profile.automation_config as Record<string, unknown> : {};
      const clock = localClock(profile.timezone);
      const count = profile.daily_day === clock.day ? Number(profile.daily_count || 0) : 0;
      const start = Number(profile.start_hour ?? 9), end = Number(profile.end_hour ?? 23);
      const inside = start === end ? true : start < end ? clock.hour >= start && clock.hour < end : clock.hour >= start || clock.hour < end;
      if (!inside || count >= Number(profile.daily_limit || 2)) {
        await client.from("phone_role_push_profiles").update({
          claimed_until: null,
          daily_day: clock.day,
          daily_count: count,
          next_due_at: nextDue(profile, inside ? 180 : 60),
          updated_at: new Date().toISOString(),
        }).eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }

      const appDayCount = String(profile.app_watch_day || "") === clock.day ? Number(profile.app_watch_count || 0) : 0;
      const appLimit = Math.max(0, Math.min(5, Number(profile.app_watch_daily_limit || 0)));
      const appState = profile.automation_state && typeof profile.automation_state === "object"
        ? profile.automation_state as Record<string, unknown> : {};
      const inspect = appState.appInspect && typeof appState.appInspect === "object"
        ? appState.appInspect as Record<string, unknown> : null;
      const roleAppLockEnabled = automationConfig.roleAppLockEnabled === true;
      if (inspect?.stage === "awaiting") {
        const link = (await client.from("phone_companion_links").select("snapshot").eq("target", profile.target).maybeSingle()).data;
        const snapshot = (link?.snapshot || {}) as Record<string, unknown>;
        const captured = snapshotScreenTime(snapshot);
        const started = snapshotTime(inspect.startedAt), requested = snapshotTime(inspect.requestedAt || inspect.startedAt);
        const detected = captured >= requested && Date.now() - captured <= 5 * 60_000
          ? appWatchDetected(snapshot, (inspect.baseline || {}) as Record<string, unknown>) : null;
        if (detected) {
          const instruction = roleAppLockEnabled
            ? "你刚按自己的意愿查看了用户此刻正在使用的一个已授权App。必须根据本人性格和当前上下文在提醒或锁定中自主二选一，不能不处理。只依据真实软件名和本次新增使用量，不能编造App里的具体内容。"
            : "你刚按自己的意愿查看了用户此刻正在使用的一个已授权App。角色锁定开关关闭，本轮必须选择提醒并发出自然消息，不能保持安静，也绝不能声称已经锁定。只依据真实软件名和本次新增使用量，不能编造App里的具体内容。";
          const context = `用户当前在使用：${detected.name}\n本次观察窗口新增使用：${Math.max(1, Math.round((detected.used - detected.before) / 60))}分钟`;
          const recentRows = (await client.from("phone_role_push_outbox").select("body").eq("target", profile.target).eq("role_id", profile.role_id).order("created_at", { ascending: false }).limit(6)).data || [];
          const decision = await roleMessage(
            profile,
            recentRows.map((row) => String(row.body || "")),
            instruction,
            context,
            false,
            false,
            true,
          );
          if (decision.kind === "message") {
            const appDecisionResult = decision as Record<string, unknown>;
            if (roleAppLockEnabled && appDecisionResult.appAction === "lock") {
              const commandId = await enqueueCompanionCommand(client, String(profile.target), {
                schema: 1, action: "lock", externalAppId: detected.id, externalAppName: detected.name,
                scope: "external", actor: String(profile.role_name || "角色"), by: "role-app-watch",
                createdAt: new Date().toISOString(),
              });
              if (commandId) {
                await client.from("phone_role_push_profiles").update({
                  claimed_until: null, app_watch_day: clock.day, app_watch_count: appDayCount + 1,
                  automation_state: { ...appState, appInspect: {
                    stage: "awaiting_lock", startedAt: new Date().toISOString(), commandId,
                    appId: detected.id, appName: detected.name, body: decision.body,
                    failureBody: String(appDecisionResult.failureBody || ""),
                  } },
                  next_due_at: nextDue(profile, 1), updated_at: new Date().toISOString(),
                }).eq("target", profile.target).eq("role_id", profile.role_id);
                continue;
              }
              sent += await persistAndPush(client, url, profile, String(appDecisionResult.failureBody || ""), "app-lock-failed", `app-lock-failed:${profile.target}:${profile.role_id}:${Date.now()}`) ? 1 : 0;
            } else {
              const reminderBody = appDecisionResult.appAction === "lock" ? String(appDecisionResult.failureBody || "") : decision.body;
              sent += await persistAndPush(client, url, profile, reminderBody, "app-watch", `app-watch:${profile.target}:${profile.role_id}:${Date.now()}`) ? 1 : 0;
            }
          } else {
            await client.from("phone_role_push_profiles").update({
              claimed_until: null, next_due_at: nextDue(profile, 1), updated_at: new Date().toISOString(),
            }).eq("target", profile.target).eq("role_id", profile.role_id);
            continue;
          }
          await client.from("phone_role_push_profiles").update({
            claimed_until: null, app_watch_day: clock.day, app_watch_count: appDayCount + 1,
            automation_state: { ...appState, appInspect: null }, next_due_at: nextDue(profile, 90), updated_at: new Date().toISOString(),
          }).eq("target", profile.target).eq("role_id", profile.role_id);
          continue;
        }
        if (Date.now() - started < 2 * 60_000) {
          const requestedAt = new Date().toISOString();
          const commandId = await enqueueCompanionCommand(client, String(profile.target), {
            schema: 1, action: "view", externalAppId: "", externalAppName: "", scope: "external",
            actor: String(profile.role_name || "角色"), requestedFocus: "刷新当前正在使用的软件", createdAt: requestedAt,
          });
          await client.from("phone_role_push_profiles").update({
            claimed_until: null, next_due_at: nextDue(profile, 1),
            automation_state: { ...appState, appInspect: { ...inspect, requestedAt, commandId, diagnostic: captured >= requested ? "fresh_snapshot_no_usage_delta" : "waiting_for_fresh_snapshot" } },
          }).eq("target", profile.target).eq("role_id", profile.role_id);
          continue;
        }
        await client.from("phone_role_push_profiles").update({ automation_state: { ...appState, appInspect: null } }).eq("target", profile.target).eq("role_id", profile.role_id);
      } else if (profile.app_watch_enabled === true && appLimit > 0 && appDayCount < appLimit && Math.random() < 0.5) {
        const link = (await client.from("phone_companion_links").select("snapshot").eq("target", profile.target).maybeSingle()).data;
        const baselineSnapshot = (link?.snapshot || {}) as Record<string, unknown>;
        const requestedAt = new Date().toISOString();
        const commandId = await enqueueCompanionCommand(client, String(profile.target), {
          schema: 1, action: "view", externalAppId: "", externalAppName: "",
          scope: "external", actor: String(profile.role_name || "角色"), requestedFocus: "当前正在使用的软件",
          createdAt: requestedAt,
        });
        if (commandId) {
          await client.from("phone_role_push_profiles").update({
            claimed_until: null, automation_state: { ...appState, appInspect: { stage: "awaiting", startedAt: requestedAt, requestedAt, commandId, baseline: appUsageMap(baselineSnapshot), diagnostic: "fresh_snapshot_requested" } },
            next_due_at: nextDue(profile, 1), updated_at: new Date().toISOString(),
          }).eq("target", profile.target).eq("role_id", profile.role_id);
          continue;
        }
      }

      const { data: recentRows } = await client.from("phone_role_push_outbox")
        .select("body").eq("target", profile.target).eq("role_id", profile.role_id)
        .order("created_at", { ascending: false }).limit(6);
      const recentBodies = (Array.isArray(recentRows) ? recentRows : [])
        .map((row) => String(row?.body || "").trim()).filter(Boolean);
      const ambientLink = (await client.from("phone_companion_links").select("snapshot")
        .eq("target", profile.target).maybeSingle()).data;
      const ambientFacts = snapshotAmbientFacts(
        profile,
        (ambientLink?.snapshot || {}) as Record<string, unknown>,
      );
      const ambientInstruction = ambientFacts
        ? "最近真实聊天、用户情绪和正在发生的事情永远优先。本次伴生数据只是可选日常背景：只有其中某一项与本轮联系自然相关时，才带入最多一项；否则完全忽略。禁止逐项汇报、硬转话题、反复提醒，也不提系统、监控、读取或后台。"
        : "";
      // PROACTIVE_DAILY_TRIES_V1: a silent or failed try costs a model call but never counted toward
      // daily_limit. Allow at most as many unsent tries per local day as messages; then wait for tomorrow.
      const dayStartIso = new Date(Date.now() - (clock.hour * 60 + clock.minute) * 60_000).toISOString();
      const { count: unsentTries } = await client.from("phone_role_push_attempts")
        .select("id", { count: "exact", head: true })
        .eq("target", profile.target).eq("role_id", profile.role_id)
        .in("outcome", ["silent", "unavailable"]).gte("attempted_at", dayStartIso);
      if (Number(unsentTries || 0) >= Math.max(2, Number(profile.daily_limit || 2))) {
        await client.from("phone_role_push_profiles").update({
          claimed_until: null,
          next_due_at: nextDue(profile, 180),
          updated_at: new Date().toISOString(),
        }).eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      const attemptStartedAt = Date.now();
      const decision = await roleMessage(profile, recentBodies, ambientInstruction, ambientFacts, true, true);
      const { data: latestProfile } = await client.from("phone_role_push_profiles")
        .select("enabled,next_due_at,last_user_at,quiet_until_at,recent_context,memory_context,automation_config,consecutive_unavailable")
        .eq("target", profile.target).eq("role_id", profile.role_id).maybeSingle();
      if (!latestProfile?.enabled || profileTemporarilySuspended(latestProfile) || !activityQuietForThirtyMinutes(latestProfile) || !profileQuietPeriodEnded(latestProfile) || Date.parse(String(latestProfile.next_due_at || "")) > Date.now() || await stardewSessionActive(client, profile)) {
        await recordRolePushAttempt(client, profile, "superseded", "profile-changed-while-generating", attemptStartedAt, String(latestProfile?.next_due_at || "") || null);
        await client.from("phone_role_push_profiles").update({ claimed_until: null, updated_at: new Date().toISOString() })
          .eq("target", profile.target).eq("role_id", profile.role_id);
        continue;
      }
      if (decision.kind !== "message") {
        const attemptedAt = new Date().toISOString();
        let reason = "role-chose-silence";
        let failureCount = 0;
        let nextDueAt = nextDue(profile);
        if (decision.kind === "silent") silent += 1;
        else {
          unavailable += 1;
          reason = String(decision.reason || "unknown").slice(0, 600);
          unavailableReasons[reason] = (unavailableReasons[reason] || 0) + 1;
          failureCount = Math.max(0, Number(latestProfile.consecutive_unavailable || 0)) + 1;
          nextDueAt = nextDue(profile, rolePushFailureWaitMinutes(latestProfile));
        }
        await client.from("phone_role_push_profiles").update({
          claimed_until: null,
          next_due_at: nextDueAt,
          last_attempt_at: attemptedAt,
          last_attempt_outcome: decision.kind,
          last_attempt_reason: reason,
          consecutive_unavailable: failureCount,
          updated_at: attemptedAt,
        }).eq("target", profile.target).eq("role_id", profile.role_id);
        await recordRolePushAttempt(client, profile, decision.kind, reason, attemptStartedAt, nextDueAt);
        continue;
      }
      const body = decision.body;
      const dedupe = `${profile.target}:${profile.role_id}:${clock.day}:${count + 1}`;
      const { data: outbox, error: outboxError } = await client.from("phone_role_push_outbox").upsert({
        target: profile.target,
        role_id: profile.role_id,
        role_name: profile.role_name || "角色",
        body,
        trigger_kind: "scheduled",
        dedupe_key: dedupe,
      }, { onConflict: "dedupe_key", ignoreDuplicates: true }).select("id,push_status,avatar_token").maybeSingle();
      if (outboxError) throw outboxError;
      let outboxRow = outbox;
      if (!outboxRow?.id) {
        const { data: existing, error: existingError } = await client.from("phone_role_push_outbox")
          .select("id,push_status,avatar_token").eq("dedupe_key", dedupe).maybeSingle();
        if (existingError) throw existingError;
        outboxRow = existing;
      }
      const outboxId = String(outboxRow?.id || "");
      let push: { status: string; error: string; diagnostic?: Record<string, unknown> } = {
        status: String(outboxRow?.push_status || "duplicate"),
        error: "",
      };
      if (outboxId && outboxRow?.push_status !== "sent" && outboxRow?.push_status !== "suppressed-metadata") {
        const { data: link } = await client.from("phone_companion_links")
          .select("apns_device_token,apns_environment").eq("target", profile.target).maybeSingle();
        push = await sendAPNs(
          String(link?.apns_device_token || ""), String(link?.apns_environment || "sandbox"),
          String(profile.role_id || ""), String(profile.role_name || "小手机"), body, outboxId,
          avatarURL(url, outboxId, String(outboxRow?.avatar_token || "")),
          await privateShortcutReplyBinding(client, String(profile.target || ""), String(profile.role_id || "")),
        );
        await client.from("phone_role_push_outbox").update({
          push_status: push.status,
          push_error: push.error || null,
          push_diagnostic: push.diagnostic || {},
        }).eq("id", outboxId);
        sent += push.status === "sent" ? 1 : 0;
      }
      const completedAt = new Date().toISOString();
      const nextDueAt = nextDue(profile);
      await client.from("phone_role_push_profiles").update({
        claimed_until: null,
        daily_day: clock.day,
        daily_count: count + 1,
        last_sent_at: completedAt,
        next_due_at: nextDueAt,
        last_attempt_at: completedAt,
        last_attempt_outcome: "message",
        last_attempt_reason: "",
        consecutive_unavailable: 0,
        updated_at: completedAt,
      }).eq("target", profile.target).eq("role_id", profile.role_id);
      await recordRolePushAttempt(client, profile, "message", "", attemptStartedAt, nextDueAt, outboxId, push.status);
    }
    return reply({ ok: true, claimed: profiles.length, sent, backgroundSent, automationSent, silent, unavailable, unavailableReasons });
  } catch (error) {
    return reply({ error: String(error?.message || error) }, 500);
  }
});
