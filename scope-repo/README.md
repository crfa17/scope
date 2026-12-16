# SCOPE Mission Control

Team dashboard for the SCOPE Conrad Challenge entry: tasks, uploads, reflections, reminders, black points, news and push notifications.

- `web/` is the website (static, no build step). Deploy this folder (Vercel: set Root Directory to `web`).
- `supabase/schema.sql` is the database schema and security rules (already applied to the SCOPE project).
- `supabase/functions/notify/` sends push notifications; pg_cron calls it every 10 minutes.

Notification keys are stored in the `notify_state` table, which only the server can read. Never commit service-role keys.
