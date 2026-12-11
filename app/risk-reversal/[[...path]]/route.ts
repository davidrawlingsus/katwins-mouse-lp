// Preview hosting only: the risk-reversal report at katwins.com/risk-reversal, not part of the LP.
// Files live in report/risk-reversal (outside public/), so they're only reachable through this
// handler. Open it with ?key=<RISK_REVERSAL_KEY>: that sets a cookie and redirects to the clean URL.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROOT = path.join(process.cwd(), "report", "risk-reversal");
const COOKIE = "rr_key";
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png" };
const HEADERS = { "X-Robots-Tag": "noindex, nofollow, noarchive", "Referrer-Policy": "no-referrer" };

function matches(given: string | null | undefined): boolean {
  const key = process.env.RISK_REVERSAL_KEY;
  if (!key || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

function cookie(req: Request): string | undefined {
  const raw = req.headers.get("cookie") ?? "";
  return raw.split(/;\s*/).find((c) => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
}

const LOCKED = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Private page</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.5 system-ui,sans-serif;background:#fbfaf6;color:#231f20;padding:0 16px}form{display:grid;gap:10px;max-width:340px}input,button{font:inherit;padding:8px 10px;border:1px solid #231f20;background:#fff;color:inherit}button{background:#231f20;color:#fff;cursor:pointer}</style></head>
<body><form method="get" action="/risk-reversal"><strong>This page is private.</strong><span>Open it with the link you were sent, or enter the key.</span><label for="key">Key</label><input id="key" name="key" autocomplete="off" required><button type="submit">Open</button></form></body></html>`;

export async function GET(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const url = new URL(req.url);
  const given = url.searchParams.get("key");

  if (given !== null) {
    if (!matches(given)) return new Response(LOCKED, { status: 401, headers: { ...HEADERS, "Content-Type": TYPES[".html"] } });
    return new Response(null, {
      status: 302,
      headers: {
        ...HEADERS,
        Location: "/risk-reversal",
        "Set-Cookie": `${COOKIE}=${encodeURIComponent(given)}; Path=/; Max-Age=7776000; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  const c = cookie(req);
  if (!matches(c ? decodeURIComponent(c) : undefined)) {
    return new Response(LOCKED, { status: 401, headers: { ...HEADERS, "Content-Type": TYPES[".html"] } });
  }

  const parts = (await ctx.params).path ?? [];
  const file = path.normalize(path.join(ROOT, ...(parts.length ? parts : ["index.html"])));
  const type = TYPES[path.extname(file)];
  if (!file.startsWith(ROOT + path.sep) || !type) return new Response("Not found", { status: 404, headers: HEADERS });

  try {
    const body = await readFile(file);
    const cache = type.startsWith("text/html") ? "private, no-store" : "private, max-age=86400";
    return new Response(body, { headers: { ...HEADERS, "Content-Type": type, "Cache-Control": cache } });
  } catch {
    return new Response("Not found", { status: 404, headers: HEADERS });
  }
}
