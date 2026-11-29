# AVEORA Release Checklist

Use this checklist before sharing or deploying a build.

## Code and build

- [ ] Backend syntax check and unit tests pass.
- [ ] Frontend production build completes.
- [ ] Core learner flow works from account creation or demo sign-in through the dashboard.
- [ ] Resume parsing behavior and unsupported scanned-PDF behavior are understood.
- [ ] AI-backed features are tested with the configured provider, or their fallback behavior is reviewed.

## Configuration and data

- [ ] No `.env` files, API keys, bot tokens, passwords, or webhook secrets are included in the repository.
- [ ] Production uses unique, strong `JWT_SECRET` and `WEBHOOK_SECRET` values.
- [ ] `ALLOWED_ORIGINS` includes only the expected frontend origins.
- [ ] `DATA_PATH` points to storage appropriate for the deployment.
- [ ] If hosted user data must persist, a persistent volume or durable database is configured.
- [ ] Privacy notice and provider retention policies are reviewed before processing real resumes or answers.

## Integrations

- [ ] LLM provider, model, and API key are configured and tested when live AI is enabled.
- [ ] n8n is optional; if enabled, protected request headers match `WEBHOOK_SECRET`.
- [ ] Telegram credentials and chat destination are configured only inside n8n.
- [ ] Notification workflow Production URL is configured as `N8N_NOTIFY_WEBHOOK_URL`.
- [ ] The sample market-refresh workflow is not described as live job-market data.

## Deployment

- [ ] Backend health endpoint responds successfully.
- [ ] Frontend can reach the deployed backend without CORS errors.
- [ ] API documentation is available at `/docs` if it is intended to be public.
- [ ] Manual smoke tests cover onboarding, skill verification, roadmap generation, projects, interview prep, job matching, and progress reporting.
- [ ] Rollback and data backup procedures are understood.
