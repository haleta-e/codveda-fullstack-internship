-- =============================================================================
-- MENGED (መንገድ) NON-DESTRUCTIVE MIGRATION FROM LEVEL 1 -> LEVEL 2
-- Preserves all existing rows in `opportunities` while adding Level 2 tables,
-- columns, constraints, category backfills, and indexes.
-- =============================================================================

BEGIN;

-- 1. Create new core tables if they do not exist
CREATE TABLE IF NOT EXISTS users (
    id                SERIAL PRIMARY KEY,
    name              VARCHAR(150) NOT NULL,
    email             VARCHAR(255) NOT NULL UNIQUE,
    password_hash     VARCHAR(255) NOT NULL,
    role              VARCHAR(30)  NOT NULL DEFAULT 'student'
                      CHECK (role IN ('student', 'opportunity_provider', 'admin')),
    organization_name VARCHAR(200),
    is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);

CREATE TABLE IF NOT EXISTS user_profiles (
    id                 SERIAL PRIMARY KEY,
    user_id            INTEGER      NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    education_level    VARCHAR(80),
    university         VARCHAR(180),
    academic_field     VARCHAR(120),
    graduation_year    INTEGER      CHECK (graduation_year IS NULL OR (graduation_year >= 1990 AND graduation_year <= 2040)),
    skills             TEXT[]       NOT NULL DEFAULT '{}',
    interests          TEXT[]       NOT NULL DEFAULT '{}',
    career_interests   TEXT[]       NOT NULL DEFAULT '{}',
    preferred_location VARCHAR(150),
    bio                TEXT,
    cv_url             TEXT,
    portfolio_url      TEXT,
    avatar_style       VARCHAR(20)  NOT NULL DEFAULT 'female' CHECK (avatar_style IN ('female', 'male')),
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS avatar_style VARCHAR(20) NOT NULL DEFAULT 'female';

CREATE INDEX IF NOT EXISTS idx_user_profiles_academic_field ON user_profiles(academic_field);
CREATE INDEX IF NOT EXISTS idx_user_profiles_university ON user_profiles(university);
CREATE INDEX IF NOT EXISTS idx_user_profiles_skills ON user_profiles USING GIN (skills);
CREATE INDEX IF NOT EXISTS idx_user_profiles_interests ON user_profiles USING GIN (interests);

CREATE TABLE IF NOT EXISTS categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(80) NOT NULL UNIQUE,
    slug        VARCHAR(80) NOT NULL UNIQUE,
    description TEXT,
    icon        VARCHAR(50),
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed standardized categories idempotently
INSERT INTO categories (name, slug, description, icon) VALUES
    ('Internships', 'internships', 'Hands-on industry and research internships for students and recent graduates.', 'briefcase'),
    ('Scholarships', 'scholarships', 'Undergraduate, graduate, and international funding opportunities.', 'graduation-cap'),
    ('Remote jobs', 'remote-jobs', 'Entry-level and junior remote roles open to Ethiopian talent.', 'laptop'),
    ('Training programs', 'training-programs', 'Technical bootcamps, workshops, and skill-building cohorts.', 'code'),
    ('Fellowships', 'fellowships', 'Leadership, policy, research, and innovation fellowships.', 'award'),
    ('Competitions & Hackathons', 'competitions-hackathons', 'Coding challenges, innovation prizes, and case competitions.', 'trophy'),
    ('Conferences & Events', 'conferences-events', 'Academic conferences, tech summits, and career fairs.', 'calendar'),
    ('Volunteering', 'volunteering', 'Community impact, NGO, and campus leadership opportunities.', 'heart'),
    ('Graduate Programs', 'graduate-programs', 'Structured graduate trainee and rotational development programs.', 'compass')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS collection_sources (
    id                  SERIAL PRIMARY KEY,
    name                VARCHAR(150) NOT NULL,
    source_kind         VARCHAR(20)  NOT NULL CHECK (source_kind IN ('rss', 'json_api')),
    feed_url            TEXT         NOT NULL UNIQUE,
    default_category_id INTEGER      REFERENCES categories(id) ON DELETE SET NULL,
    default_field       VARCHAR(120),
    keyword_filters     TEXT[]       NOT NULL DEFAULT '{}',
    auto_publish        BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    last_synced_at      TIMESTAMPTZ,
    last_sync_status    VARCHAR(30),
    last_sync_count     INTEGER      NOT NULL DEFAULT 0,
    last_error          TEXT,
    created_by          INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Extend existing `opportunities` table safely
ALTER TABLE opportunities DROP CONSTRAINT IF EXISTS opportunities_type_check;
ALTER TABLE opportunities ALTER COLUMN field TYPE VARCHAR(120);

ALTER TABLE opportunities
    ADD COLUMN IF NOT EXISTS organization_logo TEXT,
    ADD COLUMN IF NOT EXISTS category_id INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
    ADD COLUMN IF NOT EXISTS education_requirements VARCHAR(200),
    ADD COLUMN IF NOT EXISTS required_skills TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS work_arrangement VARCHAR(40) NOT NULL DEFAULT 'Unspecified',
    ADD COLUMN IF NOT EXISTS application_instructions TEXT,
    ADD COLUMN IF NOT EXISTS source_url TEXT,
    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS publication_status VARCHAR(30) NOT NULL DEFAULT 'published',
    ADD COLUMN IF NOT EXISTS source_type VARCHAR(30) NOT NULL DEFAULT 'admin',
    ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL;

-- Backfill category_id for existing Level 1 opportunities
UPDATE opportunities o
SET category_id = c.id
FROM categories c
WHERE o.category_id IS NULL AND LOWER(o.type) = LOWER(c.name);

-- Add Level 2 check constraints if not already present
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'opportunities_work_arrangement_check') THEN
        ALTER TABLE opportunities ADD CONSTRAINT opportunities_work_arrangement_check
            CHECK (work_arrangement IN ('On-site', 'Remote', 'Hybrid', 'Unspecified'));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'opportunities_publication_status_check') THEN
        ALTER TABLE opportunities ADD CONSTRAINT opportunities_publication_status_check
            CHECK (publication_status IN ('published', 'archived', 'draft'));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'opportunities_source_type_check') THEN
        ALTER TABLE opportunities ADD CONSTRAINT opportunities_source_type_check
            CHECK (source_type IN ('admin', 'user_submission', 'automated'));
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_opportunities_category_id ON opportunities(category_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_pub_status ON opportunities(publication_status);
CREATE INDEX IF NOT EXISTS idx_opportunities_work_arr ON opportunities(work_arrangement);
CREATE INDEX IF NOT EXISTS idx_opportunities_featured ON opportunities(is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_opportunities_skills ON opportunities USING GIN (required_skills);
CREATE UNIQUE INDEX IF NOT EXISTS idx_opportunities_auto_source_url
    ON opportunities(source_url)
    WHERE source_type = 'automated' AND source_url IS NOT NULL AND source_url <> '';

-- 3. Create remaining Level 2 tables
CREATE TABLE IF NOT EXISTS opportunity_submissions (
    id                       SERIAL PRIMARY KEY,
    submitted_by             INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    submitter_name           VARCHAR(150),
    submitter_email          VARCHAR(255),
    submission_origin        VARCHAR(30)  NOT NULL DEFAULT 'user'
                             CHECK (submission_origin IN ('public', 'user', 'provider', 'automated')),
    collection_source_id     INTEGER      REFERENCES collection_sources(id) ON DELETE SET NULL,
    organization_name        VARCHAR(200) NOT NULL,
    organization_logo        TEXT,
    title                    VARCHAR(200) NOT NULL,
    category_id              INTEGER      REFERENCES categories(id) ON DELETE RESTRICT,
    type                     VARCHAR(50)  NOT NULL,
    field                    VARCHAR(120),
    description              TEXT         NOT NULL,
    eligibility              TEXT,
    education_requirements   VARCHAR(200),
    required_skills          TEXT[]       NOT NULL DEFAULT '{}',
    work_arrangement         VARCHAR(40)  NOT NULL DEFAULT 'Unspecified'
                             CHECK (work_arrangement IN ('On-site', 'Remote', 'Hybrid', 'Unspecified')),
    location                 VARCHAR(150),
    deadline                 DATE,
    application_instructions TEXT,
    source_url               TEXT,
    application_url          TEXT,
    status                   VARCHAR(20)  NOT NULL DEFAULT 'Pending'
                             CHECK (status IN ('Pending', 'Approved', 'Rejected')),
    admin_notes              TEXT,
    rejection_reason         TEXT,
    reviewed_by              INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at              TIMESTAMPTZ,
    published_opportunity_id INTEGER      REFERENCES opportunities(id) ON DELETE SET NULL,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_status ON opportunity_submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_submitted_by ON opportunity_submissions(submitted_by);
CREATE INDEX IF NOT EXISTS idx_submissions_origin ON opportunity_submissions(submission_origin);
CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_auto_source_url
    ON opportunity_submissions(source_url)
    WHERE submission_origin = 'automated' AND source_url IS NOT NULL AND source_url <> '';

CREATE TABLE IF NOT EXISTS saved_opportunities (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    opportunity_id INTEGER     NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
    folder_tag     VARCHAR(60) NOT NULL DEFAULT 'General',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, opportunity_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_user_id ON saved_opportunities(user_id);

CREATE TABLE IF NOT EXISTS applications (
    id                SERIAL PRIMARY KEY,
    user_id           INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    opportunity_id    INTEGER     NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
    status            VARCHAR(30) NOT NULL DEFAULT 'Interested'
                      CHECK (status IN (
                          'Interested', 'Preparing', 'Applied', 'Assessment',
                          'Interview', 'Accepted', 'Rejected', 'Withdrawn'
                      )),
    notes             TEXT,
    applied_at        DATE,
    personal_deadline DATE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, opportunity_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);

CREATE TABLE IF NOT EXISTS application_status_history (
    id              SERIAL PRIMARY KEY,
    application_id  INTEGER     NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    previous_status VARCHAR(30),
    new_status      VARCHAR(30) NOT NULL
                    CHECK (new_status IN (
                        'Interested', 'Preparing', 'Applied', 'Assessment',
                        'Interview', 'Accepted', 'Rejected', 'Withdrawn'
                    )),
    note            TEXT,
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_history_app_id ON application_status_history(application_id);
CREATE INDEX IF NOT EXISTS idx_app_history_changed_at ON application_status_history(changed_at DESC);

CREATE TABLE IF NOT EXISTS opportunity_requests (
    id                 SERIAL PRIMARY KEY,
    user_id            INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id        INTEGER      REFERENCES categories(id) ON DELETE SET NULL,
    requested_type     VARCHAR(50),
    academic_field     VARCHAR(120) NOT NULL,
    preferred_location VARCHAR(150),
    education_level    VARCHAR(80),
    skills             TEXT[]       NOT NULL DEFAULT '{}',
    description        TEXT,
    status             VARCHAR(20)  NOT NULL DEFAULT 'Open'
                       CHECK (status IN ('Open', 'In Review', 'Fulfilled', 'Closed')),
    admin_notes        TEXT,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_requests_user_id ON opportunity_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_status ON opportunity_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_category_id ON opportunity_requests(category_id);

COMMIT;
