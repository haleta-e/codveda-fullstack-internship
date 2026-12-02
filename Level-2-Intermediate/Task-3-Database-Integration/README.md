# Task 3: Database Integration
## Level 2 Intermediate — Menged (መንገድ)

**Task Status:** Implemented (`Menged/database/` & `Menged/backend/src/queries/`)  
**Database Engine:** PostgreSQL (`pg` connection pool + explicit transactions)

---

## ORM Decision Note

Consistent with Level 1's `pg` pool architecture, SQL interactions are encapsulated in structured query modules under `../Menged/backend/src/queries/` (`userQueries.js`, `opportunityQueries.js`, `submissionQueries.js`, `trackerQueries.js`, `requestQueries.js`, `collectionQueries.js`, `adminQueries.js`) with parameterized queries and `withTransaction()` atomic blocks instead of introducing a heavy ORM layer.

---

## Level 2 Schema (`../Menged/database/schema.sql` & `migrate_from_level1.sql`)

1. **`users`**: `id`, `name`, `email` (`UNIQUE`), `password_hash`, `role` (`student`, `opportunity_provider`, `admin`), `organization_name`, `is_active`, `created_at`, `updated_at`.
2. **`user_profiles`**: 1-to-1 with `users` (`ON DELETE CASCADE`), includes `education_level`, `university`, `academic_field`, `graduation_year`, `skills TEXT[]`, `interests TEXT[]`, `career_interests TEXT[]`, `preferred_location`, `bio`, `cv_url`, `portfolio_url`.
3. **`categories`**: 9 standardized categories (`Internships`, `Scholarships`, `Remote jobs`, `Training programs`, `Fellowships`, `Competitions & Hackathons`, `Conferences & Events`, `Volunteering`, `Graduate Programs`).
4. **`opportunities`**: Preserves all Level 1 columns and extends with `category_id` FK, `organization_logo`, `education_requirements`, `required_skills TEXT[]`, `work_arrangement`, `application_instructions`, `source_url`, `is_featured`, `publication_status`, `source_type`, `created_by`.
5. **`opportunity_submissions`**: Separate moderation table (`Pending`, `Approved`, `Rejected`) with `published_opportunity_id` FK linking approved submissions to `opportunities` without duplicates.
6. **`saved_opportunities`**: User bookmarks with `UNIQUE (user_id, opportunity_id)` and `folder_tag`.
7. **`applications`**: 8-stage tracker (`Interested`, `Preparing`, `Applied`, `Assessment`, `Interview`, `Accepted`, `Rejected`, `Withdrawn`) with `UNIQUE (user_id, opportunity_id)`.
8. **`application_status_history`**: Timestamped status transitions powering time-perspective user analytics.
9. **`opportunity_requests`**: Missing opportunity requests from users (`Open`, `In Review`, `Fulfilled`, `Closed`).
10. **`collection_sources`**: Automated RSS/JSON feed configurations with `auto_publish` trust tiers and sync tracking.

## Indexing Highlights

- `UNIQUE` index on `users(email)` and partial `UNIQUE` indexes on automated `source_url` fields.
- `GIN` indexes on `user_profiles(skills)`, `user_profiles(interests)`, and `opportunities(required_skills)`.
- B-Tree indexes on foreign keys, `opportunities(deadline)`, `opportunities(publication_status)`, `opportunity_submissions(status)`, and `application_status_history(changed_at DESC)`.
