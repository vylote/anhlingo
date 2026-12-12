BEGIN;
CREATE TABLE IF NOT EXISTS flashcard_mastery_rewards (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  exp INTEGER NOT NULL CHECK (exp >= 0),
  applied BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(user_id, word_id)
);
INSERT INTO flashcard_mastery_rewards(user_id,word_id,exp,applied)
SELECT user_id,word_id,0,TRUE FROM flashcards WHERE status='MASTERED'
ON CONFLICT (user_id,word_id) DO NOTHING;
COMMIT;
