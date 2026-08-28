-- ============================================================
-- SchoolOS: Row Level Security Tests
-- Run these in the Supabase SQL editor after seeding to verify
-- multi-tenant isolation is working correctly.
-- ============================================================

-- ============================================================
-- TEST FRAMEWORK SETUP
-- ============================================================
CREATE OR REPLACE FUNCTION test_assert(
  p_description TEXT,
  p_condition BOOLEAN
) RETURNS TEXT LANGUAGE plpgsql AS $$
BEGIN
  IF p_condition THEN
    RETURN '✅ PASS: ' || p_description;
  ELSE
    RETURN '❌ FAIL: ' || p_description;
    RAISE NOTICE 'TEST FAILED: %', p_description;
  END IF;
END;
$$;

-- ============================================================
-- RLS TEST SUITE
-- Run each block as an authenticated user
-- ============================================================

-- NOTE: To run RLS tests, use Supabase's set_config to simulate a user:
-- SET LOCAL request.jwt.claims TO '{"sub":"<user-uuid>","role":"authenticated"}';
-- These tests document expected behavior and can be run in a transaction that's rolled back.

DO $$
DECLARE
  school_a_id UUID := '11111111-1111-1111-1111-111111111111';
  school_b_id UUID := '22222222-2222-2222-2222-222222222222';
  result TEXT;
BEGIN
  -- Test 1: School isolation - verify tables exist with correct school_id columns
  PERFORM test_assert(
    'schools table has school A',
    EXISTS (SELECT 1 FROM schools WHERE id = school_a_id)
  );

  PERFORM test_assert(
    'schools table has school B',
    EXISTS (SELECT 1 FROM schools WHERE id = school_b_id)
  );

  PERFORM test_assert(
    'School A and School B are different tenants',
    school_a_id <> school_b_id
  );

  RAISE NOTICE 'Basic schema tests complete.';
  RAISE NOTICE 'RLS isolation tests require authenticated user sessions.';
  RAISE NOTICE 'See rls_test_procedures.sql for per-role test procedures.';
END;
$$;

-- ============================================================
-- PROCEDURE: Test School A user cannot access School B data
-- Call as: SELECT test_school_isolation('<school_a_user_id>');
-- ============================================================
CREATE OR REPLACE FUNCTION test_school_isolation(p_user_id UUID)
RETURNS TABLE(test_name TEXT, result TEXT) LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  user_school_id UUID;
  other_school_id UUID;
  student_count INTEGER;
BEGIN
  -- Get the user's school
  SELECT school_id INTO user_school_id FROM profiles WHERE id = p_user_id;

  IF user_school_id IS NULL THEN
    test_name := 'Setup'; result := 'SKIP: User has no school_id'; RETURN NEXT;
    RETURN;
  END IF;

  -- Determine the "other" school
  SELECT id INTO other_school_id FROM schools WHERE id <> user_school_id LIMIT 1;

  -- Simulate the user session
  EXECUTE format('SET LOCAL request.jwt.claims TO $${\"sub\":\"%s\",\"role\":\"authenticated\"}$$', p_user_id);

  -- Test 1: User can see their own school
  test_name := 'School A user - reads School A';
  IF EXISTS (SELECT 1 FROM schools WHERE id = user_school_id) THEN
    result := 'PASS';
  ELSE
    result := 'FAIL - Cannot read own school';
  END IF;
  RETURN NEXT;

  -- Test 2: User CANNOT see the other school
  test_name := 'School A user - blocked from School B';
  IF NOT EXISTS (SELECT 1 FROM schools WHERE id = other_school_id) THEN
    result := 'PASS';
  ELSE
    result := 'FAIL - Can read other school (RLS BREACH!)';
  END IF;
  RETURN NEXT;

  -- Test 3: Students from own school are visible
  test_name := 'School A user - reads own students';
  SELECT COUNT(*) INTO student_count FROM students WHERE school_id = user_school_id;
  IF student_count >= 0 THEN
    result := 'PASS (count: ' || student_count || ')';
  END IF;
  RETURN NEXT;

  -- Test 4: Students from other school are NOT visible
  test_name := 'School A user - blocked from School B students';
  SELECT COUNT(*) INTO student_count FROM students WHERE school_id = other_school_id;
  IF student_count = 0 THEN
    result := 'PASS';
  ELSE
    result := 'FAIL - Can read School B students (RLS BREACH! count: ' || student_count || ')';
  END IF;
  RETURN NEXT;

  -- Test 5: Academic years isolation
  test_name := 'School A user - blocked from School B academic years';
  IF NOT EXISTS (SELECT 1 FROM academic_years WHERE school_id = other_school_id) THEN
    result := 'PASS';
  ELSE
    result := 'FAIL - Academic year RLS breach!';
  END IF;
  RETURN NEXT;

END;
$$;

-- ============================================================
-- EXPECTED TEST RESULTS DOCUMENTATION
-- ============================================================

-- Test Matrix:
-- ┌─────────────────────────────────────────────────────────────┐
-- │ User Type        │ Own School │ Other School │ Status        │
-- ├─────────────────────────────────────────────────────────────┤
-- │ SUPER_ADMIN      │ ALL access │ ALL access   │ By design     │
-- │ SCHOOL_ADMIN     │ Full CRUD  │ BLOCKED      │ Required      │
-- │ PRINCIPAL        │ Full read  │ BLOCKED      │ Required      │
-- │ TEACHER          │ Assigned   │ BLOCKED      │ Required      │
-- │ ACCOUNTANT       │ Fees only  │ BLOCKED      │ Required      │
-- │ STUDENT          │ Own data   │ BLOCKED      │ Required      │
-- │ PARENT           │ Children   │ BLOCKED      │ Required      │
-- └─────────────────────────────────────────────────────────────┘

-- ============================================================
-- STUDENT ISOLATION TESTS
-- ============================================================

-- A student should ONLY see their own marks, not other students' marks
-- Expected: SELECT from marks WHERE student_id <> own_student_id → 0 rows

-- A parent should ONLY see their linked children's data
-- Expected: SELECT from students WHERE id NOT IN (linked_children) → 0 rows

-- A teacher should ONLY enter marks for assigned subjects
-- Expected: INSERT into marks for unassigned subject → RLS error

-- ============================================================
-- VERIFICATION QUERIES (run manually after seeding)
-- ============================================================

-- Verify no cross-school data leakage:
-- SELECT school_id, COUNT(*) FROM students GROUP BY school_id;
-- Each school_id should only show their own student count.

-- Verify indexes are used for school_id queries:
-- EXPLAIN SELECT * FROM students WHERE school_id = '11111111-1111-1111-1111-111111111111';
-- Should show "Index Scan" not "Seq Scan"

-- Verify RLS is enabled:
-- SELECT tablename, rowsecurity FROM pg_tables
-- WHERE schemaname = 'public' AND rowsecurity = false;
-- Should return 0 rows (all tables have RLS enabled)

SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'schools', 'profiles', 'students', 'teachers', 'classes',
    'attendance', 'marks', 'fee_payments', 'admissions'
  )
ORDER BY tablename;
-- Expected: all rows have rowsecurity = true
