const db = require('../config/db');

/**
 * Finds a user by email or username (includes password_hash for login verification).
 */
const findUserByIdentifier = async (identifier) => {
  const clean = String(identifier || '').trim();
  const result = await db.query(
    `SELECT u.id, u.name, u.username, u.email, u.password_hash, u.role, u.organization_name, u.is_active, u.status_reason, u.created_at,
            COALESCE(p.avatar_style, 'female') AS avatar_style
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE LOWER(u.email) = LOWER($1) OR LOWER(u.username) = LOWER($1);`,
    [clean]
  );
  return result.rows[0] || null;
};

const findUserByEmail = async (email) => {
  const result = await db.query(
    `SELECT u.id, u.name, u.username, u.email, u.password_hash, u.role, u.organization_name, u.is_active, u.status_reason, u.created_at,
            COALESCE(p.avatar_style, 'female') AS avatar_style
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE LOWER(u.email) = LOWER($1);`,
    [String(email || '').trim()]
  );
  return result.rows[0] || null;
};

const findUserByUsername = async (username) => {
  const result = await db.query(
    `SELECT id, username FROM users WHERE LOWER(username) = LOWER($1);`,
    [String(username || '').trim()]
  );
  return result.rows[0] || null;
};

/**
 * Finds a public user object by ID (never returns password_hash).
 */
const findUserById = async (id) => {
  const result = await db.query(
    `SELECT id, name, username, email, role, organization_name, is_active, created_at, updated_at
     FROM users
     WHERE id = $1;`,
    [id]
  );
  return result.rows[0] || null;
};

/**
 * Creates a user AND an empty 1-to-1 user_profiles row atomically.
 */
const createUserWithProfile = async ({
  name,
  username = null,
  email,
  passwordHash,
  role = 'student',
  organizationName = null,
  avatarStyle = 'female',
}) => {
  const cleanAvatar = avatarStyle === 'male' ? 'male' : 'female';
  const cleanEmail = email.trim().toLowerCase();
  const baseUsername = (username || cleanEmail.split('@')[0])
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');

  return db.withTransaction(async (client) => {
    let finalUsername = baseUsername || `user_${Date.now()}`;
    const existingU = await client.query(`SELECT 1 FROM users WHERE LOWER(username) = LOWER($1);`, [finalUsername]);
    if (existingU.rows.length > 0) {
      finalUsername = `${finalUsername}_${Math.floor(100 + Math.random() * 900)}`;
    }

    const userRes = await client.query(
      `INSERT INTO users (name, username, email, password_hash, role, organization_name)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, username, email, role, organization_name, is_active, created_at, updated_at;`,
      [name.trim(), finalUsername, cleanEmail, passwordHash, role, organizationName ? organizationName.trim() : null]
    );
    const user = userRes.rows[0];

    await client.query(
      `INSERT INTO user_profiles (user_id, avatar_style) VALUES ($1, $2);`,
      [user.id, cleanAvatar]
    );

    user.avatar_style = cleanAvatar;
    return user;
  });
};

/**
 * Computes profile completion percentage (0-100) from key profile fields.
 */
const computeProfileCompletion = (profile) => {
  if (!profile) return 0;
  const checks = [
    Boolean(profile.education_level),
    Boolean(profile.university),
    Boolean(profile.academic_field),
    Boolean(profile.graduation_year),
    Array.isArray(profile.skills) && profile.skills.length > 0,
    Array.isArray(profile.interests) && profile.interests.length > 0,
    Array.isArray(profile.career_interests) && profile.career_interests.length > 0,
    Boolean(profile.preferred_location),
    Boolean(profile.bio),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

/**
 * Retrieves combined user + profile details with profile completion score.
 */
const getUserProfileByUserId = async (userId) => {
  const result = await db.query(
    `SELECT
       u.id AS user_id,
       u.name,
       u.email,
       u.role,
       u.organization_name,
       u.created_at AS member_since,
       p.id AS profile_id,
       p.education_level,
       p.university,
       p.academic_field,
       p.graduation_year,
       p.skills,
       p.interests,
       p.career_interests,
       p.preferred_location,
       p.bio,
       p.cv_url,
       p.portfolio_url,
       COALESCE(p.avatar_style, 'female') AS avatar_style,
       p.updated_at AS profile_updated_at
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id = $1;`,
    [userId]
  );

  if (result.rows.length === 0) return null;
  const row = result.rows[0];
  row.profile_completion = computeProfileCompletion(row);
  return row;
};

/**
 * Updates basic user info and upserts user_profiles in a transaction.
 */
const updateUserProfile = async (userId, payload) => {
  await db.withTransaction(async (client) => {
    if (payload.name !== undefined || payload.organization_name !== undefined) {
      await client.query(
        `UPDATE users
         SET
           name = COALESCE($1, name),
           organization_name = CASE WHEN $2::BOOLEAN THEN $3 ELSE organization_name END,
           updated_at = NOW()
         WHERE id = $4;`,
        [
          payload.name !== undefined ? payload.name.trim() : null,
          payload.organization_name !== undefined,
          payload.organization_name ? payload.organization_name.trim() : null,
          userId,
        ]
      );
    }

    await client.query(
      `INSERT INTO user_profiles (
         user_id, education_level, university, academic_field, graduation_year,
         skills, interests, career_interests, preferred_location, bio, cv_url, portfolio_url, avatar_style, updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, COALESCE($13, 'female'), NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         education_level    = COALESCE(EXCLUDED.education_level, user_profiles.education_level),
         university         = COALESCE(EXCLUDED.university, user_profiles.university),
         academic_field     = COALESCE(EXCLUDED.academic_field, user_profiles.academic_field),
         graduation_year    = COALESCE(EXCLUDED.graduation_year, user_profiles.graduation_year),
         skills             = COALESCE(EXCLUDED.skills, user_profiles.skills),
         interests          = COALESCE(EXCLUDED.interests, user_profiles.interests),
         career_interests   = COALESCE(EXCLUDED.career_interests, user_profiles.career_interests),
         preferred_location = COALESCE(EXCLUDED.preferred_location, user_profiles.preferred_location),
         bio                = COALESCE(EXCLUDED.bio, user_profiles.bio),
         cv_url             = COALESCE(EXCLUDED.cv_url, user_profiles.cv_url),
         portfolio_url      = COALESCE(EXCLUDED.portfolio_url, user_profiles.portfolio_url),
         avatar_style       = COALESCE($13, user_profiles.avatar_style),
         updated_at         = NOW();`,
      [
        userId,
        payload.education_level ?? null,
        payload.university ?? null,
        payload.academic_field ?? null,
        payload.graduation_year ?? null,
        payload.skills ?? null,
        payload.interests ?? null,
        payload.career_interests ?? null,
        payload.preferred_location ?? null,
        payload.bio ?? null,
        payload.cv_url ?? null,
        payload.portfolio_url ?? null,
        payload.avatar_style ?? null,
      ]
    );
  });

  return getUserProfileByUserId(userId);
};

const findUserWithPasswordById = async (id) => {
  const result = await db.query(
    `SELECT id, name, username, email, password_hash, role, is_active FROM users WHERE id = $1;`,
    [id]
  );
  return result.rows[0] || null;
};

const updateAccountBasic = async (id, { name, username }) => {
  const result = await db.query(
    `UPDATE users
     SET
       name = COALESCE($1, name),
       username = COALESCE($2, username),
       updated_at = NOW()
     WHERE id = $3
     RETURNING id, name, username, email, role, organization_name, is_active, created_at, updated_at;`,
    [name ? name.trim() : null, username ? username.trim().toLowerCase() : null, id]
  );
  return result.rows[0] || null;
};

const updateUserPassword = async (id, passwordHash) => {
  await db.query(
    `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2;`,
    [passwordHash, id]
  );
};

module.exports = {
  findUserByIdentifier,
  findUserByEmail,
  findUserByUsername,
  findUserById,
  findUserWithPasswordById,
  updateAccountBasic,
  updateUserPassword,
  createUserWithProfile,
  computeProfileCompletion,
  getUserProfileByUserId,
  updateUserProfile,
};
