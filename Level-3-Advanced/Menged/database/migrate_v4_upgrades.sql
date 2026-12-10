-- =============================================================================
-- Menged (መንገድ) — Non-Destructive Platform Upgrades
-- Adds:
--   1. username on users (login with email OR username)
--   2. documents table (Personal Document Vault)
--   3. admin_activity_logs table (Admin audit trail)
--   4. Structured fields & decision workflow on opportunity_requests
--   5. Fixes deprecated ReliefWeb v1 JSON endpoint (HTTP 410) -> ReliefWeb RSS
-- =============================================================================

-- 1. Username & status reason support on users
ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(80);
ALTER TABLE users ADD COLUMN IF NOT EXISTS status_reason TEXT;

UPDATE users
SET username = LOWER(REGEXP_REPLACE(SPLIT_PART(email, '@', 1), '[^a-zA-Z0-9._-]', '', 'g'))
  || CASE WHEN id > 3 THEN '_' || id::TEXT ELSE '' END
WHERE username IS NULL OR TRIM(username) = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique
    ON users (LOWER(username));

-- 2. Personal Document Vault
CREATE TABLE IF NOT EXISTS documents (
    id                SERIAL PRIMARY KEY,
    user_id           INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doc_type          VARCHAR(40)  NOT NULL,
    title             VARCHAR(180) NOT NULL,
    description       TEXT,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename   VARCHAR(255) NOT NULL,
    mime_type         VARCHAR(120) NOT NULL,
    file_size         INTEGER      NOT NULL,
    iv                VARCHAR(64),
    auth_tag          VARCHAR(64),
    is_encrypted      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE documents ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS iv VARCHAR(64);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS auth_tag VARCHAR(64);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS is_encrypted BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_doc_type_check;
ALTER TABLE documents ADD CONSTRAINT documents_doc_type_check
    CHECK (doc_type IN ('cv', 'essay', 'report_card', 'transcript', 'certificate', 'personal_statement', 'other'));

CREATE INDEX IF NOT EXISTS idx_documents_user
    ON documents(user_id, created_at DESC);

-- 3. Admin Activity Logs
CREATE TABLE IF NOT EXISTS admin_activity_logs (
    id          SERIAL PRIMARY KEY,
    admin_id    INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(80)  NOT NULL,
    target_type VARCHAR(60)  NOT NULL,
    target_id   INTEGER,
    details     TEXT,
    reason      TEXT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_created
    ON admin_activity_logs(created_at DESC);

-- 4. Structured Opportunity Request Details & Admin Decision Workflow
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS preferred_type VARCHAR(50);
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS organization VARCHAR(200);
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS location VARCHAR(150);
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS reference_url TEXT;
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS decision VARCHAR(30) NOT NULL DEFAULT 'pending';
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS decision_reason TEXT;
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS published_opportunity_id INTEGER REFERENCES opportunities(id) ON DELETE SET NULL;
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE opportunity_requests ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- 5. Fix deprecated ReliefWeb v1 API (HTTP 410 Gone) -> active ReliefWeb Ethiopia RSS
UPDATE collection_sources
SET source_kind = 'rss',
    feed_url = 'https://reliefweb.int/jobs/rss.xml?country=86',
    last_error = NULL,
    last_sync_status = NULL
WHERE feed_url LIKE '%api.reliefweb.int/v1/jobs%';
