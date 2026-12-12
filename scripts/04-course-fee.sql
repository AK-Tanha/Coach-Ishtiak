-- Per-student course fee override.
-- The fee for a course can vary student to student, so the amount actually
-- charged is stored on the student record instead of always using the
-- pricing plan's list price. Run this once in the Supabase SQL Editor.
ALTER TABLE students ADD COLUMN IF NOT EXISTS course_fee DECIMAL(10,2);
