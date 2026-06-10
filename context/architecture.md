# Architecture

## Stack

| Layer                          | Tool                     | Purpose                                          |
| ------------------------------ | ------------------------ | ------------------------------------------------ |
| Frontend Framework             | Next.js 16 (App Router)  | Client-side UI only                              |
| Backend Framework              | Node.js + Express        | REST API, agent logic, DB access                 |
| Auth + DB + Storage + Realtime | InsForge                 | Entire backend (used by server, not client)      |
| Cloud browser                  | Browserbase              | Company research — browsing company public pages |
| AI browser control             | Stagehand                | Company page interaction and content extraction  |
| Job Discovery                  | Adzuna API               | Job search and discovery                         |
| AI model                       | OpenAI GPT-4o            | Matching, research synthesis, extraction         |
| Analytics                      | PostHog                  | Event tracking and dashboard charts              |
| PDF generation                 | @react-pdf/renderer      | Resume PDF rendering (on server)                 |
| Styling                        | Tailwind CSS + shadcn/ui | UI components and styling                        |
| Language                       | TypeScript strict        | Throughout                                       |

---

## Folder Structure

```
/
├── AGENTS.md
├── context/
│   ├── project-overview.md
│   ├── architecture.md
│   ├── ui-tokens.md
│   ├── ui-rules.md
│   ├── ui-registry.md
│   ├── code-standards.md
│   ├── library-docs.md
│   ├── build-plan.md
│   └── progress-tracker.md
│
├── client/                          ← Next.js app — frontend only
│   ├── package.json
│   ├── next.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   ├── app/
│   │   ├── layout.tsx               → Root layout, providers
│   │   ├── page.tsx                 → Homepage
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx        → Login page
│   │   │   └── callback/
│   │   │       └── page.tsx        → OAuth callback handler
│   │   ├── dashboard/
│   │   │   └── page.tsx            → Main dashboard
│   │   ├── profile/
│   │   │   └── page.tsx            → Profile form + resume management
│   │   └── find-jobs/
│   │       ├── page.tsx            → Find Jobs page — search controls + jobs list
│   │       └── [id]/
│   │           └── page.tsx        → Individual job details page
│   ├── components/
│   │   ├── ui/                      → shadcn/ui components only
│   │   ├── layout/
│   │   │   ├── Navbar.tsx
│   │   │   └── Footer.tsx
│   │   ├── homepage/
│   │   │   ├── Hero.tsx
│   │   │   ├── HowItWorks.tsx
│   │   │   └── Features.tsx
│   │   ├── dashboard/
│   │   │   ├── StatsBar.tsx
│   │   │   ├── RecentActivity.tsx
│   │   │   └── AnalyticsCharts.tsx
│   │   ├── profile/
│   │   │   ├── ProfileForm.tsx
│   │   │   ├── ResumeUpload.tsx
│   │   │   ├── ResumePreview.tsx
│   │   │   └── CompletionIndicator.tsx
│   │   ├── find-jobs/
│   │   │   ├── SearchControls.tsx
│   │   │   ├── JobsTable.tsx
│   │   │   ├── JobFilters.tsx
│   │   │   └── JobsPagination.tsx
│   │   └── job-details/
│   │       ├── JobInfo.tsx
│   │       ├── MatchScore.tsx
│   │       ├── JobDescription.tsx
│   │       ├── CompanyResearch.tsx
│   │       └── JobActions.tsx
│   ├── lib/
│   │   ├── api-client.ts            → HTTP client for server API
│   │   ├── insforge-client.ts       → InsForge browser client (auth state only)
│   │   ├── posthog-client.ts        → PostHog browser client
│   │   └── utils.ts                 → Shared utility functions
│   └── types/
│       └── index.ts                 → TypeScript types shared across client
│
└── server/                          ← Node.js backend — API + agent logic
    ├── package.json
    ├── tsconfig.json
    ├── src/
    │   ├── index.ts                 → Express app entry point
    │   ├── routes/
    │   │   ├── agent.ts             → POST /api/agent/find, /api/agent/research
    │   │   ├── resume.ts            → POST /api/resume/generate, /api/resume/extract
    │   │   ├── profiles.ts          → GET/PUT /api/profiles
    │   │   └── jobs.ts              → GET /api/jobs
    │   ├── middleware/
    │   │   └── auth.ts              → InsForge session verification
    │   ├── agent/
    │   │   ├── adzuna.ts            → Adzuna API job discovery + GPT-4o scoring
    │   │   ├── research.ts          → Company research — Browserbase + Stagehand + GPT-4o
    │   │   ├── matcher.ts           → GPT-4o job matching logic
    │   │   ├── extractor.ts         → GPT-4o job description extraction + structuring
    │   │   └── types.ts             → Agent-specific TypeScript types
    │   ├── lib/
    │   │   ├── insforge-server.ts   → InsForge server client
    │   │   ├── browserbase.ts       → Browserbase session creation + management
    │   │   ├── stagehand.ts         → Stagehand initialisation with Browserbase session
    │   │   ├── adzuna.ts            → Adzuna API client
    │   │   └── posthog-server.ts    → PostHog server client
    │   └── types/
    │       └── index.ts             → Shared server types
    └── .env.example
```

---

## System Boundaries

| Directory           | Owns                                                                        |
| ------------------- | --------------------------------------------------------------------------- |
| `client/`           | Next.js pages and UI components only. No business logic, no DB access.      |
| `client/lib/`       | HTTP client for server API and browser-only clients (InsForge auth, PostHog)|
| `server/src/routes/`| Express route handlers — thin layer, delegates to agent/lib code            |
| `server/src/agent/` | All agent logic. Adzuna discovery, company research, matching, extraction.  |
| `server/src/lib/`   | Third party client initialisation and shared utilities (server-side only).  |
| `server/src/middleware/` | Auth middleware — verifies InsForge session on every API call           |

---

## Data Flow

### UI → Server API

```
User interaction in client component
        ↓
client/lib/api-client.ts → HTTP fetch to server
        ↓
server/src/routes/ handler
        ↓
server/src/lib/insforge-server.ts → DB read/write
        ↓
JSON response back to client
        ↓
Client re-renders / shows result
```

### Agent Operations (Server API routes)

```
User clicks Find Jobs
        ↓
POST /api/agent/find → client/lib/api-client.ts
        ↓
server/src/routes/agent.ts handler
        ↓
Calls server/src/agent/adzuna.ts
        ↓
Adzuna API returns job listings
        ↓
GPT-4o scores each job against user profile
        ↓
Agent writes results to InsForge DB
        ↓
JSON response returned to client
        ↓
Page data revalidated
```

### Company Research (Server API routes)

```
User clicks Research Company on job details page
        ↓
POST /api/agent/research → client/lib/api-client.ts
        ↓
server/src/routes/agent.ts handler
        ↓
Calls server/src/agent/research.ts
        ↓
Single Browserbase session opens with Stagehand
        ↓
Navigates to company homepage + sub pages
        ↓
GPT-4o synthesizes dossier from extracted content
        ↓
Dossier saved to jobs.company_research
        ↓
JSON response returned to client
```

### Resume Operations (Server API routes)

```
User uploads resume or clicks Generate
        ↓
POST /api/resume/* → client/lib/api-client.ts
        ↓
server/src/routes/resume.ts handler
        ↓
GPT-4o processes content
        ↓
@react-pdf/renderer renders PDF buffer
        ↓
New PDF uploaded to InsForge Storage
        ↓
URL saved to profiles table
```

---

## API Contract

### Client → Server Endpoints

All requests include `Authorization: Bearer <InsForge session token>` header.

| Method | Path                    | Description                      |
| ------ | ----------------------- | -------------------------------- |
| GET    | /api/profiles           | Get current user profile         |
| PUT    | /api/profiles           | Save/update profile              |
| POST   | /api/resume/extract     | Extract profile from resume PDF  |
| POST   | /api/resume/generate    | Generate resume PDF from profile |
| GET    | /api/jobs               | List jobs (filter, sort, page)   |
| POST   | /api/agent/find         | Trigger Adzuna job discovery     |
| POST   | /api/agent/research     | Trigger company research         |

---

## InsForge Database Schema

### `profiles`

| Column              | Type        | Notes                                        |
| ------------------- | ----------- | -------------------------------------------- |
| id                  | uuid        | References auth.users                        |
| full_name           | text        |                                              |
| email               | text        | Pre-filled from auth                         |
| phone               | text        |                                              |
| location            | text        | City, country                                |
| current_title       | text        | Most recent job title                        |
| experience_level    | text        | junior / mid / senior / lead                 |
| years_experience    | integer     |                                              |
| skills              | text[]      | Array of skill tags                          |
| industries          | text[]      | Industries worked in                         |
| work_experience     | jsonb       | Array of up to 3 roles                       |
| education           | jsonb       | Degree, field, institution, year             |
| job_titles_seeking  | text[]      | Roles they want                              |
| remote_preference   | text        | remote / onsite / hybrid / any               |
| preferred_locations | text[]      | Optional preferred locations                 |
| salary_expectation  | text        | Optional                                     |
| cover_letter_tone   | text        | formal / casual / enthusiastic               |
| linkedin_url        | text        |                                              |
| portfolio_url       | text        |                                              |
| work_authorization  | text        | citizen / permanent_resident / visa_required |
| resume_pdf_url      | text        | InsForge Storage URL of current resume       |
| is_complete         | boolean     | True when all required fields filled         |
| created_at          | timestamptz |                                              |
| updated_at          | timestamptz |                                              |

### `agent_runs`

| Column             | Type        | Notes                        |
| ------------------ | ----------- | ---------------------------- |
| id                 | uuid        |                              |
| user_id            | uuid        | References profiles          |
| status             | text        | running / completed / failed |
| job_title_searched | text        |                              |
| location_searched  | text        |                              |
| jobs_found         | integer     | Total jobs discovered        |
| started_at         | timestamptz |                              |
| completed_at       | timestamptz |                              |

### `jobs`

| Column             | Type        | Notes                                          |
| ------------------ | ----------- | ---------------------------------------------- |
| id                 | uuid        |                                                |
| run_id             | uuid        | References agent_runs — null if from URL input |
| user_id            | uuid        | References profiles                            |
| source             | text        | search / url                                   |
| source_url         | text        | Original job listing URL                       |
| external_apply_url | text        | Direct company apply URL                       |
| title              | text        |                                                |
| company            | text        |                                                |
| location           | text        |                                                |
| salary             | text        | If available                                   |
| job_type           | text        | fulltime / parttime / contract                 |
| about_role         | text        | 2-3 sentence summary                           |
| responsibilities   | text[]      | Bullet points                                  |
| requirements       | text[]      | Bullet points                                  |
| nice_to_have       | text[]      | Optional                                       |
| benefits           | text[]      | Optional                                       |
| about_company      | text        | Brief company description                      |
| match_score        | integer     | 0-100 scored against main profile              |
| match_reason       | text        | GPT-4o explanation                             |
| matched_skills     | text[]      | Skills user has that match                     |
| missing_skills     | text[]      | Skills user lacks                              |
| company_research   | jsonb       | Company dossier from research agent            |
| found_at           | timestamptz |                                                |

### `agent_logs`

| Column     | Type        | Notes                            |
| ---------- | ----------- | -------------------------------- |
| id         | uuid        |                                  |
| run_id     | uuid        | References agent_runs            |
| user_id    | uuid        | References profiles              |
| message    | text        | Human readable log entry         |
| level      | text        | info / success / warning / error |
| job_id     | uuid        | Optional — related job           |
| created_at | timestamptz |                                  |

---

## InsForge Storage

| Bucket  | Path                         | Contents                  |
| ------- | ---------------------------- | ------------------------- |
| resumes | resumes/{user_id}/resume.pdf | Current active resume PDF |

Access: authenticated users only, own files only.

---

## Authentication

- Provider: InsForge Auth
- Methods: Google OAuth, GitHub OAuth
- Client handles sign-in via InsForge browser SDK — session token stored in cookie
- Server middleware verifies session token on every protected API call
- Protected routes in client: /dashboard, /profile, /find-jobs, /find-jobs/[id]
- Public routes: /, /login
- Client middleware.ts checks session on every protected route
- On login → redirect to /dashboard

---

## InsForge Client Pattern (Client-side only)

```typescript
// client/lib/insforge-client.ts
// Browser-side — used in client components for auth state only
import { createBrowserClient } from "@insforge/ssr";
export const insforge = createBrowserClient(
  process.env.NEXT_PUBLIC_INSFORGE_URL!,
  process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY!,
);
```

---

## InsForge Server Pattern (Server-side only)

```typescript
// server/src/lib/insforge-server.ts
// Server-side — used in API routes and agent code
import { createServerClient } from "@insforge/ssr";

export const createInsforgeServer = (sessionToken: string) => {
  return createServerClient(
    process.env.INSFORGE_URL!,
    process.env.INSFORGE_SERVICE_ROLE_KEY!,
    {
      global: {
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
      },
    },
  );
};
```

---

## Auth Middleware Pattern

```typescript
// server/src/middleware/auth.ts
import { Request, Response, NextFunction } from "express";

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    const { data: { user }, error } = await verifyInsforgeToken(token);
    if (error || !user) return res.status(401).json({ error: "Unauthorized" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
};
```

---

## Browserbase Session Pattern

```typescript
// server/src/lib/browserbase.ts
const session = await bb.sessions.create({
  projectId: process.env.BROWSERBASE_PROJECT_ID!,
  timeout: 120, // 2 minute session — visits 3-4 pages max
});
```

---

## Job Discovery Pattern

**Adzuna API — job search**

```typescript
const response = await fetch(
  `https://api.adzuna.com/v1/api/jobs/us/search/1?` +
    `app_id=${process.env.ADZUNA_APP_ID}&` +
    `app_key=${process.env.ADZUNA_APP_KEY}&` +
    `what=${encodeURIComponent(jobTitle)}&` +
    `where=${encodeURIComponent(location)}&` +
    `category=it-jobs&` +
    `results_per_page=10&` +
    `content-type=application/json`,
);
const data = await response.json();
```

---

## Company Research Pattern

```typescript
// server/src/agent/research.ts
const stagehand = new Stagehand({
  env: "BROWSERBASE",
  apiKey: process.env.BROWSERBASE_API_KEY!,
  projectId: process.env.BROWSERBASE_PROJECT_ID!,
  browserbaseSessionID: session.id,
  modelName: "gpt-4o",
  modelClientOptions: { apiKey: process.env.OPENAI_API_KEY! },
});

await stagehand.init();
const page = stagehand.page;

const cleanName = companyName
  .replace(/\s*(Inc\.?|LLC|Ltd\.?|Corp\.?|Co\.?).*$/i, "")
  .trim()
  .toLowerCase()
  .replace(/\s+/g, "");

const homepageUrl = `https://www.${cleanName}.com`;

try {
  await page.goto(homepageUrl);
  await page.waitForLoadState("networkidle");
  const content = await stagehand.extract({ instruction: "..." });
} catch (error) {
  await logAgentError(jobId, error);
}

await stagehand.close();
```

---

## API Client Pattern (Client-side)

```typescript
// client/lib/api-client.ts
const API_BASE = process.env.NEXT_PUBLIC_API_URL;

export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const session = await getInsforgeSession();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}),
      ...options?.headers,
    },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
```

---

## Invariants

Rules the AI agent must never violate:

- Client never accesses the database directly. All DB access goes through the server API.
- Server never imports from client code. Two separate packages with no cross-dependency.
- Agent code in `/agent` never imports from route handlers directly — called by routes only.
- All InsForge server-side writes use `createInsforgeServer()` — never the browser client.
- No hardcoded hex values or raw Tailwind color classes in components — use CSS variables from ui-tokens.md.
- Every Stagehand action is wrapped in try/catch. Failures are logged to agent_logs, never thrown to crash the run.
- Company research always returns a dossier — even if browser research fails, GPT-4o synthesizes from company name and job description alone. Never return empty.
- Browserbase sessions are always closed with stagehand.close() when done — never leave sessions open.
- Always scope InsForge queries to the current user_id — never query without a user filter.
- Adzuna API always includes category=it-jobs — never search without this filter.
- jobs.source is always 'search' or 'url' — never any other value.
