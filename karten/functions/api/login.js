import {makeCookie} from "../_middleware.js";

export async function onRequestPost({request, env}) {
  let body = {};
  try { body = await request.json(); } catch {}
  // small delay against guessing
  await new Promise(r => setTimeout(r, 400));
  if (!env.PASSWORD || typeof body.password !== "string" || body.password.trim() !== env.PASSWORD) {
    return new Response(JSON.stringify({ok: false}), {status: 403, headers: {"content-type": "application/json"}});
  }
  return new Response(JSON.stringify({ok: true}), {headers: {"content-type": "application/json", "set-cookie": await makeCookie(env)}});
}
