-- ResumePro AI — Flyway V1 Initial Schema (24 core tables)

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keycloak_id     VARCHAR(128) UNIQUE NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    role            VARCHAR(32) NOT NULL DEFAULT 'ROLE_USER',
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

CREATE TABLE user_profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name       VARCHAR(200),
    headline        VARCHAR(255),
    phone           VARCHAR(50),
    location        VARCHAR(150),
    avatar_url      TEXT,
    preferred_theme VARCHAR(16) NOT NULL DEFAULT 'light',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resume_templates (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            VARCHAR(80) UNIQUE NOT NULL,
    name            VARCHAR(120) NOT NULL,
    category        VARCHAR(60) NOT NULL,
    description     TEXT,
    preview_config  JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_premium      BOOLEAN NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resumes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id     UUID REFERENCES resume_templates(id),
    title           VARCHAR(200) NOT NULL,
    status          VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    style_config    JSONB NOT NULL DEFAULT '{}'::jsonb,
    section_order   JSONB NOT NULL DEFAULT '["summary","experience","education","skills","projects","certifications","achievements","languages"]'::jsonb,
    completion_pct  INTEGER NOT NULL DEFAULT 0,
    is_archived     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_resumes_user_id ON resumes(user_id) WHERE deleted_at IS NULL;

CREATE TABLE resume_personal_details (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID UNIQUE NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    full_name       VARCHAR(200),
    job_title       VARCHAR(200),
    email           VARCHAR(255),
    phone           VARCHAR(50),
    city            VARCHAR(100),
    country         VARCHAR(100),
    linkedin_url    TEXT,
    github_url      TEXT,
    portfolio_url   TEXT,
    photo_url       TEXT,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resume_summaries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID UNIQUE NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    content         TEXT NOT NULL DEFAULT '',
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resume_experiences (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    job_title       VARCHAR(200) NOT NULL,
    company         VARCHAR(200) NOT NULL,
    employment_type VARCHAR(60),
    location        VARCHAR(150),
    start_date      VARCHAR(20),
    end_date        VARCHAR(20),
    is_current      BOOLEAN NOT NULL DEFAULT FALSE,
    bullets         JSONB NOT NULL DEFAULT '[]'::jsonb,
    technologies    JSONB NOT NULL DEFAULT '[]'::jsonb,
    sort_order      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_experiences_resume_id ON resume_experiences(resume_id);

CREATE TABLE resume_educations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    degree          VARCHAR(200) NOT NULL,
    institution     VARCHAR(200) NOT NULL,
    field_of_study  VARCHAR(200),
    graduation_year VARCHAR(20),
    gpa             VARCHAR(20),
    coursework      TEXT,
    sort_order      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_educations_resume_id ON resume_educations(resume_id);

CREATE TABLE resume_skills (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    category        VARCHAR(80) NOT NULL DEFAULT 'Technical',
    name            VARCHAR(120) NOT NULL,
    proficiency     VARCHAR(40),
    sort_order      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_skills_resume_id ON resume_skills(resume_id);

CREATE TABLE resume_projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    technologies    JSONB NOT NULL DEFAULT '[]'::jsonb,
    url             TEXT,
    sort_order      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE resume_certifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    name            VARCHAR(200) NOT NULL,
    issuer          VARCHAR(200),
    issue_date      VARCHAR(20),
    credential_url  TEXT
);

CREATE TABLE resume_achievements (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    description     TEXT
);

CREATE TABLE resume_languages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    name            VARCHAR(80) NOT NULL,
    proficiency     VARCHAR(60)
);

CREATE TABLE resume_versions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    version_number  INTEGER NOT NULL,
    label           VARCHAR(120),
    snapshot_json   JSONB NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_versions_resume_id ON resume_versions(resume_id);

CREATE TABLE resume_scores (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    overall_score   INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
    interpretation  VARCHAR(40) NOT NULL,
    strengths       JSONB NOT NULL DEFAULT '[]'::jsonb,
    weaknesses      JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_sections JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
    recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_scores_resume_id ON resume_scores(resume_id);

CREATE TABLE resume_score_details (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    score_id        UUID NOT NULL REFERENCES resume_scores(id) ON DELETE CASCADE,
    category        VARCHAR(80) NOT NULL,
    weight_pct      INTEGER NOT NULL,
    score           INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
    notes           TEXT
);

CREATE TABLE job_descriptions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    company         VARCHAR(200),
    raw_text        TEXT NOT NULL,
    extracted_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE job_matches (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    job_id          UUID NOT NULL REFERENCES job_descriptions(id) ON DELETE CASCADE,
    match_score     INTEGER NOT NULL CHECK (match_score BETWEEN 0 AND 100),
    matched_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
    skills_match_pct INTEGER NOT NULL DEFAULT 0,
    recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE uploaded_files (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    original_name   VARCHAR(255) NOT NULL,
    content_type    VARCHAR(120) NOT NULL,
    size_bytes      BIGINT NOT NULL,
    storage_key     TEXT NOT NULL,
    parsed_json     JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_usage_history (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action          VARCHAR(80) NOT NULL,
    model_name      VARCHAR(100) NOT NULL,
    tokens_used     INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE subscription_plans (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(40) UNIQUE NOT NULL,
    name            VARCHAR(80) NOT NULL,
    price_monthly   NUMERIC(10,2) NOT NULL DEFAULT 0,
    currency        VARCHAR(8) NOT NULL DEFAULT 'USD',
    max_resumes     INTEGER NOT NULL,
    features        JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE subscriptions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id         UUID NOT NULL REFERENCES subscription_plans(id),
    status          VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    provider        VARCHAR(32) NOT NULL DEFAULT 'none',
    external_ref    VARCHAR(128),
    started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ
);

CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    message         TEXT NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(100) NOT NULL,
    entity_type     VARCHAR(80),
    entity_id       VARCHAR(80),
    ip_address      VARCHAR(64),
    metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
