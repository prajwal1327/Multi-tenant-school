-- ============================================================
-- SchoolOS: Helper Functions & Triggers
-- ============================================================

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Apply updated_at trigger to all relevant tables
CREATE TRIGGER trg_schools_updated_at BEFORE UPDATE ON schools FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_academic_years_updated_at BEFORE UPDATE ON academic_years FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_students_updated_at BEFORE UPDATE ON students FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_parents_updated_at BEFORE UPDATE ON parents FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_teachers_updated_at BEFORE UPDATE ON teachers FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_classes_updated_at BEFORE UPDATE ON classes FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_sections_updated_at BEFORE UPDATE ON sections FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_enrollments_updated_at BEFORE UPDATE ON student_enrollments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_subjects_updated_at BEFORE UPDATE ON subjects FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_teacher_assignments_updated_at BEFORE UPDATE ON teacher_assignments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_exams_updated_at BEFORE UPDATE ON exams FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_exam_subjects_updated_at BEFORE UPDATE ON exam_subjects FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_marks_updated_at BEFORE UPDATE ON marks FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_attendance_updated_at BEFORE UPDATE ON attendance FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_fee_structures_updated_at BEFORE UPDATE ON fee_structures FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_sfa_updated_at BEFORE UPDATE ON student_fee_assignments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_fee_payments_updated_at BEFORE UPDATE ON fee_payments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_admissions_updated_at BEFORE UPDATE ON admissions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_inventory_items_updated_at BEFORE UPDATE ON inventory_items FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_announcements_updated_at BEFORE UPDATE ON announcements FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_timetables_updated_at BEFORE UPDATE ON timetables FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- SECURITY HELPER FUNCTIONS
-- These are SECURITY DEFINER functions that safely return
-- authenticated user's school_id and role from the profiles
-- table. Frontend cannot forge these values.
-- ============================================================

CREATE OR REPLACE FUNCTION get_user_school_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT school_id FROM profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'SUPER_ADMIN'
  );
$$;

CREATE OR REPLACE FUNCTION belongs_to_school(target_school_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND school_id = target_school_id
  );
$$;

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- Profile is created explicitly via the invite/onboarding flow.
  -- This trigger is a safety net for SUPER_ADMIN creation.
  RETURN NEW;
END;
$$;

-- ============================================================
-- GENERATE SEQUENTIAL ADMISSION NUMBER
-- ============================================================
CREATE OR REPLACE FUNCTION generate_admission_number(p_school_id UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_year TEXT;
  v_count INTEGER;
  v_number TEXT;
BEGIN
  v_year := TO_CHAR(NOW(), 'YYYY');
  SELECT COUNT(*) + 1 INTO v_count
  FROM students
  WHERE school_id = p_school_id
    AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW());
  v_number := v_year || LPAD(v_count::TEXT, 4, '0');
  RETURN v_number;
END;
$$;

-- ============================================================
-- GENERATE RECEIPT NUMBER
-- ============================================================
CREATE OR REPLACE FUNCTION generate_receipt_number(p_school_id UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_year TEXT;
  v_count INTEGER;
BEGIN
  v_year := TO_CHAR(NOW(), 'YYMM');
  SELECT COUNT(*) + 1 INTO v_count
  FROM fee_payments
  WHERE school_id = p_school_id
    AND TO_CHAR(created_at, 'YYMM') = v_year;
  RETURN 'RCP-' || v_year || '-' || LPAD(v_count::TEXT, 5, '0');
END;
$$;

-- ============================================================
-- GENERATE APPLICATION NUMBER
-- ============================================================
CREATE OR REPLACE FUNCTION generate_application_number(p_school_id UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_year TEXT;
  v_count INTEGER;
BEGIN
  v_year := TO_CHAR(NOW(), 'YYYY');
  SELECT COUNT(*) + 1 INTO v_count
  FROM admissions
  WHERE school_id = p_school_id
    AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW());
  RETURN 'APP-' || v_year || '-' || LPAD(v_count::TEXT, 5, '0');
END;
$$;

-- ============================================================
-- CALCULATE GRADE FROM MARKS
-- ============================================================
CREATE OR REPLACE FUNCTION calculate_grade(p_marks NUMERIC, p_max_marks NUMERIC)
RETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v_percentage NUMERIC;
BEGIN
  IF p_max_marks = 0 OR p_marks IS NULL THEN RETURN NULL; END IF;
  v_percentage := (p_marks / p_max_marks) * 100;
  RETURN CASE
    WHEN v_percentage >= 91 THEN 'A+'
    WHEN v_percentage >= 81 THEN 'A'
    WHEN v_percentage >= 71 THEN 'B+'
    WHEN v_percentage >= 61 THEN 'B'
    WHEN v_percentage >= 51 THEN 'C'
    WHEN v_percentage >= 35 THEN 'D'
    ELSE 'F'
  END;
END;
$$;

-- ============================================================
-- INVENTORY: UPDATE AVAILABLE QUANTITY
-- ============================================================
CREATE OR REPLACE FUNCTION update_inventory_quantity()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.transaction_type = 'PURCHASE' THEN
    UPDATE inventory_items
    SET quantity = quantity + NEW.quantity,
        available_quantity = available_quantity + NEW.quantity
    WHERE id = NEW.item_id;
  ELSIF NEW.transaction_type = 'ISSUE' THEN
    UPDATE inventory_items
    SET available_quantity = available_quantity - NEW.quantity
    WHERE id = NEW.item_id;
  ELSIF NEW.transaction_type = 'RETURN' THEN
    UPDATE inventory_items
    SET available_quantity = available_quantity + NEW.quantity
    WHERE id = NEW.item_id;
  ELSIF NEW.transaction_type IN ('DAMAGED', 'DISPOSED') THEN
    UPDATE inventory_items
    SET quantity = quantity - NEW.quantity,
        available_quantity = available_quantity - NEW.quantity
    WHERE id = NEW.item_id;
  ELSIF NEW.transaction_type = 'ADJUSTMENT' THEN
    UPDATE inventory_items
    SET quantity = NEW.quantity,
        available_quantity = NEW.quantity
    WHERE id = NEW.item_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_inventory_update_quantity
AFTER INSERT ON inventory_transactions
FOR EACH ROW EXECUTE FUNCTION update_inventory_quantity();

-- ============================================================
-- AUDIT LOG FUNCTION (call from application where needed)
-- ============================================================
CREATE OR REPLACE FUNCTION create_audit_log(
  p_school_id UUID,
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id TEXT DEFAULT NULL,
  p_old_values JSONB DEFAULT NULL,
  p_new_values JSONB DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO audit_logs (school_id, user_id, action, entity_type, entity_id, old_values, new_values)
  VALUES (p_school_id, auth.uid(), p_action, p_entity_type, p_entity_id, p_old_values, p_new_values);
END;
$$;
