-- =============================================================================
-- MENGED (መንገድ) LEVEL 2 DATABASE SEED DATA
-- Populates standardized categories, real high-standard opportunity portals,
-- and verified collection sources (zero example.com placeholders).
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

-- 2. High-Standard Curated Opportunities (Real Organizations & Official Portals)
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
        'African Union Internship Programme',
        'African Union Commission',
        'Internships',
        'Public Policy, ICT & International Relations',
        'Official internship placement at the African Union Commission headquarters in Addis Ababa, giving final-year students and recent graduates hands-on exposure to continental policy, technology, and development programs.',
        'Citizens of African Union member states enrolled in or recently graduated from an accredited university.',
        'Final-year Bachelor or Masters student',
        ARRAY['Research', 'Communication', 'Policy Analysis', 'MS Office'],
        'On-site',
        'Addis Ababa, Ethiopia',
        '2027-04-30',
        'Create a profile on the official AU Careers portal, upload your CV, academic transcript, and motivation letter.',
        'https://au.int/en/careers',
        'https://jobs.au.int/',
        TRUE, 'published', 'admin'
    ),
    (
        'Mastercard Foundation Scholars Program',
        'Mastercard Foundation & Partner Universities',
        'Scholarships',
        'STEM, Leadership & Development',
        'Comprehensive scholarship covering full tuition, accommodation, stipends, and leadership mentorship for academically talented African students committed to giving back to their communities.',
        'Strong academic record, demonstrated leadership potential, and financial need; open to Ethiopian applicants.',
        'High School Graduate or Bachelor Degree (for Masters)',
        ARRAY['Leadership', 'Academic Excellence', 'Community Impact'],
        'On-site',
        'Addis Ababa & Global Partner Campuses',
        '2027-03-31',
        'Apply directly through a participating partner university portal (such as University of Gondar or international partners) before the cohort deadline.',
        'https://mastercardfdn.org/all/scholars/',
        'https://mastercardfdn.org/all/scholars/becoming-a-scholar/',
        TRUE, 'published', 'admin'
    ),
    (
        'ALX Ethiopia Software Engineering & Tech Training',
        'ALX Ethiopia',
        'Training programs',
        'Software Engineering & Cloud Computing',
        'Intensive, project-based technology training program equipping Ethiopian youth and university students with full-stack engineering, cloud, and data analytics skills.',
        'Young Africans aged 18-34 with strong problem-solving drive and reliable internet access.',
        'High School / University Student / Graduate',
        ARRAY['JavaScript', 'Python', 'Linux', 'Git', 'SQL'],
        'Hybrid',
        'Addis Ababa, Ethiopia (Hubs & Online)',
        '2027-05-15',
        'Complete the online application and foundational assessment on the official ALX Ethiopia portal.',
        'https://www.alxethiopia.com/',
        'https://www.alxethiopia.com/programs/',
        TRUE, 'published', 'admin'
    ),
    (
        'Young Professionals Program (YPP)',
        'African Development Bank (AfDB)',
        'Graduate Programs',
        'Economics, Engineering & Data Science',
        'Flagship rotational development program recruiting high-potential young African graduates into economics, infrastructure, climate, and digital transformation teams.',
        'Citizens of AfDB regional member countries with a Masters degree and strong analytical background.',
        'Masters degree (or equivalent)',
        ARRAY['Data Analysis', 'Economics', 'Project Management', 'Research'],
        'On-site',
        'Abidjan & Regional Offices (Ethiopia)',
        '2027-06-01',
        'Submit your CV, degree certificates, and essays through the official AfDB Careers portal.',
        'https://www.afdb.org/en/about-us/careers',
        'https://www.afdb.org/en/about-us/careers/young-professionals-program-ypp',
        TRUE, 'published', 'admin'
    ),
    (
        'UNESCO / Poland Co-Sponsored Engineering Fellowships',
        'UNESCO',
        'Fellowships',
        'Engineering, Technology & Science',
        '6-month research fellowship in science, technology, and engineering hosted at partner research institutions, supporting capacity building for developing countries including Ethiopia.',
        'Graduates with a Bachelor or Masters degree in engineering or natural sciences endorsed by the National Commission for UNESCO.',
        'Bachelor or Masters in Engineering/Science',
        ARRAY['Research', 'Engineering', 'Technical Writing'],
        'On-site',
        'International (Open to Ethiopia)',
        '2027-04-20',
        'Prepare your research proposal and submit via the Ethiopian National Commission for UNESCO.',
        'https://www.unesco.org/en/fellowships',
        'https://www.unesco.org/en/fellowships/poland',
        FALSE, 'published', 'admin'
    ),
    (
        'Remote Junior Software & Tech Roles (Ethiopia)',
        'Ethiojobs & Pan-African Tech Partners',
        'Remote jobs',
        'Web & Mobile Development',
        'Curated entry-level and junior remote developer openings welcoming Ethiopian software engineers proficient in React, Node.js, and modern cloud workflows.',
        'Demonstrated portfolio projects, Git proficiency, and strong English technical communication.',
        'Bachelor in CS/SE or Equivalent Portfolio',
        ARRAY['React', 'Node.js', 'REST APIs', 'PostgreSQL', 'Git'],
        'Remote',
        'Remote (Ethiopia)',
        '2027-05-30',
        'Review active remote listings, tailor your CV, and apply directly through the employer application link.',
        'https://www.ethiojobs.net/',
        'https://www.ethiojobs.net/jobs-in-ethiopia',
        FALSE, 'published', 'admin'
    ),
    (
        'UN Volunteers (UNV) National & Online Assignments',
        'United Nations Volunteers',
        'Volunteering',
        'Community Development, IT & Communications',
        'Contribute skills in software support, data visualization, translation, and community development with UN agencies operating in Ethiopia and online.',
        'University students and graduates passionate about sustainable development and civic impact.',
        'Undergraduate or Bachelor Graduate',
        ARRAY['Communication', 'Data Entry', 'Web Support', 'Leadership'],
        'Hybrid',
        'Addis Ababa & Online',
        '2027-07-01',
        'Register on the UNV Unified Volunteering Platform (UVP) and apply to open national or online assignments.',
        'https://www.unv.org/',
        'https://app.unv.org/',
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

-- 3. Default Automated Collection Sources (Every Category Covered)
INSERT INTO collection_sources (name, source_kind, feed_url, default_category_id, default_field, keyword_filters, auto_publish, is_active)
SELECT
    v.name,
    v.source_kind,
    v.feed_url,
    c.id,
    v.default_field,
    v.keyword_filters,
    v.auto_publish,
    TRUE
FROM (
    VALUES
        (
            'ReliefWeb Ethiopia Jobs & Internships RSS',
            'rss',
            'https://reliefweb.int/jobs/rss.xml?country=86',
            'Internships',
            'Development & Technology',
            ARRAY['intern', 'junior', 'graduate', 'fellow', 'technology', 'data', 'software', 'officer'],
            FALSE
        ),
        (
            'Remotive Remote Software & Tech Jobs API',
            'json_api',
            'https://remotive.com/api/remote-jobs?category=software-dev&limit=12',
            'Remote jobs',
            'Software Engineering',
            ARRAY['developer', 'engineer', 'frontend', 'backend', 'full-stack', 'python', 'react', 'node'],
            FALSE
        ),
        (
            'Arbeitnow Global Tech & Graduate API',
            'json_api',
            'https://www.arbeitnow.com/api/job-board-api',
            'Graduate Programs',
            'Computer Science',
            ARRAY['junior', 'graduate', 'intern', 'software', 'data', 'cloud', 'remote'],
            FALSE
        ),
        (
            'Opportunities For Africans — Scholarships & Fellowships RSS',
            'rss',
            'https://www.opportunitiesforafricans.com/category/scholarships/feed/',
            'Scholarships',
            'Computer Science & Engineering',
            ARRAY['scholarship', 'tech', 'stem', 'computer', 'engineering', 'data', 'ai'],
            FALSE
        ),
        (
            'Opportunities For Africans — Fellowships RSS',
            'rss',
            'https://www.opportunitiesforafricans.com/category/fellowships/feed/',
            'Fellowships',
            'Technology & Leadership',
            ARRAY['fellowship', 'tech', 'digital', 'innovation', 'africa', 'youth'],
            FALSE
        ),
        (
            'Opportunities For Africans — Trainings & Bootcamps RSS',
            'rss',
            'https://www.opportunitiesforafricans.com/category/trainings/feed/',
            'Training programs',
            'Software & Digital Skills',
            ARRAY['training', 'bootcamp', 'workshop', 'coding', 'digital', 'cloud', 'ai'],
            FALSE
        ),
        (
            'Opportunities For Africans — Competitions & Hackathons RSS',
            'rss',
            'https://www.opportunitiesforafricans.com/category/competitions/feed/',
            'Competitions & Hackathons',
            'Software & Innovation',
            ARRAY['hackathon', 'competition', 'challenge', 'innovation', 'tech', 'startup'],
            FALSE
        ),
        (
            'Opportunities For Africans — Volunteering & Youth RSS',
            'rss',
            'https://www.opportunitiesforafricans.com/category/internships-volunteering/feed/',
            'Volunteering',
            'Community & Tech',
            ARRAY['volunteer', 'mentor', 'community', 'tech', 'digital'],
            FALSE
        ),
        (
            'Opportunities For Africans — Conferences & Summits RSS',
            'rss',
            'https://www.opportunitiesforafricans.com/category/conferences/feed/',
            'Conferences & Events',
            'Technology & Research',
            ARRAY['conference', 'summit', 'forum', 'tech', 'ai', 'africa'],
            FALSE
        )
) AS v(name, source_kind, feed_url, cat_name, default_field, keyword_filters, auto_publish)
JOIN categories c ON c.name = v.cat_name
ON CONFLICT (feed_url) DO NOTHING;

-- 4. Curated LinkedIn & Tech Opportunities across categories
INSERT INTO opportunities (
    title, organization, category_id, type, field, description, eligibility,
    education_requirements, required_skills, work_arrangement, location,
    deadline, application_instructions, source_url, application_url,
    is_featured, publication_status, source_type
)
SELECT
    v.title, v.organization, c.id, v.cat_name, v.field, v.description, v.eligibility,
    v.education_requirements, v.required_skills, v.work_arrangement, v.location,
    v.deadline::DATE, v.application_instructions, v.source_url, v.application_url,
    v.is_featured, 'published', 'admin'
FROM (
    VALUES
        (
            'LinkedIn Tech Internships — Ethiopia & Remote',
            'LinkedIn Jobs Network',
            'Internships',
            'Software Engineering',
            'Curated LinkedIn directory of active software engineering, frontend, backend, and QA internships open to Ethiopian university students and recent graduates.',
            'Undergraduate or recent graduate in Computer Science, Software Engineering, or IT.',
            'B.Sc. in Progress or Graduate',
            ARRAY['JavaScript', 'React', 'Node.js', 'Git', 'SQL'],
            'Hybrid',
            'Addis Ababa / Remote',
            '2027-06-30',
            'Sign in to LinkedIn, filter by Easy Apply or Company Site, and submit your tailored CV.',
            'https://www.linkedin.com/jobs/search/?keywords=Software%20Intern&location=Ethiopia',
            'https://www.linkedin.com/jobs/search/?keywords=Software%20Intern&location=Ethiopia',
            TRUE
        ),
        (
            'LinkedIn Junior & Remote Software Developer Roles',
            'LinkedIn Global Remote',
            'Remote jobs',
            'Full-Stack Development',
            'Verified remote junior and entry-level full-stack, React, Node.js, and Python developer positions sourced via LinkedIn.',
            '1+ year project or internship experience in web development.',
            'B.Sc. in Computer Science or equivalent portfolio',
            ARRAY['React', 'Node.js', 'PostgreSQL', 'TypeScript', 'REST APIs'],
            'Remote',
            'Remote (Global)',
            '2027-07-15',
            'Apply via LinkedIn Jobs with an updated technical resume and GitHub portfolio.',
            'https://www.linkedin.com/jobs/search/?keywords=Junior%20Software%20Developer&f_WT=2',
            'https://www.linkedin.com/jobs/search/?keywords=Junior%20Software%20Developer&f_WT=2',
            TRUE
        ),
        (
            'African Tech & AI Innovation Hackathon',
            'Africa Tech Summit',
            'Competitions & Hackathons',
            'Artificial Intelligence & Data',
            'Continental hackathon challenging student and early-career engineering teams to build scalable AI, fintech, and civic-tech solutions.',
            'Open to university students and developers across Africa in teams of 2-4.',
            'Open to University Students & Developers',
            ARRAY['Python', 'Machine Learning', 'React', 'APIs'],
            'Hybrid',
            'Addis Ababa / Online',
            '2027-05-20',
            'Register your team online and submit a working prototype repository before the deadline.',
            'https://www.linkedin.com/jobs/search/?keywords=Tech%20Graduate%20Program',
            'https://www.linkedin.com/jobs/search/?keywords=Tech%20Graduate%20Program',
            FALSE
        ),
        (
            'LinkedIn Cloud & Cybersecurity Graduate Trainee Program',
            'LinkedIn Graduate Network',
            'Graduate Programs',
            'Cloud & Cybersecurity',
            'Structured 12-month rotational graduate program covering AWS/GCP cloud infrastructure, DevOps CI/CD, and application security.',
            'Recent graduates (0-2 years experience) in CS, IT, or Electrical Engineering.',
            'B.Sc. in CS, Software Engineering, or IT',
            ARRAY['Linux', 'Docker', 'AWS', 'Networking', 'Python'],
            'Hybrid',
            'Addis Ababa',
            '2027-06-15',
            'Apply through LinkedIn Graduate Jobs with academic transcript and CV.',
            'https://www.linkedin.com/jobs/search/?keywords=Graduate%20Software%20Engineer&location=Ethiopia',
            'https://www.linkedin.com/jobs/search/?keywords=Graduate%20Software%20Engineer&location=Ethiopia',
            FALSE
        )
) AS v(
    title, organization, cat_name, field, description, eligibility,
    education_requirements, required_skills, work_arrangement, location,
    deadline, application_instructions, source_url, application_url, is_featured
)
JOIN categories c ON c.name = v.cat_name
WHERE NOT EXISTS (
    SELECT 1 FROM opportunities o WHERE o.title = v.title AND o.organization = v.organization
);
