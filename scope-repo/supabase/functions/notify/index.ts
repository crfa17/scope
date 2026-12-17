// SCOPE Mission Control: sends push notifications. Called every 10 minutes by pg_cron.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const DIGEST_UTC_HOUR = 4; // 8:00 AM Dubai

Deno.serve(async (req) => {
  const sb = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const { data: kv } = await sb.from("notify_state").select("k,v").in("k", ["cron_secret", "vapid_public", "vapid_private", "vapid_subject"]);
  const K = Object.fromEntries((kv ?? []).map((r) => [r.k, r.v]));
  if (!K.cron_secret || req.headers.get("x-cron-secret") !== K.cron_secret) return new Response("unauthorised", { status: 401 });
  webpush.setVapidDetails(K.vapid_subject || "mailto:scope.team@example.com", K.vapid_public, K.vapid_private);

  const { data: profiles } = await sb.from("profiles").select("id,name,is_lead");
  const { data: subs } = await sb.from("push_subs").select("*");
  const byName = new Map((profiles ?? []).map((p) => [p.name, p]));
  const log: string[] = [];

  async function push(userIds: string[], title: string, body: string, tag?: string) {
    for (const s of (subs ?? []).filter((s) => userIds.includes(s.user_id))) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, tag }));
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sb.from("push_subs").delete().eq("id", s.id);
        log.push(`push failed ${code}`);
      }
    }
  }
  const idsFor = (who: string) => who === "Everyone" ? (profiles ?? []).map((p) => p.id) : byName.get(who) ? [byName.get(who)!.id] : [];
  const all = (profiles ?? []).map((p) => p.id);

  // 1. reminders that are due
  const { data: rems } = await sb.from("reminders").select("*").eq("sent", false).eq("done", false).lte("remind_at", new Date().toISOString());
  for (const r of rems ?? []) { await push([r.user_id], "Reminder", r.text, "rem-" + r.id); await sb.from("reminders").update({ sent: true }).eq("id", r.id); }

  // 2. newly assigned tasks
  const { data: newTasks } = await sb.from("tasks").select("*").eq("notified", false);
  for (const t of newTasks ?? []) { await push(idsFor(t.assignee), "New task", t.title + (t.due ? ` (due ${t.due})` : ""), "task-" + t.id); await sb.from("tasks").update({ notified: true }).eq("id", t.id); }

  // 3. black points
  const { data: bps } = await sb.from("black_points").select("*").eq("notified", false);
  for (const b of bps ?? []) { await push(idsFor(b.member), "Black point received", b.reason, "bp-" + b.id); await sb.from("black_points").update({ notified: true }).eq("id", b.id); }

  // 4. news
  const { data: news } = await sb.from("news").select("*").eq("notified", false);
  for (const n of news ?? []) { await push(all, "Conrad news", n.title, "news-" + n.id); await sb.from("news").update({ notified: true }).eq("id", n.id); }

  // 5. chat: @mentions and thread replies
  const { data: posts } = await sb.from("posts").select("id,author,body,parent_id,channel").eq("notified", false);
  const CH: Record<string, string> = { general: "General", software: "Software", algorithm: "Algorithm", cad: "CAD", business: "Business" };
  for (const p of posts ?? []) {
    const notify = new Set<string>();
    const mentioned = [...p.body.matchAll(/@(\w+)/g)].map((m) => m[1].toLowerCase());
    if (mentioned.some((m) => m === "team" || m === "everyone")) all.forEach((id) => notify.add(id));
    for (const pr of profiles ?? []) if (mentioned.includes(pr.name.toLowerCase())) notify.add(pr.id);
    const me = byName.get(p.author)?.id;
    const where = "#" + (CH[p.channel] ?? "General");
    const text = p.body.length > 140 ? p.body.slice(0, 137) + "..." : p.body || "Sent a file";
    if (me) notify.delete(me);
    if (notify.size) await push([...notify], `${p.author} mentioned you in ${where}`, text, "chat-" + p.id);
    if (p.parent_id) {
      const { data: thread } = await sb.from("posts").select("author").or(`id.eq.${p.parent_id},parent_id.eq.${p.parent_id}`);
      const others = [...new Set((thread ?? []).map((t) => byName.get(t.author)?.id).filter((id): id is string => !!id && id !== me && !notify.has(id)))];
      if (others.length) await push(others, `${p.author} replied in a thread in ${where}`, text, "chat-" + p.id);
    }
    await sb.from("posts").update({ notified: true }).eq("id", p.id);
  }

  // 6. morning digest, once a day
  const now = new Date();
  const dubaiDate = new Date(now.getTime() + 4 * 3600e3).toISOString().slice(0, 10);
  const { data: st } = await sb.from("notify_state").select("v").eq("k", "digest").maybeSingle();
  const dubaiHour = new Date(now.getTime() + 4 * 3600e3).getUTCHours();
  if (dubaiHour >= DIGEST_UTC_HOUR + 4 && st?.v !== dubaiDate) {
    await sb.from("notify_state").upsert({ k: "digest", v: dubaiDate });
    const { data: open } = await sb.from("tasks").select("*").neq("status", "Done");
    const tomorrow = new Date(now.getTime() + 28 * 3600e3).toISOString().slice(0, 10);
    for (const p of profiles ?? []) {
      const mine = (open ?? []).filter((t) => t.assignee === p.name || t.assignee === "Everyone");
      const late = mine.filter((t) => t.due && t.due < dubaiDate), soon = mine.filter((t) => t.due && t.due >= dubaiDate && t.due <= tomorrow);
      const parts = [];
      if (late.length) parts.push(`${late.length} overdue: ${late.map((t) => t.title).join(", ")}`);
      if (soon.length) parts.push(`Due soon: ${soon.map((t) => t.title).join(", ")}`);
      if (p.is_lead) { const teamLate = (open ?? []).filter((t) => t.due && t.due < dubaiDate).length; if (teamLate) parts.push(`Team: ${teamLate} overdue tasks`); }
      if (parts.length) await push([p.id], "SCOPE today", parts.join(" · "), "digest");
    }
  }
  return new Response(JSON.stringify({ ok: true, log }), { headers: { "content-type": "application/json" } });
});
