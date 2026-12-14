const { weeklyRankingKey, rankWeeklyEntries } = require("../utils/weekly-ranking");
require("../config/env");
const { Pool } = require("pg");
const { PROBE_TIMEOUT_MS } = require("../constants/monitoring.constants");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: PROBE_TIMEOUT_MS, query_timeout: PROBE_TIMEOUT_MS * 3, statement_timeout: PROBE_TIMEOUT_MS * 3 });
pool.on("error", () => { console.warn("[Dashboard] Kết nối PostgreSQL nhàn rỗi gặp lỗi."); });
class DashboardRepository {
  async getDeliveryHealth() {
    const { rows } = await pool.query(`SELECT
      (SELECT count(*)::int FROM event_outbox WHERE sent_at IS NULL) AS "pendingEvents",
      (SELECT count(*)::int FROM event_outbox WHERE sent_at IS NULL AND attempts>0) AS "retryEvents",
      (SELECT extract(epoch FROM now()-min(created_at))::float FROM event_outbox WHERE sent_at IS NULL) AS "oldestEventSeconds",
      (SELECT count(*)::int FROM flashcard_mastery_rewards WHERE applied=FALSE) AS "pendingRewards"`);
    return rows[0];
  }
  async getOverview(days) {
    const { rows } = await pool.query(`
      WITH bounds AS (SELECT date_trunc('day', now() AT TIME ZONE 'UTC') - ($1::int - 1) * interval '1 day' AS start_day),
      events AS (
        SELECT user_id, completed_at AS at, 'lesson' AS kind, NULL::numeric AS score FROM lesson_attempts
        UNION ALL SELECT user_id, submitted_at, 'exam', score FROM exam_results
        UNION ALL SELECT user_id, last_reviewed, 'card', NULL::numeric FROM flashcards WHERE last_reviewed IS NOT NULL
      ), recent AS (
        SELECT e.* FROM events e, bounds b WHERE e.at >= b.start_day AT TIME ZONE 'UTC' AND e.at <= now()
      ), topic_activity AS (
        SELECT t.id, t.title,
          (SELECT count(*) FROM lesson_attempts l, bounds b WHERE l.topic_id=t.id AND l.completed_at >= b.start_day AT TIME ZONE 'UTC' AND l.completed_at <= now()) AS lessons,
          (SELECT count(*) FROM exam_results r JOIN exams e ON e.id=r.exam_id, bounds b WHERE e.topic_id=t.id AND r.submitted_at >= b.start_day AT TIME ZONE 'UTC' AND r.submitted_at <= now()) AS exams,
          (SELECT round(avg(r.score),2) FROM exam_results r JOIN exams e ON e.id=r.exam_id, bounds b WHERE e.topic_id=t.id AND r.submitted_at >= b.start_day AT TIME ZONE 'UTC' AND r.submitted_at <= now()) AS "averageScore"
        FROM topics t
      ), dates AS (
        SELECT generate_series((SELECT start_day FROM bounds), date_trunc('day', now() AT TIME ZONE 'UTC'), interval '1 day') AS day
      )
      SELECT json_build_object(
        'totals', json_build_object(
          'users', (SELECT count(*) FROM users),
          'students', (SELECT count(*) FROM users u JOIN roles r ON r.id=u.role_id WHERE r.code='STUDENT'),
          'admins', (SELECT count(*) FROM users u JOIN roles r ON r.id=u.role_id WHERE r.code='ADMIN'),
          'newUsers', (SELECT count(*) FROM users, bounds WHERE created_at >= start_day AT TIME ZONE 'UTC' AND created_at <= now()),
          'topicExams', (SELECT count(*) FROM exams WHERE exam_type='TOPIC'),
          'placementExams', (SELECT count(*) FROM exams WHERE exam_type='PLACEMENT')
        ),
        'activity', json_build_object(
          'activeLearners', (SELECT count(DISTINCT e.user_id) FROM recent e JOIN users u ON u.id=e.user_id JOIN roles r ON r.id=u.role_id WHERE r.code='STUDENT'),
          'lessons', (SELECT count(*) FROM recent WHERE kind='lesson'),
          'exams', (SELECT count(*) FROM recent WHERE kind='exam'),
          'reviewedCards', (SELECT count(*) FROM recent WHERE kind='card'),
          'averageScore', (SELECT round(avg(score),2) FROM recent WHERE kind='exam'),
          'activeSessions', (SELECT count(*) FROM exam_sessions s JOIN exams e ON e.id=s.exam_id WHERE s.status='IN_PROGRESS' AND s.started_at + e.duration * interval '1 minute' >= now()),
          'cancelledSessions', (SELECT count(*) FROM exam_sessions, bounds WHERE status='CANCELLED' AND submitted_at >= start_day AT TIME ZONE 'UTC' AND submitted_at <= now())
        ),
        'popularTopics', (SELECT coalesce(json_agg(row_to_json(p)), '[]'::json) FROM (SELECT * FROM topic_activity WHERE lessons+exams>0 ORDER BY lessons+exams DESC, id LIMIT 5) p),
        'lowScoreTopics', (SELECT coalesce(json_agg(row_to_json(p)), '[]'::json) FROM (SELECT * FROM topic_activity WHERE exams>0 ORDER BY "averageScore", id LIMIT 5) p),
        'daily', (SELECT json_agg(row_data ORDER BY day) FROM (
          SELECT d.day, json_build_object('date',to_char(d.day,'YYYY-MM-DD'),
            'lessons',count(r.kind) FILTER(WHERE r.kind='lesson'),
            'exams',count(r.kind) FILTER(WHERE r.kind='exam'),
            'reviewedCards',count(r.kind) FILTER(WHERE r.kind='card')) AS row_data
          FROM dates d LEFT JOIN recent r ON (r.at AT TIME ZONE 'UTC')::date=d.day::date GROUP BY d.day
        ) series)
      ) AS data`, [days]);
    return rows[0].data;
  }
  async getCommunity(days) {
    const { rows } = await pool.query(`
      WITH students AS (SELECT u.* FROM users u JOIN roles r ON r.id=u.role_id WHERE r.code='STUDENT'),
      bounds AS (SELECT date_trunc('day',now() AT TIME ZONE 'UTC') - ($1::int-1)*interval '1 day' AS start_day),
      numbered AS (SELECT s.*, activity_date - (row_number() OVER(PARTITION BY user_id ORDER BY activity_date))::int AS island FROM streak_logs s JOIN students u ON u.id=s.user_id),
      runs AS (SELECT user_id,min(activity_date) AS start_date,max(activity_date) AS end_date,count(*)::int AS days FROM numbered GROUP BY user_id,island),
      latest AS (SELECT DISTINCT ON(user_id) user_id,timezone_offset FROM streak_logs ORDER BY user_id,activity_date DESC),
      current_runs AS (SELECT r.*,u.username FROM runs r JOIN students u ON u.id=r.user_id JOIN latest l ON l.user_id=r.user_id WHERE r.end_date >= (now() AT TIME ZONE 'UTC' + l.timezone_offset*interval '1 minute')::date-1),
      activity AS (SELECT user_id,completed_at AS at,topic_id FROM lesson_attempts UNION ALL SELECT r.user_id,r.submitted_at,e.topic_id FROM exam_results r JOIN exams e ON e.id=r.exam_id),
      recent AS (SELECT a.* FROM activity a,bounds b WHERE at>=b.start_day AT TIME ZONE 'UTC' AND at<=now()),
      goals AS (SELECT coalesce(learning_goal,'UNSET') AS code,count(*)::int AS count FROM students GROUP BY 1),
      tiers AS (SELECT coalesce(tier,'UNSET') AS code,count(*)::int AS count FROM students GROUP BY 1),
      scores AS (SELECT CASE WHEN score<2 THEN '0–<2' WHEN score<4 THEN '2–<4' WHEN score<6 THEN '4–<6' WHEN score<8 THEN '6–<8' ELSE '8–10' END AS code,count(*)::int AS count FROM exam_results r JOIN students u ON u.id=r.user_id,bounds b WHERE submitted_at>=b.start_day AT TIME ZONE 'UTC' AND submitted_at<=now() GROUP BY 1)
      SELECT json_build_object(
        'goals',(SELECT coalesce(json_agg(goals),'[]') FROM goals),
        'tiers',(SELECT coalesce(json_agg(tiers),'[]') FROM tiers),
        'scores',(SELECT coalesce(json_agg(scores ORDER BY code),'[]') FROM scores),
        'studiedToday',(SELECT count(DISTINCT s.user_id) FROM streak_logs s JOIN students u ON u.id=s.user_id JOIN latest l ON l.user_id=s.user_id WHERE s.activity_date=(now() AT TIME ZONE 'UTC'+l.timezone_offset*interval '1 minute')::date),
        'currentStreaks',(SELECT coalesce(json_agg(x),'[]') FROM (SELECT user_id,username,days,end_date FROM current_runs ORDER BY days DESC,user_id LIMIT 5) x),
        'recordStreaks',(SELECT coalesce(json_agg(x),'[]') FROM (SELECT r.user_id,u.username,r.days,r.end_date FROM runs r JOIN students u ON u.id=r.user_id ORDER BY days DESC,end_date DESC,user_id LIMIT 5) x),
        'popularTopics',(SELECT coalesce(json_agg(x),'[]') FROM (SELECT t.id,t.title,count(DISTINCT a.user_id)::int AS learners,count(*)::int AS sessions FROM recent a JOIN students u ON u.id=a.user_id JOIN topics t ON t.id=a.topic_id GROUP BY t.id,t.title ORDER BY learners DESC,sessions DESC,t.id LIMIT 5) x)
      ) AS data`, [days]);
    return rows[0].data;
  }
  async getLeaderboard() {
    const redis = require('../config/redis');
    if (!redis.isReady) return null;
    try {
      const weekKey = weeklyRankingKey();
      const entries = await redis.zRangeWithScores(weekKey, 0, -1, { REV: true });
      const ids = entries.map(item => Number(item.value)).filter(Number.isSafeInteger);
      if (!ids.length) return [];
      const { rows } = await pool.query("SELECT u.id,u.username FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=ANY($1::int[]) AND r.code='STUDENT'", [ids]);
      const names = new Map(rows.map(user => [user.id,user.username]));
      const students = entries.filter(item => names.has(Number(item.value)));
      const ranked = await rankWeeklyEntries(students, weekKey, pool);
      return ranked.slice(0, 5).map(item => ({
        rank: item.rank,
        userId: Number(item.value),
        username: names.get(Number(item.value)),
        exp: Math.round(item.score),
      }));
    } catch { return null; }
  }
  async getLearningDetails(days) {
    const { rows } = await pool.query(`
      WITH students AS (SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE r.code='STUDENT'),
      bounds AS (SELECT date_trunc('day',now() AT TIME ZONE 'UTC')-($1::int-1)*interval '1 day' AS start_day),
      cards AS (SELECT f.* FROM flashcards f JOIN students u ON u.id=f.user_id),
      lessons AS (SELECT a.* FROM lesson_attempts a JOIN students u ON u.id=a.user_id,bounds b WHERE a.completed_at>=b.start_day AT TIME ZONE 'UTC' AND a.completed_at<=now()),
      results AS (SELECT e.topic_id,r.score,r.user_id FROM exam_results r JOIN exams e ON e.id=r.exam_id JOIN students u ON u.id=r.user_id,bounds b WHERE r.submitted_at>=b.start_day AT TIME ZONE 'UTC' AND r.submitted_at<=now())
      SELECT json_build_object(
        'lessons',json_build_object('completed',(SELECT count(*) FROM lessons),'learners',(SELECT count(DISTINCT user_id) FROM lessons),'activeSessions',(SELECT count(*) FROM lesson_sessions s JOIN students u ON u.id=s.user_id WHERE s.completed_at IS NULL)),
        'lessonTopics',(SELECT coalesce(json_agg(x),'[]') FROM (SELECT t.id,t.title,count(*)::int AS completed,count(DISTINCT l.user_id)::int AS learners FROM lessons l JOIN topics t ON t.id=l.topic_id GROUP BY t.id,t.title ORDER BY learners DESC,completed DESC,t.id LIMIT 5) x),
        'pathCoverage',(SELECT coalesce(json_agg(x),'[]') FROM (SELECT g.goal,count(DISTINCT g.topic_id)::int AS topics FROM topic_goal_priority g GROUP BY g.goal ORDER BY g.goal) x),
        'topicScores',(SELECT coalesce(json_agg(x),'[]') FROM (SELECT t.id,t.title,count(*)::int AS attempts,count(DISTINCT r.user_id)::int AS learners,round(avg(r.score),2) AS average FROM results r JOIN topics t ON t.id=r.topic_id GROUP BY t.id,t.title ORDER BY average,t.id LIMIT 5) x),
        'vocabulary',json_build_object('mastered',(SELECT count(*) FROM cards WHERE status='MASTERED'),'learning',(SELECT count(*) FROM cards WHERE status='LEARNING'),'dueLearners',(SELECT count(DISTINCT user_id) FROM cards WHERE status<>'MASTERED' AND next_review_at<=now()),'newMastery',(SELECT count(*) FROM flashcard_mastery_rewards m JOIN students u ON u.id=m.user_id,bounds b WHERE m.exp>0 AND m.created_at>=b.start_day AT TIME ZONE 'UTC' AND m.created_at<=now())),
        'vocabularyTopics',(SELECT coalesce(json_agg(x),'[]') FROM (SELECT t.id,t.title,count(DISTINCT f.user_id)::int AS learners,count(*) FILTER(WHERE f.status='MASTERED')::int AS mastered,count(*) FILTER(WHERE f.status='LEARNING')::int AS learning FROM cards f JOIN topics t ON t.id=f.topic_id GROUP BY t.id,t.title ORDER BY learners DESC,t.id LIMIT 5) x)
      ) AS data`, [days]);
    return rows[0].data;
  }
  async probe() {
    await pool.query({ text: "SELECT 1", query_timeout: PROBE_TIMEOUT_MS, statement_timeout: PROBE_TIMEOUT_MS });
  }
  async close() { await pool.end(); }
}
module.exports = new DashboardRepository();
