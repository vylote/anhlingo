const db = require("../config/db");

class LessonRepository {
  async getActiveSession(userId, topicId) {
    const { rows } = await db.query("SELECT * FROM lesson_sessions WHERE user_id=$1 AND topic_id=$2 AND completed_at IS NULL", [userId, topicId]);
    return rows[0];
  }
  async getSession(userId, topicId, id) {
    const { rows } = await db.query("SELECT * FROM lesson_sessions WHERE user_id=$1 AND topic_id=$2 AND id=$3", [userId, topicId, id]);
    return rows[0];
  }
  async createSession(userId, topicId, lesson) {
    await db.query("INSERT INTO lesson_sessions(user_id,topic_id,lesson) VALUES($1,$2,$3) ON CONFLICT (user_id,topic_id) WHERE completed_at IS NULL DO NOTHING", [userId, topicId, JSON.stringify(lesson)]);
    return this.getActiveSession(userId, topicId);
  }
  async updateUnansweredOptions(session, lesson) {
    const { rows } = await db.query("UPDATE lesson_sessions SET lesson=$5,revision=revision+1,updated_at=NOW() WHERE id=$1 AND user_id=$2 AND topic_id=$3 AND revision=$4 AND completed_at IS NULL AND NOT (lesson ? '_answerKey') AND COALESCE(progress->>'phase','learn')='learn' AND COALESCE(progress->'quizAnswers','{}'::jsonb)='{}'::jsonb RETURNING *", [session.id,session.user_id,session.topic_id,session.revision,JSON.stringify(lesson)]);
    return rows[0];
  }
  async saveProgress(userId, topicId, id, revision, progress) {
    const { rows } = await db.query("UPDATE lesson_sessions SET progress=$5, revision=revision+1, updated_at=NOW() WHERE user_id=$1 AND topic_id=$2 AND id=$3 AND revision=$4 AND completed_at IS NULL RETURNING *", [userId,topicId,id,revision,JSON.stringify(progress)]);
    return rows[0];
  }
  async finishSession({ userId, topicId, sessionId, quizScore, pronunciationScore, outboxEvents = [] }) {
    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query("SELECT * FROM lesson_sessions WHERE id=$1 AND user_id=$2 AND topic_id=$3 FOR UPDATE", [sessionId,userId,topicId]);
      const session = rows[0];
      if (!session) throw new Error("Lesson session unavailable");
      if (session.completed_at) { await client.query("COMMIT"); return { ...session.result, replayed: true }; }
      const saved = await client.query("INSERT INTO lesson_attempts(user_id,topic_id,quiz_score,pronunciation_score) VALUES($1,$2,$3,$4) RETURNING completed_at", [userId,topicId,quizScore,pronunciationScore]);
      const result = { quizScore, pronunciationScore, combinedScore: Math.round((quizScore+pronunciationScore)*50)/100, completedAt: saved.rows[0].completed_at };
      await client.query("UPDATE lesson_sessions SET result=$2, completed_at=NOW(), revision=revision+1, updated_at=NOW() WHERE id=$1", [sessionId,JSON.stringify(result)]);
      await require("./event-outbox.repository").enqueueWithin(client, outboxEvents);
      await client.query("COMMIT");
      return result;
    } catch (error) { await client.query("ROLLBACK"); throw error; }
    finally { client.release(); }
  }

  async saveAttempt({ userId, topicId, quizScore, pronunciationScore }) {
    const sql = `
      INSERT INTO lesson_attempts (user_id, topic_id, quiz_score, pronunciation_score)
      VALUES ($1, $2, $3, $4)
      RETURNING id, completed_at;
    `;
    const { rows } = await db.query(sql, [
      userId,
      topicId,
      quizScore,
      pronunciationScore,
    ]);
    return rows[0];
  }

  async findBestScoreForTopic(userId, topicId) {
    const sql = `
      SELECT MAX((quiz_score + pronunciation_score) / 2) AS best_combined_score
      FROM lesson_attempts
      WHERE user_id = $1 AND topic_id = $2;
    `;
    const { rows } = await db.query(sql, [userId, topicId]);
    return rows[0]?.best_combined_score !== null
      ? Number(rows[0].best_combined_score)
      : null;
  }
}

module.exports = new LessonRepository();
