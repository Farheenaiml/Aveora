# AVEORA

## A New Dawn of Opportunities

AVEORA is an AI-powered career development platform that helps learners understand their current skills, choose a career direction, and follow a practical plan toward their goals. It combines resume and profile context, skill verification, personalized learning priorities, project practice, interview preparation, and progress tracking in one application.

The recommendations and priority scores are learning guidance, not a live job-market report. AVEORA does not currently ingest job listings.

## Contents

- [Product overview](#product-overview)
- [Features](#features)
- [System architecture](#system-architecture)
- [Technology stack](#technology-stack)
- [Personalization and scoring](#personalization-and-scoring)
- [Data, privacy, and limitations](#data-privacy-and-limitations)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Optional n8n integrations](#optional-n8n-integrations)
- [Deployment](#deployment)
- [API reference](#api-reference)
- [Testing](#testing)
- [Repository structure](#repository-structure)
- [Documentation](#documentation)
- [License](#license)

## Product overview

AVEORA guides a learner through a practical career-development workflow:

1. Create a profile with education, interests, career goals, available study time, and timeline.
2. Paste a resume or upload a text-based PDF. AVEORA extracts claimed skills and can generate a concise resume summary.
3. Review career-path recommendations and choose a target role.
4. Verify skills through adaptive, text-based interview questions.
5. Review a skill graph and profile-specific skill priorities.
6. Try a role-relevant simulator task.
7. Generate a time-aware learning roadmap and portfolio projects.
8. Practice interview questions, review career guidance, and compare skills with a pasted job description.
9. Track readiness, project completion, forecast scenarios, notifications, and achievements.

The landing page includes a prefilled demo account. Demo values are sample data; registered learners have separate profile and progress records.

## Features

| Area | What it provides |
|---|---|
| Profile and onboarding | Career interests, education, target role, weekly study hours, timeline, resume input, and optional GitHub username import. |
| Resume analysis | Text extraction from pasted content or text-based PDF files, skill extraction, and a concise factual summary. Scanned PDFs without selectable text are not OCR-processed. |
| Career discovery | Role-fit estimates, current matching skills, priority gaps, and suggested next actions based on the learner's profile and skill evidence. |
| Skill verification | Three-question adaptive text interview per skill. Question difficulty adjusts using prior answer scores. |
| Skill graph | Visual view of claimed and verified skills, confidence, current levels, and target-role priorities. |
| Skill priorities | Profile-specific learning-priority estimates, weighted gap rankings, and an explanation of strengths, gaps, and next steps. |
| Career simulator | A role-relevant practice scenario with AI or fallback scoring and feedback. Generated scenarios are practice material, not employer assessments. |
| Learning roadmap | A 3-to-12-week project-oriented plan shaped by the target role, skill gaps, current levels, and available time. |
| Portfolio projects | Three project suggestions with level, skills, estimated effort, gap coverage, features, and portfolio value. |
| Interview preparation | Role-specific questions, answer feedback, and optional browser-based speech dictation where supported and permitted. Typed answers remain available. |
| Job Match | Paste a job description to compare detected skills with claimed and verified skills; receive a match estimate, missing skills, interview focus, and resume-bullet suggestions. |
| Readiness and forecast | A readiness score, progress history, and a simulation of possible progress under three roadmap-completion paces. The forecast is a scenario model, not a promise of future outcomes. |
| Guidance and coach | Personalized job-search checklist, curated learning links, and a profile-aware career-coach chat. |
| Progress and motivation | Roadmap task completion, project reviews, XP, levels, badges, notifications, and a progress report. |
| Interface | Responsive layouts, saved light and dark theme preference, animated transitions, and mobile navigation. |
| Optional automation | n8n workflows for scheduled weekly check-ins and Telegram notifications. A supplied market-refresh workflow posts sample reference values; it is not a job-listing integration. |

### Supported career paths

The current role selector contains eight curated role families: Full-Stack Developer, Data Analyst, Data Scientist / ML Engineer, Frontend Developer, Backend Developer, Cybersecurity Analyst, Product Manager, and UI/UX Designer. The role list is a product catalog; recommendations and skill priorities are adapted to the learner's profile and evidence.

## System architecture

The frontend is a React single-page application. It calls a FastAPI service over JSON REST endpoints. The backend contains the API routes, business logic, an optional LLM adapter, and file-based user persistence.

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph ClientLayer["Client"]
        Browser["Web browser"]
        Frontend["React and Vite application"]
        Speech["Browser speech recognition"]
    end
    subgraph BackendLayer["Backend"]
        Api["FastAPI REST API"]
        Logic["Career business logic"]
        LlmAdapter["LLM adapter"]
        UserStore[("JSON user data file")]
    end
    subgraph ExternalLayer["Optional integrations"]
        Provider["Configured LLM provider"]
        Github["GitHub public API"]
        N8n["n8n workflows"]
        Messages["Telegram or email"]
    end

    Browser -->|"loads"| Frontend
    Frontend -->|"JSON requests"| Api
    Speech -->|"dictated text"| Frontend
    Api -->|"routes requests"| Logic
    Logic -->|"reads and writes"| UserStore
    Logic -->|"AI requests"| LlmAdapter
    LlmAdapter -->|"JSON generation"| Provider
    Logic -->|"optional profile import"| Github
    N8n -->|"scheduled requests"| Api
    Api -->|"notification webhook"| N8n
    N8n -->|"sends notifications"| Messages
```

### Request and data flow

1. The browser renders the React application and keeps the signed-in bearer token in browser storage.
2. The frontend API client attaches that token to protected `/api` requests.
3. FastAPI validates the request and authentication, then calls the career logic in `backend/app/core.py` or supplementary features in `backend/app/extras.py`.
4. The backend reads and saves account state in a local JSON file. For AI-enabled operations, the LLM adapter sends the relevant prompt to the configured provider and validates the returned JSON; a deterministic or catalog-based fallback is used when the response is unavailable or invalid.
5. Optional GitHub and n8n connections are initiated by the backend or n8n workflows as described in [Optional n8n integrations](#optional-n8n-integrations).

### Architectural decisions

- **Single backend service:** FastAPI owns authentication, API endpoints, business logic orchestration, and JSON persistence.
- **LLM as an optional adapter:** AI features are isolated behind `backend/app/llm.py`. Core calculations and fallback behavior remain available without an API key.
- **File-backed MVP persistence:** accounts and progress are stored as JSON rather than in a relational database. Use persistent storage or replace this layer before production use with multiple instances.
- **Client-side routing:** React Router serves the application pages; the Netlify configuration redirects page routes to the SPA entry point.

## Technology stack

| Layer | Technology | Version or range | Purpose |
|---|---|---:|---|
| Frontend | React | 18.3.1 | Component-based user interface |
| Frontend tooling | Vite | 5.x | Development server and production bundling |
| Routing | React Router | 6.28.x | Client-side page navigation |
| Styling | Tailwind CSS | 3.4.x | Utility-based styling and responsive layouts |
| UI and motion | Framer Motion, Lucide React | 11.x, 0.468.x | Interface animation and icons |
| Charts | Recharts | 2.15.x | Readiness, skill, and progress visualizations |
| HTTP client | Axios | 1.7.x | Frontend REST requests |
| Backend runtime | Python | 3.10+ locally; Render config uses 3.12.3 | Backend runtime |
| API framework | FastAPI | 0.115.6 | REST API and OpenAPI documentation |
| ASGI server | Uvicorn | 0.34.0 | Local and hosted application server |
| Validation | Pydantic | 2.10.4 | API request models |
| HTTP and settings | HTTPX, python-dotenv | 0.28.1, 1.2.4 | External HTTP calls and `.env` loading |
| Resume files | pypdf | 5.1.0 | Text extraction from PDFs |
| Persistence | JSON file | Built in | MVP user and progress storage |
| Optional automation | n8n | User-managed | Weekly check-ins and notification workflows |

The dependency ranges and pinned backend packages are defined in [`frontend/package.json`](./frontend/package.json) and [`backend/requirements.txt`](./backend/requirements.txt).

## Personalization and scoring

### Profile-specific recommendations

When an LLM is configured, AVEORA generates role skill priorities using the selected role, profile details, resume summary, claimed skills, verified skill levels, and role-skill reference data. The backend caches results per user and recalculates them when relevant profile or skill evidence changes.

If the LLM is unavailable or returns invalid data, AVEORA uses seeded role-skill references and role-based templates. Fallback content is identified in the interface where applicable. These scores represent learning priorities and role fit; they are not labor-market demand, salary, hiring probability, or an external assessment.

### Skill evidence

- **Claimed skills** come from resume extraction, GitHub language import, and other user-provided evidence. They are not verified proficiency.
- **Verified skills** are based on the adaptive question flow and may also be updated by project reviews.
- Resume extraction is intentionally treated as a claim, not proof of skill level.

### Readiness and gap formulas

The current readiness calculation is:

```text
readiness =
    45% priority-weighted skill coverage
  + 25% roadmap tasks completed
  + 15% roadmap completion through the current week
  + 15% simulator score
```

The per-skill gap score is:

```text
gap = priority_weight * (100 - current_skill_level) / 10
```

Verified skill level is used when available. A claimed but unverified skill receives a conservative level of 30 for gap calculation; a skill with no evidence starts at 0.

Career-fit percentages use `25 + 0.9 × weighted skill coverage`, with an interest-match bonus of up to 12 points and a selected-role bonus of up to 10 points, capped at 98. They are internal estimates, not hiring probabilities. Job Match is the average of `min(100, 1.3 × skill level)` across detected job skills; missing skills count as zero and claimed-only skills use their conservative claimed level.

Skill verification starts at medium difficulty. Scores at or above 65 raise the next question's difficulty; scores below 40 lower it. The verified level is based on the three answer scores.

### Forecast

The forecast deep-copies the learner's current state and simulates remaining roadmap completion under three pacing scenarios. It does not use external job-market data and should be read as a planning aid, not a guaranteed prediction.

## Data, privacy, and limitations

### Data storage

The backend stores user records in a JSON file. The default `DATA_PATH` is `./data/db.json`, resolved relative to the backend process working directory. When the backend is started from `backend/`, the default file is `backend/data/db.json`. The repository ignores this file.

Stored user state includes profile fields, salted password hashes, claimed and verified skills, generated or submitted roadmap tasks, simulator results, readiness history, and notifications. Use an appropriate persistent volume for hosted deployments; an ephemeral container filesystem can lose data on restart or redeploy.

| Stored data | Examples |
|---|---|
| Account and profile | Display name, email, education, interests, target role, study hours, timeline, and resume summary |
| Skill evidence | Claimed skills, verified levels, confidence, and active assessment sessions |
| Learning progress | Roadmap weeks, task completion, project submissions, simulator scores, and readiness history |
| Generated and activity data | Cached personalized content, notifications, and report inputs |

Profile and progress records are stored as ordinary JSON at the application layer, not encrypted by AVEORA. Protect the host filesystem and backups. There is currently no in-app account deletion or data-export endpoint.

### External processing

- When live AI is enabled, relevant profile details, resume text or summary, answers, and other task inputs are sent to the configured LLM provider to produce the requested feature. Review that provider's data-retention and privacy terms before using real personal information.
- GitHub import calls the public GitHub REST API with the username entered by the learner.
- Interview voice input uses browser speech-recognition support. The resulting transcript is handled like a typed answer when submitted.
- Optional Telegram or email notifications are routed through the user's n8n configuration.

### Current limitations

- No live job-board or labor-market data provider is connected.
- The role catalog and learning-resource links are curated references; the LLM personalizes learning priorities when available.
- Scanned PDFs are not OCR-processed.
- Skill assessments and project submissions are text-based; the application does not execute submitted code.
- The JSON persistence layer is intended for a small deployment or prototype, not concurrent multi-instance production use.
- User profile and progress JSON is not encrypted by the application, and there is no account deletion or data-export workflow yet.
- Authentication does not currently include email verification, password recovery, rate limiting, or expiring access tokens. Configure strong secrets and use HTTPS in hosted environments.
- `/api/health` reports `"ai":"live"` when an API key is configured; this indicates configuration presence, not successful connectivity or model health.

## Getting started

### Prerequisites

- Python 3.10 or later
- Node.js 18 or later and npm
- An LLM API key is optional. Without one, the app uses fallback behavior.

### 1. Start the backend

From the repository root, open a terminal:

```powershell
Set-Location .\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

If PowerShell blocks activation for the current terminal, use:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\venv\Scripts\Activate.ps1
```

On macOS or Linux, replace the activation command with `source venv/bin/activate` and create `.env` only if it does not already exist, for example with `cp -n .env.example .env`.

The backend reads `backend/.env` on startup. Restart it after changing backend settings. Verify it at [http://localhost:8000/api/health](http://localhost:8000/api/health).

### 2. Start the frontend

In a second terminal from the repository root:

```powershell
Set-Location .\frontend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The frontend defaults to the local backend at `http://localhost:8000`; set `VITE_API_URL` only when the API is hosted elsewhere.

### 3. Explore the application

- Choose **Try the demo** on the landing page to open the prefilled sample account.
- Or create an account and complete the onboarding profile.
- Open [http://localhost:8000/docs](http://localhost:8000/docs) for the interactive API reference.

## Configuration

Copy [`backend/.env.example`](./backend/.env.example) to `backend/.env` and set values locally. Never commit `.env` files or API keys.

| Variable | Required | Description |
|---|---:|---|
| `LLM_PROVIDER` | No | `openai` for OpenAI-compatible chat-completion APIs, or `anthropic` for Anthropic's Messages API. |
| `LLM_API_KEY` | No | API key for live LLM features. Leave empty to use fallback behavior. |
| `LLM_MODEL` | No | Model name supported by the selected provider. |
| `LLM_BASE_URL` | No | Base URL for the OpenAI-compatible provider, such as OpenAI, Groq, or OpenRouter. |
| `JWT_SECRET` | Yes for deployment | Secret used for signed bearer tokens and password hashing. Replace the development value with a long, unique secret. |
| `ALLOWED_ORIGINS` | No | Comma-separated frontend origins allowed by CORS. Set the deployed site origin in production. |
| `WEBHOOK_SECRET` | Optional | Shared secret required by protected n8n automation endpoints. Use a long, unique value and keep it private. |
| `N8N_NOTIFY_WEBHOOK_URL` | Optional | n8n production webhook URL used to send backend notifications to an automation workflow. |
| `DATA_PATH` | No | Path to the JSON persistence file. The default is `./data/db.json` relative to the backend process directory. |
| `VITE_API_URL` | No | Frontend API origin. Defaults to `http://localhost:8000`; do not include `/api`. |

The `.env.example` contains development defaults only. A configured API key does not prove that the provider is reachable; test an AI-backed feature after setting it.

## Optional n8n integrations

The `n8n/` directory contains:

| Workflow file | Purpose |
|---|---|
| `weekly-checkin.json` | Calls the protected weekly-check-in endpoint to advance roadmap state, calculate progress, and prepare notifications. |
| `coach-notification-telegram.json` | Receives backend notification events and sends Telegram messages after Telegram credentials and chat settings are configured in n8n. |
| `job-market-refresh.json` | Sends sample role-skill reference values to the backend. It does not search job listings, is not live market data, and updates in-memory values that reset when the backend restarts. |

To connect notifications:

1. Import the relevant workflow JSON into your n8n instance.
2. Configure the Telegram credential and chat ID in n8n if using Telegram.
3. Activate the workflow and copy its **Production URL**.
4. Set `N8N_NOTIFY_WEBHOOK_URL` in the backend environment to that URL.
5. Set the same private `WEBHOOK_SECRET` in the backend and send it in the `X-Webhook-Secret` header for protected automation calls.
6. Restart the backend after changing its environment. Test with a non-sensitive message and confirm the workflow execution in n8n.

Do not put real API keys, bot tokens, or webhook secrets in workflow exports committed to the repository.

## Deployment

### Backend on Render

The root `render.yaml` defines a Python web service with `backend/` as its root directory.

1. Create a web service from the repository using the Blueprint configuration.
2. Configure `LLM_API_KEY` if live AI is required, and set strong values for `JWT_SECRET` and `WEBHOOK_SECRET`.
3. Set `ALLOWED_ORIGINS` to the frontend origin. The application also allows Netlify subdomains through its CORS configuration.
4. Configure `DATA_PATH` and persistent storage if account data must survive service restarts or redeployments.
5. Confirm the deployment at `/api/health` and the interactive documentation at `/docs`.

### Frontend on Netlify

1. Set the base directory to `frontend`.
2. Set the build command to `npm run build` and the publish directory to `dist`.
3. Set `VITE_API_URL` to the backend origin without a trailing `/api`.
4. Add the deployed frontend origin to the backend's `ALLOWED_ORIGINS`.

The Netlify configuration includes a single-page application rewrite. For any other host, configure equivalent fallback routing to `index.html`.

## API reference

Protected endpoints require `Authorization: Bearer <token>`. Signup and login return the token. The frontend attaches it automatically. The `/docs` page provides the generated OpenAPI schema and request models.

| Area | Method and path | Description |
|---|---|---|
| Health | `GET /api/health` | Service and AI-key configuration status. |
| Authentication | `POST /api/auth/signup` | Create an account. |
| Authentication | `POST /api/auth/login` | Sign in. |
| Authentication | `POST /api/auth/demo` | Create and sign in to a prefilled demo account. |
| Authentication | `GET /api/auth/me` | Return the current profile summary. |
| Profile | `PUT /api/profile` | Update profile fields. |
| Profile | `POST /api/profile/resume` | Extract skills and optionally summarize pasted resume text. |
| Profile | `POST /api/profile/resume/file` | Upload a text-based PDF or readable text file for extraction and summary. |
| Profile | `POST /api/profile/github` | Import public repository names and recognized programming-language skills. |
| Career discovery | `GET /api/careers/recommend` | Return role-fit recommendations. |
| Skills | `GET /api/skills/graph` | Return claimed and verified skill data for visualization. |
| Skills | `POST /api/skills/verify/start` | Start an adaptive verification session for a skill. |
| Skills | `POST /api/skills/verify/answer` | Submit an answer and receive feedback or the next question. |
| Priorities | `GET /api/market/roles` | List available role names. |
| Priorities | `GET /api/market/gap` | Return profile-specific priorities and skill-gap summary. An optional `role` query selects a role. |
| Priorities | `POST /api/market/refresh` | Protected by `X-Webhook-Secret`; updates role-skill reference values in backend memory and is not a job-listing feed. |
| Simulator | `GET /api/simulator/tasks?role=...` | Return a role-specific practice scenario. |
| Simulator | `POST /api/simulator/submit` | Score a simulator response. |
| Roadmap | `POST /api/roadmap/generate` | Generate a roadmap. Optional JSON body: `{"weeks": 6}`. |
| Roadmap | `GET /api/roadmap` | Read roadmap and timeline. |
| Roadmap | `PATCH /api/roadmap/task/{tid}` | Toggle a task's completion state. |
| Roadmap | `POST /api/roadmap/task/{tid}/submit` | Submit project work for review. |
| Readiness | `GET /api/readiness` | Return current readiness and component scores. |
| Readiness | `GET /api/readiness/history` | Return recorded readiness history. |
| Projects | `GET /api/projects` | Generate or retrieve profile-aware project recommendations. |
| Interview | `GET /api/interview/questions` | Generate or retrieve role-specific questions. |
| Interview | `POST /api/interview/feedback` | Evaluate an answer to a supplied question. |
| Guidance | `GET /api/guidance` | Return job-search checklist and curated links. |
| Jobs | `POST /api/jobs/match` | Analyze a pasted job description against current skill evidence. |
| Automation | `POST /api/automation/simulate-week` | Simulate the weekly check-in for the signed-in user. |
| Automation | `POST /api/automation/weekly-checkin` | Protected by `X-Webhook-Secret`; scheduled check-in across users with roadmaps. |
| Notifications | `GET /api/notifications` | Return recent notifications for the signed-in user. |
| Coach | `POST /api/coach/chat` | Send a message to the career coach. |
| Forecast | `GET /api/forecast` | Simulate future readiness under pacing scenarios. |
| Achievements | `GET /api/badges` | Return badges, XP, and level. |
| Report | `GET /api/report` | Return a readiness and progress report. |

## Testing

Run the backend unit tests and syntax check:

```powershell
Set-Location .\backend
python -m compileall -q app tests
python -m unittest discover -s tests -v
```

Build the frontend:

```powershell
Set-Location .\frontend
npm run build
```

The frontend build may report a large JavaScript chunk; this is a bundle-size advisory, not a build failure.

## Repository structure

```text
aveora/
├── backend/
│   ├── app/
│   │   ├── main.py       FastAPI routes, authentication, CORS, and JSON persistence
│   │   ├── core.py       Skill, recommendation, readiness, roadmap, and coaching logic
│   │   ├── extras.py     Projects, interviews, guidance, forecast, badges, and job matching
│   │   ├── llm.py        Provider adapter for structured JSON responses
│   │   └── data.py       Role references, fallback tasks, projects, and resources
│   ├── tests/            Focused backend unit tests
│   ├── requirements.txt  Python dependencies
│   └── .env.example      Backend configuration template
├── frontend/
│   ├── src/pages/        Application screens
│   ├── src/components/   Shared layout and UI components
│   ├── src/api.js        Authenticated Axios client
│   ├── src/store.jsx     Frontend session and readiness state
│   └── package.json      Frontend dependencies and scripts
├── n8n/                  Optional workflow exports
├── docs/                 Setup, walkthrough, and release documentation
├── render.yaml           Render backend service definition
├── SETUP.md              Local setup and integration instructions
└── README.md             Product, architecture, API, and operations guide
```

## Documentation

- [Setup guide](./SETUP.md) - local setup, environment configuration, hosting, and optional n8n setup.
- [Product walkthrough](./docs/DEMO_SCRIPT.md) - a concise route through the main learner experience.
- [Release checklist](./docs/RELEASE_CHECKLIST.md) - quality, configuration, and deployment checks.
- [Detailed architecture diagrams](./.github/modernize/assessment/engines/facts/architecture-diagram.md) - application layers, component relationships, and technology inventory.
- [Interactive API docs](http://localhost:8000/docs) - available when the backend is running locally.

## License

AVEORA is distributed under the [MIT License](./LICENSE).
