BEGIN;
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_question_type_check;
ALTER TABLE questions ADD CONSTRAINT questions_question_type_check CHECK (question_type IN ('SINGLE_CHOICE','MULTIPLE_CHOICE','FILL_BLANK','TRUE_FALSE'));
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_answer_shape_check;
ALTER TABLE questions ADD CONSTRAINT questions_answer_shape_check CHECK (
 (question_type = 'SINGLE_CHOICE' AND correct_option ~ '^[ABCD]$') OR
 (question_type = 'MULTIPLE_CHOICE' AND correct_option ~ '^[ABCD](,[ABCD])+$') OR
 (question_type = 'FILL_BLANK' AND length(trim(correct_option)) BETWEEN 1 AND 200) OR
 (question_type = 'TRUE_FALSE' AND correct_option IN ('A','B'))
);
COMMIT;
