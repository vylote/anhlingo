BEGIN;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS question_type TEXT NOT NULL DEFAULT 'SINGLE_CHOICE';
ALTER TABLE questions ADD COLUMN IF NOT EXISTS accepted_answers JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_correct_option_check;
ALTER TABLE questions ALTER COLUMN correct_option TYPE TEXT;
ALTER TABLE exam_answers DROP CONSTRAINT IF EXISTS exam_answers_selected_option_check;
ALTER TABLE exam_answers ALTER COLUMN selected_option TYPE TEXT;
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_question_type_check;
ALTER TABLE questions ADD CONSTRAINT questions_question_type_check CHECK (question_type IN ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'FILL_BLANK'));
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_answer_shape_check;
ALTER TABLE questions ADD CONSTRAINT questions_answer_shape_check CHECK (
 (question_type = 'SINGLE_CHOICE' AND correct_option ~ '^[ABCD]$') OR
 (question_type = 'MULTIPLE_CHOICE' AND correct_option ~ '^[ABCD](,[ABCD])+$') OR
 (question_type = 'FILL_BLANK' AND length(trim(correct_option)) BETWEEN 1 AND 200)
);
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_accepted_answers_check;
ALTER TABLE questions ADD CONSTRAINT questions_accepted_answers_check CHECK (jsonb_typeof(accepted_answers) = 'array');
COMMIT;
