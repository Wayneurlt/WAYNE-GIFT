# Portfolio

A personal developer portfolio built with Nuxt 3, Vue, and Tailwind CSS.

## Setup

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Personalize

All editable content lives in `data/`:

- `data/profile.ts`: name, bio, location, email, socials
- `data/*.json`: projects, chatbots, testimonials, experience and skills. Managed from the `/admin` dashboard, or edit by hand

For each project, just set `liveUrl` to the real site, and a preview screenshot is generated
automatically from it (via a free screenshot service), no image upload needed. Only set an
explicit `image` if you want to override that (e.g. a mobile app with no live URL, or a custom
shot); point it at a URL or a file under `public/projects/`.

## Admin dashboard

Open `/admin` to manage projects, chatbots, testimonials, experience and skills without touching code. Add, edit, duplicate, reorder, feature and delete entries, with search, filters, a live preview for projects, and undo on delete. Nothing goes live until you press **Save** (Ctrl+S).

**Set it up**

1. Copy `.env.example` to `.env` and fill it in. `.env` is git-ignored; never commit it.
2. Make a password hash instead of storing the password: `npm run admin:hash -- "your long password"`, then put the result in `NUXT_ADMIN_PASSWORD_HASH`.
3. Set `NUXT_ADMIN_EMAIL` and `NUXT_ADMIN_SECRET` (any long random string).

**Where saves go**

- Locally, Save writes the JSON files in `data/` (`projects`, `chatbots`, `testimonials`, `experience`, `skills`). Rebuild to see it on the public pages.
- On a live host the filesystem is read-only. Set the same variables there, plus `NUXT_GITHUB_TOKEN` (a fine-grained token with Contents: read and write on this repo only). Saves are then committed to GitHub and the host redeploys.

**Security notes:** sign-in is rate limited (5 failures per 15 minutes), sessions are signed, HTTP-only, same-site cookies that last 8 hours, writes are checked for same-origin, and every save is validated on the server against `data/adminSchema.ts`.

## Build

```bash
npm run build   # production build
npm run generate # static site
npm run preview  # preview a production build locally
```
