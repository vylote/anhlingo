INSERT INTO
  topic_goal_priority (goal, topic_id)
SELECT
  'DAILY_COMMUNICATION',
  id
FROM
  topics
WHERE
  title IN (
    'Family & Relationships',
    'Home & Daily Life',
    'Emotions & Personality',
    'Communication & Media',
    'Feelings & Senses',
    'Health & Medicine'
  ) ON CONFLICT (goal, topic_id) DO NOTHING;

INSERT INTO
  topic_goal_priority (goal, topic_id)
SELECT
  'CAREER',
  id
FROM
  topics
WHERE
  title IN (
    'Business & Finance',
    'Work & Professions',
    'Communication & Media',
    'Technology & IT',
    'Education & Science',
    'Industry & Manufacturing'
  ) ON CONFLICT (goal, topic_id) DO NOTHING;

INSERT INTO
  topic_goal_priority (goal, topic_id)
SELECT
  'TRAVEL',
  id
FROM
  topics
WHERE
  title IN (
    'Travel & Transport',
    'Food & Drink',
    'Geography & Places',
    'Weather & Atmosphere',
    'Shopping & Fashion',
    'Buildings & Infrastructure'
  ) ON CONFLICT (goal, topic_id) DO NOTHING;

INSERT INTO
  topic_goal_priority (goal, topic_id)
SELECT
  'HOBBY',
  id
FROM
  topics
WHERE
  title IN (
    'Sports & Entertainment',
    'Arts & Literature',
    'Nature & Environment',
    'History & Culture',
    'Colors & Shapes',
    'Philosophy & Thinking'
  ) ON CONFLICT (goal, topic_id) DO NOTHING;