# ApplyFlow — Backend

The single-user API behind ApplyFlow. It owns LinkedIn scraping, LLM job
extraction, resume parsing and tailoring, the application batch runner, Gmail
delivery, and all MongoDB persistence.

The service implements a single-user API contract; the full endpoint list is
below.

## Stack

| Concern | Choice |
| --- | --- |
| Runtime | Node.js 20+, TypeScript (strict) |
| HTTP | Express 5, CORS, request IDs |
| Database | MongoDB via Mongoose 9 (`jobPilot` database) |
| Scraping | Playwright Chromium (headed login) |
| LLM | Groq SDK (`qwen/qwen3-32b` by default) |
| Email | Nodemailer + Gmail App Password |
| Resume text | mammoth |
| DOCX output | Python `python-docx`, plus `docx` / PizZip utilities |
| Uploads | multer |
| Validation | zod |

## Layout

```text
Backend/
├─ src/
│  ├─ app.ts                 middleware + route mounts
│  ├─ index.ts               startup, index sync, interrupted-job recovery
│  ├─ config/env.ts          environment parsing and defaults
│  ├─ db/index.ts            Mongo connection (always `jobPilot`)
│  ├─ middleware/            auth, error envelope, request ID
│  ├─ modules/
│  │  ├─ auth/               login / me / logout
│  │  ├─ system/             status, settings, LinkedIn login, tests, export
│  │  ├─ dashboard/          summary, timeseries, activity, funnel, companies
│  │  ├─ scrapeJob/          scrape run orchestration + raw posts
│  │  ├─ linkedIn/           Playwright scraper and post processor
│  │  ├─ job/               extracted job CRUD and stats
│  │  ├─ candidate/          profile, resume upload/download, education
│  │  ├─ resume/             parsing, tailoring, tailored-resume records
│  │  └─ application/        batch runner, mailer, application records
│  └─ utils/                 DTO adapters, AppError
├─ uploads/                  uploaded resumes (runtime)
├─ generated/                tailored DOCX files (runtime)
├─ state.json                LinkedIn storage state (runtime, secret)
└─ .env                      local configuration (secret)
```

## Setup

```powershell
cd Backend
npm install

# Create .env (see below), then set up the DOCX virtualenv:
cd src\modules\resume\python
python -m venv venv
.\venv\Scripts\python.exe -m pip install python-docx
cd ..\..\..\..

npx playwright install chromium
npm run dev
```

The API listens on `http://localhost:4000` and logs the MongoDB database it
connected to. Verify with:

```powershell
Invoke-RestMethod http://localhost:4000/health
```

> The resume script path is hardcoded to the Windows venv
> (`src/modules/resume/python/venv/Scripts/python.exe`). On macOS/Linux, point
> that path at `venv/bin/python` in `src/modules/resume/parser.ts`.

## Scripts

| Command | Effect |
| --- | --- |
| `npm run dev` | `nodemon` + `ts-node` on `src/index.ts` |
| `npm run build` | Type-check and emit `dist/` |
| `npm start` | Run the compiled server (`dist/index.js`) |

## Environment

Read by `src/config/env.ts` via `dotenv`. Values come from `Backend/.env`; an
already-set environment variable wins.

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `MONGO_URI` | — | Required. Atlas or local connection string |
| `MONGO_DB_NAME` | `jobPilot` | Always passed as `dbName`, overriding any name in the URI |
| `GMAIL_USER` | — | Gmail address used for SMTP login |
| `GMAIL_PASS` | — | Gmail App Password |
| `SENDER_EMAIL` | `GMAIL_USER` | From address seeded into settings |
| `GROQ_API_KEY` | — | LLM provider key |
| `LLM_MODEL` | `qwen/qwen3-32b` | Model id |
| `APP_LOGIN_PASSWORD` | `demo123` | Single-user login password — change it |
| `APP_SESSION_SECRET` | derived | HMAC key for session tokens |
| `SESSION_TTL_MS` | `604800000` (7 days) | Session lifetime |
| `BACKEND_API_TOKEN` | empty | Optional static bearer token |
| `FRONTEND_ORIGIN` | `http://localhost:3000` | CORS origin |
| `CORS_ALLOW_ALL` | `true` | `true` accepts any origin |
| `UPLOAD_DIR` | `uploads` | Resume upload directory |
| `GENERATED_DIR` | `generated` | Tailored DOCX directory |
| `LINKEDIN_STATE_FILE` | `state.json` | Playwright storage state |
| `ENABLE_SCRAPER` | `true` | `false` makes scrape endpoints fail |

Use a strong `APP_LOGIN_PASSWORD` and a long random `APP_SESSION_SECRET` for any
machine other than your own. `state.json` holds live LinkedIn cookies and must
never be committed or shared.

## Database

The app always connects with `mongoose.connect(uri, { dbName: env.MONGO_DB_NAME })`,
so a URI ending in `/test` still writes to `jobPilot` (or whatever
`MONGO_DB_NAME` is set to). Main collections:

`candidates`, `jobs`, `rawposts`, `scrapejobs`, `applications`,
`applicationbatches`, `tailoredresumes`, `settings`.

On startup the server syncs application indexes, resets interrupted scrape runs
and application batches (marking them failed), and ensures the singleton
settings document exists.

## Auth

- `POST /api/v1/auth/login` — body `{ "password": "…" }`; sets the httpOnly
  `applyflow_session` cookie (`SameSite=Lax`, `Path=/`, `Secure` when
  `NODE_ENV=production`, 7-day default).
- `GET /api/v1/auth/me` — verifies the current cookie.
- `POST /api/v1/auth/logout` — clears the cookie, `204`.
- Every other `/api/v1/*` route calls `authenticate`: a valid signed cookie **or**
  `Authorization: Bearer <BACKEND_API_TOKEN>` is accepted.
- Public routes: `GET /health`, `GET /api/v1/health`, and the auth router.

The cookie is an HMAC-SHA256 over the expiry timestamp. Changing
`APP_SESSION_SECRET` invalidates every existing session.

## Endpoints

All responses use:

```json
{ "success": true, "data": …, "meta": … }
{ "success": false, "error": { "code": "…", "message": "…", "details": … } }
```

Paginated list routes accept `page`, `pageSize` (max 100), and `sort` (for
example `-appliedAt`), and return `meta.page/pageSize/total/totalPages`.
Applications default to ascending `appliedAt`; recent lists ask for
`-appliedAt`.

### Auth — `/api/v1/auth`

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/login` | Password login, sets session cookie |
| `GET` | `/me` | Current session probe |
| `POST` | `/logout` | Clear session |

### System — `/api/v1/system`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Authenticated health payload |
| `GET` | `/status` | LinkedIn / Gmail / AI / DB status |
| `GET` | `/settings` | Read singleton settings |
| `PATCH` | `/settings` | Update dry-run default, caps, domains, model |
| `POST` | `/linkedin/session/check` | Validate stored LinkedIn state |
| `POST` | `/linkedin/session/login` | Start a headed login (`202`, returns job id) |
| `GET` | `/linkedin/session/login/:id` | Poll login job status |
| `DELETE` | `/linkedin/session` | Forget the LinkedIn session |
| `POST` | `/gmail/test` | Send/verify mail credentials |
| `POST` | `/llm/test` | Call the configured model |
| `GET` | `/export/applications.csv` | Download applications as CSV |
| `POST` | `/data/reset` | Wipe application data |

### Dashboard — `/api/v1/dashboard`

`GET /summary`, `GET /timeseries?days=14`, `GET /activity?limit=…`,
`GET /funnel`, `GET /top-companies?limit=…`.

### Scrape jobs — `/api/v1/scrape-jobs`

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/` | Queue a scrape run |
| `GET` | `/` | Paginated run history |
| `GET` | `/stats` | Seven-day scrape stats |
| `GET` | `/:id` | One run |
| `POST` | `/:id/cancel` | Cancel a queued/running run |
| `POST` | `/:id/process` | Reprocess collected raw posts |
| `POST` | `/:id/retry` | Retry a failed run |
| `GET` | `/:id/raw-posts` | Raw post text for a run |
| `DELETE` | `/:id` | Delete a run |

### Jobs — `/api/v1/jobs`

`GET /`, `GET /stats`, `POST /bulk-delete`, `GET /:id`, `PATCH /:id`,
`DELETE /:id`, `POST /:id/reprocess`.

### Candidate — `/api/v1/candidate`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Profile (parses/backfills education when missing) |
| `PATCH` | `/` | Update profile fields |
| `POST` | `/resume` | Upload a `.docx` resume (multipart `resume`) |
| `GET` | `/resume` | Download the uploaded resume |
| `POST` | `/resume/reparse` | Re-run LLM + text extraction |
| `GET` | `/resumes/tailored` | Tailored resume history |
| `GET` | `/resumes/tailored/latest` | Latest tailored resume |
| `GET` | `/resumes/tailored/:id/download` | Download a tailored DOCX |
| `GET` | `/stats` | Candidate stats |

### Application batches — `/api/v1/application-batches`

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/` | Start a batch (`202`) |
| `GET` | `/` | List batches |
| `GET` | `/:id` | Batch status and counters |
| `POST` | `/:id/cancel` | Cancel a batch |
| `GET` | `/:id/applications` | Applications produced by the batch |
| `POST` | `/:id/retry` | Retry failed applications |
| `DELETE` | `/:id` | Delete a batch |

Create body:

```json
{
  "jobIds": ["…"],
  "options": {
    "dryRun": true,
    "maxApplications": 10,
    "skipExisting": true,
    "tailorResume": true
  }
}
```

`dryRun` falls back to `settings.dryRunDefault` (default `true`).
`skipExisting` defaults to `true`. Errors: `422 RESUME_MISSING`,
`422 RECRUITER_EMAIL_MISSING`, `409 ALREADY_RUNNING`, `422` for cap overflow.

### Applications — `/api/v1/applications`

`GET /`, `GET /stats`, `GET /export`, `GET /:id`, `GET /:id/resume`,
`POST /:id/resend`, `PATCH /:id`, `DELETE /:id`.

## Application pipeline

1. Validate candidate resume and recruiter email; reject a concurrent batch.
2. Snapshot options onto the batch and clamp `maxApplications`.
3. For each job, ask the LLM for a tailored summary, skills map, and project
   bullets.
4. `createTailoredResume` writes the enhancements to a temporary JSON file and
   runs `src/modules/resume/python/update_resume.py` with the original DOCX.
5. The Python script rewrites the summary, project bullets, and the skills
   table while keeping the document's grid/fixed layout intact, then saves to
   `generated/`.
6. The mailer sends the email (or records `dry-run`) and the application stores
   the exact subject, body, recipient, and generated resume path.
7. Controllers expose batch counters and application records to the dashboard.

Application failures that happen before the send step are counted in the batch
but do not create a per-application `failed` record.

## Scraping and LinkedIn session

- `POST /api/v1/system/linkedin/session/login` launches a **headed** Chromium
  window, waits for a manual LinkedIn login, and stores
  `context.storageState()` in `state.json`.
- Scrape runs reuse that state; the scraper is also headed and must run in a
  desktop session.
- Raw posts are stored first, then an LLM pass extracts structured jobs
  (company, title, recruiter email, skills, etc.).
- `ENABLE_SCRAPER=false` disables new runs.
- Interrupted scrape jobs are marked failed and recovered on restart.

## Resume parsing

- Uploaded `.docx` files are stored under `UPLOAD_DIR`.
- Text is extracted with mammoth, then an LLM produces the structured profile
  (including education).
- `education.ts` provides a deterministic fallback that reads education lines
  from the DOCX text.
- Legacy candidate records missing education are lazily backfilled on
  `GET /api/v1/candidate`.

## Runtime files

| Path | Contents |
| --- | --- |
| `uploads/` | Original resumes |
| `generated/` | Tailored DOCX output |
| `state.json` | LinkedIn browser session |
| `.env` | Secrets and configuration |

All four are runtime data and are ignored by git.

## Limitations

- Single-user only; there is no account, role, or tenant model.
- The LinkedIn browser is headed, so login and scraping need a desktop.
- The scraper depends on LinkedIn's current DOM; selector changes can break it.
- SSE scrape events are not implemented; the frontend polls run status.
