BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
  ) THEN
    RAISE EXCEPTION 'schema.sql chỉ dùng cho database mới, chưa có bảng. Database hiện có phải dùng migration.';
  END IF;
END
$$;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE
  IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE
  IF NOT EXISTS permissions (
    id SERIAL PRIMARY KEY,
    code VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE
  IF NOT EXISTS role_permissions (
    role_id INTEGER NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES permissions (id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
  );

CREATE TABLE
  IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    role_id INTEGER NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    tier VARCHAR(50),
    experience_level VARCHAR(50),
    learning_purpose VARCHAR(150),
    learning_goal VARCHAR(30) CHECK (
      learning_goal IN (
        'DAILY_COMMUNICATION',
        'CAREER',
        'TRAVEL',
        'HOBBY'
      )
    ),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE
  IF NOT EXISTS topics (
    id SERIAL PRIMARY KEY,
    title VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    difficulty VARCHAR(20) NOT NULL DEFAULT 'BEGINNER' CHECK (
      difficulty IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')
    ),
    order_index INTEGER NOT NULL DEFAULT 0
  );

CREATE TABLE
  IF NOT EXISTS words (
    id SERIAL PRIMARY KEY,
    word VARCHAR(150) NOT NULL,
    pronunciation VARCHAR(150),
    part_of_speech VARCHAR(100),
    meaning_vi TEXT NOT NULL,
    topic_id INTEGER REFERENCES topics (id) ON DELETE SET NULL
  );

CREATE TABLE
  IF NOT EXISTS idioms (
    id SERIAL PRIMARY KEY,
    idiom VARCHAR(150) NOT NULL,
    meaning TEXT NOT NULL,
    example TEXT
  );

CREATE TABLE
  IF NOT EXISTS flashcards (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    word_id INTEGER NOT NULL REFERENCES words (id) ON DELETE CASCADE,
    topic_id INTEGER NOT NULL REFERENCES topics (id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'NEW' CHECK (status IN ('NEW', 'LEARNING', 'MASTERED')),
    last_reviewed TIMESTAMPTZ,
    repetition INTEGER NOT NULL DEFAULT 0 CHECK (repetition >= 0),
    interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
    ease_factor NUMERIC(4, 2) NOT NULL DEFAULT 2.50 CHECK (ease_factor >= 1.30),
    next_review_at TIMESTAMPTZ,
    CONSTRAINT uq_user_word UNIQUE (user_id, word_id)
  );

CREATE TABLE
  IF NOT EXISTS streak_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    activity_date DATE NOT NULL,
    timezone_offset INTEGER NOT NULL,
    CONSTRAINT uq_user_activity UNIQUE (user_id, activity_date)
  );

CREATE TABLE
  IF NOT EXISTS exams (
    id SERIAL PRIMARY KEY,
    topic_id INTEGER REFERENCES topics (id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    duration INTEGER NOT NULL,
    exam_type VARCHAR(20) NOT NULL DEFAULT 'TOPIC' CHECK (exam_type IN ('TOPIC', 'PLACEMENT')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE
  IF NOT EXISTS exam_sessions (
    id SERIAL PRIMARY KEY,
    exam_id INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMPTZ,
    status VARCHAR(20) DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'CANCELLED'))
  );

CREATE TABLE
  IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    exam_id INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option TEXT NOT NULL,
    question_type TEXT NOT NULL DEFAULT 'SINGLE_CHOICE',
    accepted_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
    CONSTRAINT questions_question_type_check CHECK (
      question_type IN ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'FILL_BLANK', 'TRUE_FALSE')
    ),
    CONSTRAINT questions_accepted_answers_check CHECK (jsonb_typeof(accepted_answers) = 'array'),
    CONSTRAINT questions_answer_shape_check CHECK (
      (question_type = 'SINGLE_CHOICE' AND correct_option ~ '^[ABCD]$') OR
      (question_type = 'MULTIPLE_CHOICE' AND correct_option ~ '^[ABCD](,[ABCD])+$') OR
      (question_type = 'FILL_BLANK' AND length(trim(correct_option)) BETWEEN 1 AND 200) OR
      (question_type = 'TRUE_FALSE' AND correct_option IN ('A', 'B'))
    )
  );

CREATE TABLE
  IF NOT EXISTS exam_results (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    exam_id INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    score NUMERIC(5, 2) NOT NULL,
    time_spent INTEGER NOT NULL,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    session_id INTEGER REFERENCES exam_sessions (id) ON DELETE SET NULL
  );

CREATE TABLE
  IF NOT EXISTS exam_answers (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES exam_sessions (id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    selected_option TEXT,
    CONSTRAINT uq_session_question UNIQUE (session_id, question_id)
  );

CREATE TABLE
  IF NOT EXISTS word_questions (
    id SERIAL PRIMARY KEY,
    word_id INTEGER NOT NULL REFERENCES words (id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_word_question UNIQUE (word_id)
  );

CREATE TABLE
  IF NOT EXISTS lesson_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    topic_id INTEGER NOT NULL REFERENCES topics (id) ON DELETE CASCADE,
    quiz_score NUMERIC(5, 2) NOT NULL,
    pronunciation_score NUMERIC(5, 2) NOT NULL,
    completed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE
  IF NOT EXISTS topic_goal_priority (
    goal VARCHAR(30) NOT NULL CHECK (
      goal IN (
        'DAILY_COMMUNICATION',
        'CAREER',
        'TRAVEL',
        'HOBBY'
      )
    ),
    topic_id INTEGER NOT NULL REFERENCES topics (id) ON DELETE CASCADE,
    PRIMARY KEY (goal, topic_id)
  );

CREATE TABLE
  IF NOT EXISTS system_settings (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL,
    data_type VARCHAR(20) NOT NULL DEFAULT 'string' CHECK (
      data_type IN ('string', 'number', 'boolean', 'json')
    ),
    group_name VARCHAR(50) NOT NULL,
    label VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE
  IF NOT EXISTS dict_senses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    word_id INTEGER NOT NULL REFERENCES words (id) ON DELETE CASCADE,
    pos VARCHAR(100) NOT NULL DEFAULT '',
    subject VARCHAR(255) NOT NULL DEFAULT '',
    meaning_vi TEXT NOT NULL,
    topic_id INTEGER REFERENCES topics (id) ON DELETE SET NULL,
    embedding TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now (),
    UNIQUE (word_id, pos, meaning_vi)
  );

CREATE UNIQUE INDEX IF NOT EXISTS word_lower_unique_idx ON words (LOWER(word));

CREATE INDEX IF NOT EXISTS idx_topics_order ON topics (order_index);

CREATE INDEX IF NOT EXISTS idx_words_topic_id ON words (topic_id);

CREATE INDEX IF NOT EXISTS uq_flashcards_user_topic ON flashcards (user_id, topic_id);

CREATE INDEX IF NOT EXISTS idx_flashcards_user_due ON flashcards (user_id, next_review_at)
WHERE
  status <> 'MASTERED';

CREATE UNIQUE INDEX IF NOT EXISTS uq_single_placement_exam ON exams ((exam_type))
WHERE
  exam_type = 'PLACEMENT';

CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_id ON exam_sessions (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_exam_session ON exam_sessions (user_id, exam_id)
WHERE
  status = 'IN_PROGRESS';

CREATE INDEX IF NOT EXISTS idx_exam_answers_session_id ON exam_answers (session_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_exam_results_session_id ON exam_results (session_id)
WHERE
  session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_word_questions_word_id ON word_questions (word_id);

CREATE INDEX IF NOT EXISTS idx_lesson_attempts_user_topic ON lesson_attempts (user_id, topic_id);

CREATE INDEX IF NOT EXISTS idx_dict_senses_word_id ON dict_senses (word_id);

CREATE INDEX IF NOT EXISTS idx_dict_senses_topic_id ON dict_senses (topic_id);

CREATE INDEX IF NOT EXISTS idx_dict_senses_meaning_trgm ON dict_senses USING GIN (meaning_vi gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_dict_senses_meaning_folded_trgm
ON dict_senses USING GIN (translate(lower(meaning_vi), 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ', 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd') gin_trgm_ops);

CREATE TABLE IF NOT EXISTS lesson_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  lesson JSONB NOT NULL,
  progress JSONB NOT NULL DEFAULT '{}',
  revision INTEGER NOT NULL DEFAULT 0,
  result JSONB,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS lesson_sessions_active ON lesson_sessions(user_id, topic_id) WHERE completed_at IS NULL;

CREATE TABLE IF NOT EXISTS flashcard_mastery_rewards (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  exp INTEGER NOT NULL CHECK (exp >= 0),
  applied BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(user_id, word_id)
);

CREATE TABLE IF NOT EXISTS event_outbox (
  id UUID PRIMARY KEY,
  topic TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error VARCHAR(100)
);
CREATE INDEX IF NOT EXISTS event_outbox_pending ON event_outbox(created_at,id) WHERE sent_at IS NULL;

COMMIT;
