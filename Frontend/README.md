# ApplyFlow — Frontend

The Next.js app for ApplyFlow: a marketing landing page plus the single-user
workspace that drives the Express backend.

Unlike the original demo, every workspace screen reads and writes the real API.
Only the landing visuals (`hero`, `dashboard-preview`, `cta`) still use the
sample data in `src/data/mock.ts`.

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

## Requirements

- Node.js 20+.
- The backend running at `BACKEND_URL` (default `http://localhost:4000`).
- A valid session — sign in with the backend's `APP_LOGIN_PASSWORD`.

## Run it

```powershell
cd Frontend
npm install

# Frontend/.env.local
# BACKEND_URL=http://localhost:4000

npm run dev        # http://localhost:3000
```

Production:

```powershell
npm run build
npm start
```

## Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `BACKEND_URL` | `http://localhost:4000` | Server-only base URL of the Express API |
| `BACKEND_API_TOKEN` | empty | Optional bearer token attached by server fetches and the BFF |

`BACKEND_URL` is read in route handlers and server components only. Do not add a
`NEXT_PUBLIC_` prefix; the browser never needs it.

## How the app talks to the backend

There are three paths, all same-origin from the browser's point of view:

1. **Server components** import typed fetchers from `src/lib/data.ts`, which
   call `backendFetch` in `src/lib/api/server.ts`. That helper forwards the
   httpOnly `applyflow_session` cookie from `next/headers`, unwraps the
   `{ success, data, meta }` envelope, and throws `ApiError` for failures.
2. **Client interactions** use `src/lib/api/client.ts` and call
   `/api/backend/*`. The catch-all route handler
   (`src/app/api/backend/[...path]/route.ts`) relays the method, body, cookie,
   response headers, and `Set-Cookie` to the backend. This is also how file
   downloads work (`downloadUrl` in `src/lib/api/paths.ts`).
3. **Session actions** use the dedicated `/api/auth/login`, `/api/auth/logout`,
   and `/api/auth/me` handlers, which relay the backend's auth routes.

Because everything goes through Next.js, there is no direct cross-origin browser
traffic and no CORS setup needed on the client.

If the API is down, the app shows a `502 BACKEND_UNREACHABLE` response (or a
friendly empty state where the page tolerates it).

## Auth flow

1. `/login` posts the password to `/api/auth/login` → backend
   `POST /api/v1/auth/login`.
2. The backend sets the httpOnly `applyflow_session` cookie; the BFF mirrors it
   to the browser, so JavaScript never sees the token.
3. `src/proxy.ts` gates `/dashboard/*` by checking that the cookie exists.
4. `src/app/dashboard/layout.tsx` performs the real check with
   `verifySession()`, which calls `/auth/me` using only the cookie (never the
   static bearer token) and redirects to `/login` on failure.
5. Sign out from the avatar menu or sidebar footer → `/api/auth/logout`.

The session lives for the backend's `SESSION_TTL_MS` (7 days by default).
`localStorage` is not used for auth.

## Pages

| Route | What it does |
| --- | --- |
| `/` | Marketing landing page (sample visuals only) |
| `/login` | Single-user lock screen |
| `/dashboard` | Real summary, timeseries, funnel, top companies, activity, recent applications, system status |
| `/dashboard/scrape` | Create a scrape run, watch its status, 7-day stats, run history, cancel/retry |
| `/dashboard/jobs` | Search/filter extracted jobs, open detail, select jobs for a batch |
| `/dashboard/applications` | Application tracker with the exact email and attached resume preview |
| `/dashboard/candidates` | Resume profile, upload, download, reparse, tailored resume history |
| `/dashboard/settings` | LinkedIn session, Gmail/LLM tests, dry-run and caps, CSV export, data reset |
| `/icon.svg` | Browser tab icon matching the app logo |

Dashboard pages are server-rendered from the API. Interactions that change state
(apply, scrape, upload, settings) run in client components through the BFF.

## Applying to jobs

`/dashboard/jobs` starts a batch with:

```ts
POST /application-batches
{
  jobIds,
  options: { tailorResume: true, skipExisting: true }
}
```

No `dryRun` is sent, so the backend uses its `dryRunDefault` setting (default
`true`). The UI then polls `GET /application-batches/:id` until the batch
finishes. Live sending requires changing the setting in `/dashboard/settings`
(or sending `dryRun: false` explicitly).

## Structure

```text
src/
├─ app/
│  ├─ page.tsx                 landing
│  ├─ login/                   lock screen
│  ├─ dashboard/               shell, overview, scrape, jobs, applications,
│  │                           candidates, settings, loading/error
│  ├─ api/
│  │  ├─ auth/                 login, logout, me relays
│  │  └─ backend/[...path]/    generic BFF relay + downloads
│  ├─ icon.svg                 browser tab icon
│  └─ globals.css              design tokens
├─ components/
│  ├─ applications/            tracker, preview dialog, status badge
│  ├─ auth/                    login screen
│  ├─ brand/                   logo, company mark
│  ├─ candidates/              resume actions
│  ├─ dashboard/               stats, charts, pipeline, activity, status
│  ├─ jobs/                    jobs explorer + detail dialog
│  ├─ landing/                 navbar, hero, features, method, preview, CTA
│  ├─ layout/                  sidebar, topbar, shell, theme, user menu
│  ├─ resume/                  shared paper preview
│  ├─ scrape/                  scrape form
│  ├─ settings/                settings workspace
│  └─ ui/                      shadcn-style primitives
├─ data/mock.ts                sample data for landing visuals only
├─ lib/
│  ├─ api/                     server fetcher, browser client, BFF relay
│  ├─ data.ts                  typed backend fetchers per screen
│  ├─ format.ts                numbers/dates/relative time
│  └─ constants, utils, session-cookie
├─ proxy.ts                    dashboard cookie gate
└─ types/                      domain types shared with the UI
```

## Design

The interface keeps the **dispatch desk / mailroom ledger** identity: lichen
paper, bottle-green ink, airmail blue, and rubber-stamp red, with a Newsreader
display serif over Public Sans. Rules, postmarks, and stamps carry meaning
rather than decoration, and the resume preview stays a real paper sheet even in
dark mode. All tokens live in `src/app/globals.css`.

The favicon (`src/app/icon.svg`) is the same green stamp, cream envelope, and
red corner mark as `components/brand/logo.tsx`. Browsers cache favicons
aggressively — restart the dev server and hard-reload after changing it.

## Notes

- Landing components are the only place mock data is allowed.
- The dashboard never renders unauthenticated API content; the layout verifies
  the session before fetching.
- Application resume and CSV downloads flow through the BFF so the session
  cookie and `Content-Disposition` survive.
- Run `npm run build` before shipping; TypeScript and the route table are
  checked as part of the build.
