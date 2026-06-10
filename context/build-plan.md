# Build Plan

## Core Principle

Full page UI built with mock data first — verified visually before any logic is written. Then functionality is built and wired to the server API step by step. Every feature must be visible and testable before moving to the next. No invisible backend phases.

---

## Phase 0 — Server Foundation

### 00 Server Bootstrap

Set up the Node.js Express server with TypeScript, auth middleware, and InsForge server client.

**Logic:**

- Initialize `server/` with package.json, tsconfig.json
- Install express, cors, helmet, @insforge/ssr, openai, posthog-node, @react-pdf/renderer, pdf-parse, @browserbasehq/sdk, @stagehand/sdk
- Create `server/src/index.ts` — Express app with JSON body parser, CORS, route mounting
- Create `server/src/middleware/auth.ts` — InsForge session token verification
- Create `server/src/lib/insforge-server.ts` — server-side InsForge client factory
- Create `server/src/lib/posthog-server.ts` — PostHog server client
- Create `server/.env.example` with all required env vars

---

### 01 Client Bootstrap

Set up the Next.js client with API client, InsForge browser client, and PostHog browser client.

**Logic:**

- Initialize `client/` if not already done — Next.js 16 App Router
- Install shadcn/ui, recharts, @insforge/ssr, posthog-js
- Create `client/lib/api-client.ts` — typed fetch wrapper that includes auth token
- Create `client/lib/insforge-client.ts` — browser client for auth state only
- Create `client/lib/posthog-client.ts` — PostHog browser client
- Create `client/middleware.ts` — route protection based on InsForge session

---

## Phase 1 — Foundation Features

### 01 Homepage

Build the complete homepage UI.

**Client UI:**

- Navbar — logo, Dashboard, Find Jobs, Profile links, Start for free button
- Hero section — headline, subheadline, Get Started CTA and Find Your First Match CTA
- Dashboard preview screenshot embedded below hero
- Features section — three value props with descriptions
- Testimonial section
- Bottom CTA section
- Footer

**Logic:**

- Get Started and Start for free → /login if not authenticated, /dashboard if authenticated

---

### 02 Auth

InsForge authentication — Google and GitHub OAuth.

**Client UI:**

- Login page — Google OAuth button, GitHub OAuth button

**Client Logic:**

- Google OAuth via InsForge browser SDK
- GitHub OAuth via InsForge browser SDK
- OAuth callback handler
- Session management
- Middleware protecting /dashboard, /profile, /find-jobs, /find-jobs/[id]
- After login → redirect to /dashboard

---

### 03 PostHog Initialization

**Client Logic:**

- Create `client/lib/posthog-client.ts` — PostHog browser client
- Initialize PostHog in root app layout — wraps entire app
- posthog.identify() called after successful login with user ID
- posthog.reset() called on logout

**Server Logic:**

- Create `server/src/lib/posthog-server.ts` — PostHog server client with flushAt: 1 and flushInterval: 0

---

### 04 Database Schema

**Server Logic:**

- Create `profiles` table with all columns from architecture.md
- Create `agent_runs` table
- Create `jobs` table with all columns including company_research jsonb column
- Create `agent_logs` table
- Create `resumes` storage bucket with authenticated access only
- Row level security policies on all four tables — always filter by user_id

---

## Phase 2 — Profile Page

### 05 Profile Page — Full UI

**Client UI:**

- Profile needs attention banner at top — completion percentage ring, missing field tags highlighted
- Resume section — drag and drop upload area, "Click to upload or drag and drop" text, PDF only note, Select Resume button, Generate Resume from Profile button below
- Profile Information form with clearly labeled sections:
  - Personal Info — Full Name, Email (pre-filled, not editable), Phone Number, Location, LinkedIn URL, Portfolio/GitHub, Work Authorization dropdown
  - Professional Info — Current Job Title, Experience Level dropdown, Years of Experience, Skills tag input with Add button, Industries tag input with Add button
  - Work Experience — up to 3 roles, each with Company Name, Job Title, Start Date, End Date, Currently working here checkbox, Key Responsibilities textarea. Add role button.
  - Education — Highest Degree dropdown, Field of Study, Instructor Name, Graduation Year
  - Job Preferences — Job Titles Seeking, Remote Preference dropdown, Salary Expectation, Preferred Locations, Cover Letter Tone dropdown
- Save Profile button at bottom

---

### 06 Profile Save API + Client Logic

**Server:**

- `PUT /api/profiles` — receives profile JSON body, validates, upserts to profiles table
- `GET /api/profiles` — returns current user profile

**Client:**

- Wire Save Profile button to call `PUT /api/profiles` via api-client.ts
- Wire profile page load to call `GET /api/profiles` and pre-fill form
- Profile form validates locally before sending
- Resume PDF uploaded to InsForge Storage at resumes/{user_id}/resume.pdf with upsert: true
- resume_pdf_url saved to profiles table after upload
- is_complete set to true when all required fields filled
- Completion percentage and missing fields calculated and saved

---

### 07 AI Profile Extraction from Resume

**Server:**

- `POST /api/resume/extract` — receives PDF buffer
- pdf-parse extracts raw text from uploaded PDF buffer
- If extracted text is empty or too short — return error
- GPT-4o reads extracted text and returns structured JSON matching all profile field names
- Returns extracted JSON to client

**Client:**

- Extract from Resume button appears after resume is uploaded
- Loading state while processing
- Form fields populate automatically after extraction
- User reviews and edits if needed before saving

---

### 08 Resume PDF Generation from Profile

**Server:**

- `POST /api/resume/generate` — receives profile data
- GPT-4o generates professional resume content (summary, polished bullet points)
- @react-pdf/renderer renders GPT-4o output into clean single-page PDF using renderToBuffer()
- Buffer uploaded to InsForge Storage at resumes/{user_id}/resume.pdf with upsert: true
- resume_pdf_url updated in profiles table

**Client:**

- Generate Resume button triggers POST /api/resume/generate
- Shows loading state during generation
- Opens generated PDF or shows download link

---

## Phase 3 — Find Jobs Page

### 09 Find Jobs Page — Full UI

**Client UI:**

- Search controls card at top:
  - JOB TITLE label + input with search icon placeholder "Frontend Engineer"
  - LOCATION label + input placeholder "Remote, New York..."
  - Find Jobs button with search icon
  - Success message area below controls — green banner: "Found 8 jobs and saved 4 strong matches."
- Job list section below:
  - Filter bar: text search input "Filter by company or role...", All Matches dropdown, Match Score sort dropdown
  - Jobs table with columns: COMPANY, ROLE, MATCH SCORE (color coded progress bar + percentage), SALARY EST., SOURCE (Search/URL badge), DATE FOUND
  - Pagination — "Showing 1 to 6 of 24 results", Previous, page numbers, Next

---

### 10 Adzuna Job Discovery API

**Server:**

- `POST /api/agent/find` receives { jobTitle, location } from client
- Call Adzuna API:
  - GET https://api.adzuna.com/v1/api/jobs/{country}/search/1
  - params: what={jobTitle}, where={location}, results_per_page=10, app_id, app_key
  - Detect country from location input — default to 'us'
- For each job returned:
  - Extract title, company, location, salary, description snippet, redirect_url
  - GPT-4o scores job against user profile
  - Save complete record to jobs table
- Create agent_run record in DB
- Return success message with job count to client

**PostHog events:** `job_search_started`, `job_found`

---

### 11 Filter + Sort + Pagination API

**Server:**

- `GET /api/jobs` — query params: userId, filter (all/high/low), sort (score/newest/oldest), search (text), page, limit

**Client:**

- Wire filter tabs, sort dropdown, text search, and pagination to call GET /api/jobs
- All Matches tab — all jobs for current user
- High Match filter — jobs with match_score >= 70
- Low Match filter — jobs with match_score < 70
- Sort by Match Score — order by match_score descending
- Sort by Newest — order by found_at descending
- Sort by Oldest — order by found_at ascending
- Text search — filter by company name or job title (case insensitive)
- Pagination — 20 jobs per page, total count shown

---

## Phase 4 — Job Details Page

### 12 Job Details Page — Full UI

**Client UI:**

- Back to Jobs link
- Job header — company logo placeholder, job title, company name, match score badge with percentage, View Job Post button
- Info cards row — Salary Est., Location, Job Type, Date Found
- AI Match Reasoning section — match reason paragraph from GPT-4o
- Required Skills vs Your Profile — matched skills as green badges, missing skills as red/orange badges
- Job Description section — description content from Adzuna
- Company Research card — empty state with Research Company button. After research: structured dossier with company overview, tech stack, culture, why this role, interview prep
- Apply Now button

**Client Logic:**

- Fetch job details from `GET /api/jobs/:id` on page load

---

### 13 Company Research Agent

**Server:**

- `POST /api/agent/research` receives jobId
- Load job data from DB — extract company_name, job description, matched_skills, missing_skills
- Load user profile from DB — skills, experience, work history
- Derive company homepage URL by following the Adzuna redirect with server-side fetch()
- Open single Browserbase session with Stagehand for homepage + sub-page extraction
- GPT-4o synthesizes all data into structured dossier
- Save dossier to jobs.company_research jsonb column
- Always return a dossier — never fail silently

**PostHog event:** `company_researched`

**Client:**

- Wire Research Company button to call POST /api/agent/research
- Loading state while research runs
- Dossier displayed in Company Research card with all 9 fields

---

## Phase 5 — Dashboard

### 14 Dashboard Page — Full UI

**Client UI:**

- Four stat cards: Total Jobs Found, Avg. Match Rate, Companies Researched, Cover Letters Generated
- Recent Activity card — list of 5 activity entries with colored dots and timestamps
- Jobs Found Over Time — line chart
- Match Score Distribution — bar chart
- Company Research Activity — bar chart
- Incomplete profile banner at top if profile not complete

---

### 15 Stats Bar API

**Server:**

- `GET /api/dashboard/stats` — returns { totalJobs, avgMatchRate, companiesResearched, jobsThisWeek }

**Client:**

- Wire four stat cards to call GET /api/dashboard/stats on mount

---

### 16 Recent Activity API

**Server:**

- `GET /api/dashboard/activity` — returns merged recent agent_runs + company_research entries

**Client:**

- Wire recent activity list to call GET /api/dashboard/activity
- Format each into human readable string
- Color coded dot per entry type — info blue, success green

---

### 17 Analytics Charts API

**Server:**

- `GET /api/dashboard/analytics` — queries PostHog for job_found and company_researched events, returns structured chart data

**Client:**

- Wire three charts to call GET /api/dashboard/analytics
- Rendered with recharts
- Empty state shown when no data exists yet

---

## Feature Count

| Phase                 | Features |
| --------------------- | -------- |
| Phase 0 — Foundation  | 2        |
| Phase 1 — Foundation  | 4        |
| Phase 2 — Profile     | 4        |
| Phase 3 — Find Jobs   | 3        |
| Phase 4 — Job Details | 2        |
| Phase 5 — Dashboard   | 4        |
| **Total**             | **19**   |
