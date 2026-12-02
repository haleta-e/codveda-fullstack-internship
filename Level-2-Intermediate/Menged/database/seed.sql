-- =============================================================================
-- MENGED (መንገድ) LEVEL 2 DATABASE SEED DATA
-- Populates standardized categories, sample opportunities, and sample sources.
-- Demo user accounts (with bcrypt password hashes) are seeded via:
--   npm run seed (in backend/)
-- =============================================================================

-- 1. Categories (9 standardized Menged categories)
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

-- 2. Demonstration Opportunities (preserving Level 1 + extending Level 2 fields)
INSERT INTO opportunities (
    title, organization, category_id, type, field, description, eligibility,
    education_requirements, required_skills, work_arrangement, location,
    deadline, application_instructions, source_url, application_url,
    is_featured, publication_status, source_type
)
SELECT
    v.title, v.organization, c.id, c.name, v.field, v.description, v.eligibility,
    v.education_requirements, v.required_skills, v.work_arrangement, v.location,
    v.deadline::DATE, v.application_instructions, v.source_url, v.application_url,
    v.is_featured, v.publication_status, v.source_type
FROM (VALUES
    (
        'Junior Software Engineering Internship',
        'TechEthio Innovations',
        'Internships',
        'Software Engineering',
        '3-month hands-on backend and React engineering internship for Ethiopian university students. Build production REST APIs with Node.js and PostgreSQL.',
        'Undergraduate students in Computer Science, Software Engineering, or related technical disciplines.',
        '3rd or 4th year Bachelor student',
        ARRAY['JavaScript', 'React', 'Node.js', 'SQL'],
        'Hybrid',
        'Addis Ababa, Ethiopia',
        '2027-03-30',
        'Submit your CV, GitHub profile, and a short statement of interest via the official portal.',
        'https://example.com/techethio/careers',
        'https://example.com/techethio/apply-intern',
        TRUE, 'published', 'admin'
    ),
    (
        'Graduate STEM Excellence Scholarship',
        'Ethiopian Education Support Initiative',
        'Scholarships',
        'Computer Science & AI',
        'Full tuition and research stipend for high-achieving Ethiopian graduates pursuing MSc or PhD studies in STEM and AI.',
        'Ethiopian citizens who graduated within the past 2 years with a minimum GPA of 3.5.',
        'Bachelor degree (GPA >= 3.5)',
        ARRAY['Research', 'Python', 'Data Science'],
        'On-site',
        'Addis Ababa & Partner Universities',
        '2027-04-15',
        'Upload official transcripts, two academic recommendation letters, and a research proposal.',
        'https://example.com/eesi/scholarships',
        'https://example.com/eesi/apply',
        TRUE, 'published', 'admin'
    ),
    (
        'Junior Frontend Developer (Remote)',
        'Global Pan-African Tech Labs',
        'Remote jobs',
        'Web Development',
        'Junior remote developer role focused on accessible React interfaces, state management, and REST API integration.',
        'Open to recent graduates and final-year students residing in Ethiopia with strong JavaScript fundamentals.',
        'Bachelor degree or equivalent portfolio',
        ARRAY['React', 'HTML5', 'CSS3', 'JavaScript', 'Git'],
        'Remote',
        'Remote (Ethiopia)',
        '2027-02-20',
        'Complete the online application form and include links to 2 live React projects.',
        'https://example.com/panafricantech/jobs',
        'https://example.com/panafricantech/apply-fe',
        TRUE, 'published', 'admin'
    ),
    (
        'Cloud Computing & DevOps Training Bootcamp',
        'Horn of Africa Tech Academy',
        'Training programs',
        'Cloud Computing',
        'Intensive 8-week cohort covering Linux, Docker, PostgreSQL administration, CI/CD pipelines, and cloud deployments.',
        'Final-year students and recent graduates with foundational programming knowledge.',
        'Undergraduate / Recent Graduate',
        ARRAY['Linux', 'Docker', 'PostgreSQL', 'Networking'],
        'Hybrid',
        'Hawassa, Ethiopia',
        '2027-05-01',
        'Register online and complete the 30-minute foundational diagnostic quiz.',
        'https://example.com/hata/bootcamp',
        'https://example.com/hata/register',
        FALSE, 'published', 'admin'
    ),
    (
        'African Tech Leadership & AI Fellowship',
        'Future African Innovators Network',
        'Fellowships',
        'Artificial Intelligence & Leadership',
        '6-month fellowship offering mentorship, seed micro-grants, and leadership training for emerging Ethiopian technologists.',
        'Graduates and early-career builders developing technology solutions for local impact.',
        'Bachelor degree or 1+ year experience',
        ARRAY['Leadership', 'AI/ML', 'Product Design'],
        'Hybrid',
        'Addis Ababa, Ethiopia',
        '2027-06-10',
        'Submit a 500-word impact pitch and updated CV.',
        'https://example.com/fain/fellowship',
        'https://example.com/fain/apply',
        FALSE, 'published', 'admin'
    ),
    (
        'EthioHack National Innovation Challenge',
        'Addis Innovation Hub',
        'Competitions & Hackathons',
        'Software Engineering',
        '48-hour national student hackathon building digital tools for agriculture, fintech, and education across Ethiopia.',
        'Teams of 2-4 university students enrolled in any Ethiopian higher education institution.',
        'Current university student',
        ARRAY['React', 'Node.js', 'UI/UX', 'Pitching'],
        'On-site',
        'Addis Ababa, Ethiopia',
        '2027-03-05',
        'Form a team and register your problem statement before the early deadline.',
        'https://example.com/ethiohack/info',
        'https://example.com/ethiohack/register',
        TRUE, 'published', 'admin'
    ),
    (
        'East Africa Graduate Trainee Program',
        'EthioTelecom & Tech Partners',
        'Graduate Programs',
        'Telecommunications & Software',
        '12-month rotational graduate program across network engineering, cloud infrastructure, and enterprise software.',
        '2025/2026 engineering and computer science graduates with strong analytical skills.',
        'Bachelor in Engineering or CS',
        ARRAY['Networking', 'Python', 'SQL', 'Problem Solving'],
        'On-site',
        'Addis Ababa, Ethiopia',
        '2026-10-15',
        'Closed demonstration record used to verify expired opportunity indicators.',
        'https://example.com/grad-program',
        'https://example.com/grad-program/apply',
        FALSE, 'published', 'admin'
    )
) AS v(
    title, organization, cat_name, field, description, eligibility,
    education_requirements, required_skills, work_arrangement, location,
    deadline, application_instructions, source_url, application_url,
    is_featured, publication_status, source_type
)
JOIN categories c ON c.name = v.cat_name
WHERE NOT EXISTS (
    SELECT 1 FROM opportunities o WHERE o.title = v.title AND o.organization = v.organization
);

-- 3. Default Automated Collection Sources (inactive by default until admin triggers sync)
INSERT INTO collection_sources (name, source_kind, feed_url, default_category_id, default_field, keyword_filters, auto_publish, is_active)
SELECT
    'ReliefWeb Ethiopia Jobs & Internships API',
    'json_api',
    'https://api.reliefweb.int/v1/jobs?appname=menged-edu&filter[field]=country.name&filter[value]=Ethiopia&limit=10',
    c.id,
    'Development & Technology',
    ARRAY['intern', 'junior', 'graduate', 'fellow', 'technology', 'data', 'software'],
    FALSE,
    TRUE
FROM categories c
WHERE c.name = 'Internships'
ON CONFLICT (feed_url) DO NOTHING;
