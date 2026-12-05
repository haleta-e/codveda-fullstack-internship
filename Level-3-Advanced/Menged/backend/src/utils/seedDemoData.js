require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

/**
 * Seeds demonstration user accounts (Admin, Opportunity Provider, Student),
 * student profile, saved opportunities, application status history (over multiple weeks),
 * and sample opportunity requests so every Level 2 feature and chart works immediately.
 */
const seedDemoData = async () => {
  try {
    console.log('Seeding Menged Level 2 demo users and analytics data...');
    const passwordHash = await bcrypt.hash('MengedDemo123!', 12);

    const demoUsers = [
      {
        name: 'Menged Administrator',
        email: 'admin@menged.et',
        role: 'admin',
        organization_name: 'Menged Platform',
      },
      {
        name: 'Addis Tech Partner',
        email: 'provider@menged.et',
        role: 'opportunity_provider',
        organization_name: 'TechEthio Innovations',
      },
      {
        name: 'Abebe Bikila (Student)',
        email: 'student@menged.et',
        role: 'student',
        organization_name: null,
      },
    ];

    const userIds = {};
    for (const u of demoUsers) {
      const res = await db.query(
        `INSERT INTO users (name, email, password_hash, role, organization_name)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
         RETURNING id, email;`,
        [u.name, u.email, passwordHash, u.role, u.organization_name]
      );
      userIds[u.email] = res.rows[0].id;

      await db.query(
        `INSERT INTO user_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING;`,
        [userIds[u.email]]
      );
    }

    const studentId = userIds['student@menged.et'];
    await db.query(
      `UPDATE user_profiles
       SET
         education_level = 'Undergraduate (Year 4)',
         university = 'Addis Ababa University',
         academic_field = 'Software Engineering',
         graduation_year = 2027,
         skills = ARRAY['JavaScript', 'React', 'Node.js', 'PostgreSQL', 'Python'],
         interests = ARRAY['Internships', 'Scholarships', 'Remote jobs'],
         career_interests = ARRAY['Full-Stack Development', 'Cloud Engineering'],
         preferred_location = 'Addis Ababa / Remote',
         bio = 'Final-year software engineering student passionate about building scalable web platforms.'
       WHERE user_id = $1;`,
      [studentId]
    );

    const oppsRes = await db.query(`SELECT id, title FROM opportunities ORDER BY id ASC LIMIT 6;`);
    const opps = oppsRes.rows;

    if (opps.length >= 4) {
      // Seed saved opportunities
      await db.query(
        `INSERT INTO saved_opportunities (user_id, opportunity_id, folder_tag)
         VALUES ($1, $2, 'Top Priority'), ($1, $3, 'Scholarships')
         ON CONFLICT (user_id, opportunity_id) DO NOTHING;`,
        [studentId, opps[0].id, opps[1].id]
      );

      // Seed applications across multiple outcomes & timestamps for time-perspective charts
      const sampleApps = [
        { oppId: opps[0].id, status: 'Accepted', daysAgo: 45, transitions: ['Interested', 'Preparing', 'Applied', 'Interview', 'Accepted'] },
        { oppId: opps[1].id, status: 'Interview', daysAgo: 20, transitions: ['Interested', 'Applied', 'Assessment', 'Interview'] },
        { oppId: opps[2].id, status: 'Rejected', daysAgo: 35, transitions: ['Interested', 'Applied', 'Rejected'] },
        { oppId: opps[3].id, status: 'Preparing', daysAgo: 5, transitions: ['Interested', 'Preparing'] },
      ];

      for (const item of sampleApps) {
        const appRes = await db.query(
          `INSERT INTO applications (user_id, opportunity_id, status, notes, applied_at, created_at, updated_at)
           VALUES (
             $1, $2, $3, $4,
             (CURRENT_DATE - ($5 || ' days')::INTERVAL)::DATE,
             NOW() - ($5 || ' days')::INTERVAL,
             NOW()
           )
           ON CONFLICT (user_id, opportunity_id) DO NOTHING
           RETURNING id;`,
          [studentId, item.oppId, item.status, `Demo tracking note for ${item.status}`, item.daysAgo]
        );

        if (appRes.rows.length > 0) {
          const appId = appRes.rows[0].id;
          let prev = null;
          for (let idx = 0; idx < item.transitions.length; idx += 1) {
            const st = item.transitions[idx];
            const offsetDays = Math.max(0, item.daysAgo - idx * 5);
            await db.query(
              `INSERT INTO application_status_history (application_id, previous_status, new_status, note, changed_at)
               VALUES ($1, $2, $3, $4, NOW() - ($5 || ' days')::INTERVAL);`,
              [appId, prev, st, `Moved to ${st}`, offsetDays]
            );
            prev = st;
          }
        }
      }
    }

    // Seed sample opportunity request
    const catRes = await db.query(`SELECT id, name FROM categories WHERE name = 'Internships' LIMIT 1;`);
    if (catRes.rows.length > 0) {
      await db.query(
        `INSERT INTO opportunity_requests (
           user_id, category_id, requested_type, academic_field,
           preferred_location, education_level, skills, description, status
         )
         SELECT $1, $2, $3, 'Software Engineering', 'Addis Ababa', 'Undergraduate',
                ARRAY['React', 'Node.js'], 'Looking for summer backend/full-stack internships in Ethiopia.', 'Open'
         WHERE NOT EXISTS (
           SELECT 1 FROM opportunity_requests WHERE user_id = $1 AND academic_field = 'Software Engineering'
         );`,
        [studentId, catRes.rows[0].id, catRes.rows[0].name]
      );
    }

    console.log('Demo seed complete!');
    console.log('Demo accounts (password: MengedDemo123!):');
    console.log('  Admin:    admin@menged.et');
    console.log('  Provider: provider@menged.et');
    console.log('  Student:  student@menged.et');
  } catch (err) {
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
};

seedDemoData();
