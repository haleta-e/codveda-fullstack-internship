-- =============================================================================
-- MENGED (መንገድ) LEVEL 2 DATABASE SCHEMA
-- Database: menged_db (PostgreSQL)
-- Description: Extended relational schema supporting authentication, profiles,
--   categories, opportunities, separate community/automated submissions,
--   saved opportunities, application tracking + history, user requests,
--   and automated collection sources.
-- =============================================================================

-- Clean reset order respecting foreign keys
DROP TABLE IF EXISTS application_status_history CASCADE;
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS saved_opportunities CASCADE;
DROP TABLE IF EXISTS opportunity_requests CASCADE;
DROP TABLE IF EXISTS opportunity_submissions CASCADE;
DROP TABLE IF EXISTS opportunities CASCADE;
DROP TABLE IF EXISTS collection_sources CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- -----------------------------------------------------------------------------
-- 1. USERS
-- -----------------------------------------------------------------------------
CREATE TABLE users (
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

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_created_at ON users(created_at DESC);

-- -----------------------------------------------------------------------------
-- 2. USER PROFILES (1-to-1 with users)
-- -----------------------------------------------------------------------------
CREATE TABLE user_profiles (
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

CREATE INDEX idx_user_profiles_academic_field ON user_profiles(academic_field);
CREATE INDEX idx_user_profiles_university ON user_profiles(university);
CREATE INDEX idx_user_profiles_skills ON user_profiles USING GIN (skills);
CREATE INDEX idx_user_profiles_interests ON user_profiles USING GIN (interests);

-- -----------------------------------------------------------------------------
-- 3. CATEGORIES (Standardized opportunity types)
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(80) NOT NULL UNIQUE,
    slug        VARCHAR(80) NOT NULL UNIQUE,
    description TEXT,
    icon        VARCHAR(50),
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. COLLECTION SOURCES (Tiered automated RSS / JSON API ingestion)
-- -----------------------------------------------------------------------------
CREATE TABLE collection_sources (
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

-- -----------------------------------------------------------------------------
-- 5. OPPORTUNITIES (Published / Official directory listings)
-- -----------------------------------------------------------------------------
CREATE TABLE opportunities (
    id                       SERIAL PRIMARY KEY,
    title                    VARCHAR(200) NOT NULL,
    organization             VARCHAR(200) NOT NULL,
    organization_logo        TEXT,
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
    is_featured              BOOLEAN      NOT NULL DEFAULT FALSE,
    publication_status       VARCHAR(30)  NOT NULL DEFAULT 'published'
                             CHECK (publication_status IN ('published', 'archived', 'draft')),
    source_type              VARCHAR(30)  NOT NULL DEFAULT 'admin'
                             CHECK (source_type IN ('admin', 'user_submission', 'automated')),
    created_by               INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_opportunities_category_id ON opportunities(category_id);
CREATE INDEX idx_opportunities_type ON opportunities(type);
CREATE INDEX idx_opportunities_field ON opportunities(field);
CREATE INDEX idx_opportunities_deadline ON opportunities(deadline);
CREATE INDEX idx_opportunities_pub_status ON opportunities(publication_status);
CREATE INDEX idx_opportunities_work_arr ON opportunities(work_arrangement);
CREATE INDEX idx_opportunities_featured ON opportunities(is_featured) WHERE is_featured = TRUE;
CREATE INDEX idx_opportunities_skills ON opportunities USING GIN (required_skills);
-- Prevent duplicate automated imports of the same source URL
CREATE UNIQUE INDEX idx_opportunities_auto_source_url
    ON opportunities(source_url)
    WHERE source_type = 'automated' AND source_url IS NOT NULL AND source_url <> '';

-- -----------------------------------------------------------------------------
-- 6. OPPORTUNITY SUBMISSIONS (Separate table for public, user & pending auto items)
-- -----------------------------------------------------------------------------
CREATE TABLE opportunity_submissions (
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

CREATE INDEX idx_submissions_status ON opportunity_submissions(status);
CREATE INDEX idx_submissions_submitted_by ON opportunity_submissions(submitted_by);
CREATE INDEX idx_submissions_origin ON opportunity_submissions(submission_origin);
CREATE UNIQUE INDEX idx_submissions_auto_source_url
    ON opportunity_submissions(source_url)
    WHERE submission_origin = 'automated' AND source_url IS NOT NULL AND source_url <> '';

-- -----------------------------------------------------------------------------
-- 7. SAVED OPPORTUNITIES
-- -----------------------------------------------------------------------------
CREATE TABLE saved_opportunities (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    opportunity_id INTEGER     NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
    folder_tag     VARCHAR(60) NOT NULL DEFAULT 'General',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, opportunity_id)
);

CREATE INDEX idx_saved_user_id ON saved_opportunities(user_id);

-- -----------------------------------------------------------------------------
-- 8. APPLICATIONS (Personal Application Tracker)
-- -----------------------------------------------------------------------------
CREATE TABLE applications (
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

CREATE INDEX idx_applications_user_id ON applications(user_id);
CREATE INDEX idx_applications_status ON applications(status);

-- -----------------------------------------------------------------------------
-- 9. APPLICATION STATUS HISTORY (Time-perspective analytics & timeline)
-- -----------------------------------------------------------------------------
CREATE TABLE application_status_history (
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

CREATE INDEX idx_app_history_app_id ON application_status_history(application_id);
CREATE INDEX idx_app_history_changed_at ON application_status_history(changed_at DESC);

-- -----------------------------------------------------------------------------
-- 10. OPPORTUNITY REQUESTS (User Interest & Missing Opportunity Feedback)
-- -----------------------------------------------------------------------------
CREATE TABLE opportunity_requests (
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

CREATE INDEX idx_requests_user_id ON opportunity_requests(user_id);
CREATE INDEX idx_requests_status ON opportunity_requests(status);
CREATE INDEX idx_requests_category_id ON opportunity_requests(category_id);

-- -----------------------------------------------------------------------------
-- 11. NOTIFICATIONS (Level 3 Real-Time + Persistent Notifications)
-- -----------------------------------------------------------------------------
CREATE TABLE notifications (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type       VARCHAR(50)  NOT NULL,
    title      VARCHAR(180) NOT NULL,
    message    TEXT         NOT NULL,
    link       VARCHAR(255),
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    metadata   JSONB        NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread
    ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_notifications_type
    ON notifications(type);
