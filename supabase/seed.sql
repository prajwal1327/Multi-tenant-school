-- ============================================================
-- SchoolOS: Seed Data
-- Creates two demo schools to prove multi-tenant isolation
-- Uses fictional names only
-- ============================================================

-- ============================================================
-- DEMO SCHOOL A: Sunrise Valley Academy
-- ============================================================
INSERT INTO schools (id, name, code, slug, address, city, state, country, postal_code, phone, email, website, principal_name, established_year, board, school_type, status, settings)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Sunrise Valley Academy',
  'SVA001',
  'sunrise-valley-academy',
  '42, Sunrise Road, Jubilee Hills',
  'Hyderabad',
  'Telangana',
  'India',
  '500033',
  '+91-9876543210',
  'admin@sunrise-valley.edu.in',
  'https://sunrise-valley.edu.in',
  'Dr. Avinash Kumar',
  1998,
  'CBSE',
  'PRIVATE',
  'ACTIVE',
  '{"primaryColor": "#2563EB", "secondaryColor": "#0EA5E9", "tagline": "Illuminating Futures, One Student at a Time"}'
) ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- DEMO SCHOOL B: Greenwood International School
-- ============================================================
INSERT INTO schools (id, name, code, slug, address, city, state, country, postal_code, phone, email, website, principal_name, established_year, board, school_type, status, settings)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  'Greenwood International School',
  'GIS001',
  'greenwood-international',
  '15, Greenwood Avenue, Koramangala',
  'Bengaluru',
  'Karnataka',
  'India',
  '560034',
  '+91-9876543220',
  'admin@greenwood-intl.edu.in',
  'https://greenwood-intl.edu.in',
  'Mrs. Priya Sharma',
  2005,
  'ICSE',
  'INTERNATIONAL',
  'ACTIVE',
  '{"primaryColor": "#16A34A", "secondaryColor": "#65A30D", "tagline": "Growing Minds, Global Citizens"}'
) ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- ACADEMIC YEARS
-- ============================================================
INSERT INTO academic_years (id, school_id, name, start_date, end_date, is_current, status)
VALUES
  ('aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '2026-27', '2026-04-01', '2027-03-31', TRUE, 'ACTIVE'),
  ('aaaaaaaa-1111-1111-1111-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', '2025-26', '2025-04-01', '2026-03-31', FALSE, 'CLOSED'),
  ('bbbbbbbb-2222-2222-2222-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', '2026-27', '2026-04-01', '2027-03-31', TRUE, 'ACTIVE')
ON CONFLICT DO NOTHING;

-- ============================================================
-- CLASSES: School A
-- ============================================================
INSERT INTO classes (id, school_id, academic_year_id, name, display_order)
VALUES
  ('c1000001-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Nursery', 1),
  ('c1000002-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'LKG', 2),
  ('c1000003-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'UKG', 3),
  ('c1000004-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 1', 4),
  ('c1000005-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 2', 5),
  ('c1000006-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 3', 6),
  ('c1000007-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 4', 7),
  ('c1000008-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 5', 8),
  ('c1000009-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 6', 9),
  ('c1000010-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 7', 10),
  ('c1000011-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 8', 11),
  ('c1000012-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 9', 12),
  ('c1000013-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa', 'Grade 10', 13)
ON CONFLICT DO NOTHING;

-- ============================================================
-- SECTIONS: School A (A and B for each class)
-- ============================================================
INSERT INTO sections (id, school_id, class_id, name, capacity)
VALUES
  ('s1000001-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000004-1111-1111-1111-111111111111', 'A', 40),
  ('s1000002-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000004-1111-1111-1111-111111111111', 'B', 40),
  ('s1000003-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000005-1111-1111-1111-111111111111', 'A', 42),
  ('s1000004-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000005-1111-1111-1111-111111111111', 'B', 42),
  ('s1000005-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000006-1111-1111-1111-111111111111', 'A', 40),
  ('s1000006-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000006-1111-1111-1111-111111111111', 'B', 40),
  ('s1000007-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000007-1111-1111-1111-111111111111', 'A', 38),
  ('s1000008-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000007-1111-1111-1111-111111111111', 'B', 38),
  ('s1000009-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000008-1111-1111-1111-111111111111', 'A', 40),
  ('s1000010-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000008-1111-1111-1111-111111111111', 'B', 40),
  ('s1000011-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000009-1111-1111-1111-111111111111', 'A', 38),
  ('s1000012-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000009-1111-1111-1111-111111111111', 'B', 38),
  ('s1000013-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000010-1111-1111-1111-111111111111', 'A', 40),
  ('s1000014-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000010-1111-1111-1111-111111111111', 'B', 40),
  ('s1000015-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000011-1111-1111-1111-111111111111', 'A', 38),
  ('s1000016-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000011-1111-1111-1111-111111111111', 'B', 38),
  ('s1000017-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000012-1111-1111-1111-111111111111', 'A', 36),
  ('s1000018-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000012-1111-1111-1111-111111111111', 'B', 36),
  ('s1000019-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000013-1111-1111-1111-111111111111', 'A', 35),
  ('s1000020-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'c1000013-1111-1111-1111-111111111111', 'B', 35)
ON CONFLICT DO NOTHING;

-- ============================================================
-- SUBJECTS: School A
-- ============================================================
INSERT INTO subjects (id, school_id, name, code, subject_type)
VALUES
  ('sub00001-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Mathematics', 'MATH', 'CORE'),
  ('sub00002-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Science', 'SCI', 'CORE'),
  ('sub00003-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'English', 'ENG', 'LANGUAGE'),
  ('sub00004-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Hindi', 'HIN', 'LANGUAGE'),
  ('sub00005-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Social Studies', 'SST', 'CORE'),
  ('sub00006-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Computer Science', 'CS', 'CORE'),
  ('sub00007-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Physical Education', 'PE', 'CO_CURRICULAR'),
  ('sub00008-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Art & Craft', 'ART', 'ACTIVITY')
ON CONFLICT DO NOTHING;

-- ============================================================
-- CLASSES: School B
-- ============================================================
INSERT INTO classes (id, school_id, academic_year_id, name, display_order)
VALUES
  ('c2000001-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-2222-2222-2222-aaaaaaaaaaaa', 'Grade 1', 1),
  ('c2000002-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-2222-2222-2222-aaaaaaaaaaaa', 'Grade 2', 2),
  ('c2000003-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-2222-2222-2222-aaaaaaaaaaaa', 'Grade 3', 3),
  ('c2000004-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-2222-2222-2222-aaaaaaaaaaaa', 'Grade 4', 4),
  ('c2000005-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-2222-2222-2222-aaaaaaaaaaaa', 'Grade 5', 5)
ON CONFLICT DO NOTHING;

-- Sections: School B
INSERT INTO sections (id, school_id, class_id, name, capacity)
VALUES
  ('s2000001-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'c2000001-2222-2222-2222-222222222222', 'A', 35),
  ('s2000002-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'c2000002-2222-2222-2222-222222222222', 'A', 35),
  ('s2000003-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'c2000003-2222-2222-2222-222222222222', 'A', 35)
ON CONFLICT DO NOTHING;

-- ============================================================
-- DEMO ANNOUNCEMENTS: School A
-- ============================================================
INSERT INTO announcements (school_id, title, content, audience, published, publish_date)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Welcome to the New Academic Year 2026-27!', 'Dear students, parents, and staff — we warmly welcome everyone to the new academic year 2026-27. Classes begin on April 5, 2026. Wishing all students an excellent year ahead!', 'ALL', TRUE, NOW()),
  ('11111111-1111-1111-1111-111111111111', 'Annual Sports Day – April 15, 2026', 'Our Annual Sports Day will be held on April 15, 2026 at the school grounds. All students are encouraged to participate. More details to follow.', 'ALL', TRUE, NOW()),
  ('11111111-1111-1111-1111-111111111111', 'Staff Meeting – April 10, 2026', 'A mandatory staff meeting is scheduled for April 10, 2026 at 4:00 PM in the conference room. All teaching and non-teaching staff must attend.', 'TEACHERS', TRUE, NOW()),
  ('11111111-1111-1111-1111-111111111111', 'Fee Payment Reminder', 'This is a reminder that the first-quarter fee payment is due by April 30, 2026. Please clear dues to avoid late charges.', 'PARENTS', TRUE, NOW())
ON CONFLICT DO NOTHING;

-- ============================================================
-- INVENTORY CATEGORIES: School A
-- ============================================================
INSERT INTO inventory_categories (school_id, name, description)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Stationery', 'Pens, pencils, notebooks, and other writing supplies'),
  ('11111111-1111-1111-1111-111111111111', 'Sports Equipment', 'Balls, bats, nets, and other sports gear'),
  ('11111111-1111-1111-1111-111111111111', 'IT Equipment', 'Computers, projectors, and accessories'),
  ('11111111-1111-1111-1111-111111111111', 'Laboratory', 'Lab chemicals, glassware, and equipment'),
  ('11111111-1111-1111-1111-111111111111', 'Furniture', 'Desks, chairs, and other furniture'),
  ('11111111-1111-1111-1111-111111111111', 'Books', 'Textbooks and reference materials')
ON CONFLICT DO NOTHING;

-- NOTE:
-- Super admin, school admin, teacher, student, and parent accounts
-- must be created through Supabase Auth (not SQL inserts)
-- Use the /super-admin onboarding wizard or the Edge Function
-- to create these accounts securely.
--
-- Demo credentials are documented in README.md
-- after running the onboarding script.
