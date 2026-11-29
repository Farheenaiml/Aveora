# AVEORA Product Walkthrough

This walkthrough demonstrates the learner workflow in approximately three minutes. Use a demo account or a test account with non-sensitive sample data.

| Section | Page | Walkthrough |
|---|---|---|
| Introduction | Landing page | Introduce AVEORA as a career-development application that turns a learner's profile and skill evidence into a practical learning plan. |
| Profile | Onboarding | Add education, career interests, target role, available study time, and timeline. Optionally paste a sample resume or upload a text-based PDF. |
| Career direction | Career Discovery | Review the profile-based role-fit estimates, current matching skills, largest gaps, and suggested next action. Explain that these are learning estimates, not hiring or market data. |
| Skill evidence | Verify Skills and Skill Graph | Start a skill verification interview, answer a question, and show how the next question adapts. Contrast claimed skills with verified evidence. |
| Learning priorities | Skill Priorities | Show how resume summary, profile details, and skill evidence inform learning priorities. If AI is unavailable, identify the displayed sample fallback. |
| Practice | Simulator | Complete a role-specific practice scenario and review the score, strengths, and suggested improvements. |
| Plan | Roadmap and Projects | Generate a roadmap using the learner's available time. Review the project selected to start and the skills it is intended to practice. |
| Interview preparation | Interview Prep | Review role-specific questions, submit a text answer, and optionally demonstrate speech dictation if the browser supports it and microphone permission is granted. |
| Job comparison | Job Match | Paste a sample job description and review the match estimate, skill evidence, missing skills, and interview focus. |
| Progress | Dashboard and Report | Review readiness components, completed tasks, progress history, forecast scenarios, and achievements. Explain that the forecast is a simulation, not a guarantee. |
| Automation | Optional n8n flow | If configured, demonstrate a test weekly check-in or notification and show the corresponding workflow execution. |

## Demo preparation

- Start the backend and frontend and verify `/api/health`.
- For live AI demonstrations, configure the provider privately and verify an AI-backed feature before recording.
- Use a sample resume and job description. Do not expose personal information, API credentials, bot tokens, or webhook secrets.
- Explain whether generated content is using live AI or a fallback. A configured API key alone does not guarantee that the provider is reachable.
