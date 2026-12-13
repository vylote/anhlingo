BEGIN;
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
