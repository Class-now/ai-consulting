import { EmailMessage } from "cloudflare:email";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

const b64 = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};
// RFC 2047: keep each encoded-word under 75 chars, fold between words.
const encWord = (s) => {
  const chars = Array.from(s);
  const parts = [];
  for (let i = 0; i < chars.length; i += 12) {
    parts.push(`=?UTF-8?B?${b64(chars.slice(i, i + 12).join(""))}?=`);
  }
  return parts.join("\r\n ");
};
const clean = (v, max) => String(v ?? "").replace(/\r\n?/g, "\n").trim().slice(0, max);
const oneLine = (s) => s.replace(/[\r\n]+/g, " ");

async function contact(request, env) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  if (clean(form.get("website"), 200)) return json({ ok: true }); // honeypot

  const name = oneLine(clean(form.get("name"), 100));
  const email = oneLine(clean(form.get("email"), 200));
  const company = oneLine(clean(form.get("company"), 200));
  const message = clean(form.get("message"), 5000);
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "invalid" }, 400);
  }

  const body = [
    `お名前: ${name}`,
    `メール: ${email}`,
    `会社名・屋号: ${company || "（未記入）"}`,
    "",
    "効率化したい業務:",
    message,
    "",
    `送信日時: ${new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })}`,
  ].join("\n");

  const msgId = `<${crypto.randomUUID()}@shotarotakakura.com>`;
  const raw = [
    `From: ${encWord("相談フォーム")} <${env.MAIL_FROM}>`,
    `To: <${env.MAIL_TO}>`,
    `Reply-To: <${email}>`,
    `Subject: ${encWord(`【相談】${name}${company ? `（${company}）` : ""}`)}`,
    `Message-ID: ${msgId}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(body).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");

  try {
    await env.MAIL.send(new EmailMessage(env.MAIL_FROM, env.MAIL_TO, raw));
  } catch (e) {
    console.error("send failed", e && e.message);
    return json({ ok: false, error: "send_failed" }, 502);
  }
  return json({ ok: true });
}

// 作品集の実体は Class-now/portfolio（GitHub Pages）。/portfolio/ 以下をそのまま中継する。
async function portfolio(request, env, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  }
  const headers = new Headers();
  for (const h of ["accept", "range", "if-range", "if-none-match", "if-modified-since"]) {
    const v = request.headers.get(h);
    if (v) headers.set(h, v);
  }
  const origin = env.PORTFOLIO_ORIGIN;
  const upstream = await fetch(origin + url.pathname + url.search, {
    method: request.method,
    headers,
    redirect: "manual",
  });
  if (upstream.status === 404) return env.ASSETS.fetch(request);
  const res = new Response(upstream.body, upstream);
  const location = res.headers.get("location");
  if (location) {
    const to = new URL(location, origin + url.pathname);
    if (to.host === new URL(origin).host) res.headers.set("location", to.pathname + to.search);
  }
  return res;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.shotarotakakura.com") {
      url.hostname = "shotarotakakura.com";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/api/contact") {
      if (request.method !== "POST") return json({ ok: false }, 405);
      return contact(request, env);
    }
    if (url.pathname === "/portfolio") {
      url.pathname = "/portfolio/";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname.startsWith("/portfolio/")) return portfolio(request, env, url);
    return env.ASSETS.fetch(request);
  },
};
