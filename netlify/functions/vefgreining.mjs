// Vefgreining innst: sækir forsíðu vefs sem gestur slær inn og gerir fljótlegar prófanir
// (HTTPS, titill, lýsing, fyrirsögn, sími, tungumál, deilimynd, sitemap, robots o.fl.).
// Google PageSpeed er keyrt í vafranum sjálfum, því það tekur lengri tíma en fallið má taka.
// Fallið skilar þess vegna líka PageSpeed-lyklinum úr umhverfisbreytu, ef hann er til.
// Lykillinn er opinber í eðli sínu og á að vera takmarkaður við innst.is í Google Cloud.

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const HAMARK_BAETI = 3 * 1024 * 1024;
const TIMI_SIDA = 6500;
const TIMI_AUKA = 3000;
const UA = "Mozilla/5.0 (compatible; innst-vefgreining/1.0; +https://innst.is/#vefgreining)";

function svar(gogn, stada = 200) {
  return new Response(JSON.stringify(gogn), {
    status: stada,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function einkaIp(ip) {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const s = ip.toLowerCase();
  if (s.startsWith("::ffff:")) return einkaIp(s.slice(7));
  return s === "::" || s === "::1" || s.startsWith("fc") || s.startsWith("fd") ||
    s.startsWith("fe8") || s.startsWith("fe9") || s.startsWith("fea") || s.startsWith("feb") || s.startsWith("ff");
}

async function leyfdSlod(u) {
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  if (u.username || u.password) return false;
  if (u.port && u.port !== "80" && u.port !== "443") return false;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") return false;
  try {
    const ip = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    return ip.length > 0 && ip.every((x) => !einkaIp(x.address));
  } catch {
    return false;
  }
}

// Fylgir tilvísunum sjálft (mest 5) og athugar hvert stökk, svo ekki sé hægt að vísa á innri vélar.
async function saekja(slod, timi, lesaMeginmal) {
  let u = new URL(slod);
  const stokk = [];
  const merki = AbortSignal.timeout(timi);
  for (let i = 0; i < 6; i++) {
    if (!(await leyfdSlod(u))) throw new Error("oleyfd");
    const t0 = Date.now();
    const r = await fetch(u, { redirect: "manual", signal: merki, headers: { "user-agent": UA, accept: "text/html,*/*;q=0.8", "accept-language": "is,en;q=0.8" } });
    const ms = Date.now() - t0;
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      stokk.push(u.href);
      u = new URL(r.headers.get("location"), u);
      try { await r.body?.cancel(); } catch {}
      continue;
    }
    let texti = "";
    let baeti = 0;
    if (lesaMeginmal && r.body) {
      const lesari = r.body.getReader();
      const hlutar = [];
      for (;;) {
        const { done, value } = await lesari.read();
        if (done) break;
        baeti += value.length;
        if (baeti > HAMARK_BAETI) { try { await lesari.cancel(); } catch {} break; }
        hlutar.push(value);
      }
      texti = new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(hlutar));
    } else {
      try { await r.body?.cancel(); } catch {}
    }
    return { url: u.href, stada: r.status, ms, haus: r.headers, texti, baeti, stokk };
  }
  throw new Error("of-margar-tilvisanir");
}

const finna = (re, s) => (s.match(re) || [])[1]?.replace(/\s+/g, " ").trim() || "";
const meta = (html, nafn) =>
  finna(new RegExp(`<meta[^>]+(?:name|property)=["']${nafn}["'][^>]*content=["']([^"']*)["']`, "i"), html) ||
  finna(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${nafn}["']`, "i"), html);

function greina(sida, robots, sitemap) {
  const h = sida.texti;
  const titill = finna(/<title[^>]*>([\s\S]*?)<\/title>/i, h);
  const lysing = meta(h, "description");
  const h1 = (h.match(/<h1[\s>]/gi) || []).length;
  const myndir = h.match(/<img\b[^>]*>/gi) || [];
  const anAlt = myndir.filter((m) => !/\balt\s*=/i.test(m)).length;
  const robotsMeta = meta(h, "robots");
  return {
    https: sida.url.startsWith("https://"),
    stada: sida.stada,
    svartimiMs: sida.ms,
    staerdKb: Math.round(sida.baeti / 1024),
    tilvisanir: sida.stokk.length,
    titill,
    titillLengd: titill.length,
    lysing,
    lysingLengd: lysing.length,
    h1,
    viewport: /<meta[^>]+name=["']viewport["']/i.test(h),
    tungumal: finna(/<html[^>]*\blang=["']([^"']+)["']/i, h),
    canonical: /<link[^>]+rel=["']canonical["']/i.test(h),
    ogMynd: Boolean(meta(h, "og:image")),
    ogTitill: Boolean(meta(h, "og:title")),
    favicon: /<link[^>]+rel=["'][^"']*icon[^"']*["']/i.test(h),
    skipulagdGogn: /application\/ld\+json/i.test(h),
    noindex: /noindex/i.test(robotsMeta) || /noindex/i.test(sida.haus.get("x-robots-tag") || ""),
    myndir: myndir.length,
    myndirAnAlt: anAlt,
    simanumer: /href=["']tel:/i.test(h),
    netfang: /href=["']mailto:/i.test(h),
    form: /<form\b/i.test(h),
    robotsTxt: robots,
    sitemap,
    hsts: Boolean(sida.haus.get("strict-transport-security")),
    framleidandi: (sida.haus.get("x-powered-by") || meta(h, "generator") || "").slice(0, 60),
  };
}

export default async (req) => {
  if (req.method !== "POST") return svar({ villa: "Aðeins POST." }, 405);
  let inn;
  try { inn = await req.json(); } catch { return svar({ villa: "Ógild beiðni." }, 400); }

  let texti = String(inn?.slod || "").trim().slice(0, 300);
  if (!texti) return svar({ villa: "Sláðu inn vefslóð." }, 400);
  if (!/^https?:\/\//i.test(texti)) texti = "https://" + texti;
  let u;
  try { u = new URL(texti); } catch { return svar({ villa: "Þetta lítur ekki út eins og vefslóð." }, 400); }
  u.hash = "";
  if (!(await leyfdSlod(u))) return svar({ villa: "Við finnum ekki þennan vef. Athugaðu stafsetninguna." }, 400);

  const rot = `${u.protocol}//${u.host}`;
  const auka = (slod) => saekja(slod, TIMI_AUKA, false).then((r) => r.stada >= 200 && r.stada < 300).catch(() => false);

  let sida;
  const [s, robots, sitemap] = await Promise.all([
    saekja(u.href, TIMI_SIDA, true).catch(async (e) => {
      // Ef https virkar ekki, prófa http svo við getum sagt frá því.
      if (u.protocol === "https:" && e.message !== "oleyfd") {
        const http = new URL(u.href); http.protocol = "http:";
        return saekja(http.href, TIMI_SIDA - 2000, true).catch(() => null);
      }
      return null;
    }),
    auka(rot + "/robots.txt"),
    auka(rot + "/sitemap.xml"),
  ]);
  sida = s;
  if (!sida) return svar({ villa: "Vefurinn svaraði ekki. Athugaðu slóðina eða reyndu aftur eftir smá stund." }, 422);
  if (sida.stada >= 400) return svar({ villa: `Vefurinn svaraði með villu (${sida.stada}).` }, 422);

  return svar({
    slod: sida.url,
    len: new URL(sida.url).hostname.replace(/^www\./, ""),
    profanir: greina(sida, robots, sitemap),
    psiLykill: Netlify.env.get("PAGESPEED_API_KEY") || "",
  });
};

export const config = { path: "/api/vefgreining" };
