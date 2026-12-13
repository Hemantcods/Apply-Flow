# ApplyFlow

ApplyFlow is a single-user job-application desk. It scrapes fresh LinkedIn
hiring posts, extracts structured roles with an LLM, tailors your resume for
each role, sends the application from your own Gmail inbox, and keeps a record
of every email and every attached resume.

It runs as two separate npm projects:

| Service | Directory | Default URL | Role |
| --- | --- | --- | --- |
| API | [`Backend/`](Backend/) | `http://localhost:4000` | Express + MongoDB API, scraper, resume tailoring, mailer |
| Web app | [`Frontend/`](Frontend/) | `http://localhost:3000` | Next.js dashboard and landing page |

Both services are designed for exactly one person. There are no accounts,
roles, teams, or tenants — one password unlocks one workspace.

## Architecture

```text
Browser
  │  httpOnly `applyflow_session` cookie
  ▼
Next.js 16  (localhost:3000)
  ├─ landing page + dashboard (server components)
  ├─ /api/auth/*            route handlers → backend auth
  └─ /api/backend/*         same-origin relay for browser calls/downloads
  │
  │  server-side fetch; cookie forwarded, optional bearer token
  ▼
Express API  (localhost:4000)
  ├─ /api/v1/*              session or bearer auth
  ├─ MongoDB `jobPilot`
  ├─ Playwright → LinkedIn hiring posts
  ├─ Groq LLM → job extraction + resume tailoring
  ├─ Python + python-docx → tailored .docx
  └─ Nodemailer → your Gmail inbox
```

The frontend never talks to the backend directly from the browser. Server
components call the API with the user's cookie, and browser-initiated requests
go through the `/api/backend/*` BFF, so there is no CORS surface in normal use.
Only the marketing components (`hero`, `dashboard-preview`, `cta`) still read
sample data from `Frontend/src/data/mock.ts`; every dashboard screen uses the
real API.

## Requirements

- **Node.js 20+** and npm.
- **MongoDB** — a local server or an Atlas cluster.
- **Python 3.11+** with [`python-docx`](https://python-docx.readthedocs.io/) in
  the backend's resume virtualenv.
- **Playwright Chromium** for LinkedIn scraping:
  `npx playwright install chromium`.
- A **desktop session**. The LinkedIn login browser is headed, so the scraper
  cannot complete a login on a headless server.
- A **Gmail account with an App Password** (Google requires 2-Step
  Verification before app passwords can be created).
- A **Groq API key** (or another compatible LLM configuration).

## Quick start

### 1. Backend

```powershell
cd Backend
npm install

# Create Backend/.env (see the table below), then:
cd src\modules\resume\python
python -m venv venv
.\venv\Scripts\python.exe -m pip install python-docx
cd ..\..\..\..

npx playwright install chromium
npm run dev
```

`npm run dev` starts the API on `http://localhost:4000`. Check it with:

```powershell
Invoke-RestMethod http://localhost:4000/health
```

### 2. Frontend

```powershell
cd Frontend
npm install

# Create Frontend/.env.local with:
# BACKEND_URL=http://localhost:4000
npm run dev
```

Open `http://localhost:3000`, choose **Sign in**, and enter the password from
`APP_LOGIN_PASSWORD` (the default is `demo123` if you have not set it). Change
that value before putting the app anywhere other than your own machine.

### 3. First-run checklist

1. Sign in and open **Settings**.
2. Confirm **Gmail** with the built-in test, and run the **LLM** test.
3. Connect **LinkedIn** — this opens a headed browser for a manual login and
   stores the session in `Backend/state.json`.
4. Upload your resume on **Resume** (`/dashboard/candidates`).
5. Run a **scrape** from `/dashboard/scrape`.
6. Select jobs on **Jobs** and start an application batch.

Application batches are **dry runs by default**: resumes are tailored and
records are written, but no email is sent. Turn off `dryRunDefault` in Settings
(or pass `dryRun: false`) only when you are ready to send for real.

## Configuration

### Backend — `Backend/.env`

Read by `Backend/src/config/env.ts`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `MONGO_URI` | — (required) | MongoDB connection string |
| `MONGO_DB_NAME` | `jobPilot` | Database name; overrides any name in `MONGO_URI` |
| `GMAIL_USER` | — | Gmail address used to sign in and send |
| `GMAIL_PASS` | — | Gmail App Password (not your normal password) |
| `SENDER_EMAIL` | `GMAIL_USER` | From address stored in settings |
| `GROQ_API_KEY` | — | LLM provider key |
| `LLM_MODEL` | `qwen/qwen3-32b` | Model used for extraction and tailoring |
| `APP_LOGIN_PASSWORD` | `demo123` | Password for the single-user login |
| `APP_SESSION_SECRET` | derived | HMAC key for the session cookie; set a random value |
| `SESSION_TTL_MS` | 7 days | Session lifetime in milliseconds |
| `BACKEND_API_TOKEN` | empty | Optional static bearer token for scripts/services |
| `FRONTEND_ORIGIN` | `http://localhost:3000` | Allowed browser origin |
| `CORS_ALLOW_ALL` | `true` | Allow any origin when `true` |
| `UPLOAD_DIR` | `uploads` | Uploaded resume storage (relative to `Backend/`) |
| `GENERATED_DIR` | `generated` | Tailored DOCX output directory |
| `LINKEDIN_STATE_FILE` | `state.json` | LinkedIn browser session file |
| `ENABLE_SCRAPER` | `true` | Set `false` to disable scraping endpoints |

Never commit `Backend/.env` or `Backend/state.json`; both contain secrets.

### Frontend — `Frontend/.env.local`

| Variable | Default | Purpose |
| --- | --- | --- |
| `BACKEND_URL` | `http://localhost:4000` | Base URL of the Express API |
| `BACKEND_API_TOKEN` | empty | Optional bearer token sent by the BFF and server fetches |

`BACKEND_URL` is read on the server only. Do not expose it with a `NEXT_PUBLIC_`
prefix.

## How an application batch works

1. Jobs are selected on the dashboard, which calls
   `POST /api/v1/application-batches` with `{ jobIds, options }`.
2. The API validates the resume, recruiter email, caps, and any running batch,
   then returns `202` with a batch document.
3. For each job the LLM produces a tailored summary, skills map, and project
   bullets; a Python script rewrites the uploaded DOCX while preserving layout.
4. The mailer sends the email (or records a dry run) and stores the exact
   subject, body, recipient, and generated resume on the application record.
5. Batch counters and the dashboard update; interrupted batches are recovered
   when the API restarts.

Safety controls live in Settings and are enforced by the API:

- `dryRunDefault` — no email is sent by default.
- `maxApplications` — cap per batch.
- `dailyCap` — cap on sends per day.
- `blockedDomains` — recipients that are never emailed.
- A resume and a recruiter email are required before a batch can start.

## API surface

All routes below are under `/api/v1` except the health checks. Everything apart
from health and login requires the session cookie or the bearer token.

| Mount | Purpose |
| --- | --- |
| `/auth` | Login, session probe, logout |
| `/system` | Health/status, settings, LinkedIn session, Gmail/LLM tests, CSV export, data reset |
| `/dashboard` | Summary, timeseries, activity, funnel, top companies |
| `/scrape-jobs` | Create/list scrape runs, cancel, retry, reprocess, raw posts |
| `/jobs` | List/filter jobs, stats, edit, reprocess, delete |
| `/candidate` | Resume upload/download/reparse, tailored resume history, stats |
| `/application-batches` | Create/list batches, cancel, retry, per-batch applications |
| `/applications` | Track applications, stats, CSV export, resume download, resend |

Responses use one envelope:

```json
{ "success": true, "data": {}, "meta": {} }
```

```json
{ "success": false, "error": { "code": "CODE", "message": "…", "details": [] } }
```

`GET /health` and `GET /api/v1/health` are public. See
[`Backend/README.md`](Backend/README.md) for the full endpoint list.

## Repository layout

```text
.
├─ Backend/               Express API, scraper, resume pipeline
│  ├─ src/
│  │  ├─ app.ts           route wiring
│  │  ├─ index.ts         startup, index sync, job recovery
│  │  ├─ config/          env parsing
│  │  ├─ db/              Mongo connection (`jobPilot`)
│  │  ├─ middleware/      auth, errors, request ids
│  │  ├─ modules/         auth, system, dashboard, scrapeJob, job,
│  │  │                   linkedIn, candidate, resume, application
│  │  └─ utils/           DTOs, errors
│  ├─ uploads/            uploaded resumes (runtime)
│  └─ generated/          tailored DOCX files (runtime)
├─ Frontend/              Next.js app
│  └─ src/
│     ├─ app/             routes, BFF handlers, favicon
│     ├─ components/      landing, dashboard, resume, UI primitives
│     ├─ lib/             API client, data fetchers, formatting
│     └─ data/mock.ts     sample data for landing visuals only
```

There is no root `package.json`; run npm commands inside `Backend/` or
`Frontend/`.

## Auth model

- `POST /api/v1/auth/login` with `{ "password": "…" }` returns a signed,
  expiring token in the httpOnly `applyflow_session` cookie
  (`SameSite=Lax`, `Secure` in production, 7-day default TTL).
- The frontend login form talks to its own `/api/auth/login` route, which
  relays the backend's `Set-Cookie` to the browser, so the token is never
  readable by JavaScript.
- `src/proxy.ts` provides a cheap cookie-presence gate for `/dashboard/*`; the
  dashboard layout then calls `/auth/me` to verify the signature with the API.
- A static `BACKEND_API_TOKEN` may be used with `Authorization: Bearer …` for
  scripts. It is optional and should be long and random.

Set both `APP_LOGIN_PASSWORD` and `APP_SESSION_SECRET` to strong, unique values
for any non-local deployment.

## Troubleshooting

| Symptom | Likely fix |
| --- | --- |
| `MongooseServerSelectionError` / connection timeout | Add your IP to the Atlas access list, or start your local MongoDB |
| Dashboard shows `502 BACKEND_UNREACHABLE` | The API is not running or `BACKEND_URL` is wrong |
| Login succeeds but dashboard redirects back | Cookies blocked, or the API and web app are on different hostnames with `Secure` cookies |
| LinkedIn login never finishes | The login browser is headed; run it on a desktop session |
| Tailored resume job fails | Recreate the Python venv and install `python-docx` |
| Old tab icon still shows | Browsers cache favicons; restart dev and hard-reload |
| Emails are not delivered | Dry run is still enabled, or the Gmail App Password is missing/invalid |

## More documentation

- [`Backend/README.md`](Backend/README.md) — modules, env, endpoints, scraper,
  resume pipeline.
- [`Frontend/README.md`](Frontend/README.md) — routes, BFF, auth flow, data
  layer.
