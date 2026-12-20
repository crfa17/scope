# SCOPE website: checklist, stack, workflow

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Astro 7** (static output) | Shared layout/nav/footer without a JS framework. Ships plain HTML, fast on iPad/mobile. |
| Styling | Plain CSS with custom properties (`src/styles/global.css`) | One file of brand tokens. No Tailwind setup to learn tonight. |
| Interactivity | Vanilla JS in `<script>` tags inside components | Contour background and bandwidth demo need no React. |
| Fonts | Self-hosted via `@fontsource`: Space Grotesk, Inter, IBM Plex Mono | No Google Fonts request, no layout shift. |
| Page transitions | Native CSS cross-document View Transitions | Smooth fades in Chrome/Edge/Safari, zero JS, falls back to normal navigation. |
| Content | `src/data/*.ts` (team, timeline, milestones, collaboration asks) | Teammates edit one file to update a page. |
| Hosting | Vercel or Netlify (free), connect the Git repo | Push to deploy, free HTTPS, custom domain later. |
| Contact | `mailto:` link + a form that opens the visitor's mail app | No backend, no spam inbox to maintain. Swap in Formspree later if needed. |

## Folder map

```
public/brand/          logo files + favicon
src/styles/global.css  brand tokens, type scale, layout utilities
src/layouts/Base.astro head, nav, footer, contour background
src/components/        Wordmark, Nav, Footer, Topo (canvas), BandwidthDemo, Pipeline, PageHeader
src/data/              site.ts, team.ts, progress.ts, collaborate.ts  ← edit these
src/pages/             index, technology, progress, about, collaborate, contact
```

## Checklist

### Priority 1 (tonight)
- [x] Brand tokens: Obsidian #080808, Graphite #181818, Silver #888888, White #F8F8F8
- [x] Vector SCOPE wordmark (no shadows) + square "S" favicon
- [x] Animated topographic contour background (slow, pauses off-screen, static with reduced motion)
- [x] Nav (desktop + mobile menu) and footer
- [x] Home: hero → problem → introducing SCOPE → how it works → interactive demo → applications → impact → collaborate CTA
- [x] Technology: architecture, CV pipeline, coverage-aware prioritization, adaptive compression, network constraints, hardware, limitations, demo
- [x] Responsive at 375 / 768 (iPad) / 1280+

### Priority 2
- [x] About: why, mission/vision, 4 team cards, coach + mentors
- [x] Progress: timeline, media slots (photos/CAD), findings, challenges → solutions, upcoming milestones, video slot
- [x] Collaborate: six specific asks + clear contact button
- [x] Contact page
- [x] Bandwidth prioritization demo (conceptual, labelled as such)

### Priority 3 (later, needs real material)
- [ ] Real prototype photos and CAD renders → `public/media/`, referenced in `src/data/progress.ts`
- [ ] Validated experimental results (replace "Pending" rows)
- [ ] Innovation video embed
- [ ] Custom domain
- [ ] Open Graph image per page

## Workflow

1. **Run locally:** `npm install` once, then `npm run dev` → http://localhost:4321
2. **Edit content, not markup:** team, timeline, findings and asks live in `src/data/`. Placeholders are written as `[like this]`; search for `[` to find every one.
3. **Add media:** drop files in `public/media/`, point to them as `/media/file.jpg`.
4. **Check before pushing:** `npm run build` must pass; glance at the page at phone width.
5. **Deploy:** push to GitHub → import the repo in Vercel/Netlify (framework preset: Astro, build `npm run build`, output `dist`). Every push redeploys.
6. **Rules for public content:** no internal task dashboards, no confidential implementation details, no performance numbers that weren't measured. Team photos and bios only with each person's permission.

## Logo usage

| File | Use |
|---|---|
| `scope-dark-topo.webp` | Social banners, video intros, OG image |
| `scope-black-on-white-topo.webp` | Presentation covers, light banners |
| `scope-white-on-white.webp` | Light decorative backgrounds |
| `scope-wordmark-black.png` | Documents (the site uses the vector version) |
| optic illustration | Retired (kept in `reference/`): reads as a weapon sight |

## Open questions (site uses placeholders until answered)

1. Team members' names, roles, one-line bios, and whether photos are OK.
2. Official coach and any external mentors to name.
3. Public contact email (a team address, not a personal one, is best).
4. School / city / country to show, if any.
5. Real dates for the timeline and upcoming milestones.
6. Conrad Challenge category and year to show in the footer.
7. Social links (Instagram, LinkedIn, YouTube)?
