# AVEORA Setup Guide

This guide covers local development, optional AI and n8n configuration, and deployment. For product capabilities, architecture, scoring, and API routes, see the [README](./README.md).

## Requirements

- Python 3.10 or later
- Node.js 18 or later with npm
- An LLM provider API key is optional
- An n8n instance is optional

## Run locally on Windows

### Backend

Open PowerShell in the repository root:

```powershell
Set-Location .\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

If PowerShell prevents environment activation in the current terminal:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\venv\Scripts\Activate.ps1
```

The backend loads `backend/.env` when it starts. Restart Uvicorn after changing the file. Check [http://localhost:8000/api/health](http://localhost:8000/api/health) and open [http://localhost:8000/docs](http://localhost:8000/docs) for the API explorer.

### Frontend

Open a second PowerShell terminal in the repository root:

```powershell
Set-Location .\frontend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The frontend's default API origin is `http://localhost:8000`.

### macOS and Linux

Use the same commands from `backend/` and `frontend/`, replacing the Windows virtual environment activation with:

```bash
source venv/bin/activate
```

Use `cp -n .env.example .env` to create each environment file without replacing an existing one.

## Configure live AI

Edit `backend/.env` and set:

```dotenv
LLM_PROVIDER=openai
LLM_API_KEY=your-provider-key
LLM_MODEL=your-provider-model
LLM_BASE_URL=https://api.openai.com/v1
```

For an OpenAI-compatible provider, set `LLM_BASE_URL` to that provider's API root and choose a supported model. For Anthropic, use `LLM_PROVIDER=anthropic`, an Anthropic API key, and a model supported by the Anthropic Messages API. Restart the backend after changes.

With no API key, features use seeded examples, deterministic scoring, and role-based fallbacks. `/api/health` reports `"ai":"live"` when a key is present; this does not verify provider connectivity. Test an AI-backed feature to confirm the configured provider responds.

## Optional n8n and Telegram notifications

The repository includes three workflow exports in `n8n/`:

- `weekly-checkin.json` calls the scheduled weekly-check-in endpoint.
- `coach-notification-telegram.json` receives notification events and sends Telegram messages after credentials and a chat ID have been configured.
- `job-market-refresh.json` posts sample role-skill reference values. It does not retrieve job listings; these in-memory overrides reset when the backend restarts.

### Configure notifications

1. Start or open your n8n instance.
2. Import `coach-notification-telegram.json`.
3. Configure the Telegram credential with your bot token and the destination chat ID in n8n. Keep the token private.
4. Activate the workflow and copy its Production webhook URL.
5. Add the URL to `N8N_NOTIFY_WEBHOOK_URL` in `backend/.env`.
6. Restart the backend.
7. Trigger a notification from AVEORA and check the n8n execution history and Telegram chat.

### Configure scheduled check-ins

1. Import `weekly-checkin.json`.
2. Set its backend base URL to the deployed or local backend address.
3. Configure the `X-Webhook-Secret` request header using the same private `WEBHOOK_SECRET` value set in `backend/.env`.
4. Activate the workflow and test a manual run before enabling its schedule.

The protected endpoints are `/api/automation/weekly-checkin` and `/api/market/refresh`. Never commit real tokens or webhook secrets in exported workflows or environment files.

## Deploy

### Render backend and Netlify frontend

The repository is configured for a Render Python web service and a Netlify single-page frontend. Deploy Netlify first to get its site origin, then use that origin in Render's `ALLOWED_ORIGINS` setting.

#### 1. Create the Netlify site

1. Sign in to Netlify and choose **Add new site** or **Import an existing project**, then connect the `Farheenaiml/Aveora` GitHub repository.
2. Set the base directory to `frontend`. Use `npm run build` as the build command and `dist` as the publish directory; these are also in `frontend/netlify.toml`.
3. Deploy the site. The initial frontend build can use the default API URL; set the real API URL after Render is deployed.
4. Copy the assigned site origin, such as `https://your-site-name.netlify.app`. Use the origin only, without a path or trailing slash.

#### 2. Create the Render backend

1. Sign in to Render, choose **New → Blueprint**, and connect the same GitHub repository. Render reads the root `render.yaml`, which configures the backend service from `backend/` on the Free compute plan.
2. When prompted for `ALLOWED_ORIGINS`, enter the exact Netlify site origin copied above.
3. `JWT_SECRET` and `WEBHOOK_SECRET` are generated by the Blueprint. Keep them private and do not replace them with weak or reused values.
4. `LLM_API_KEY` is optional. Leave it unset for demo/fallback behavior, or add your provider key in Render's Environment settings to enable live AI. Never put the key in frontend variables.
5. `N8N_NOTIFY_WEBHOOK_URL` is optional; leave it unset unless you have configured the notification workflow.
6. Create/deploy the Blueprint. Copy the backend URL when deployment succeeds.
7. Test `https://YOUR-RENDER-SERVICE.onrender.com/api/health` and, if needed, `https://YOUR-RENDER-SERVICE.onrender.com/docs`.

#### 3. Connect the Netlify frontend to Render

1. In Netlify, open the site settings and add the environment variable `VITE_API_URL` with the Render backend origin, for example `https://your-api.onrender.com`. Do not include `/api` or a trailing slash.
2. Trigger a new deploy so Vite includes the backend URL in the built frontend.
3. Open the Netlify site and test sign-in, onboarding, and an API-backed feature. If the browser reports a CORS error, verify that Render's `ALLOWED_ORIGINS` exactly matches the Netlify site origin, save it, and redeploy/restart the backend.

This is the demo-friendly configuration: it does not provision persistent storage. Render Free web services spin down after 15 minutes without traffic and can take about a minute to wake up. The backend stores account data in a JSON file on Render's ephemeral filesystem, which is lost on spin-down, restart, or redeploy. Do not rely on this setup for durable user data. Add durable storage and update `DATA_PATH` before using it for real users. The backend's current CORS configuration also allows Netlify subdomains; keep `ALLOWED_ORIGINS` set to your exact production site origin.

The `frontend/netlify.toml` file provides the single-page application route rewrite. Configure an equivalent rewrite if you use another static host.

## Configuration reference

| Variable | Component | Purpose |
|---|---|---|
| `LLM_PROVIDER` | Backend | `openai` for OpenAI-compatible APIs or `anthropic` |
| `LLM_API_KEY` | Backend | Optional provider credential |
| `LLM_MODEL` | Backend | Provider model name |
| `LLM_BASE_URL` | Backend | OpenAI-compatible API root |
| `JWT_SECRET` | Backend | Signs bearer tokens and participates in password hashing |
| `ALLOWED_ORIGINS` | Backend | Comma-separated CORS origins |
| `WEBHOOK_SECRET` | Backend and n8n | Shared secret for protected workflow endpoints |
| `N8N_NOTIFY_WEBHOOK_URL` | Backend | Notification workflow Production URL |
| `DATA_PATH` | Backend | JSON user-store path; defaults to `./data/db.json` |
| `VITE_API_URL` | Frontend | Backend origin; defaults to `http://localhost:8000` |

Use `.env.example` files as templates. Do not copy real credentials into source code, workflow exports, screenshots, or issue reports.

## Run checks

```powershell
Set-Location .\backend
python -m compileall -q app tests
python -m unittest discover -s tests -v
```

```powershell
Set-Location .\frontend
npm run build
```

## Troubleshooting

| Symptom | Check |
|---|---|
| Frontend cannot reach the API | Confirm Uvicorn is running on port 8000 and `VITE_API_URL` points to the backend origin. |
| Browser reports a CORS error | Add the exact frontend origin to `ALLOWED_ORIGINS`, then restart the backend. |
| AI label says live but AI calls fail | The health label only checks whether a key is present. Verify provider, model, base URL, key, account quota, and backend logs. |
| Resume upload reports no readable text | The PDF may be scanned or image-only. Use a text-based PDF or paste the resume text. |
| n8n request returns 403 | Confirm `WEBHOOK_SECRET` and the n8n request header match exactly. Do not share the secret. |
| n8n HTTP node cannot connect | Use an address reachable from the n8n runtime. `localhost` inside a container or hosted n8n refers to that runtime, not automatically to your computer. |
| Local user data seems missing | Start the backend from `backend/`, then check the configured `DATA_PATH`. Hosted ephemeral filesystems can lose data on restart. |
