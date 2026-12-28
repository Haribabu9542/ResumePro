# ResumePro AI

**AI-Powered Resume Builder, ATS Score Analyzer & Job Matcher** — a self-hosted, open-source SaaS architecture.

## Repository Structure

```
resumepro-ai/
├── docker-compose.yml            # Full stack: Next.js, Spring Boot, PostgreSQL, Keycloak, Ollama, Qdrant, SeaweedFS, Valkey, Nginx, Prometheus, Grafana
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
│           └── ai/AiAssistantController.java
└── frontend/                     # Next.js 15 / React 19 / TypeScript / Tailwind CSS / Zustand / Recharts
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── app/ (layout.tsx, globals.css, page.tsx)
        ├── components/ResumePreview.tsx
        ├── lib/ (templates.ts [12], samples.ts [10], ats.ts [deterministic])
        ├── store/useResumeStore.ts
        └── types/resume.ts
```

## Quick Start (Docker Compose)

```bash
cp .env.example .env
# Edit .env with strong passwords
docker compose up -d --build
# Note: Ollama is tentatively disabled to reduce RAM usage (~4–6 GB total stack).
# You can add it later and set AI_ENABLED=true in .env.
```

Access:
- **Frontend**: `http://localhost` (or `http://localhost:3000`)
- **Backend Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **Keycloak Admin**: `http://localhost:8180`
- **Prometheus**: `http://localhost:9090`
- **Grafana**: `http://localhost:3001`

## Open-Source License Inventory (Commercially Compatible)

| Component | License |
|---|---|
| Next.js, React, Tailwind CSS, Zustand, Zod, Recharts | MIT |
| Lucide React | ISC |
| Spring Boot, Spring Security, Spring AI | Apache 2.0 |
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
