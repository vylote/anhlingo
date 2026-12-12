BEGIN;
DO $$
DECLARE
  learner RECORD;
  topic RECORD;
  threshold NUMERIC;
  vocab_weight NUMERIC;
  lesson_weight NUMERIC;
  word_total INTEGER;
  mastered INTEGER;
  needed INTEGER;
BEGIN
  SELECT id, learning_purpose INTO STRICT learner FROM users WHERE username = 'vlt3821';
  SELECT value::numeric INTO STRICT threshold FROM system_settings WHERE key = 'learning.unlock_threshold';
  SELECT value::numeric INTO STRICT vocab_weight FROM system_settings WHERE key = 'learning.vocab_weight';
  SELECT value::numeric INTO STRICT lesson_weight FROM system_settings WHERE key = 'learning.lesson_weight';
  IF vocab_weight <= 0 OR threshold >= 100 OR vocab_weight * 100 + lesson_weight * 100 < threshold + 1 THEN
    RAISE EXCEPTION 'Policy cannot be seeded through lesson and vocabulary scores alone';
  END IF;
  FOR topic IN
    SELECT t.id FROM topics t JOIN topic_goal_priority g ON g.topic_id=t.id
    WHERE g.goal=learner.learning_purpose AND t.difficulty='BEGINNER'
  LOOP
    IF NOT EXISTS (SELECT 1 FROM lesson_attempts WHERE user_id=learner.id AND topic_id=topic.id AND quiz_score=100 AND pronunciation_score=100) THEN
      INSERT INTO lesson_attempts(user_id,topic_id,quiz_score,pronunciation_score) VALUES(learner.id,topic.id,100,100);
    END IF;
    SELECT count(*) INTO word_total FROM words WHERE topic_id=topic.id;
    IF word_total=0 THEN RAISE EXCEPTION 'Topic % has no vocabulary',topic.id; END IF;
    SELECT count(*) INTO mastered FROM flashcards f JOIN words w ON w.id=f.word_id
    WHERE f.user_id=learner.id AND w.topic_id=topic.id AND f.status='MASTERED';
    needed := GREATEST(0,CEIL(word_total * GREATEST(0,threshold+1-lesson_weight*100)/(vocab_weight*100))::integer-mastered);
    INSERT INTO flashcards(user_id,word_id,topic_id,status,repetition,interval_days,ease_factor,last_reviewed,next_review_at)
    SELECT learner.id,w.id,topic.id,'MASTERED',5,30,2.50,NOW(),NOW()+INTERVAL '30 days'
    FROM words w LEFT JOIN flashcards f ON f.word_id=w.id AND f.user_id=learner.id
    WHERE w.topic_id=topic.id AND (f.id IS NULL OR f.status<>'MASTERED')
    ORDER BY w.id LIMIT needed
    ON CONFLICT (user_id,word_id) DO UPDATE SET
      status='MASTERED',repetition=GREATEST(flashcards.repetition,5),
      interval_days=GREATEST(flashcards.interval_days,30),last_reviewed=NOW(),next_review_at=NOW()+INTERVAL '30 days';
  END LOOP;
END $$;
COMMIT;
