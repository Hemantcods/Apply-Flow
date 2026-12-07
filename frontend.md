# Frontend Specification — Next.js Job Automation Dashboard

> Companion document: [`backend.md`](./backend.md) describes the current backend, its models, and its gaps. This document defines the frontend product spec, the Next.js architecture, and the **backend API contract the frontend requires**.

---

## 1. Product summary

A single-user, self-hosted dashboard that turns LinkedIn hiring posts into tailored job applications. The user can:

1. Connect a LinkedIn session and a Gmail sender.
2. Upload and review a structured resume profile.
3. Run a scrape for a query (posts from the last 24 h that contain an email).
4. Review the scraped posts and the AI-extracted jobs.
5. Select jobs and launch a tailored-application batch.
6. Track every application, batch, and reply status from one dashboard.

**Core value:** replace a manual loop (search → copy post → extract recruiter email → tailor resume → send email → track) with a visible, auditable pipeline.

**Primary screen:** the dashboard, with the scrape → extract → apply → track pipeline always visible.

---

## 2. What the backend can do today

The frontend must be designed against reality, not the ideal. Current capabilities:

| Capability | Current backend | Frontend implication |
| --- | --- | --- |
| Start scrape | `POST /api/v1/linkedin/scrape` — **synchronous, can take minutes** | Needs async job + progress polling; see required `POST /scrape-jobs` |
| Read scrape status | ❌ none | Cannot show progress today |
| Read raw scraped posts | ❌ none | Cannot review posts today |
| Run extraction | `POST /api/v1/linkedin/process/:scrapeJobId` — synchronous | Needs async job + progress |
| List jobs | ❌ none | No jobs screen possible today |
| Candidate onboarding | ❌ route disabled + build error | Needs upload + parse + CRUD APIs |
| Start application batch | `POST /api/v1/application/apply` with `{ candidateEmail, searchQuery }` — implicit job selection | Needs explicit `jobIds`, safety options |
| Batch progress | ❌ none | Needs batch detail endpoint |
| List applications | `GET /api/v1/application` — no filters/pagination | Needs paginated `/applications` |
| Update application status | ❌ none | Needs `PATCH /applications/:id` |
| Error format | HTML 500 (no error middleware, no CORS) | Needs JSON error envelope + CORS/BFF |
| Auth | ❌ none | Needs auth or a server-side proxy (BFF) |
| Health/settings | ❌ none | Needs `/health` + `/system/*` |

The backend also has a **critical bug**: extracted jobs store `recruiterEmail = null` (prompt returns `email`, schema expects `recruiterEmail`), so every send fails. The frontend must surface "no recruiter email" clearly and block sending until fixed.

**Design stance:** build the UI for the target contract in §11, and add a thin adapter layer so the few existing endpoints can still be used during development. Do not bake the current synchronous behavior into the UI.

---

## 3. Personas and jobs-to-be-done

**Primary persona — the job seeker (single user, technical).**
- "I want to find fresh hiring posts that actually include a recruiter email."
- "I want to check what the AI extracted before anything is sent."
- "I want to send a resume tailored to each job without editing it by hand."
- "I want to know exactly what was sent, to whom, and whether anyone replied."
- "I don't want to accidentally spam 200 people."

**Secondary persona — the operator (same person, debugging).**
- "Is my LinkedIn session still valid?"
- "Is Gmail configured?"
- "Why did this application fail?"

---

## 4. UX principles

1. **Review before send.** Nothing leaves the system without an explicit confirmation step. Dry-run is the default for a new user.
2. **Show the pipeline.** Every screen answers "where is this item in the scrape → extract → apply → track flow?"
3. **Explain failures.** Never a silent failure; show the reason, the affected item, and a retry action.
4. **Dense but calm.** This is a data tool: tables, filters, and status chips, not a marketing site.
5. **Safe by default.** Caps, confirmations, disable buttons when prerequisites are missing.
6. **Resumable.** Long operations are background jobs with persistent status.
7. **No dead ends.** Every empty state has a primary action.

---

## 5. Information architecture

| Route | Purpose | Priority |
| --- | --- | --- |
| `/login` | Single-user sign-in | P0 |
| `/` | Dashboard overview | P0 |
| `/scrape` | New scrape form + recent runs | P0 |
| `/scrape/[id]` | Scrape run progress + raw posts + process action | P0 |
| `/jobs` | Extracted jobs table + filters + bulk select | P0 |
| `/jobs/[id]` | Job detail / edit / apply | P1 |
| `/candidates` | Candidate list + upload | P0 |
| `/candidates/[id]` | Candidate profile + resume + edit | P1 |
| `/apply` | Application wizard | P0 |
| `/applications` | Application tracker | P0 |
| `/applications/[id]` | Application detail + timeline | P1 |
| `/batches/[id]` | Batch progress + per-job results | P0 |
| `/settings` | LinkedIn, Gmail, AI, safety, data | P0 |

Navigation: collapsible left sidebar (Dashboard, Scrape, Jobs, Candidates, Applications, Settings), top bar with global search, environment status pills (LinkedIn / Gmail / AI), theme toggle, and a "New scrape" primary button.

---

## 6. Page specifications

### 6.1 `/` — Dashboard

**Purpose:** answer "what is happening right now?" in under five seconds.

**Sections**

1. **Onboarding checklist** (only when incomplete): upload resume → connect LinkedIn → connect Gmail → run first scrape.
2. **Stat cards** (6):
   - Jobs found (total / today)
   - Jobs with recruiter email
   - Applications sent (total / today)
   - Replies / interviews
   - Active batch (running/pending)
   - Active scrape run
3. **Pipeline strip:** Scrape → Extract → Review → Apply → Track, each showing a count and a shortcut.
4. **System status:** MongoDB, Groq, Gmail, LinkedIn session — green/amber/red with "last checked".
5. **Charts** (2–3):
   - Applications per day, last 14 days (bar/line).
   - Application status funnel (sent → opened → replied → interview → offer).
   - Top companies / top skills (horizontal bar).
6. **Recent activity:** last 10 applications with job, company, status, time; link to detail.
7. **Quick actions:** New scrape, Upload resume, Review jobs.

**States**
- Loading: skeletons matching the card grid.
- Empty (first run): checklist + three big actions; hide charts.
- Partial: if stats endpoint fails, show cards as "—" and a retry banner, not a full-page error.

**APIs:** `GET /dashboard/summary`, `GET /dashboard/timeseries`, `GET /dashboard/activity`, `GET /system/status`.

---

### 6.2 `/scrape` — New scrape + history

**Form fields**

| Field | Control | Default | Validation |
| --- | --- | --- | --- |
| Query | text | — | required, 2–200 chars |
| Posted within | select | 24 hours | 1h / 24h / 7d (backend should support; 24h today) |
| Max posts | select | 25 | 10 / 25 / 50 / 100 |
| Require recruiter email | switch | on | — |
| Employment type | multi-select (advanced) | any | — |
| Location | text (advanced) | — | — |
| Run extraction automatically | switch (advanced) | off | — |

**Behavior**
- Submit → `POST /scrape-jobs` → `202` → navigate to `/scrape/[id]`.
- Disable submit if a run is already active (or allow queue and show a warning).
- Show a hint: "Scraping opens a browser on the server and may take 1–3 minutes."

**History table:** query, status, posts found/kept, jobs created, started, duration, actions (open, cancel, delete).

**Empty state:** explain the workflow and link to Settings if the LinkedIn session is not connected.

**APIs:** `POST /scrape-jobs`, `GET /scrape-jobs`, `GET /system/linkedin/session`.

---

### 6.3 `/scrape/[id]` — Scrape run detail

**Header:** query, status badge, elapsed time, cancel button.

**Stepper:** Queued → Scraping → Filtering → Ready for review → Extracting → Completed (or Failed/Cancelled).

**Progress panel**
- Determininate progress where possible (`progress: 0–100`).
- Live counters: posts found, posts kept, posts with email, jobs created, failed.
- Log stream (latest 100 lines, auto-scroll, plain text, redact emails optionally).
- Error callout with remediation (e.g. "LinkedIn session expired → open Settings").

**Raw posts table**
- Columns: snippet (truncated 160 chars), email found (yes/no), author, posted time, post link, extraction status.
- Row click → side panel with full post content (plain text, whitespace preserved) and extracted job preview.
- Filter: all / pending / completed / failed / no email.

**Actions**
- "Process posts" → `POST /scrape-jobs/:id/process` (only when scraping is done).
- "Retry failed" → same with `retryFailed: true`.
- "Create applications" → `/apply?jobIds=...` after jobs exist.

**Polling:** every 2 s while status is active; stop on terminal. Show "last updated" and a refresh button.

**APIs:** `GET /scrape-jobs/:id`, `GET /scrape-jobs/:id/raw-posts`, `POST /scrape-jobs/:id/process`, `POST /scrape-jobs/:id/cancel`, `GET /scrape-jobs/:id/events` (optional SSE).

---

### 6.4 `/jobs` — Jobs table

**Filters (URL-synced)**
- Search `q` (title, company, recruiter, skills).
- Company.
- Location.
- Employment type.
- Experience required.
- Has recruiter email (default: on).
- Scrape run.
- Date range.
- Sort (newest, company, title).

**Table columns:** checkbox, title, company, recruiter (name + email), location, type, experience, skills (first 3 + `+n`), source, found date, actions (view, apply).

**Bulk actions:** select all on page, "Apply to N selected" (opens `/apply` with `jobIds`), "Delete".

**Row detail** (drawer or `/jobs/[id]`):
- Full summary.
- Recruiter name, email (copy button), LinkedIn profile (external link).
- Source post link (external).
- Skills chips.
- Edit mode: title, company, recruiter name/email, location, employment type, experience, skills, summary. Save via `PATCH`.
- "Apply to this job."
- "Reprocess from source post."

**States**
- Empty: "No jobs yet — run a scrape."
- No results: "No jobs match these filters" + clear filters.
- Jobs without email: dimmed, checkbox disabled, tooltip "No recruiter email".

**APIs:** `GET /jobs`, `GET /jobs/:id`, `PATCH /jobs/:id`, `DELETE /jobs/:id`, `POST /jobs/bulk-delete`, `POST /jobs/:id/reprocess`.

---

### 6.5 `/candidates` — Candidate list + upload

**List:** cards or table with name, email, location, experience, skills count, applications count, updatedAt, actions.

**Upload flow (primary)**
1. Dropzone: `.docx` (PDF later), max 5 MB, one file.
2. `POST /candidates/parse` (multipart) → parsed draft + warnings.
3. Review screen with editable sections:
   - Identity: name*, email*, phone, location, LinkedIn, experience years.
   - Skills: chip input (add/remove).
   - Projects: repeatable cards (name, skillsUsed, summary).
   - Experience: repeatable cards (title, company, summary).
4. Save → `POST /candidates` → candidate detail.
5. If the email already exists, prompt to update the existing candidate.

**Detail:** profile, resume download, "Re-upload resume", "Re-parse", applications count, edit, delete (typed confirmation).

**APIs:** `POST /candidates/parse`, `POST /candidates`, `GET /candidates`, `GET /candidates/:id`, `PATCH /candidates/:id`, `DELETE /candidates/:id`, `PUT /candidates/:id/resume`, `GET /candidates/:id/resume`.

---

### 6.6 `/apply` — Application wizard

A 5-step wizard. Deep-linkable via `?jobIds=a,b,c` and `?candidateId=x`.

**Step 1 — Candidate.** Select an existing candidate; shortcut to upload. Show resume file and last parsed date.

**Step 2 — Jobs.**
- Pre-filled from the jobs selection.
- Searchable table with checkboxes; only jobs with a recruiter email are selectable.
- Show "N selected / N with email / N already applied".
- Option "Select all filtered".
- Blocked jobs section with reasons (no email, already applied).

**Step 3 — Options.**
- **Dry run** (default ON until the user has sent at least one batch).
- Max applications (default 10, hard cap from settings).
- Skip already-applied jobs (default ON).
- Test email override (send everything to one address) — advanced.
- Tailor resume per job (default ON; off = send the base resume).

**Step 4 — Review.**
- Recipient table: job, company, recruiter email, resume variant.
- Email preview: subject + rendered body (same template the backend uses).
- Warnings: missing email, duplicate recipient, daily cap reached.
- Consent checkbox: "I confirm I have a legitimate reason to contact these recipients."
- If dry run is OFF, require typing the number of emails to send.

**Step 5 — Launch.** `POST /application-batches` → `202` → `/batches/[id]`.

**Safety rules**
- Never auto-start sending after selection.
- Disable launch if 0 valid jobs.
- Show total and cap prominently.
- Respect backend `maxApplications` and `dryRun` even if the UI is bypassed.

**APIs:** `GET /candidates`, `GET /jobs`, `POST /application-batches`.

---

### 6.7 `/batches/[id]` — Batch progress

- Header: candidate, mode (dry run / live), status, started, elapsed, ETA.
- Progress: processed / total, with sent / failed / skipped counts.
- Per-job table: job, company, recruiter email, status (queued/generating/sending/sent/failed/skipped), error message, actions (retry).
- Cancel batch.
- When complete: summary card + "View applications".
- Poll every 2 s while active; stop on terminal.
- On failure: show the error and a retry-failed action.

**APIs:** `GET /application-batches/:id`, `GET /application-batches/:id/applications`, `POST /application-batches/:id/cancel`, `POST /application-batches/:id/retry`.

---

### 6.8 `/applications` — Application tracker

**Table columns:** job title, company, recruiter email, candidate, batch, status, applied at, last update, actions.

**Filters:** status (multi), candidate, company, date range, batch, has error.

**Status controls:** inline badge + dropdown to set `sent | opened | replied | interview | rejected | offer` (manual tracking).

**Actions:** view detail, resend (with confirmation), download tailored resume, open source job/post.

**Detail (`/applications/[id]`):** timeline (created → sent → status changes), email subject/body preview, tailored resume download, job summary, recruiter info, error if failed.

**APIs:** `GET /applications`, `GET /applications/:id`, `PATCH /applications/:id`, `POST /applications/:id/resend`, `GET /applications/:id/resume`, `GET /applications/stats`.

---

### 6.9 `/settings` — Settings

**LinkedIn session**
- Status: connected / expired / missing, last checked.
- "Check now" → `POST /system/linkedin/session/check`.
- "Start login" → launches a headed browser on the server; show a polling status card. Provide CLI fallback (`npm run login`).
- Advanced: upload a `state.json` file.

**Gmail**
- Show masked sender address.
- "Send test email" → dialog with recipient → `POST /system/gmail/test`.
- Last send result.

**AI**
- Provider/model display.
- "Test extraction" with a sample post → `POST /system/llm/test`.

**Safety**
- Default dry run (on).
- Max applications per batch (default 10).
- Daily send cap (default 25).
- Blocked domains.
- Require typed confirmation (on).

**Data**
- Export applications/jobs as CSV.
- Danger zone: delete scrape runs / jobs / applications / all data (typed confirmation).

**About**
- Backend version, uptime, health, links to docs.

**APIs:** `GET /system/status`, `GET/PATCH /system/settings`, `POST /system/linkedin/session/check`, `POST /system/linkedin/session/login`, `GET /system/linkedin/session/login/:id`, `POST /system/gmail/test`, `POST /system/llm/test`, `GET /health`.

---

## 7. Core workflow state machines

### 7.1 Scrape job

```
queued
  └─ scraping ──► filtering ──► ready_for_review
                                   ├─ (auto-extract) ──► extracting ──► completed
                                   └─ (manual) POST /process ──► extracting ──► completed
any active state ──► cancelled
any state ──► failed
```

### 7.2 Raw post

```
pending ──► processing ──► completed
                      └──► skipped (not a job / no email)
                      └──► failed (llm_error)
```

### 7.3 Application batch

```
pending ──► processing ──► completed
                      └──► failed
any active state ──► cancelled
```

Per application: `queued → generating_resume → sending → sent` with `failed` / `skipped` branches.

### 7.4 Polling policy

| Resource | Active interval | Terminal behavior |
| --- | --- | --- |
| Scrape job | 2 s | stop, invalidate jobs/dashboard |
| Batch | 2 s | stop, invalidate applications/dashboard |
| Dashboard | 30 s (or on focus) | — |
| System status | 60 s | — |

Use a `refetchInterval` callback that returns `false` when the status is terminal. Show a subtle "Live" indicator while polling.

---

## 8. Design system and component inventory

### 8.1 Visual direction

- **Style:** modern operations dashboard. Neutral slate grays, indigo primary, semantic status colors.
- **Density:** comfortable-compact; 36–40 px table rows; 8 px spacing scale.
- **Surfaces:** white/dark cards with 1 px borders, subtle shadows, 12 px radii.
- **Typography:** Inter (UI), JetBrains Mono for emails/logs/paths.
- **Status colors:** sent = blue, replied = violet, interview = amber, offer = green, rejected = red, failed = red, skipped = gray, processing = animated blue.
- **Motion:** 150–200 ms transitions; respect `prefers-reduced-motion`.

### 8.2 Component inventory

**Layout:** AppShell, Sidebar, Topbar, PageHeader, Breadcrumbs, ThemeToggle, CommandMenu (⌘K).

**Data:** StatCard, MetricDelta, DataTable (sort/filter/paginate/select), Pagination, EmptyState, ErrorState, Skeleton, StatusBadge, ProgressBar, ProgressRing, Stepper, Timeline, CopyButton.

**Forms:** FormField, Input, Textarea, Select, MultiSelect, Switch, Checkbox, RadioGroup, ChipInput, Dropzone, ConfirmDialog, TypedConfirmDialog, DateRangePicker.

**Domain:** PipelineStrip, SystemStatusPills, ScrapeForm, ScrapeProgress, RawPostTable, RawPostDrawer, JobTable, JobFilters, JobDetail, EmailPreview, ApplyWizard, RecipientTable, SafetyOptions, ApplicationTable, StatusSelect, BatchProgress, ActivityFeed, TrendChart, FunnelChart, TopBarChart.

**Feedback:** Toast (sonner), Alert, InlineError, LoadingButton, RetryButton.

Use **shadcn/ui** (Radix primitives) for accessible base components; do not hand-roll dialogs, selects, or dropdowns.

---

## 9. Next.js technical specification

### 9.1 Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 15+ (App Router) |
| Language | TypeScript (strict) |
| UI | React 19, Tailwind CSS, shadcn/ui, Radix, lucide-react |
| Server state | TanStack Query v5 |
| Tables | TanStack Table v8 |
| Forms | react-hook-form + zod (`@hookform/resolvers`) |
| Charts | Recharts |
| Toasts | sonner |
| Theme | next-themes (light/dark/system) |
| Dates | date-fns |
| Upload | react-dropzone |
| Auth | Auth.js (NextAuth) credentials **or** a minimal signed-cookie session for single-user mode |
| Testing | Vitest + React Testing Library, Playwright for E2E |

### 9.2 Folder structure

```
frontend/
├─ .env.example
├─ next.config.ts
├─ package.json
├─ tsconfig.json
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx
│  │  ├─ globals.css
│  │  ├─ (auth)/login/page.tsx
│  │  ├─ (dashboard)/
│  │  │  ├─ layout.tsx                 # sidebar + topbar + providers
│  │  │  ├─ page.tsx                   # dashboard
│  │  │  ├─ scrape/page.tsx
│  │  │  ├─ scrape/[id]/page.tsx
│  │  │  ├─ jobs/page.tsx
│  │  │  ├─ jobs/[id]/page.tsx
│  │  │  ├─ candidates/page.tsx
│  │  │  ├─ candidates/[id]/page.tsx
│  │  │  ├─ apply/page.tsx
│  │  │  ├─ applications/page.tsx
│  │  │  ├─ applications/[id]/page.tsx
│  │  │  ├─ batches/[id]/page.tsx
│  │  │  └─ settings/page.tsx
│  │  └─ api/
│  │     └─ backend/[...path]/route.ts # BFF proxy (optional but recommended)
│  ├─ components/
│  │  ├─ ui/                           # shadcn primitives
│  │  ├─ layout/
│  │  ├─ dashboard/
│  │  ├─ scrape/
│  │  ├─ jobs/
│  │  ├─ candidates/
│  │  ├─ apply/
│  │  ├─ applications/
│  │  └─ settings/
│  ├─ hooks/
│  │  ├─ use-scrape-job.ts
│  │  ├─ use-application-batch.ts
│  │  ├─ use-dashboard.ts
│  │  └─ use-debounced-value.ts
│  ├─ lib/
│  │  ├─ api.ts                        # typed fetch client
│  │  ├─ query-client.ts
│  │  ├─ auth.ts
│  │  ├─ format.ts
│  │  └─ validators.ts                 # zod schemas
│  └─ types/
│     └─ api.ts                        # shared DTOs
└─ middleware.ts                       # route protection
```

### 9.3 Rendering and data-fetching strategy

- **Server Components** for the static shell, layout, and initial metadata.
- **Client Components** for every interactive table, form, wizard, and polling surface.
- **TanStack Query** owns all server state. No ad-hoc `useEffect` fetching.
- **URL query params** are the source of truth for table filters/sort/page (shareable links, back/forward).
- **Mutations** invalidate the affected query keys:
  - scrape create → invalidate `scrape-jobs`, `dashboard`
  - process → invalidate `scrape-job/:id`, `jobs`, `dashboard`
  - batch create → invalidate `batches`, `applications`, `dashboard`
  - status update → invalidate `applications`, `application/:id`, `dashboard`
- **Polling** via `refetchInterval` callbacks (see §7.4). Optionally upgrade to SSE later without changing screens.
- **Prefetch** on hover for job/application detail.
- **Error boundaries** per route segment + a global `error.tsx`.
- **Streaming** with `loading.tsx` skeletons for each route.

### 9.4 API client and BFF proxy

**Recommended:** call the backend through a Next.js Route Handler (`/api/backend/[...path]`) that:

- attaches the backend bearer token server-side (never exposed to the browser),
- forwards JSON and multipart bodies,
- normalizes the error envelope,
- avoids CORS entirely,
- can add a correlation ID.

```ts
// src/lib/api.ts (browser side)
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/backend${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok || payload?.success === false) {
    throw new ApiError(
      payload?.error?.code ?? "UNKNOWN",
      payload?.error?.message ?? `Request failed (${res.status})`,
      res.status,
      payload?.error?.details,
    );
  }

  return payload.data as T;
}
```

- If the BFF is not used, enable CORS on the backend with an explicit origin allowlist and keep the token in an httpOnly cookie (never `localStorage` for long-lived secrets).

### 9.5 Auth (single-user MVP)

- Login page with one password (from a server-only env var).
- Session stored in a signed, httpOnly, `SameSite=Lax`, `Secure` cookie.
- `middleware.ts` redirects unauthenticated users to `/login`.
- All backend calls are made server-side or through the BFF with a bearer token.
- Logout clears the cookie.
- If multi-user is ever needed, switch to Auth.js with a database adapter; the rest of the app is unchanged.

### 9.6 Environment variables

```dotenv
# browser-visible
NEXT_PUBLIC_APP_NAME=JobPilot

# server-only (never prefix with NEXT_PUBLIC_)
BACKEND_API_URL=http://localhost:4000/api/v1
BACKEND_API_TOKEN=change-me
AUTH_SECRET=change-me-too
APP_LOGIN_PASSWORD=change-me
```

- Backend dev port should be **4000** (Next.js uses 3000).
- All secrets stay server-side; the BFF is the only component that knows `BACKEND_API_TOKEN`.

---

## 10. API contract conventions (required from the backend)

These conventions apply to every endpoint in §11.

### 10.1 Base and versioning

- Base path: `/api/v1`
- JSON only, except multipart uploads.
- All IDs are strings (Mongo ObjectId hex or UUID).
- All timestamps are ISO 8601 UTC strings (`2026-06-02T09:47:00.000Z`).

### 10.2 Success envelope

```json
{
  "success": true,
  "data": { },
  "meta": { }
}
```

`meta` is used for pagination and operation metadata:

```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "pageSize": 20, "total": 143, "totalPages": 8 }
}
```

### 10.3 Error envelope

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "query is required",
    "details": [{ "field": "query", "issue": "required" }]
  }
}
```

| HTTP | `code` examples |
| --- | --- |
| 400 | `VALIDATION_ERROR`, `INVALID_ID` |
| 401 | `UNAUTHENTICATED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT`, `ALREADY_RUNNING`, `DUPLICATE` |
| 422 | `UNPROCESSABLE` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` |
| 502/503 | `UPSTREAM_UNAVAILABLE` (Groq/Gmail/LinkedIn) |

### 10.4 Pagination, filtering, sorting

- Query: `?page=1&pageSize=20`
- Sort: `?sort=-createdAt` (`-` = descending; allowlisted fields only).
- Search: `?q=...`
- Date range: `?from=<iso>&to=<iso>`
- `pageSize` max 100, default 20.
- Return `meta` with `page`, `pageSize`, `total`, `totalPages`.

### 10.5 Async operations

Long-running operations must not block the request:

- Return **`202 Accepted`** with the created resource (`ScrapeJob` or `ApplicationBatch`) and its `id`.
- Provide a `GET` status endpoint and per-item results.
- Support cancellation and retry where meaningful.
- Use idempotency: accept `Idempotency-Key` on `POST /scrape-jobs` and `POST /application-batches`; return the existing resource for a repeated key within 24 h.

### 10.6 Auth and CORS

- `Authorization: Bearer <token>` on all endpoints except `GET /health`.
- Or, if the BFF pattern is used, the backend may restrict to the server's IP/origin.
- CORS allowlist: `http://localhost:3000` (and the deployed frontend origin) with `Authorization`, `Content-Type`, `Idempotency-Key` allowed.
- Return `401` JSON (not an HTML redirect) for unauthenticated API calls.

### 10.7 Safety headers

- `X-Request-Id` echoed or generated.
- `Retry-After` on `429`/`503`.

---

## 11. Required API catalog (frontend → backend)

Priority: **P0** = blocks the core dashboard, **P1** = needed for a complete product, **P2** = nice to have.

### 11.1 Auth & system

| Priority | Method | Path | Request | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| P0 | GET | `/health` | — | `{ success, data: { status, version, uptime } }` | No auth; liveness only |
| P0 | GET | `/system/status` | — | `{ db, llm, gmail, linkedinSession, version, uptime }` | Per-dependency status + `checkedAt` |
| P0 | GET | `/system/linkedin/session` | — | `{ connected, expiresAt?, lastCheckedAt? }` | Drives Settings + scrape guard |
| P0 | POST | `/system/linkedin/session/check` | — | `{ connected, expiresAt }` | Validates `state.json` live |
| P1 | POST | `/system/linkedin/session/login` | — | `202 { id, status }` | Launches a headed browser; poll status |
| P1 | GET | `/system/linkedin/session/login/:id` | — | `{ id, status, error? }` | `queued\|waiting\|connected\|failed` |
| P1 | PUT | `/system/linkedin/session` | multipart `state` | `{ connected }` | Advanced upload fallback |
| P1 | DELETE | `/system/linkedin/session` | — | `204` | Disconnect |
| P1 | POST | `/system/gmail/test` | `{ to }` | `{ sent, messageId }` | Sends a test email |
| P1 | GET | `/system/settings` | — | `{ dryRunDefault, maxApplications, dailyCap, blockedDomains, senderEmail }` | Non-secret settings |
| P1 | PATCH | `/system/settings` | partial settings | updated settings | — |
| P2 | POST | `/system/llm/test` | `{ text? }` | `{ ok, model, latencyMs }` | — |
| P2 | GET | `/system/logs` | `?level=&page=` | paginated log lines | Redact emails/secrets |
| P0 | POST | `/auth/login` | `{ password }` | `{ token, expiresAt }` | If not using BFF-only auth |
| P1 | GET | `/auth/me` | — | `{ authenticated: true }` | — |
| P1 | POST | `/auth/logout` | — | `204` | — |

### 11.2 Candidates

| Priority | Method | Path | Request | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| P0 | POST | `/candidates/parse` | multipart `resume` | `{ draft, warnings[], resumeId }` | Parse only, do not persist |
| P0 | POST | `/candidates` | `{ profile, resumeId }` | `201 Candidate` | Persist reviewed profile |
| P0 | GET | `/candidates` | `?q=&page=&pageSize=` | paginated `Candidate[]` | — |
| P0 | GET | `/candidates/:id` | — | `Candidate` | Include `applicationsCount` |
| P1 | PATCH | `/candidates/:id` | partial profile | `Candidate` | — |
| P1 | DELETE | `/candidates/:id` | — | `204` | Confirm; keep or cascade applications |
| P0 | PUT | `/candidates/:id/resume` | multipart `resume` | `Candidate` | Replace file + optionally reparse |
| P1 | GET | `/candidates/:id/resume` | — | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | Download |
| P1 | POST | `/candidates/:id/reparse` | multipart or `{ resumeId }` | `Candidate` | Re-run extraction |
| P2 | GET | `/candidates/:id/applications` | `?page=` | paginated `Application[]` | Convenience |

**Upload constraints:** `.docx` only for now, ≤ 5 MB, stored under a controlled `uploads/` path, original filename sanitized. Reject executables and path traversal.

### 11.3 Scrape jobs

| Priority | Method | Path | Request | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| P0 | POST | `/scrape-jobs` | `{ query, maxPosts=25, postedWithinHours=24, requireEmail=true, employmentType?, location?, autoProcess=false }` | `202 ScrapeJob` | Starts background scrape; `Idempotency-Key` |
| P0 | GET | `/scrape-jobs` | `?status=&page=&pageSize=&sort=-createdAt` | paginated `ScrapeJob[]` | History table |
| P0 | GET | `/scrape-jobs/:id` | — | `ScrapeJob` | Progress + counts + error |
| P0 | GET | `/scrape-jobs/:id/raw-posts` | `?status=&hasEmail=&page=&pageSize=` | paginated `RawPost[]` | Review screen |
| P0 | POST | `/scrape-jobs/:id/process` | `{ onlyPending=true, retryFailed=false }` | `202 ScrapeJob` | Starts/continues extraction |
| P0 | POST | `/scrape-jobs/:id/cancel` | — | `202 ScrapeJob` | Stop active work |
| P1 | POST | `/scrape-jobs/:id/retry` | `{ fromStage?: "scrape"\|"process" }` | `202 ScrapeJob` | Retry failed run |
| P1 | DELETE | `/scrape-jobs/:id` | `?cascade=false` | `204` | Cascade deletes raw posts + jobs |
| P2 | GET | `/scrape-jobs/:id/events` | — | `text/event-stream` | SSE progress/logs |
| P2 | GET | `/scrape-jobs/:id/logs` | `?after=` | `{ lines[] }` | Log polling fallback |

**`ScrapeJob` shape**

```json
{
  "id": "...",
  "query": "java developer",
  "status": "queued|scraping|filtering|ready_for_review|extracting|completed|failed|cancelled",
  "stage": "scrape|filter|extract",
  "progress": 42,
  "counts": {
    "found": 120,
    "kept": 18,
    "withEmail": 18,
    "processed": 0,
    "jobsCreated": 0,
    "failed": 0
  },
  "options": { "maxPosts": 25, "postedWithinHours": 24, "requireEmail": true },
  "error": null,
  "startedAt": "...",
  "finishedAt": null,
  "createdAt": "..."
}
```

### 11.4 Jobs

| Priority | Method | Path | Request | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| P0 | GET | `/jobs` | `?q=&company=&location=&employmentType=&skills=&hasEmail=&scrapeJobId=&from=&to=&sort=&page=&pageSize=` | paginated `Job[]` | Core table |
| P0 | GET | `/jobs/:id` | — | `Job` | Include source post |
| P1 | PATCH | `/jobs/:id` | partial editable fields | `Job` | Fix extraction mistakes |
| P1 | DELETE | `/jobs/:id` | — | `204` | — |
| P1 | POST | `/jobs/bulk-delete` | `{ ids: string[] }` | `{ deleted: n }` | Bulk action |
| P1 | POST | `/jobs/:id/reprocess` | — | `202` | Re-run LLM from source post |
| P2 | GET | `/jobs/stats` | `?groupBy=company\|skill\|day&from=&to=` | `[{ key, count }]` | Charts |

**`Job` shape**

```json
{
  "id": "...",
  "postUrl": "https://www.linkedin.com/posts/...",
  "title": "Java Developer",
  "companyName": "Acme",
  "recruiterName": "Jane Recruiter",
  "recruiterEmail": "hr@acme.com",
  "linkedinProfile": "https://www.linkedin.com/in/...",
  "location": "Remote",
  "employmentType": "Contract",
  "experienceRequired": "3+ years",
  "skills": ["Java", "Spring Boot"],
  "jobSummary": "...",
  "source": "linkedin",
  "scrapeJobId": "...",
  "createdAt": "...",
  "updatedAt": "..."
}
```

### 11.5 Application batches

| Priority | Method | Path | Request | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| P0 | POST | `/application-batches` | `{ candidateId, jobIds: string[], options: { dryRun: true, maxApplications: 10, skipExisting: true, tailorResume: true, testEmail?: string } }` | `202 ApplicationBatch` | Explicit selection + safety |
| P0 | GET | `/application-batches` | `?status=&candidateId=&page=&sort=-createdAt` | paginated `ApplicationBatch[]` | — |
| P0 | GET | `/application-batches/:id` | — | `ApplicationBatch` | Progress + counts + errors |
| P0 | GET | `/application-batches/:id/applications` | `?status=&page=` | paginated `Application[]` | Per-job results |
| P0 | POST | `/application-batches/:id/cancel` | — | `202` | Stop after current item |
| P1 | POST | `/application-batches/:id/retry` | `{ applicationIds?: string[] }` | `202` | Retry failed/skipped |
| P1 | DELETE | `/application-batches/:id` | — | `204` | Keep applications by default |
| P2 | GET | `/application-batches/:id/events` | — | `text/event-stream` | SSE progress |

**`ApplicationBatch` shape**

```json
{
  "id": "...",
  "candidateId": "...",
  "candidateName": "Jane Doe",
  "mode": "dry_run|live",
  "status": "pending|processing|completed|failed|cancelled",
  "totalJobs": 10,
  "counts": { "processed": 4, "sent": 3, "failed": 1, "skipped": 0 },
  "progress": 40,
  "error": null,
  "startedAt": "...",
  "finishedAt": null,
  "createdAt": "..."
}
```

### 11.6 Applications

| Priority | Method | Path | Request | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| P0 | GET | `/applications` | `?status=&candidateId=&batchId=&jobId=&company=&from=&to=&sort=-appliedAt&page=&pageSize=` | paginated `Application[]` | Tracker |
| P0 | GET | `/applications/:id` | — | `Application` | Include job, candidate, batch, email log |
| P0 | PATCH | `/applications/:id` | `{ status }` | `Application` | Manual tracking |
| P1 | POST | `/applications/:id/resend` | `{ dryRun?: boolean }` | `202` | Confirm in UI |
| P1 | GET | `/applications/:id/resume` | — | DOCX | Tailored resume |
| P1 | DELETE | `/applications/:id` | — | `204` | — |
| P2 | GET | `/applications/stats` | `?from=&to=` | `{ funnel, perDay, byCompany }` | Charts |

**`Application` shape**

```json
{
  "id": "...",
  "batchId": "...",
  "candidate": { "id": "...", "name": "Jane Doe", "email": "jane@example.com" },
  "job": { "id": "...", "title": "Java Developer", "companyName": "Acme", "postUrl": "..." },
  "recruiterEmail": "hr@acme.com",
  "status": "sent|opened|replied|interview|rejected|offer",
  "mode": "dry_run|live",
  "appliedAt": "...",
  "tailoredResumeUrl": "/api/v1/applications/:id/resume",
  "error": null,
  "createdAt": "...",
  "updatedAt": "..."
}
```

### 11.7 Dashboard

| Priority | Method | Path | Request | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| P0 | GET | `/dashboard/summary` | — | `{ jobs, applications, batches, scrapeJobs, system }` | All stat cards |
| P1 | GET | `/dashboard/timeseries` | `?metric=applications\|jobs&from=&to=&interval=day` | `[{ date, count }]` | Charts |
| P1 | GET | `/dashboard/activity` | `?limit=10` | `[{ type, message, at, link }]` | Recent activity |
| P1 | GET | `/dashboard/top` | `?dimension=company\|skill&limit=5` | `[{ key, count }]` | Top lists |

**`DashboardSummary` shape**

```json
{
  "jobs": { "total": 0, "today": 0, "withEmail": 0 },
  "applications": {
    "total": 0, "today": 0, "sent": 0, "replied": 0,
    "interview": 0, "rejected": 0, "offer": 0, "failed": 0
  },
  "batches": { "running": 0, "completed": 0, "failed": 0 },
  "scrapeJobs": { "running": 0 },
  "system": {
    "db": "ok", "llm": "ok", "gmail": "ok", "linkedinSession": "expired"
  }
}
```

---

## 12. Gap map — current backend vs required frontend

| Frontend need | Current backend | Required change |
| --- | --- | --- |
| Dashboard stats | ❌ | Add `GET /dashboard/summary`, `/timeseries`, `/activity` |
| Auth | ❌ | Add auth **or** use the BFF proxy + backend token |
| Error handling | HTML 500 | JSON error envelope + global error middleware |
| CORS | ❌ | Allowlist the frontend origin (or use BFF) |
| Candidate onboarding | ❌ disabled + build error | Fix export, add upload/parse/CRUD |
| Start scrape | `POST /linkedin/scrape` (sync) | `POST /scrape-jobs` (async `202`) |
| Scrape progress | ❌ | `GET /scrape-jobs/:id` + raw posts |
| Run extraction | `POST /linkedin/process/:id` (sync) | `POST /scrape-jobs/:id/process` (async) |
| Jobs list/detail | ❌ | `GET /jobs`, `GET /jobs/:id`, `PATCH`, bulk |
| Apply | `POST /application/apply` (implicit, no safety) | `POST /application-batches` with `jobIds`, `dryRun`, caps |
| Batch progress | ❌ | `GET /application-batches/:id` + per-job results |
| Applications tracker | `GET /application` (no paging/filter) | `GET /applications` paginated + `PATCH` status |
| Resend / resume download | ❌ | `POST /applications/:id/resend`, `GET .../resume` |
| Settings / health | ❌ | `/health`, `/system/*` |
| Missing recruiter email | Jobs store `null` | Map `email` → `recruiterEmail`; block sends |

---

## 13. TypeScript data contracts

Place in `src/types/api.ts` and reuse in the API client, forms, and tables.

```ts
export type ISODate = string;

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PageMeta;
}

export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

export type EmploymentType =
  | "full_time" | "part_time" | "contract" | "internship" | "temporary" | "unknown";

export interface Project {
  name: string;
  skillsUsed: string[];
  summary: string;
}

export interface Experience {
  title: string;
  company: string;
  summary: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  linkedin: string | null;
  experienceYears: string | null;
  availability: string | null;
  openToRelocate: boolean | null;
  workAuthorization: string | null;
  skills: string[];
  projects: Project[];
  experience: Experience[];
  resumeFilePath: string;
  resumeUrl: string;
  parsedAt: ISODate;
  applicationsCount?: number;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export type ScrapeStatus =
  | "queued" | "scraping" | "filtering" | "ready_for_review"
  | "extracting" | "completed" | "failed" | "cancelled";

export interface ScrapeJob {
  id: string;
  query: string;
  status: ScrapeStatus;
  stage: "scrape" | "filter" | "extract";
  progress: number;
  counts: {
    found: number;
    kept: number;
    withEmail: number;
    processed: number;
    jobsCreated: number;
    failed: number;
  };
  options: {
    maxPosts: number;
    postedWithinHours: number;
    requireEmail: boolean;
  };
  error: string | null;
  startedAt: ISODate | null;
  finishedAt: ISODate | null;
  createdAt: ISODate;
}

export type RawPostStatus = "pending" | "processing" | "completed" | "skipped" | "failed";

export interface RawPost {
  id: string;
  scrapeJobId: string;
  postUrl: string;
  content: string;
  authorName: string | null;
  postedAt: ISODate | null;
  processingStatus: RawPostStatus;
  llmError: string | null;
  jobId?: string | null;
  createdAt: ISODate;
}

export interface Job {
  id: string;
  postUrl: string;
  title: string | null;
  companyName: string | null;
  recruiterName: string | null;
  recruiterEmail: string | null;
  linkedinProfile: string | null;
  location: string | null;
  employmentType: EmploymentType | string | null;
  experienceRequired: string | null;
  skills: string[];
  jobSummary: string | null;
  source: string;
  scrapeJobId: string;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export type BatchStatus = "pending" | "processing" | "completed" | "failed" | "cancelled";

export interface ApplicationBatch {
  id: string;
  candidateId: string;
  candidateName?: string;
  mode: "dry_run" | "live";
  status: BatchStatus;
  totalJobs: number;
  counts: { processed: number; sent: number; failed: number; skipped: number };
  progress: number;
  error: string | null;
  startedAt: ISODate | null;
  finishedAt: ISODate | null;
  createdAt: ISODate;
}

export type ApplicationStatus =
  | "sent" | "opened" | "replied" | "interview" | "rejected" | "offer";

export interface Application {
  id: string;
  batchId: string;
  candidate: Pick<Candidate, "id" | "name" | "email">;
  job: Pick<Job, "id" | "title" | "companyName" | "postUrl">;
  recruiterEmail: string;
  status: ApplicationStatus;
  mode: "dry_run" | "live";
  appliedAt: ISODate;
  tailoredResumeUrl: string;
  error: string | null;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface DashboardSummary {
  jobs: { total: number; today: number; withEmail: number };
  applications: {
    total: number; today: number; sent: number; replied: number;
    interview: number; rejected: number; offer: number; failed: number;
  };
  batches: { running: number; completed: number; failed: number };
  scrapeJobs: { running: number };
  system: {
    db: "ok" | "error";
    llm: "ok" | "error";
    gmail: "ok" | "error";
    linkedinSession: "connected" | "expired" | "missing";
  };
}
```

---

## 14. Non-functional requirements

### Performance
- Route-level code splitting; skeleton loaders.
- Virtualize tables above ~200 rows.
- Debounce text filters (300 ms) and keep filters in the URL.
- Cache lists for 30 s; invalidate on mutations.
- Stop polling on terminal states.
- Optimistic updates for application status changes.
- Lazy-load charts and the command menu.

### Security
- No secrets in `NEXT_PUBLIC_*`.
- Prefer the BFF proxy; otherwise use httpOnly cookies, never `localStorage` for the backend token.
- CSRF protection on mutations (SameSite cookies + origin check).
- Render scraped post content as plain text (never `dangerouslySetInnerHTML`).
- Validate upload type/size client-side **and** server-side.
- Confirm destructive actions; typed confirmation for bulk delete and live sends.
- Redact emails in logs by default.
- CSP, `X-Frame-Options`, `Referrer-Policy` via Next headers.

### Accessibility
- WCAG 2.1 AA contrast.
- Full keyboard navigation, visible focus rings, logical tab order.
- `aria-live="polite"` for progress and toast announcements.
- Labels for every input; errors linked with `aria-describedby`.
- Dialogs trap focus and restore it on close.
- Respect `prefers-reduced-motion`.
- Status conveyed by text + icon, not color alone.

### Reliability / observability
- Error boundaries per route; a global `error.tsx`.
- Retry button on every failed query.
- Toast with an error code and a "copy details" action.
- Correlation ID from `X-Request-Id` shown in error details.
- Handle backend downtime with a clear "backend unreachable" state.

### Compatibility
- Latest Chrome, Edge, Firefox, Safari; responsive from 360 px to 1920 px.
- Sidebar collapses to a sheet under `md`; tables become cards on mobile.
- Light/dark/system themes.

---

## 15. Empty, loading, and error states

| Surface | Empty | Loading | Error |
| --- | --- | --- | --- |
| Dashboard | Onboarding checklist + quick actions | Stat/chart skeletons | Per-card "—" + retry banner |
| Scrape history | "No scrape runs yet" + New scrape | Table skeleton | Retry |
| Scrape run | — | Stepper + progress skeleton | Error callout + remediation + retry |
| Raw posts | "No posts kept" + explain filters | Table skeleton | Retry |
| Jobs | "Run a scrape to find jobs" | Table skeleton | Retry |
| Jobs filtered | "No jobs match" + Clear filters | — | — |
| Candidates | "Upload your resume" dropzone | Parse progress | Parse error + re-upload |
| Apply | "Select at least one job" | — | Inline validation |
| Batch | — | Progress ring + live counts | Failed + retry |
| Applications | "No applications yet" + Apply | Table skeleton | Retry |
| Settings | — | Card skeletons | Per-card status + retry |

---

## 16. Implementation roadmap

**Phase 0 — Foundations (2–3 days)**
- Scaffold Next.js + TypeScript + Tailwind + shadcn.
- App shell, sidebar, topbar, theme, toasts, query client.
- Typed API client + BFF proxy + auth + middleware.
- Shared types, zod schemas, formatters, status badges.

**Phase 1 — Dashboard shell (2–3 days)**
- Dashboard layout and stat cards with graceful placeholders.
- System status pills and `/health` wiring.
- Empty/onboarding states.

**Phase 2 — Candidate onboarding (3–4 days)**
- Dropzone + `POST /candidates/parse`.
- Editable parsed-profile review.
- Save, list, detail, resume download.

**Phase 3 — Scrape pipeline (4–5 days)**
- New scrape form + history.
- Scrape run page with stepper, polling, counters, logs.
- Raw posts table + detail drawer.
- Process/retry/cancel actions.

**Phase 4 — Jobs (3–4 days)**
- Filters + URL sync + table + pagination.
- Bulk selection.
- Detail/edit/reprocess.

**Phase 5 — Apply + tracking (5–6 days)**
- Wizard with safety options and email preview.
- Batch progress page with polling.
- Applications tracker + status updates + detail.

**Phase 6 — Polish (3–4 days)**
- Settings (LinkedIn/Gmail/AI/safety/data).
- Accessibility audit, responsive pass, dark mode.
- Error/empty states, E2E tests, performance pass.

**Total:** ~4–5 weeks for one developer, assuming the backend APIs in §11 land in parallel. Frontend can start against mocked MSW handlers before the backend is ready.

---

## 17. Acceptance criteria

- [ ] A new user can upload a `.docx`, review the parsed profile, and save a candidate.
- [ ] A user can start a scrape, see live progress, and review raw posts.
- [ ] A user can trigger extraction and see created jobs without a page refresh.
- [ ] Jobs can be filtered, sorted, paginated, and bulk-selected.
- [ ] Applying requires explicit job selection, shows an email preview, and defaults to dry run.
- [ ] Live sending requires a typed confirmation and respects the configured cap.
- [ ] Batch progress updates live and lists per-job successes/failures with retry.
- [ ] Applications can be filtered, opened, and status-updated.
- [ ] Every failed request shows a readable JSON error and a retry path.
- [ ] LinkedIn/Gmail/AI status is visible; missing prerequisites disable the relevant actions.
- [ ] Destructive actions require confirmation.
- [ ] Dark mode, keyboard navigation, and mobile layout work.
- [ ] No secrets are present in the browser bundle.
- [ ] All list screens have loading, empty, and error states.

---

## 18. Assumptions and out of scope

**Assumptions**
- Single user, self-hosted (localhost or a private server).
- Backend on port 4000, frontend on 3000.
- MongoDB, Playwright, and the Python venv run on the same machine as the backend.
- Gmail app password is configured server-side.
- Resume input is DOCX for now.
- The backend team implements the §11 contract; until then the frontend uses adapters/mocks.

**Out of scope (v1)**
- Multi-tenant accounts, teams, and role management.
- Direct LinkedIn Easy Apply automation.
- Inbox/reply ingestion (status is updated manually).
- PDF resume parsing (planned later).
- Mobile native app.
- Auto-scheduled recurring scrapes (add later with a scheduler + cron UI).
- Billing/subscriptions.

**Future enhancements**
- Scheduled daily scrapes with notifications.
- AI-generated cover letters.
- Reply detection via Gmail API.
- CSV import/export of jobs.
- Browser extension to capture posts manually.
- A/B resume variants and conversion analytics.
