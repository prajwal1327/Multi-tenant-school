-- ============================================================
-- SchoolOS: Heavy Demo Seed — 10 Students, Full Data
-- School already created: aaaaaaaa-0000-0000-0000-000000000001
-- Run this AFTER the main demo SQL and profile inserts
-- ============================================================

-- ============================================================
-- TEACHER (for timetable)
-- ============================================================
INSERT INTO teachers (id, school_id, employee_id, qualification, department, designation, status) VALUES
('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','EMP001','M.Sc Mathematics','Science & Maths','Senior Teacher','ACTIVE'),
('bbbbbbbb-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','EMP002','M.A English','Languages','Senior Teacher','ACTIVE'),
('bbbbbbbb-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','EMP003','M.Sc Physics','Science & Maths','Teacher','ACTIVE');

-- ============================================================
-- 9 MORE STUDENTS (student 1 = Rahul Sharma already exists)
-- ============================================================
INSERT INTO students (id, school_id, admission_number, first_name, last_name, date_of_birth, gender, blood_group, phone, email, address, city, state, admission_date, status) VALUES
('aaaaaaaa-0000-0000-0000-000000000052','aaaaaaaa-0000-0000-0000-000000000001','20260002','Priya','Patel','2010-03-22','FEMALE','A+','+91-9876500002','priya.patel@demoschool.edu','12 Rose Garden','Mumbai','Maharashtra','2026-04-01','ACTIVE'),
('aaaaaaaa-0000-0000-0000-000000000053','aaaaaaaa-0000-0000-0000-000000000001','20260003','Arjun','Mehta','2010-07-10','MALE','O+','+91-9876500003','arjun.mehta@demoschool.edu','78 Lotus Lane','Mumbai','Maharashtra','2026-04-01','ACTIVE'),
('aaaaaaaa-0000-0000-0000-000000000054','aaaaaaaa-0000-0000-0000-000000000001','20260004','Sneha','Reddy','2010-11-05','FEMALE','B-','+91-9876500004','sneha.reddy@demoschool.edu','34 Green Park','Mumbai','Maharashtra','2026-04-01','ACTIVE'),
('aaaaaaaa-0000-0000-0000-000000000055','aaaaaaaa-0000-0000-0000-000000000001','20260005','Vikram','Singh','2010-01-18','MALE','AB+','+91-9876500005','vikram.singh@demoschool.edu','56 Blue Bell','Mumbai','Maharashtra','2026-04-01','ACTIVE'),
('aaaaaaaa-0000-0000-0000-000000000056','aaaaaaaa-0000-0000-0000-000000000001','20260006','Ananya','Gupta','2010-09-30','FEMALE','O-','+91-9876500006','ananya.gupta@demoschool.edu','90 Tulip Tower','Mumbai','Maharashtra','2026-04-01','ACTIVE'),
('aaaaaaaa-0000-0000-0000-000000000057','aaaaaaaa-0000-0000-0000-000000000001','20260007','Rohan','Joshi','2010-06-14','MALE','A-','+91-9876500007','rohan.joshi@demoschool.edu','23 Mango Street','Mumbai','Maharashtra','2026-04-01','ACTIVE'),
('aaaaaaaa-0000-0000-0000-000000000058','aaaaaaaa-0000-0000-0000-000000000001','20260008','Kavya','Nair','2010-12-25','FEMALE','B+','+91-9876500008','kavya.nair@demoschool.edu','67 Palm Avenue','Mumbai','Maharashtra','2026-04-01','ACTIVE'),
('aaaaaaaa-0000-0000-0000-000000000059','aaaaaaaa-0000-0000-0000-000000000001','20260009','Aditya','Kumar','2010-04-08','MALE','O+','+91-9876500009','aditya.kumar@demoschool.edu','45 Sapphire Nagar','Mumbai','Maharashtra','2026-04-01','ACTIVE'),
('aaaaaaaa-0000-0000-0000-000000000060','aaaaaaaa-0000-0000-0000-000000000001','20260010','Meera','Shah','2010-08-19','FEMALE','AB-','+91-9876500010','meera.shah@demoschool.edu','11 Diamond Heights','Mumbai','Maharashtra','2026-04-01','ACTIVE');

-- ============================================================
-- PARENTS for all 10 students
-- ============================================================
INSERT INTO parents (id, school_id, father_name, mother_name, phone, email, occupation) VALUES
('cccccccc-0000-0000-0000-000000000052','aaaaaaaa-0000-0000-0000-000000000001','Suresh Patel','Meena Patel','+91-9800000052','suresh.patel@gmail.com','Doctor'),
('cccccccc-0000-0000-0000-000000000053','aaaaaaaa-0000-0000-0000-000000000001','Rajesh Mehta','Priti Mehta','+91-9800000053','rajesh.mehta@gmail.com','Engineer'),
('cccccccc-0000-0000-0000-000000000054','aaaaaaaa-0000-0000-0000-000000000001','Venkat Reddy','Lakshmi Reddy','+91-9800000054','venkat.reddy@gmail.com','Business'),
('cccccccc-0000-0000-0000-000000000055','aaaaaaaa-0000-0000-0000-000000000001','Gurpreet Singh','Harpreet Singh','+91-9800000055','gurpreet.singh@gmail.com','Army'),
('cccccccc-0000-0000-0000-000000000056','aaaaaaaa-0000-0000-0000-000000000001','Anil Gupta','Sunita Gupta','+91-9800000056','anil.gupta@gmail.com','CA'),
('cccccccc-0000-0000-0000-000000000057','aaaaaaaa-0000-0000-0000-000000000001','Sunil Joshi','Kavita Joshi','+91-9800000057','sunil.joshi@gmail.com','Lawyer'),
('cccccccc-0000-0000-0000-000000000058','aaaaaaaa-0000-0000-0000-000000000001','Krishnan Nair','Usha Nair','+91-9800000058','krishnan.nair@gmail.com','Professor'),
('cccccccc-0000-0000-0000-000000000059','aaaaaaaa-0000-0000-0000-000000000001','Deepak Kumar','Rekha Kumar','+91-9800000059','deepak.kumar@gmail.com','Banker'),
('cccccccc-0000-0000-0000-000000000060','aaaaaaaa-0000-0000-0000-000000000001','Hitesh Shah','Nita Shah','+91-9800000060','hitesh.shah@gmail.com','Entrepreneur');

-- Link students to parents
INSERT INTO student_parents (student_id, parent_id, relationship, is_primary) VALUES
('aaaaaaaa-0000-0000-0000-000000000052','cccccccc-0000-0000-0000-000000000052','PARENT',true),
('aaaaaaaa-0000-0000-0000-000000000053','cccccccc-0000-0000-0000-000000000053','PARENT',true),
('aaaaaaaa-0000-0000-0000-000000000054','cccccccc-0000-0000-0000-000000000054','PARENT',true),
('aaaaaaaa-0000-0000-0000-000000000055','cccccccc-0000-0000-0000-000000000055','PARENT',true),
('aaaaaaaa-0000-0000-0000-000000000056','cccccccc-0000-0000-0000-000000000056','PARENT',true),
('aaaaaaaa-0000-0000-0000-000000000057','cccccccc-0000-0000-0000-000000000057','PARENT',true),
('aaaaaaaa-0000-0000-0000-000000000058','cccccccc-0000-0000-0000-000000000058','PARENT',true),
('aaaaaaaa-0000-0000-0000-000000000059','cccccccc-0000-0000-0000-000000000059','PARENT',true),
('aaaaaaaa-0000-0000-0000-000000000060','cccccccc-0000-0000-0000-000000000060','PARENT',true);

-- ============================================================
-- ENROLL all 9 new students in Grade 10-A
-- ============================================================
INSERT INTO student_enrollments (school_id, academic_year_id, student_id, class_id, section_id, roll_number, status, enrollment_date) VALUES
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000052','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','02','ACTIVE','2026-04-01'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000053','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','03','ACTIVE','2026-04-01'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000054','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','04','ACTIVE','2026-04-01'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000055','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','05','ACTIVE','2026-04-01'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000056','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000020','06','ACTIVE','2026-04-01'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000057','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','07','ACTIVE','2026-04-01'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000058','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','08','ACTIVE','2026-04-01'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000059','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','09','ACTIVE','2026-04-01'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000060','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','10','ACTIVE','2026-04-01');

-- ============================================================
-- ATTENDANCE for all 9 new students (20 days each)
-- ============================================================
INSERT INTO attendance (school_id, academic_year_id, student_id, class_id, section_id, attendance_date, status)
SELECT
  'aaaaaaaa-0000-0000-0000-000000000001',
  'aaaaaaaa-0000-0000-0000-000000000002',
  s.id,
  'aaaaaaaa-0000-0000-0000-000000000012',
  'aaaaaaaa-0000-0000-0000-000000000020',
  CURRENT_DATE - d.n,
  CASE
    WHEN d.n IN (3,17) THEN 'ABSENT'
    WHEN d.n IN (9) THEN 'LATE'
    ELSE 'PRESENT'
  END
FROM
  (VALUES
    ('aaaaaaaa-0000-0000-0000-000000000052'),
    ('aaaaaaaa-0000-0000-0000-000000000053'),
    ('aaaaaaaa-0000-0000-0000-000000000054'),
    ('aaaaaaaa-0000-0000-0000-000000000055'),
    ('aaaaaaaa-0000-0000-0000-000000000056'),
    ('aaaaaaaa-0000-0000-0000-000000000057'),
    ('aaaaaaaa-0000-0000-0000-000000000058'),
    ('aaaaaaaa-0000-0000-0000-000000000059'),
    ('aaaaaaaa-0000-0000-0000-000000000060')
  ) AS s(id)
CROSS JOIN
  (VALUES (1),(2),(3),(4),(5),(8),(9),(10),(11),(12),(15),(16),(17),(18),(19),(22),(23),(24),(25),(26)) AS d(n)
WHERE EXTRACT(DOW FROM CURRENT_DATE - d.n) NOT IN (0, 6); -- skip weekends

-- ============================================================
-- SECOND EXAM: Unit Test
-- ============================================================
INSERT INTO exams (id, school_id, academic_year_id, name, exam_type, start_date, end_date, status)
VALUES ('aaaaaaaa-0000-0000-0000-000000000071','aaaaaaaa-0000-0000-0000-000000000001',
  'aaaaaaaa-0000-0000-0000-000000000002',
  'Unit Test 1 - 2026', 'UNIT_TEST', '2026-05-10', '2026-05-12', 'COMPLETED');

INSERT INTO exam_subjects (id, school_id, exam_id, subject_id, class_id, max_marks, passing_marks) VALUES
('aaaaaaaa-0000-0000-0000-000000000090','aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000071','aaaaaaaa-0000-0000-0000-000000000030','aaaaaaaa-0000-0000-0000-000000000012',25,10),
('aaaaaaaa-0000-0000-0000-000000000091','aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000071','aaaaaaaa-0000-0000-0000-000000000031','aaaaaaaa-0000-0000-0000-000000000012',25,10),
('aaaaaaaa-0000-0000-0000-000000000092','aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000071','aaaaaaaa-0000-0000-0000-000000000032','aaaaaaaa-0000-0000-0000-000000000012',25,10),
('aaaaaaaa-0000-0000-0000-000000000093','aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000071','aaaaaaaa-0000-0000-0000-000000000033','aaaaaaaa-0000-0000-0000-000000000012',25,10),
('aaaaaaaa-0000-0000-0000-000000000094','aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000071','aaaaaaaa-0000-0000-0000-000000000034','aaaaaaaa-0000-0000-0000-000000000012',25,10),
('aaaaaaaa-0000-0000-0000-000000000095','aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000071','aaaaaaaa-0000-0000-0000-000000000035','aaaaaaaa-0000-0000-0000-000000000012',25,10);

-- ============================================================
-- MARKS for all 10 students, both exams
-- Mid Term exam_subjects: 080-085, Unit Test: 090-095
-- ============================================================
INSERT INTO marks (school_id, exam_id, exam_subject_id, student_id, marks, grade, remarks)
SELECT
  'aaaaaaaa-0000-0000-0000-000000000001',
  es.exam_id,
  es.id,
  s.student_id,
  ROUND((s.base + (RANDOM() * 10 - 5))::numeric, 0),
  CASE
    WHEN (s.base + (RANDOM()*10-5)) >= 91 THEN 'A+'
    WHEN (s.base + (RANDOM()*10-5)) >= 81 THEN 'A'
    WHEN (s.base + (RANDOM()*10-5)) >= 71 THEN 'B+'
    WHEN (s.base + (RANDOM()*10-5)) >= 61 THEN 'B'
    WHEN (s.base + (RANDOM()*10-5)) >= 51 THEN 'C'
    WHEN (s.base + (RANDOM()*10-5)) >= 35 THEN 'D'
    ELSE 'F'
  END,
  'Auto generated marks'
FROM
  exam_subjects es,
  (VALUES
    ('aaaaaaaa-0000-0000-0000-000000000052', 80),
    ('aaaaaaaa-0000-0000-0000-000000000053', 75),
    ('aaaaaaaa-0000-0000-0000-000000000054', 88),
    ('aaaaaaaa-0000-0000-0000-000000000055', 65),
    ('aaaaaaaa-0000-0000-0000-000000000056', 92),
    ('aaaaaaaa-0000-0000-0000-000000000057', 70),
    ('aaaaaaaa-0000-0000-0000-000000000058', 85),
    ('aaaaaaaa-0000-0000-0000-000000000059', 55),
    ('aaaaaaaa-0000-0000-0000-000000000060', 78)
  ) AS s(student_id, base)
WHERE es.school_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  AND es.exam_id IN (
    'aaaaaaaa-0000-0000-0000-000000000070',
    'aaaaaaaa-0000-0000-0000-000000000071'
  );

-- ============================================================
-- FEES for all 9 new students
-- ============================================================
INSERT INTO student_fee_assignments (school_id, student_id, fee_structure_id, amount, discount, final_amount, status)
VALUES
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000052','aaaaaaaa-0000-0000-0000-000000000090',45000,0,45000,'PAID'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000053','aaaaaaaa-0000-0000-0000-000000000090',45000,5000,40000,'PARTIAL'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000054','aaaaaaaa-0000-0000-0000-000000000090',45000,0,45000,'PAID'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000055','aaaaaaaa-0000-0000-0000-000000000090',45000,0,45000,'PENDING'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000056','aaaaaaaa-0000-0000-0000-000000000090',45000,10000,35000,'PAID'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000057','aaaaaaaa-0000-0000-0000-000000000090',45000,0,45000,'OVERDUE'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000058','aaaaaaaa-0000-0000-0000-000000000090',45000,0,45000,'PARTIAL'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000059','aaaaaaaa-0000-0000-0000-000000000090',45000,0,45000,'PAID'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000060','aaaaaaaa-0000-0000-0000-000000000090',45000,2000,43000,'PAID');

-- Fee payments for paid students
INSERT INTO fee_payments (school_id, student_id, receipt_number, amount, payment_date, payment_method, notes) VALUES
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000052','RCP-2604-00002',45000,'2026-04-10','ONLINE','Full payment'),
('aaaaaaaa-0000-0000-0000-000000000053','aaaaaaaa-0000-0000-0000-000000000053','RCP-2604-00003',20000,'2026-04-12','CASH','First installment'),
('aaaaaaaa-0000-0000-0000-000000000054','aaaaaaaa-0000-0000-0000-000000000054','RCP-2604-00004',45000,'2026-04-08','UPI','Full payment'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000056','RCP-2604-00005',35000,'2026-04-15','CHEQUE','Full payment with scholarship discount'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000058','RCP-2604-00006',22000,'2026-04-20','ONLINE','Partial'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000059','RCP-2604-00007',45000,'2026-04-05','NEFT','Full payment'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000060','RCP-2604-00008',43000,'2026-04-11','UPI','Full payment');

-- ============================================================
-- TIMETABLE — Grade 10-A, full week
-- ============================================================
INSERT INTO timetables (school_id, academic_year_id, class_id, section_id, subject_id, teacher_id, day_of_week, start_time, end_time, room) VALUES
-- Monday
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000030','bbbbbbbb-0000-0000-0000-000000000001','MONDAY','08:00','08:45','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000031','bbbbbbbb-0000-0000-0000-000000000003','MONDAY','08:45','09:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000032','bbbbbbbb-0000-0000-0000-000000000002','MONDAY','09:45','10:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000033','bbbbbbbb-0000-0000-0000-000000000002','MONDAY','10:30','11:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000034','bbbbbbbb-0000-0000-0000-000000000001','MONDAY','11:30','12:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000035','bbbbbbbb-0000-0000-0000-000000000003','MONDAY','12:15','13:00','Room 101'),
-- Tuesday
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000032','bbbbbbbb-0000-0000-0000-000000000002','TUESDAY','08:00','08:45','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000030','bbbbbbbb-0000-0000-0000-000000000001','TUESDAY','08:45','09:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000035','bbbbbbbb-0000-0000-0000-000000000003','TUESDAY','09:45','10:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000031','bbbbbbbb-0000-0000-0000-000000000003','TUESDAY','10:30','11:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000033','bbbbbbbb-0000-0000-0000-000000000002','TUESDAY','11:30','12:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000034','bbbbbbbb-0000-0000-0000-000000000001','TUESDAY','12:15','13:00','Room 101'),
-- Wednesday
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000030','bbbbbbbb-0000-0000-0000-000000000001','WEDNESDAY','08:00','08:45','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000034','bbbbbbbb-0000-0000-0000-000000000001','WEDNESDAY','08:45','09:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000031','bbbbbbbb-0000-0000-0000-000000000003','WEDNESDAY','09:45','10:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000035','bbbbbbbb-0000-0000-0000-000000000003','WEDNESDAY','10:30','11:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000032','bbbbbbbb-0000-0000-0000-000000000002','WEDNESDAY','11:30','12:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000033','bbbbbbbb-0000-0000-0000-000000000002','WEDNESDAY','12:15','13:00','Room 101'),
-- Thursday
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000031','bbbbbbbb-0000-0000-0000-000000000003','THURSDAY','08:00','08:45','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000033','bbbbbbbb-0000-0000-0000-000000000002','THURSDAY','08:45','09:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000030','bbbbbbbb-0000-0000-0000-000000000001','THURSDAY','09:45','10:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000035','bbbbbbbb-0000-0000-0000-000000000003','THURSDAY','10:30','11:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000034','bbbbbbbb-0000-0000-0000-000000000001','THURSDAY','11:30','12:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000032','bbbbbbbb-0000-0000-0000-000000000002','THURSDAY','12:15','13:00','Room 101'),
-- Friday
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000035','bbbbbbbb-0000-0000-0000-000000000003','FRIDAY','08:00','08:45','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000032','bbbbbbbb-0000-0000-0000-000000000002','FRIDAY','08:45','09:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000030','bbbbbbbb-0000-0000-0000-000000000001','FRIDAY','09:45','10:30','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000031','bbbbbbbb-0000-0000-0000-000000000003','FRIDAY','10:30','11:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000033','bbbbbbbb-0000-0000-0000-000000000002','FRIDAY','11:30','12:15','Room 101'),
('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000020','aaaaaaaa-0000-0000-0000-000000000034','bbbbbbbb-0000-0000-0000-000000000001','FRIDAY','12:15','13:00','Room 101');

-- ============================================================
-- INVENTORY
-- ============================================================
INSERT INTO inventory_categories (id, school_id, name, description) VALUES
('dddddddd-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Stationery','Pens, pencils, notebooks'),
('dddddddd-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','Lab Equipment','Science lab items'),
('dddddddd-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','Sports','Sports equipment'),
('dddddddd-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001','Furniture','Tables, chairs, benches'),
('dddddddd-0000-0000-0000-000000000005','aaaaaaaa-0000-0000-0000-000000000001','Electronics','Computers, projectors');

INSERT INTO inventory_items (id, school_id, category_id, item_code, name, quantity, available_quantity, unit, location, minimum_stock, status) VALUES
('eeeeeeee-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001','ST001','A4 Notebooks',500,450,'pieces','Storeroom A',50,'ACTIVE'),
('eeeeeeee-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001','ST002','Blue Pens',1000,800,'pieces','Storeroom A',100,'ACTIVE'),
('eeeeeeee-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000002','LAB001','Microscope',10,8,'pieces','Science Lab',2,'ACTIVE'),
('eeeeeeee-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000003','SP001','Cricket Bat',15,12,'pieces','Sports Room',3,'ACTIVE'),
('eeeeeeee-0000-0000-0000-000000000005','aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000003','SP002','Football',20,18,'pieces','Sports Room',5,'ACTIVE'),
('eeeeeeee-0000-0000-0000-000000000006','aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000005','EL001','Laptop',25,22,'pieces','Computer Lab',5,'ACTIVE'),
('eeeeeeee-0000-0000-0000-000000000007','aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000005','EL002','Projector',5,4,'pieces','AV Room',1,'ACTIVE'),
('eeeeeeee-0000-0000-0000-000000000008','aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001','ST003','Marker Pens',200,3,'pieces','Storeroom B',20,'ACTIVE');
