BEGIN;

ALTER TABLE exam_answers
  DROP CONSTRAINT IF EXISTS exam_answers_selected_option_check,
  ALTER COLUMN selected_option TYPE TEXT;

COMMIT;
