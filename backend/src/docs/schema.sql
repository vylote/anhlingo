CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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
  IF NOT EXISTS words (
    id SERIAL PRIMARY KEY,
    word VARCHAR(150) NOT NULL,
    pronunciation VARCHAR(150),
    part_of_speech VARCHAR(100),
    meaning_vi TEXT NOT NULL
  );

CREATE UNIQUE INDEX IF NOT EXISTS word_lower_unique_idx ON words (LOWER(word));

CREATE TABLE
  IF NOT EXISTS idioms (
    id SERIAL PRIMARY KEY,
    idiom VARCHAR(150) NOT NULL,
    meaning TEXT NOT NULL,
    example TEXT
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

CREATE INDEX IF NOT EXISTS idx_topics_order ON topics (order_index);

ALTER TABLE words
ADD COLUMN IF NOT EXISTS topic_id INTEGER REFERENCES topics (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_words_topic_id ON words (topic_id);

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

CREATE INDEX IF NOT EXISTS uq_flashcards_user_topic ON flashcards (user_id, topic_id);

ALTER TABLE flashcards
ADD COLUMN IF NOT EXISTS repetition INTEGER NOT NULL DEFAULT 0;

ALTER TABLE flashcards
ADD COLUMN IF NOT EXISTS interval_days INTEGER NOT NULL DEFAULT 0;

ALTER TABLE flashcards
ADD COLUMN IF NOT EXISTS ease_factor NUMERIC(4, 2) NOT NULL DEFAULT 2.50;

ALTER TABLE flashcards
ADD COLUMN IF NOT EXISTS next_review_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_flashcards_user_due ON flashcards (user_id, next_review_at)
WHERE
  status <> 'MASTERED';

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

CREATE UNIQUE INDEX IF NOT EXISTS uq_single_placement_exam ON exams ((exam_type))
WHERE
  exam_type = 'PLACEMENT';

CREATE TABLE
  IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    exam_id INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D'))
  );

CREATE TABLE
  IF NOT EXISTS exam_results (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    exam_id INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    score NUMERIC(5, 2) NOT NULL,
    time_spent INTEGER NOT NULL,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE
  IF NOT EXISTS exam_sessions (
    id SERIAL PRIMARY KEY,
    exam_id INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMPTZ,
    status VARCHAR(20) DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'SUBMITTED'))
  );

CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_id ON exam_sessions (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_exam_session ON exam_sessions (user_id, exam_id)
WHERE
  status = 'IN_PROGRESS';

CREATE TABLE
  IF NOT EXISTS exam_answers (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES exam_sessions (id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    selected_option CHAR(1) CHECK (selected_option IN ('A', 'B', 'C', 'D')),
    CONSTRAINT uq_session_question UNIQUE (session_id, question_id)
  );

CREATE INDEX IF NOT EXISTS idx_exam_answers_session_id ON exam_answers (session_id);

ALTER TABLE exam_results
ADD COLUMN IF NOT EXISTS session_id INTEGER REFERENCES exam_sessions (id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_exam_results_session_id ON exam_results (session_id)
WHERE
  session_id IS NOT NULL;

ALTER TABLE exam_sessions
DROP CONSTRAINT IF EXISTS exam_sessions_status_check;

ALTER TABLE exam_sessions ADD CONSTRAINT exam_sessions_status_check CHECK (
  status IN ('IN_PROGRESS', 'SUBMITTED', 'CANCELLED')
);

ALTER TABLE topics
ADD COLUMN IF NOT EXISTS order_index INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_topics_order ON topics (order_index);

ALTER TABLE exams
ALTER COLUMN topic_id
DROP NOT NULL;

ALTER TABLE exams
ADD COLUMN IF NOT EXISTS exam_type VARCHAR(20) NOT NULL DEFAULT 'TOPIC' CHECK (exam_type IN ('TOPIC', 'PLACEMENT'));

ALTER TABLE topics
ADD COLUMN IF NOT EXISTS difficulty VARCHAR(20) NOT NULL DEFAULT 'BEGINNER' CHECK (
  difficulty IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_single_placement_exam ON exams ((exam_type))
WHERE
  exam_type = 'PLACEMENT';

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

CREATE INDEX IF NOT EXISTS idx_word_questions_word_id ON word_questions (word_id);

CREATE TABLE
  IF NOT EXISTS lesson_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    topic_id INTEGER NOT NULL REFERENCES topics (id) ON DELETE CASCADE,
    quiz_score NUMERIC(5, 2) NOT NULL,
    pronunciation_score NUMERIC(5, 2) NOT NULL,
    completed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  );

CREATE INDEX IF NOT EXISTS idx_lesson_attempts_user_topic ON lesson_attempts (user_id, topic_id);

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

ALTER TABLE users
ADD COLUMN IF NOT EXISTS learning_goal VARCHAR(30) CHECK (
  learning_goal IN (
    'DAILY_COMMUNICATION',
    'CAREER',
    'TRAVEL',
    'HOBBY'
  )
);

UPDATE users
SET
  learning_purpose = CASE
    WHEN learning_purpose = 'COMMUNICATION' THEN 'DAILY_COMMUNICATION'
    ELSE learning_purpose
  END,
  learning_goal = CASE
    WHEN learning_purpose = 'COMMUNICATION' THEN 'DAILY_COMMUNICATION'
    ELSE learning_purpose
  END
WHERE
  learning_purpose IN (
    'COMMUNICATION',
    'DAILY_COMMUNICATION',
    'CAREER',
    'TRAVEL',
    'HOBBY'
  )
  AND (
    learning_purpose = 'COMMUNICATION'
    OR learning_goal IS DISTINCT
    FROM
      CASE
        WHEN learning_purpose = 'COMMUNICATION' THEN 'DAILY_COMMUNICATION'
        ELSE learning_purpose
      END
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