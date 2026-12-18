// Pulls news into public.web_news: Bing News and Google News searches, plus outlet feeds (BBC, Gulf News, The National, drone trade press).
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
const JUNK = /\b(drone shows?|light shows?|fireworks|avengers|laser|stocks?|shares|nasdaq|nyse|warfare|battlefield|swarms?|military|pentagon|army|houthi|attack|defen[cs]e|counter-drone|anti-drone|missiles?|strikes?|weapons?|war|killed|terror\w*|seiz\w*|police|crash\w*|football|crypto|dominance|hegseth|market (size|forecast)|forecast to grow|cagr)\b/i;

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
    if (img) img = img.replace(/^http:\/\//, "https://");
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

// How close an article is to SCOPE: weight, tag, pattern. Title matches count double.
const KW: [number, string, RegExp][] = [
  [6, "Conrad", /conrad/i],
  [5, "Pipelines", /pipelines?/i],
  [4, "Drones", /\b(drones?|uavs?|unmanned|quadcopter)\b/i],
  [4, "Inspection", /inspect/i],
  [4, "Defects", /\b(leaks?|corrosion|cracks?|defects?|anomal)/i],
  [3, "Oil & gas", /\b(oil|gas|refiner|adnoc|aramco|petrol)/i],
  [3, "Gulf", /\b(uae|dubai|abu dhabi|saudi|gulf|qatar|oman|kuwait|bahrain|middle east)\b/i],
  [3, "Thermal", /\b(thermal|infrared)\b/i],
  [2, "AI", /\b(ai|machine learning|computer vision|neural|deep learning)\b/i],
  [2, "Robotics", /robot/i],
  [2, "Students", /\b(students?|school|teens?|youth|pupils?)\b/i],
  [1, "Competitions", /\b(competition|challenge|award|prize|finalists?)\b/i],
  [1, "Regulation", /\b(regulat|gcaa|faa|licen[cs])/i],
];
function rate(title: string, summary: string | null) {
  let score = 0; const tags: string[] = [];
  for (const [w, t, re] of KW) {
    const inT = re.test(title), inS = !!summary && re.test(summary);
    if (inT || inS) { score += w * (inT ? 2 : 1); tags.push(t); }
  }
  return { score, tags };
}

async function ogImage(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(6000) });
    if (!r.ok || !(r.headers.get("content-type") || "").includes("html")) return null;
    const html = (await r.text()).slice(0, 250000);
    const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image(?::src)?)["'][^>]*>/i);
    const c = m && m[0].match(/content=["']([^"']+)["']/i);
    if (!c) return null;
    const abs = new URL(ent(c[1]), r.url).toString().replace(/^http:\/\//, "https://");
    return abs.startsWith("https://") ? abs : null;
  } catch { return null; }
}

// News outlets read directly (checked Dec 2026: these respond; Yahoo only answers a browser user agent; Khaleej Times, Arab News and Arabian Business block us).
const FEEDS: { name: string; url: string; min: number; browser?: boolean }[] = [
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", min: 8 },
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml", min: 8 },
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/business/rss.xml", min: 8 },
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", min: 8 },
  { name: "Gulf News", url: "https://gulfnews.com/feed", min: 7 },
  { name: "Yahoo News", url: "https://news.yahoo.com/rss/", min: 7, browser: true },
  { name: "The National", url: "https://www.thenationalnews.com/arc/outboundfeeds/rss/?outputType=xml", min: 7 },
  { name: "DroneLife", url: "https://www.dronelife.com/feed/", min: 4 },
  { name: "DroneDJ", url: "https://dronedj.com/feed/", min: 4 },
];
// General outlets must hit at least one of these, not just "Dubai" or "students".
const CORE = ["Conrad", "Pipelines", "Drones", "Inspection", "Defects", "Thermal", "Robotics"];
function topicOf(tags: string[]) {
  if (tags.includes("Students")) return "Student teams";
  if (tags.includes("Conrad") || tags.includes("Competitions")) return "Competition";
  if (tags.includes("Gulf") || tags.includes("Oil & gas")) return "Gulf & energy";
  if (tags.includes("Drones") && (tags.includes("Inspection") || tags.includes("Pipelines") || tags.includes("Defects") || tags.includes("Thermal"))) return "Drone inspection";
  return "Tech";
}
const BROWSER_UA = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" };
async function outlet(f: { name: string; url: string; min: number; browser?: boolean }): Promise<Row[]> {
  const r = await fetch(f.url, { headers: f.browser ? BROWSER_UA : UA, signal: AbortSignal.timeout(12000) });
  const xml = await r.text();
  const out: Row[] = [];
  for (const it of items(xml)) {
    const title = strip(tag(it, "title")), summary = strip(tag(it, "description")).slice(0, 300) || null;
    const { score, tags } = rate(title, summary);
    if (score < f.min || !tags.some((t) => CORE.includes(t))) continue;
    const media = it.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["'][^>]*>/i);
    const img = media && /^https?:/.test(media[1]) ? ent(media[1]).replace(/^http:\/\//, "https://") : null;
    const pd = tag(it, "pubDate") || tag(it, "dc:date");
    const link = tag(it, "link") || (it.match(/<guid[^>]*>(https?:[^<]+)<\/guid>/i)?.[1] ?? "");
    if (!link.startsWith("http")) continue;
    out.push({ url: link, title, source: f.name, summary, image_url: img, topic: topicOf(tags), published_at: pd ? new Date(pd).toISOString() : null });
  }
  return out;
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
      const [b, g] = await Promise.all([bing(q, topic).catch(() => [] as Row[]), google(q, topic).catch(() => [] as Row[])]);
      log["bing: " + q] = b.length; log["google: " + q] = g.length;
      for (const x of [...b.slice(0, 15), ...g.slice(0, 12)]) {
        const k = x.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
        if (seenUrl.has(x.url) || seenTitle.has(k) || JUNK.test(x.title)) continue;
        if (x.published_at && new Date(x.published_at).getTime() < cutoff) continue;
        seenUrl.add(x.url); seenTitle.add(k); rows.push(x);
      }
    }
  }
  // Outlets read directly. General outlets only keep stories that score as relevant to SCOPE.
  const feedRows = await Promise.all(FEEDS.map((f) => outlet(f).catch(() => [] as Row[])));
  FEEDS.forEach((f, i) => { log["feed: " + f.name + " " + i] = feedRows[i].length; });
  for (const x of feedRows.flat()) {
    const k = x.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
    if (seenUrl.has(x.url) || seenTitle.has(k) || JUNK.test(x.title)) continue;
    if (x.published_at && new Date(x.published_at).getTime() < cutoff) continue;
    seenUrl.add(x.url); seenTitle.add(k); rows.push(x);
  }
  if (rows.length) {
    const { error } = await db.from("web_news").upsert(rows, { onConflict: "url", ignoreDuplicates: true });
    if (error) return new Response(JSON.stringify({ error: error.message, log }), { status: 500 });
  }
  await db.from("web_news").delete().lt("fetched_at", new Date(cutoff).toISOString());

  // Re-score everything so weight changes apply to old rows too.
  const { data: all } = await db.from("web_news").select("url,title,summary,score,tags");
  let rescored = 0;
  for (const x of all ?? []) {
    const { score, tags } = rate(x.title, x.summary);
    if (score !== x.score || tags.join() !== (x.tags ?? []).join()) {
      await db.from("web_news").update({ score, tags }).eq("url", x.url); rescored++;
    }
  }

  // Fill missing pictures from each article's own preview image.
  const { data: noImg } = await db.from("web_news").select("url").is("image_url", null).eq("og_checked", false)
    .not("url", "like", "https://news.google.com%").order("score", { ascending: false }).limit(30);
  let found = 0;
  await Promise.all((noImg ?? []).map(async (x) => {
    const img = await ogImage(x.url); if (img) found++;
    await db.from("web_news").update({ image_url: img, og_checked: true }).eq("url", x.url);
  }));

  return new Response(JSON.stringify({ added: rows.length, rescored, images: found, log }), { headers: { "content-type": "application/json" } });
});
