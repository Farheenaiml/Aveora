# Architecture Diagram

AVEORA is a React single-page application backed by a FastAPI service. The diagrams show the deployed application boundaries and the main in-repository module relationships.

## Application Architecture

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph ClientLayer["Client"]
        aBrowser["Web browser"]
        aFrontend["React and Vite application"]
        aSpeech["Browser speech recognition"]
    end
    subgraph BackendLayer["Backend service"]
        aApi["FastAPI REST API"]
        aLogic["Career business logic"]
        aLlmAdapter["LLM adapter"]
        aStore[("JSON user data file")]
    end
    subgraph Integrations["Optional integrations"]
        aProvider["Configured LLM provider"]
        aGithub["GitHub public API"]
        aN8n["n8n workflows"]
        aMessages["Telegram or email"]
    end

    aBrowser -->|"loads"| aFrontend
    aFrontend -->|"JSON requests"| aApi
    aSpeech -->|"dictated text"| aFrontend
    aApi -->|"delegates"| aLogic
    aLogic -->|"reads and writes"| aStore
    aLogic -->|"structured AI requests"| aLlmAdapter
    aLlmAdapter -->|"provider request"| aProvider
    aLogic -->|"optional skill import"| aGithub
    aN8n -->|"scheduled API calls"| aApi
    aApi -->|"notification webhook"| aN8n
    aN8n -->|"sends messages"| aMessages
```

### Technology Stack Summary

| Layer | Technology | Version or range | Purpose |
|---|---|---:|---|
| Client | React | 18.3.1 | Component-based application UI |
| Client tooling | Vite | 5.x | Development server and production build |
| Client routing | React Router | 6.28.x | Single-page route navigation |
| Client styling | Tailwind CSS | 3.4.x | Responsive styling |
| Client visuals | Framer Motion, Recharts, Lucide React | 11.x, 2.15.x, 0.468.x | Animation, charts, and icons |
| Client HTTP | Axios | 1.7.x | REST calls with bearer-token handling |
| Backend runtime | Python | 3.10+ local; 3.12.3 in Render config | API runtime |
| Backend framework | FastAPI | 0.115.6 | HTTP API and OpenAPI docs |
| Backend server | Uvicorn | 0.34.0 | ASGI server |
| Backend models | Pydantic | 2.10.4 | Request validation |
| Backend integrations | HTTPX, python-dotenv | 0.28.1, 1.2.4 | Outbound HTTP and environment loading |
| Resume extraction | pypdf | 5.1.0 | PDF text extraction |
| Persistence | JSON file | Built in | MVP account and progress storage |
| Optional orchestration | n8n | User-managed | Weekly automation and notifications |

### Data Storage & External Services

The backend persists user and learning-progress state in a JSON file selected by `DATA_PATH`; there is no SQL database, cache server, or message broker in the current implementation. The LLM adapter can call an OpenAI-compatible provider or Anthropic when configured. GitHub's public REST API is used for optional repository and language import. Optional n8n workflows call protected backend automation endpoints and can receive notification webhooks before sending Telegram or email messages. The included market-refresh workflow posts sample role references and is not connected to job listings.

### Key Architectural Decisions

- The FastAPI route module coordinates authentication, input validation, persistence, and calls into the business-logic modules.
- `core.py` contains profile-aware career calculations and LLM fallbacks; `extras.py` contains projects, interview prep, guidance, forecasts, badges, and job matching.
- LLM access is isolated in `llm.py`; JSON validation and deterministic or catalog-based fallback behavior allow core flows to remain usable without a configured provider.
- JSON persistence keeps local setup simple but is not a substitute for shared, durable storage in a multi-instance production environment.

## Component Relationships

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart LR
    subgraph PresentationLayer["Presentation"]
        cPages["React application pages"]
        cStore["App session store"]
        cClient["Axios API client"]
    end
    subgraph ApiLayer["API"]
        cRoutes["FastAPI route module"]
        cAuth["Bearer authentication"]
        cCors["CORS middleware"]
    end
    subgraph BusinessLayer["Business logic"]
        cCore["Core career logic"]
        cExtras["Supplementary feature logic"]
        cLlm["LLM adapter"]
        cCatalog["Role and fallback catalog"]
    end
    subgraph PersistenceLayer["Persistence"]
        cJson["JSON file persistence"]
    end

    cPages -->|"reads session state"| cStore
    cPages -->|"calls endpoints"| cClient
    cStore -->|"loads profile and readiness"| cClient
    cClient -->|"REST requests"| cRoutes
    cAuth -.->|"protects endpoints"| cRoutes
    cCors -.->|"filters browser origins"| cRoutes
    cRoutes -->|"career calculations"| cCore
    cRoutes -->|"projects and guidance"| cExtras
    cRoutes -->|"loads and saves users"| cJson
    cExtras -->|"reuses career logic"| cCore
    cCore -->|"generates and scores"| cLlm
    cExtras -->|"generates responses"| cLlm
    cCore -->|"uses references"| cCatalog
    cExtras -->|"uses templates and links"| cCatalog
```

### Component Inventory

| Component | Layer | Type | Responsibility |
|---|---|---|---|
| React application pages | Presentation | React pages | Onboarding, discovery, skill assessment, roadmap, projects, interview prep, job matching, dashboard, and reports |
| App session store | Presentation | React context | Loads the signed-in profile and readiness data; exposes refresh and logout actions |
| Axios API client | Presentation | HTTP client module | Adds the bearer token and sends requests to the configured API origin |
| FastAPI route module | API | Application module | Declares REST endpoints, request models, CORS, authentication, and JSON persistence |
| Bearer authentication | API | Dependency function | Validates the signed token and resolves the current user |
| CORS middleware | API | Middleware | Allows configured browser origins to call the API |
| Core career logic | Business logic | Python module | Skill extraction, resume summaries, priorities, recommendations, verification, simulator, readiness, roadmap, coaching, and reports |
| Supplementary feature logic | Business logic | Python module | Projects, interview questions and feedback, guidance, forecasts, badges, timelines, and job matching |
| LLM adapter | Business logic | Python module | Sends structured prompts to the configured provider and returns parsed JSON or no result |
| Role and fallback catalog | Business logic | Python data module | Provides role-skill references, simulator templates, project templates, and curated resource links |
| JSON file persistence | Persistence | File store | Stores user profiles, evidence, and progress between backend runs when the filesystem is durable |
