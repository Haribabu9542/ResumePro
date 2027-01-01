# ResumePro AI

**AI-Powered Resume Builder, ATS Score Analyzer & Job Matcher** — a self-hosted, open-source SaaS architecture.

## Repository Structure

```
resumepro-ai/
├── docker-compose.yml            # Full stack: Next.js, Spring Boot, PostgreSQL, Keycloak, Qdrant, SeaweedFS, Valkey, Nginx, Prometheus, Grafana
├── .env.example                  # Environment variables template
├── infra/
│   ├── nginx/nginx.conf          # Reverse proxy configuration
│   ├── prometheus/prometheus.yml # Metrics scraping config
│   ├── postgres/init.sql         # Keycloak schema + uuid-ossp extension
│   └── keycloak/realm-resumepro.json # Realm, roles (ROLE_USER, ROLE_ADMIN, ROLE_SUPER_ADMIN), OIDC client
├── backend/                      # Java 21 LTS / Spring Boot 3.4 modular monolith
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/
│       ├── resources/
│       │   ├── application.yml
│       │   └── db/migration/
│       │       ├── V1__initial_schema.sql   # All 24 PostgreSQL tables + indexes
│       │       └── V2__seed_data.sql        # 12 templates + 3 subscription plans
│       └── java/com/resumepro/
│           ├── ResumeProApplication.java
│           ├── config/SecurityConfig.java
│           ├── exception/GlobalExceptionHandler.java
│           ├── analyzer/ (AtsScoringService, AtsController)
│           └── ai/               # Provider registry, prompts, model routing, retries, usage and rate limits
└── frontend/                     # Next.js 15 / React 19 / TypeScript / Tailwind CSS / Zustand / Recharts
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── app/ (layout.tsx, globals.css, page.tsx)
        ├── components/ (AuthProvider.tsx, ResumePreview.tsx)
        ├── lib/ (templates.ts [18], samples.ts [10], ats.ts [deterministic])
        ├── store/useResumeStore.ts
        └── types/resume.ts
```

## Quick Start (Docker Compose)

```bash
cp .env.example .env
# Edit .env with strong passwords
# Add at least one provider API key to enable hosted AI features.
docker compose up -d --build
```

Access:
- **Frontend**: `http://localhost` (or `http://localhost:3000`)
- **Backend Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **Keycloak Admin**: `http://localhost:8180`
- **Prometheus**: `http://localhost:9090`
- **Grafana**: `http://localhost:3001`

## AI provider setup

The backend has provider clients for OpenAI (Responses API), Anthropic, Gemini, DeepSeek, Groq (OpenAI-compatible API), and optional Ollama. Provider keys are backend-only environment variables. No key is committed or sent to the browser. Model IDs in `.env.example` were checked against the providers' official catalogs; models and API availability can change, so verify them when deploying:

- [OpenAI models](https://developers.openai.com/api/docs/models): `gpt-6.2-sol`
- [Anthropic models](https://platform.claude.com/docs/en/models/overview): `claude-sonnet-5-6`
- [Gemini models](https://aistudio.google.com/docs/models): `gemini-4-neon`
- [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing): `deepseek-flash`
- [Groq supported models](https://console.groq.com/docs/models): `openai/gpt-oss-120b`

Set the corresponding API key (for example, `OPENAI_API_KEY`) and model ID in `.env`. `AI_DEFAULT_MODEL` is optional: if omitted, the first configured model is selected. `AI_FALLBACK_CHAIN` accepts a comma-separated list of configured model IDs. Request input/output prices per million tokens can be configured for estimates; they default to unknown/zero, and should be set to the current provider price to make estimates meaningful. AI generation requires a Keycloak sign-in; `GET /api/v1/ai/models` exposes only configured, non-secret model metadata.

For Docker Compose, `KEYCLOAK_ISSUER_URI` must match the issuer shown in tokens returned to the browser (the example uses `http://localhost:8180/realms/resumepro`); `KEYCLOAK_JWK_SET_URI` may use the internal Keycloak service URL so the backend can fetch signing keys. The frontend's `NEXT_PUBLIC_*` endpoints are build arguments in the frontend Dockerfile because Next.js embeds them at build time.

## Current application limits

- Resume drafts are stored in browser local storage; they are not yet synchronized to the database.
- The upload screen validates file name/type/size locally only; it does not upload or parse documents.
- Subscription checkout and admin analytics APIs are not implemented. Those screens explicitly indicate that rather than displaying placeholder plans or metrics.
- Provider wiring and builds are testable without credentials, but live API calls require valid provider credentials and were not exercised as part of local validation.

## Open-Source License Inventory (Commercially Compatible)

| Component | License |
|---|---|
| Next.js, React, Tailwind CSS, Zustand, Recharts | MIT |
| keycloak-js | MIT |
| Lucide React | ISC |
| Spring Boot, Spring Security | Apache 2.0 |
| PostgreSQL | PostgreSQL License |
| Keycloak | Apache 2.0 |
| Ollama | MIT |
| Qwen 2.5 (7B) | Apache 2.0 |
| Qdrant | Apache 2.0 |
| SeaweedFS | Apache 2.0 |
| Valkey | BSD-3-Clause |
| Apache PDFBox & Apache POI | Apache 2.0 |
| OpenHTMLtoPDF | LGPL-2.1 |
| Nginx | 2-clause BSD |
| Prometheus & Grafana | Apache 2.0 / AGPL-3.0 (internal ops) |
