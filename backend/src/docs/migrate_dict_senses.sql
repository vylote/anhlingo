-- =============================================================
-- Feature 1: Smart dictionary — dictionary senses (non-breaking)
--
-- Adds a dict_senses table that stores ONE ROW PER MEANING so that
-- a headword like "bank" can carry both a finance sense and a
-- riverside sense, each independently taggable and searchable.
--
-- This migration is additive only: it never touches the existing
-- `words` table columns, `words.topic_id`, or any existing indexes,
-- so current exam / flashcard / learning-path flows are unaffected.
-- =============================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS dict_senses (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  word_id    INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  pos        VARCHAR(100) NOT NULL DEFAULT '',   -- part of speech of this sense
  subject    VARCHAR(255) NOT NULL DEFAULT '',   -- source domain (e.g. "Chuyên ngành kinh tế")
  meaning_vi TEXT NOT NULL,                       -- single Vietnamese meaning for this sense
  topic_id   INTEGER REFERENCES topics(id) ON DELETE SET NULL, -- per-sense topic tag
  embedding  TEXT,                                 -- JSON array of floats (semantic vector)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (word_id, pos, meaning_vi)
);

CREATE INDEX IF NOT EXISTS idx_dict_senses_word_id  ON dict_senses (word_id);
CREATE INDEX IF NOT EXISTS idx_dict_senses_topic_id ON dict_senses (topic_id);

-- Trigram GIN index powers reverse lookup (Vietnamese meaning -> headword).
CREATE INDEX IF NOT EXISTS idx_dict_senses_meaning_trgm
  ON dict_senses USING GIN (meaning_vi gin_trgm_ops);