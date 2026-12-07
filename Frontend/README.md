# JobPilot — Frontend

A polished Next.js demo of the JobPilot job-application copilot described in
[`../frontend.md`](../frontend.md). It is **not connected to the backend** — every
screen runs on deterministic dummy data in `src/data/mock.ts`.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript (strict) |
| UI | Tailwind CSS 4, Radix primitives, shadcn-style components |
| Icons | lucide-react |
| Charts | Recharts |
| Toasts | sonner |
| Theme | next-themes (light / dark / system) |

## Run it

```powershell
cd Frontend
npm install
npm run dev        # http://localhost:3000
```

Production build:

```powershell
npm run build
npm start
```

## Demo flow

1. **Landing page** at `/` — a dispatch-ledger hero, a capability list, the
   four-step method, and a full application-file preview.
2. **Lock screen** at `/login` — use the password **`demo123`** (there is a
   "Use demo password" shortcut). This sets the `jobpilot_session` demo cookie.
3. **Dashboard** at `/dashboard` — protected by a server-side cookie check in
   `src/app/dashboard/layout.tsx`; visiting it without the cookie redirects to
   `/login`.

Sign out from the avatar menu or the sidebar footer.

## What the demo shows

The seeded workspace is anchored to `2026-12-07T15:30:00Z` and contains:

- **128 applications**
- **124 emails sent** (4 failed)
- **121 tailored resumes**
- **12 replies**, **4 interviews**, **1 offer**
- 18 extracted jobs and 7 scrape runs

Every application can be opened to see:

- the **exact email Subject/To/From/body** the app sent, and
- the **tailored resume** that was attached, with the ATS-matched skills
  highlighted and a "Tailored for {company}" banner.

## Pages

| Route | Description |
| --- | --- |
| `/` | Marketing landing page |
| `/login` | Lock screen (demo password) |
| `/dashboard` | Stats, pipeline, volume chart, funnel, activity, system status |
| `/dashboard/scrape` | Scrape form with a simulated live run + history |
| `/dashboard/jobs` | Searchable/filterable jobs table + job detail dialog |
| `/dashboard/applications` | Full application tracker with email + resume previews |
| `/dashboard/candidates` | Resume profile + latest tailored resume |
| `/dashboard/settings` | LinkedIn/Gmail/AI status, safety caps, appearance, data |

## Structure

```
src/
├─ app/                 # App Router routes (landing, login, dashboard/*)
├─ components/
│  ├─ applications/     # Tracker table, status badge, email + resume dialog
│  ├─ auth/             # Login screen
│  ├─ brand/            # Logo
│  ├─ candidates/       # Resume actions
│  ├─ dashboard/        # Stat cards, charts, pipeline, activity, status
│  ├─ jobs/             # Jobs explorer + detail dialog
│  ├─ landing/          # Navbar, hero, features, how-it-works, preview, CTA
│  ├─ layout/           # Sidebar, topbar, shell, theme toggle, page header
│  ├─ resume/           # Shared resume "paper" preview
│  ├─ scrape/           # Simulated scrape form
│  ├─ settings/         # Settings view
│  └─ ui/               # shadcn-style primitives (button, card, dialog, …)
├─ data/mock.ts         # Deterministic seeded data and derived stats
├─ lib/                 # cn, formatters, navigation + status constants
└─ types/               # Domain types
```

## Design

The interface is built around a **dispatch desk / mailroom ledger** identity:
lichen paper, bottle-green ink, airmail blue, and rubber-stamp red, with a
Newsreader display serif over Public Sans. Rules, postmarks, and stamps carry
meaning rather than decoration, and the resume preview is a real paper sheet
even in dark mode. All tokens live in `src/app/globals.css`; change them there
to re-skin the entire app.

## Notes

- **No secrets, no API calls.** The app never talks to `Backend/`.
- Dates are formatted in UTC against a fixed reference time so server rendering
  and hydration always match.
- `localStorage` is not used for the session; the demo cookie is set by the login
  form and checked on the server.
- Replacing the mock module with a typed API client is the only change required
  to connect the real backend described in `../backend.md`.
