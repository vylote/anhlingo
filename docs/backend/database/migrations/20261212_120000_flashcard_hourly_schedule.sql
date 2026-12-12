BEGIN;
UPDATE flashcards
SET next_review_at = last_reviewed + (LEAST(interval_days, 6) * INTERVAL '1 hour')
WHERE status <> 'MASTERED' AND last_reviewed IS NOT NULL AND next_review_at IS NOT NULL;
UPDATE flashcards SET next_review_at = NULL WHERE status = 'MASTERED' AND next_review_at IS NOT NULL;
COMMIT;
