# Backend Documentation — LinkedIn Job Automation API

> **Scope:** This document describes **only** the `Backend/` folder. The legacy JavaScript workflow prototypes that used to live in the repository root have been removed; `Backend/` is now the only application in the repository.
>
> Backend root: `C:\Hemant\code\Linked-in-Job-Automation-API\Backend`

---

## 1. What the backend does

A single-user, TypeScript + Express API that automates a LinkedIn job-application pipeline:

1. **Scrape** LinkedIn *content* posts (not the Jobs page) for a search query, keeping only posts from the last 24 hours that contain an email address.
2. **Extract** structured job data from each post with an LLM (Groq, `qwen/qwen3-32b`).
3. **Store** extracted jobs in MongoDB.
4. **Parse** a candidate resume (DOCX) into a structured candidate profile (code exists, but the route is disabled and has a compile error — see §12).
5. **Tailor** the candidate resume per job using an LLM + a Python `python-docx` script.
6. **Email** the tailored resume to the recruiter address found in the post via Gmail/Nodemailer.
7. **Track** applications and application batches in MongoDB.

The long-term product is a dashboard-driven job-application assistant; today the backend exposes only the narrow happy path (scrape → process → apply) and is missing most read/dashboard APIs.

---

## 2. Current status at a glance

| Area | Status |
| --- | --- |
| LinkedIn post scraping | ⚠️ Implemented, but brittle (visible browser, UI-text selectors, clipboard, session file) |
| LLM job extraction | ✅ Implemented (Groq), one request per post |
| Job storage | ✅ Implemented (MongoDB/Mongoose) |
| Resume parsing / candidate creation | ❌ **Broken** — route commented out + missing `extractResumeText` export + no upload endpoint |
| Resume tailoring | ⚠️ Implemented, Windows-only Python venv path, errors swallowed |
| Application email sending | ⚠️ Implemented, but job `recruiterEmail` is never populated (schema/prompt field mismatch) |
| Application/batch tracking | ⚠️ Models + list endpoint exist; no batch-status endpoint |
| Job read APIs | ❌ Missing |
| Auth / CORS / error handler / health check | ❌ Missing |
| Build | ❌ `npm run build` fails (TypeScript 6 + missing export) |

---

## 3. Technology stack

| Layer | Technology | Notes |
| --- | --- | --- |
| Runtime | Node.js | Use Node 20/22 LTS. `crypto.randomUUID()` without an import needs Node ≥ 19. |
| Language | TypeScript 6 (`strict: true`) | Compiled with `tsc` to `dist/` |
| HTTP | Express 5 | JSON body parsing only; no CORS/helmet/rate-limit |
| Database | MongoDB + Mongoose 9 | Connection required at startup; exits process on failure |
| Browser automation | Playwright 1.61 (Chromium) | Scrapes LinkedIn content search |
| LLM | Groq SDK, model `qwen/qwen3-32b` | JSON-mode completions, `temperature: 0` |
| Email | Nodemailer 10 | Gmail `service: "gmail"` + app password |
| Resume parsing | `mammoth` | DOCX → raw text (only used by the broken candidate flow) |
| Resume editing | Python 3 + `python-docx` | Spawned via the bundled venv at `src/modules/resume/python/venv` |
| Dev tooling | `ts-node`, `nodemon` | `npm run dev` |

Unused/leftover dependencies in `Backend/package.json`: `zod`, `ollama`, `docx`, `pizzip`, `mammoth` (imported but unused in `application.service.ts`), and the npm `crypto` package. `openai` is **not** a Backend dependency.

---

## 4. Folder / file map

```
Backend/
├─ .env                        # Local secrets (gitignored) — do not commit
├─ package.json                # Scripts + dependencies
├─ package-lock.json
├─ tsconfig.json               # TypeScript config (outDir dist, rootDir src, strict)
├─ state.json                  # Playwright LinkedIn storage state (gitignored, secret)
├─ generated/                  # AI-tailored .docx files + update JSON (runtime output)
├─ uploads/                    # Intended location for uploaded resumes (currently empty)
├─ node_modules/
└─ src/
   ├─ index.ts                 # Entry point: connect DB, start Express
   ├─ app.ts                   # Express app, JSON middleware, router mounting
   ├─ config/
   │  └─ env.ts                # dotenv + typed env object
   ├─ db/
   │  └─ index.ts              # Mongoose connect (exits process on failure)
   ├─ ai/
   │  ├─ ai.ts                 # Groq client + generateJson<T>()
   │  └─ prompt.ts             # All LLM prompt builders
   ├─ utils/
   │  ├─ AppError.ts           # Error class with statusCode
   │  ├─ asyncHandler.ts       # Async route wrapper (forwards to next())
   │  └─ linkedin.ts           # LinkedIn relative-time parsing/filtering
   └─ modules/
      ├─ linkedIn/
      │  ├─ linkedin.router.ts      # POST /scrape, POST /process/:scrapeJobId
      │  ├─ linkedIn.controller.ts  # ScrapePosts + ProcessPosts handlers
      │  ├─ scraper.ts              # Playwright scraper
      │  ├─ processor.ts            # Email validation + LLM extraction loop
      │  ├─ rawpost.model.ts        # RawPost Mongoose model
      │  └─ types.ts                # PostData, JobExtraction
      ├─ job/
      │  ├─ job.model.ts            # Job Mongoose model
      │  └─ types.ts                # Empty file
      ├─ candidate/
      │  ├─ routes.ts               # Mounted but ALL routes commented out
      │  ├─ controller.ts           # SaveCandidate (unreachable)
      │  ├─ candidate.model.ts      # Candidate model (+ embedded project/experience)
      │  └─ types.ts                # Candidate DTO
      ├─ application/
      │  ├─ application.routes.ts   # GET / , POST /apply
      │  ├─ application.controller.ts # GetAllApplications, ApplyApplication
      │  ├─ application.service.ts  # Email HTML, tailoring, batch processor
      │  ├─ application.model.ts    # Application + ApplicationBatch models
      │  └─ application.types.ts    # SendEmail input type
      └─ resume/
         ├─ parser.ts               # createTailoredResume() (spawns Python)
         ├─ types.ts                # ApplicationHighlight
         └─ python/
            ├─ update_resume.py     # python-docx resume rewriter
            └─ venv/                # Windows virtualenv with python-docx
```

### File-by-file explanation

| File | Purpose |
| --- | --- |
| `src/index.ts` | Loads env, connects to MongoDB, then listens on `env.PORT`. Exits process if DB connection fails. |
| `src/app.ts` | Creates the Express app, adds `express.json()`, mounts `/api/v1/linkedin`, `/api/v1/candidate`, `/api/v1/application`. No error middleware, no CORS, no 404 handler. |
| `src/config/env.ts` | Runs `dotenv.config()` and exports `PORT`, `MONGO_URI`, `GMAIL_USER_ID`, `GMAIL_PASSWORD`, `GROQ_API_KEY`. Note: the mail service bypasses this object and reads `process.env.GMAIL_USER` / `GMAIL_PASS` directly. |
| `src/db/index.ts` | `connectDB()` calls `mongoose.connect(MONGO_URI)`; prints success or exits the process. |
| `src/ai/ai.ts` | Creates a Groq client and exposes `generateJson<T>(prompt)`. Uses JSON response format and parses the message content. Logs the raw model output. |
| `src/ai/prompt.ts` | Three builders: `JsonPromptFromPost` (job extraction schema), `JsonPromptForResume` (candidate schema), `ApplicationPrompt` (highlights + resume enhancements). |
| `src/utils/AppError.ts` | `AppError(message, statusCode)`. **The `statusCode` is never used** because there is no error-handling middleware. |
| `src/utils/asyncHandler.ts` | Wraps async controllers and forwards rejections to `next`. |
| `src/utils/linkedin.ts` | `isWithin24Hours` and `parseLinkedInTime` for `2h`/`1d` style strings. Limited format support. |
| `src/modules/linkedIn/linkedin.router.ts` | Registers the two LinkedIn routes. |
| `src/modules/linkedIn/linkedIn.controller.ts` | `ScrapePosts`: validate `querry`, scrape, filter, store `RawPost`s, return `scrapeJobId`. `ProcessPosts`: load raw posts by `scrapeJobId`, mark processing, call LLM, insert `Job`s, mark completed. |
| `src/modules/linkedIn/scraper.ts` | Launches Chromium (`headless: false`), loads `state.json`, opens LinkedIn content search with `f_TPR=r86400`, clicks the "Past 24 hours" filter, auto-scrolls, then for each `div[role="listitem"]` copies the post link and extracts content + relative time. Author extraction is stubbed to `""`. |
| `src/modules/linkedIn/processor.ts` | `isValidEmail`, `containsEmail`, and `processPosts` (sequential LLM extraction + email validation). |
| `src/modules/linkedIn/rawpost.model.ts` | Stores scraped posts before extraction. Unique `postUrl`; `processingStatus` enum; `llmError`. |
| `src/modules/linkedIn/types.ts` | `PostData`, `JobExtraction`. `JobExtraction` uses `email`, while `Job` uses `recruiterEmail` (see §12). |
| `src/modules/job/job.model.ts` | Extracted job documents. Unique `postUrl`; `recruiterEmail` field; `scrapeJobId`; indexes on company/title/email/createdAt. |
| `src/modules/candidate/candidate.model.ts` | Candidate profile with embedded projects and experience; unique `email`; requires `resumeFilePath`. |
| `src/modules/candidate/controller.ts` | `SaveCandidate`: read `filePath` from body, extract text, LLM-parse, upsert by email. **Not mounted** and imports a function that does not exist. |
| `src/modules/candidate/routes.ts` | Router with **zero active routes** (the `SaveCandidate` registration is commented out). |
| `src/modules/application/application.routes.ts` | `GET /` → `GetAllApplications`; `POST /apply` → `ApplyApplication`. |
| `src/modules/application/application.controller.ts` | List all applications (populated) or start a batch: find candidate by email, find jobs from the last 24 h matching a title/skills regex, create an `ApplicationBatch`, respond, then process in the background. |
| `src/modules/application/application.service.ts` | Builds the email HTML, sends Gmail mail with the resume attachment, generates a tailored resume per job via LLM + Python, deduplicates applications, and drives batch counters. |
| `src/modules/application/application.model.ts` | `Application` (unique per candidate+job, status enum) and `ApplicationBatch` (totals, counters, status, timestamps). |
| `src/modules/resume/parser.ts` | `createTailoredResume`: writes enhancement JSON, spawns the venv Python interpreter with `update_resume.py`, returns the generated path. Errors are logged and ignored. |
| `src/modules/resume/python/update_resume.py` | Finds the SUMMARY section, TECHNICAL SKILLS labels, and project bullet lists in the DOCX, rewrites them from the enhancement JSON, saves a new DOCX. |
| `src/modules/resume/types.ts` | `ApplicationHighlight` shape returned by the LLM. |
| `Backend/state.json` | Playwright cookies/localStorage for LinkedIn. Gitignored. **Treat as a secret.** If deleted/expired, scraping fails and must be recreated by a manual login. |
| `Backend/generated/` | Runtime output of tailored resumes. Never committed. |
| `Backend/uploads/` | Intended resume upload directory. No upload middleware exists yet. |

---

## 5. Request lifecycle

```
Client
  │  HTTP JSON
  ▼
Express (app.ts)
  │  express.json()
  ▼
Router  (/api/v1/<module>)
  ▼
Controller  (asyncHandler)
  ├─ Mongoose models ──────────────► MongoDB
  ├─ Playwright scraper ───────────► linkedin.com (state.json session)
  ├─ Groq LLM ─────────────────────► api.groq.com
  ├─ Python venv ──────────────────► generated/*.docx
  └─ Nodemailer ───────────────────► Gmail SMTP
  ▼
res.json({ status: "success", ... })
```

There is **no** global error handler, so a thrown error falls through to Express's default handler. `AppError.statusCode` is ignored and the client typically receives an HTML 500 page rather than JSON.

---

## 6. Environment variables

Read by the current code:

| Variable | Required | Used by | Description |
| --- | --- | --- | --- |
| `PORT` | No (default `3000`) | `config/env.ts` | HTTP port |
| `MONGO_URI` | **Yes** | `db/index.ts` | MongoDB connection string. Missing → process exits. |
| `GROQ_API_KEY` | **Yes** | `ai/ai.ts` | Groq API key |
| `GMAIL_USER` | **Yes** for email | `application.service.ts` | Gmail address used as sender |
| `GMAIL_PASS` | **Yes** for email | `application.service.ts` | Gmail **app password** (not the normal password) |

Not used by the current backend (legacy root scripts only): `LINKEDIN_EMAIL`, `LINKEDIN_PASSWORD`. The backend authenticates LinkedIn through `Backend/state.json`, not credentials.

> **No env template is committed.** Create `Backend/.env` (and optionally a `Backend/.env.example`) with the five variables above. The old root `.env.sample` was part of the removed legacy flow and has been deleted.

Example shape (values redacted):

```dotenv
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/linkedin_jobs
GROQ_API_KEY=...
GMAIL_USER=you@gmail.com
GMAIL_PASS=your_gmail_app_password
```

`GMAIL_USER_ID` / `GMAIL_PASSWORD` exist in `env.ts` but are not consumed anywhere; the mailer reads `process.env.GMAIL_USER` / `process.env.GMAIL_PASS` directly.

---

## 7. Data models

### 7.1 `RawPost` (`rawposts`)

Scraped LinkedIn post before LLM extraction.

| Field | Type | Rules |
| --- | --- | --- |
| `scrapeJobId` | String | required, indexed, groups a scrape run |
| `postUrl` | String | required, **unique** |
| `content` | String | required |
| `authorName` | String | default `null` (currently always null) |
| `postedAt` | Date | default `null` |
| `scrapedAt` | Date | default now |
| `processingStatus` | Enum | `pending` \| `processing` \| `completed` \| `failed`, default `pending` |
| `llmError` | String | default `null` |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes: `processingStatus`, `scrapeJobId`, `scrapedAt` (desc).

> There is **no** `ScrapeJob` collection. A "scrape job" exists only as the UUID string shared by `RawPost` and `Job` documents, so its overall status must be derived from those rows.

### 7.2 `Job` (`jobs`)

| Field | Type | Rules |
| --- | --- | --- |
| `postUrl` | String | required, unique, indexed |
| `title` | String | default null |
| `companyName` | String | default null |
| `recruiterName` | String | default null |
| `recruiterEmail` | String | default null |
| `linkedinProfile` | String | default null |
| `location` | String | default null |
| `employmentType` | String | default null |
| `experienceRequired` | String | default null |
| `skills` | [String] | default [] |
| `jobSummary` | String | default null |
| `source` | String | default `"linkedin"` |
| `scrapeJobId` | String | required, indexed |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes: `companyName`, `recruiterEmail`, `title`, `createdAt` (desc).

> The LLM prompt emits `email`, not `recruiterEmail`, and Mongoose strict mode drops unknown paths. **`recruiterEmail` is therefore always `null`**, which makes every application email fail. See §12.

### 7.3 `Candidate` (`candidates`)

| Field | Type | Rules |
| --- | --- | --- |
| `email` | String | required, unique, lowercase, trimmed |
| `name` | String | required |
| `linkedin` | String | default null |
| `phone` | String | default null |
| `location` | String | default null |
| `experienceYears` | String | default null |
| `availability` | String | default `""` |
| `openToRelocate` | Boolean | default null |
| `workAuthorization` | String | default `""` |
| `skills` | [String] | default [] |
| `projects` | [Project] | `{ name, skillsUsed: [String], summary }` |
| `experience` | [Experience] | `{ title, company, summary }` |
| `resumeFilePath` | String | required (server-side path) |
| `parsedAt` | Date | default now |
| `createdAt` / `updatedAt` | Date | timestamps |

### 7.4 `Application` (`applications`)

| Field | Type | Rules |
| --- | --- | --- |
| `batchId` | ObjectId → `ApplicationBatch` | required, indexed |
| `candidateId` | ObjectId → `Candidate` | required, indexed |
| `jobId` | ObjectId → `Job` | required, indexed |
| `recruiterEmail` | String | required |
| `status` | Enum | `sent` \| `opened` \| `replied` \| `interview` \| `rejected` \| `offer` |
| `appliedAt` | Date | default now |
| `createdAt` / `updatedAt` | Date | timestamps |

Unique compound index: `{ candidateId, jobId }` — one application per candidate per job.

### 7.5 `ApplicationBatch` (`applicationbatches`)

| Field | Type | Rules |
| --- | --- | --- |
| `candidateId` | ObjectId → `Candidate` | required, indexed |
| `searchQuery` | String | required |
| `totalJobs` | Number | required |
| `completedJobs` | Number | default 0 (increments on both success **and** failure) |
| `failedJobs` | Number | default 0 |
| `status` | Enum | `pending` \| `processing` \| `completed` \| `failed` |
| `startedAt` | Date | default now |
| `finishedAt` | Date | default null |
| `createdAt` / `updatedAt` | Date | timestamps |

### 7.6 Relationships

```
Candidate ──< ApplicationBatch ──< Application >── Job
     │                                  │
     └──────────────< Application >─────┘

scrapeJobId (string) is shared by RawPost and Job but is not a foreign key.
```

---

## 8. Existing API reference

Base URL: `http://localhost:<PORT>/api/v1`

All routes return JSON on success. There is no consistent error envelope, no pagination, and no auth.

### 8.1 `POST /linkedin/scrape`

Starts a LinkedIn post scrape. **Synchronous and slow** (launches a visible browser and scrolls for minutes).

**Request**

```json
{
  "querry": "java developer"
}
```

> The field is spelled `querry` (typo) in the controller. Missing field → `409` AppError (but see error-handling note).

**Behavior**

1. Launch Chromium (`headless: false`).
2. Load `state.json` if present.
3. Open `https://www.linkedin.com/search/results/content/?keywords=<querry>&f_TPR=r86400`.
4. Click *Date posted* → *Past 24 hours* → *Show results*.
5. Auto-scroll until the `div[role="listitem"]` count is unchanged for 3 checks (≈9 s after the last growth).
6. For each post: open the control menu, click *Copy link to post*, read the clipboard, extract `[data-testid="expandable-text-box"]` text and a relative time.
7. Keep posts where `isWithin24Hours(time)` **and** the content contains an email.
8. Insert `RawPost` documents with a new UUID `scrapeJobId`.

**Success `200`**

```json
{
  "status": "success",
  "data": { "scrapeJobId": "5f0c...uuid", "count": 7 }
}
```

**Notes**

- No `count` limit / max posts / timeout guard.
- Query string is not URL-encoded.
- A duplicate `postUrl` from an earlier scrape makes `insertMany({ ordered: false })` reject; the endpoint returns `500` even though non-duplicate posts were inserted.
- Errors inside the handler are re-thrown as `AppError(message, 500)`, so intended `404`s become `500`s.

---

### 8.2 `POST /linkedin/process/:scrapeJobId`

Runs LLM extraction on the raw posts of a scrape run and stores `Job` documents.

**Request:** no body, path parameter `scrapeJobId`.

**Behavior**

1. Load **all** `RawPost` documents for the `scrapeJobId` (the `processingStatus: "pending"` filter is a TODO).
2. Mark them `processing`.
3. For each post sequentially:
   - Build `JsonPromptFromPost([content])`.
   - Call Groq (`qwen/qwen3-32b`, JSON mode).
   - Accept the first array element.
   - Skip if the result or `email` is missing/invalid.
   - Push `{ ...result, postUrl, scrapeJobId }`.
4. If the LLM call throws globally, mark all posts `failed` + `llmError`.
5. If no jobs were extracted, reset posts to `pending` and return `404`.
6. `JobModel.insertMany(jobs, { ordered: false })`.
7. Mark raw posts `completed`.

**Success `200`**

```json
{ "status": "success", "message": "Stored sucessfully in the db" }
```

**Notes**

- Re-running the endpoint reprocesses completed posts and can hit the unique `postUrl` index → `500`.
- Per-post LLM failures are swallowed; those posts are not marked `failed`.
- No retry/backoff, no concurrency, no job count or job IDs returned.
- Field mismatch: prompt returns `email`; schema stores `recruiterEmail` → always null.

---

### 8.3 `GET /application/`

Returns every application, newest first.

**Success `200`**

```json
{
  "status": "success",
  "count": 2,
  "data": [
    {
      "_id": "...",
      "batchId": "...",
      "candidateId": { "_id": "...", "name": "Jane Doe", "email": "jane@example.com" },
      "jobId": { "_id": "...", "title": "Java Developer", "companyName": "Acme", "recruiterEmail": null },
      "recruiterEmail": "hr@acme.com",
      "status": "sent",
      "appliedAt": "2026-06-02T09:47:00.000Z",
      "createdAt": "...",
      "updatedAt": "..."
    }
  ]
}
```

No filtering, sorting options, or pagination.

---

### 8.4 `POST /application/apply`

Creates an application batch and starts processing it in the background.

**Request**

```json
{
  "candidateEmail": "jane@example.com",
  "searchQuery": "java"
}
```

**Behavior**

1. Find the candidate by exact email.
2. Find jobs with `createdAt >= now - 24h` where `title` **or** `skills` matches `searchQuery` as a case-insensitive Mongo regex.
3. Create `ApplicationBatch` with `status: "pending"`, `totalJobs`.
4. Respond immediately.
5. Background `processApplications(batchId, candidate, jobs)`:
   - Mark batch `processing`.
   - For each job: skip if an `Application` already exists; otherwise generate highlights/enhancements via Groq, build a tailored DOCX via Python, email it via Gmail, create an `Application` with status `sent`.
   - Increment `completedJobs` on success; increment `completedJobs` **and** `failedJobs` on failure.
   - Mark batch `completed` + `finishedAt` (even if all jobs failed).

**Success `200`**

```json
{
  "status": "success",
  "batchId": "...",
  "jobsCount": 5,
  "message": "Application process started"
}
```

**Notes**

- No explicit job selection; no `maxApplications`; no dry-run/test mode; no confirmation.
- `searchQuery` is interpolated into `$regex` unescaped → invalid pattern or regex injection can produce `500`.
- No endpoint to poll batch progress.
- Background work is in-process; a server restart leaves the batch stuck in `processing`.
- Because `recruiterEmail` is null on all jobs, every send currently throws and the batch finishes with `failedJobs == totalJobs`.

---

### 8.5 Candidate endpoints

**None are active.** `candidate/routes.ts` mounts no routes. `SaveCandidate` exists in the controller but:

- is not registered,
- expects `{ "filePath": "server/path/to/resume.docx" }` (a server filesystem path, not an upload),
- imports `extractResumeText` from `resume/parser.ts`, which does not export it → TypeScript build error.

---

### 8.6 Missing endpoints

There is no route for:

- listing/getting/updating jobs,
- listing scrape runs, raw posts, or their status,
- application batch status or retries,
- dashboard statistics,
- health checks,
- auth/session status,
- settings (Gmail/Groq/LinkedIn session),
- resume upload/download.

The frontend spec (`frontend.md`) defines the full API contract required to fill these gaps.

---

## 9. End-to-end workflows

### 9.1 Scrape + extract

```
POST /linkedin/scrape { querry }
   └─ Playwright (visible Chromium, state.json)
        └─ LinkedIn content search, last 24h
             └─ filter: email present + ≤ 24h
                  └─ RawPost[] (status: pending, scrapeJobId: UUID)
                       └─ 200 { scrapeJobId, count }

POST /linkedin/process/:scrapeJobId
   └─ RawPost[] → Groq (1 call per post) → validate email
        └─ Job[] (status implied by RawPost.completed)
             └─ 200 { message }
```

### 9.2 Apply

```
POST /application/apply { candidateEmail, searchQuery }
   ├─ Candidate lookup
   ├─ Job[] from last 24h matching regex
   ├─ ApplicationBatch (pending)
   └─ 200 { batchId, jobsCount }          ← response returned BEFORE work
        └─ background:
             batch → processing
             for each job:
               skip if Application(candidate, job) exists
               Groq → { highlights, resumeEnhancements }
               Python venv → generated/<ts>.docx
               Nodemailer/Gmail → recruiterEmail + attachment
               Application(status: sent)
             batch → completed
```

### 9.3 Resume parsing (intended, currently non-functional)

```
POST /candidate/save { filePath }
   └─ mammoth → resume text
        └─ Groq → Candidate JSON
             └─ upsert Candidate by email
```

---

## 10. LLM prompts and model behavior

All prompts live in `src/ai/prompt.ts`; the model is hardcoded in `src/ai/ai.ts`.

| Builder | Input | Output |
| --- | --- | --- |
| `JsonPromptFromPost(posts)` | Array of post contents | Array of `{ index, title, companyName, recruiterName, location, employmentType, experienceRequired, skills[], email, linkedinProfile, jobSummary }`; nulls for non-job posts or missing recruiter email |
| `JsonPromptForResume(resumeText)` | Raw resume text | `{ name, email, phone, location, linkedin, skills[], experienceYears, projects[], experience[] }` |
| `ApplicationPrompt(candidate, job)` | Candidate + Job documents | `{ highlights[], resumeEnhancements: { summary, skills: {category: value}, project_bullets: {project: string[]} } }` |

System prompt forces JSON-only output; the client uses `response_format: { type: "json_object" }` and `temperature: 0`. The raw model output is logged to the console.

---

## 11. Resume tailoring pipeline

1. `createTailoredResume(originalResumePath, resumeEnhancements)` creates `generated/` if needed.
2. Writes `<timestamp>_updates.json`.
3. Spawns `src/modules/resume/python/venv/Scripts/python.exe` with `update_resume.py <input> <output> <updates>`.
4. The Python script:
   - finds the paragraph after a `SUMMARY` heading and replaces it,
   - finds `TECHNICAL SKILLS` lines starting with each category label and replaces the value,
   - clones the first `List Paragraph` bullet under a matching project and inserts new bullets,
   - saves `<timestamp>.docx`.
5. Node returns the output path.

**Constraints**

- Windows-only venv path (`Scripts/python.exe`). macOS/Linux need `bin/python`.
- Input path is a server filesystem path taken from the client (`candidate.resumeFilePath`) — arbitrary file access risk.
- Python failures are caught and ignored; the function still returns a path that may not exist, so emailing fails later.
- Generated resumes are never cleaned up (TODO in `application.service.ts`).
- The script depends on the specific resume template structure (SUMMARY / TECHNICAL SKILLS / List Paragraph bullets).

---

## 12. Known issues, bugs, and risks

### Critical / blocking

| # | Area | Issue | Impact |
| --- | --- | --- | --- |
| 1 | Build | `candidate/controller.ts` imports `extractResumeText` from `resume/parser.ts`, but that function is not exported | `npx tsc` fails with `TS2305`; resume parsing cannot work |
| 2 | Build | `tsconfig.json` uses `moduleResolution: "node"`, rejected by TypeScript 6 (`TS5107`) | `npm run build` fails unless `ignoreDeprecations: "6.0"` or a newer resolution is configured |
| 3 | Jobs | Prompt/type uses `email`; `Job` schema uses `recruiterEmail` | `recruiterEmail` always null → every application email throws |
| 4 | Candidates | No upload endpoint; candidate router empty | Frontend cannot onboard a candidate |
| 5 | CORS | No `cors` middleware | Browser calls from the Next.js origin are blocked |
| 6 | Errors | No error middleware; `AppError.statusCode` unused | Clients receive HTML 500s; FE cannot parse errors or show 404/409 |
| 7 | Read APIs | No job/scrape/batch read endpoints | Dashboard cannot display the pipeline |
| 8 | Async | Scrape and process run inside the HTTP request | Requests take minutes and can time out; no progress |
| 9 | Auth | No authentication/authorization | Anyone who reaches the API can scrape and send emails |

### High

| # | Area | Issue |
| --- | --- | --- |
| 10 | Scrape | Duplicate `postUrl` makes `insertMany` reject → `500` even after partial insert |
| 11 | Process | Reprocesses already-completed posts (status filter TODO) → duplicate LLM spend + unique-index errors |
| 12 | Time parsing | `isWithin24Hours` rejects `Yesterday`, `Today`, minutes, and weeks; `parseLinkedInTime` returns `null` for them |
| 13 | Scraper | `headless: false`, UI-text selectors, clipboard dependency, no login verification (`isLoggedIn` logic is effectively disabled), author always empty, no max/timeout |
| 14 | Apply | `searchQuery` used as a raw regex; no escaping |
| 15 | Apply | No max applications, dry-run, allowlist, or confirmation |
| 16 | Batch | `completedJobs` increments on failure too; semantics unclear |
| 17 | Batch | In-process background job; restart leaves batches stuck |
| 18 | Resume | Python errors swallowed; returned path may not exist |
| 19 | Resume | Windows-only venv path |
| 20 | Config | `env.ts` exposes `GMAIL_USER_ID`/`GMAIL_PASSWORD`, but mailer reads `process.env` directly; names inconsistent |
| 21 | Config | No committed env template; add `Backend/.env.example` documenting `MONGO_URI`, `GROQ_API_KEY`, `GMAIL_USER`, `GMAIL_PASS`, `PORT` |
| 22 | Validation | `zod` is installed but unused; no request validation |
| 23 | Privacy | `console.log` prints post content, prompts, and model output |
| 24 | Ops | No health check, graceful shutdown, or request logging |
| 25 | Types | `job/types.ts` is empty; no shared DTO/API types |

### Medium / cleanup

- `crypto.randomUUID()` relies on the Node ≥ 19 global; import `crypto` explicitly.
- Scrape query is not `encodeURIComponent`-ed.
- `RawPost.authorName` is never populated.
- No unique content hash for raw posts.
- `Application` statuses (`opened`, `replied`, `interview`, `rejected`, `offer`) have no update endpoint.
- Candidate fields `availability`, `openToRelocate`, `workAuthorization` are never extracted; the email template hardcodes "yes".
- Email HTML interpolates unescaped candidate/job values.
- No index on `Application.status` or `appliedAt`.
- Unused deps: `zod`, `ollama`, `docx`, `pizzip`, `crypto`; unused imports in `application.service.ts`.
- `package.json` `"main": "index.js"` is wrong for a `src/index.ts` project.
- No tests, linting, or CI.
- MongoDB connection failure exits the whole process without retry.

---

## 13. Security and compliance notes

- `state.json` contains live LinkedIn session cookies — treat it like a password and keep it out of git.
- `.env` contains a Gmail app password and Groq key — never commit, never expose to the frontend.
- Serving `candidate.resumeFilePath` from client input allows arbitrary server file attachment; only accept uploads into a controlled directory.
- The API has no auth; do not expose it publicly as-is.
- Automated LinkedIn scraping and bulk emailing can violate LinkedIn's Terms of Service and anti-spam laws (CAN-SPAM/GDPR/PECR). Use rate limits, opt-outs, and only contact publicly posted business addresses.
- LLM prompts include full resume and job data; confirm the provider's data-retention policy.

---

## 14. Running locally (Windows)

```powershell
cd C:\Hemant\code\Linked-in-Job-Automation-API\Backend

# 1. Install dependencies
npm install

# 2. Create .env with PORT, MONGO_URI, GROQ_API_KEY, GMAIL_USER, GMAIL_PASS
#    (see §6; create Backend/.env)

# 3. Ensure MongoDB is reachable

# 4. Ensure a valid LinkedIn session exists
#    Backend/state.json must be a Playwright storage-state file.
#    If it is missing/expired, create it with a one-off Playwright login
#    script (the legacy root manual-login.js has been removed).

# 5. Ensure the Python venv exists and has python-docx
#    src/modules/resume/python/venv/Scripts/python.exe must exist.

# 6. Run
npm run dev      # nodemon + ts-node
# or
npm run build
npm start
```

**Important:** all runtime paths (`state.json`, `generated/`, `src/modules/resume/python/...`) are resolved from `process.cwd()`. Always start the server **from the `Backend/` directory**.

Recommended dev port for the backend is **4000**, because the Next.js frontend conventionally uses 3000.

### Minimal smoke test

```powershell
# Start a scrape (expects a valid state.json)
curl.exe -X POST http://localhost:4000/api/v1/linkedin/scrape ^
  -H "Content-Type: application/json" ^
  -d "{\"querry\":\"java developer\"}"

# Process the returned scrapeJobId
curl.exe -X POST http://localhost:4000/api/v1/linkedin/process/<scrapeJobId>

# List applications
curl.exe http://localhost:4000/api/v1/application
```

---

## 15. Recommended next steps (backend)

Ordered by what unblocks the frontend fastest:

1. **Fix the build:** export `extractResumeText` (or remove the import), and update `tsconfig` for TypeScript 6.
2. **Add infrastructure middleware:** JSON error handler, 404 handler, CORS allowlist, `helmet`, request logging, optional rate limiting, `GET /health`.
3. **Unify the API envelope** (`{ success, data, meta }` / `{ success: false, error }`) and honor `AppError.statusCode`.
4. **Fix the `email` → `recruiterEmail` mapping** in the extraction step.
5. **Introduce a `ScrapeJob` collection** with `status`, `stage`, `progress`, `counts`, `error`, `startedAt`, `finishedAt`; run scrape and processing as background jobs; return `202` immediately.
6. **Add read APIs:** jobs list/detail, raw posts list, scrape-run list/status, application batches list/status, dashboard stats.
7. **Implement candidate onboarding:** `multipart/form-data` upload (size/type limits), parse with mammoth + LLM, `PATCH` to confirm edits, store under `uploads/`.
8. **Make application sending safe:** explicit `jobIds`, `maxApplications`, `dryRun`, validation, per-application error storage, retry endpoint, and a real queue/worker.
9. **Fix scraper reliability:** headless config, proper login/session check, `encodeURIComponent`, time-format support, max posts/timeout, dedupe/upsert, author extraction.
10. **Harden:** auth, input validation with zod, secret management, log redaction, tests, CI, Docker.
