// Password gate for card data and API. The page shell (/, /index.html) is public:
// it holds no words or progress. Set the PASSWORD secret in the Pages project.
const COOKIE = "wk";
const YEAR = 365 * 24 * 3600;

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret + "|wortkarten"),
    {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, c => ({"+": "-", "/": "_", "=": ""}[c]));
}
function safeEq(a, b) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function isAuthed(request, env) {
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)wk=([^;]+)/);
  if (!m || !env.PASSWORD) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEq(sig, await hmac(env.PASSWORD, exp));
}
export async function makeCookie(env) {
  const exp = String(Math.floor(Date.now() / 1000) + YEAR);
  const v = exp + "." + await hmac(env.PASSWORD, exp);
  return `${COOKIE}=${encodeURIComponent(v)}; Max-Age=${YEAR}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

export async function onRequest({request, env, next}) {
  const path = new URL(request.url).pathname;
  if (path === "/" || path === "/index.html") {
    // always fetch the newest page shell, so new features show up without clearing the cache
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set("cache-control", "no-store, max-age=0");
    return out;
  }
  if (path === "/api/login" || path === "/favicon.ico") return next();
  if (path === "/api/worker") return next(); // PC worker: own token check in api/worker.js
  if (await isAuthed(request, env)) {
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set("cache-control", "private, no-store");
    return out;
  }
  return new Response(JSON.stringify({error: "auth"}), {status: 401, headers: {"content-type": "application/json"}});
}
