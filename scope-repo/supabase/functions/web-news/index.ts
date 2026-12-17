// Pulls news from public RSS feeds (Bing News, Google News fallback) into public.web_news.
// Called by pg_cron every 3 hours with the same x-cron-secret as the notify function.
import { createClient } from "npm:@supabase/supabase-js@2";

const TOPICS: Record<string, string[]> = {
  "Student teams": ["\"Conrad Challenge\" team", "\"Conrad Challenge\" students", "students invent drone", "high school students innovation award", "student team STEM invention"],
  "Competition": ["\"Conrad Challenge\"", "\"Conrad Foundation\"", "student innovation competition", "student entrepreneurship competition"],
  "Drone inspection": ["drone pipeline inspection", "drone inspection AI", "pipeline leak detection drone", "industrial drone inspection", "drone thermal inspection"],
  "Gulf & energy": ["UAE pipeline inspection", "ADNOC AI inspection", "Saudi Aramco drones inspection", "oil and gas drone inspection Middle East", "UAE drone regulation"],
  "Tech": ["inspection robotics", "computer vision defect detection", "drone autonomy research", "predictive maintenance AI pipelines"],
};
// Drop off-topic results: light shows, war, markets.
const JUNK = /\b(drone shows?|light shows?|fireworks|avengers|laser|stocks?|shares|nasdaq|nyse|warfare|battlefield|swarms?|military|pentagon|army|houthi|attack|defen[cs]e|counter-drone|anti-drone|missile|strike|market (size|forecast)|forecast to grow|cagr)\b/i;

const ent = (s = "") =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, "&");
const tag = (x: string, t: string) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, "i")); return m ? ent(m[1]).trim() : ""; };
const strip = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const items = (xml: string) => xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
const UA = { "user-agent": "Mozilla/5.0 (compatible; SCOPE-team-dashboard/1.0)" };

type Row = { url: string; title: string; source: string | null; summary: string | null; image_url: string | null; topic: string; published_at: string | null };

async function bing(q: string, topic: string): Promise<Row[]> {
  const r = await fetch(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&mkt=en-US`, { headers: UA });
  const xml = await r.text();
  return items(xml).map((it) => {
    let link = tag(it, "link");
    try { const u = new URL(link); const real = u.searchParams.get("url"); if (real) link = real; } catch { /* keep */ }
    let img = tag(it, "News:Image") || null;
    if (img && img.startsWith("/")) img = "https://www.bing.com" + img;
    if (img && img.includes("bing.com/th")) img += (img.includes("?") ? "&" : "?") + "w=600&h=340&c=7";
    const pd = tag(it, "pubDate");
    return { url: link, title: strip(tag(it, "title")), source: tag(it, "News:Source") || null, summary: strip(tag(it, "description")).slice(0, 300) || null, image_url: img, topic, published_at: pd ? new Date(pd).toISOString() : null };
  }).filter((x) => x.url.startsWith("http") && x.title);
}

async function google(q: string, topic: string): Promise<Row[]> {
  const r = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:30d")}&hl=en-US&gl=US&ceid=US:en`, { headers: UA });
  const xml = await r.text();
  return items(xml).map((it) => {
    const source = tag(it, "source") || null;
    let title = strip(tag(it, "title"));
    if (source && title.endsWith(" - " + source)) title = title.slice(0, -(source.length + 3));
    const pd = tag(it, "pubDate");
    return { url: tag(it, "link"), title, source, summary: null, image_url: null, topic, published_at: pd ? new Date(pd).toISOString() : null };
  }).filter((x) => x.url.startsWith("http") && x.title);
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: s } = await db.from("notify_state").select("v").eq("k", "cron_secret").maybeSingle();
  if (!s?.v || req.headers.get("x-cron-secret") !== s.v) return new Response("forbidden", { status: 403 });

  const rows: Row[] = [];
  const seenUrl = new Set<string>(), seenTitle = new Set<string>();
  const cutoff = Date.now() - 45 * 864e5;
  const log: Record<string, number> = {};
  for (const [topic, qs] of Object.entries(TOPICS)) {
    for (const q of qs) {
      let got: Row[] = [];
      try { got = await bing(q, topic); } catch { /* fall through */ }
      if (!got.length) { try { got = await google(q, topic); } catch { /* skip */ } }
      log[q] = got.length;
      for (const x of got.slice(0, 15)) {
        const k = x.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
        if (seenUrl.has(x.url) || seenTitle.has(k) || JUNK.test(x.title)) continue;
        if (x.published_at && new Date(x.published_at).getTime() < cutoff) continue;
        seenUrl.add(x.url); seenTitle.add(k); rows.push(x);
      }
    }
  }
  if (rows.length) {
    const { error } = await db.from("web_news").upsert(rows, { onConflict: "url", ignoreDuplicates: true });
    if (error) return new Response(JSON.stringify({ error: error.message, log }), { status: 500 });
  }
  await db.from("web_news").delete().lt("fetched_at", new Date(cutoff).toISOString());
  return new Response(JSON.stringify({ added: rows.length, log }), { headers: { "content-type": "application/json" } });
});
