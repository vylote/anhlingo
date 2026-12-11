CREATE EXTENSION IF NOT EXISTS pg_trgm;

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

CREATE INDEX IF NOT EXISTS idx_dict_senses_word_id ON dict_senses (word_id);

CREATE INDEX IF NOT EXISTS idx_dict_senses_topic_id ON dict_senses (topic_id);

CREATE INDEX IF NOT EXISTS idx_dict_senses_meaning_trgm ON dict_senses USING GIN (meaning_vi gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_dict_senses_meaning_folded_trgm
ON dict_senses USING GIN (translate(lower(meaning_vi), 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ', 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd') gin_trgm_ops);
