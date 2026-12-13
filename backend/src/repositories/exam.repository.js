const {
  mapSeries
} = require("../utils/async-series");
const DEFAULT_LIST_ORDER = require("../../../shared/list-order.json");
const withTransaction = require("./transaction");
const {
  safeErrorSummary
} = require("../utils/safe-error");
const db = require("../config/db");
const {
  Exam,
  ExamQuestionSafe
} = require("../models/exam.model");
db.query(`
  CREATE UNIQUE INDEX IF NOT EXISTS uq_active_exam_session
  ON exam_sessions (user_id, exam_id)
  WHERE status = 'IN_PROGRESS';
`).catch(err => {
  console.error("Lỗi khởi tạo index uq_active_exam_session:", safeErrorSummary(err));
});
class ExamRepository {
  async search({
    topicId,
    title,
    duration,
    page,
    pageSize
  }) {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    if (topicId) {
      conditions.push(`e.topic_id = $${paramIndex++}`);
      params.push(topicId);
    }
    if (title) {
      conditions.push(`e.title ILIKE $${paramIndex++}`);
      params.push(`%${title}%`);
    }
    if (duration) {
      conditions.push(`e.duration = $${paramIndex++}`);
      params.push(duration);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const countSql = `
    SELECT COUNT(*) AS total
    FROM exams e
    ${whereClause};
  `;
    const countResult = await db.query(countSql, params);
    const totalElements = Number(countResult.rows[0].total);
    const offset = (page - 1) * pageSize;
    const dataSql = `
    SELECT e.id, e.topic_id, e.title, e.duration, COUNT(q.id) AS question_count
    FROM exams e
    LEFT JOIN questions q ON q.exam_id = e.id
    ${whereClause}
    GROUP BY e.id
    ORDER BY e.id ASC
    LIMIT $${paramIndex++} OFFSET $${paramIndex++};
  `;
    const dataParams = [...params, pageSize, offset];
    const {
      rows
    } = await db.query(dataSql, dataParams);
    return {
      exams: rows.map(row => new Exam(row)),
      totalElements
    };
  }
  async findById(examId) {
    const sql = `
    SELECT e.id, e.topic_id, e.title, e.duration, e.exam_type, COUNT(q.id) AS question_count
    FROM exams e
    LEFT JOIN questions q ON q.exam_id = e.id
    WHERE e.id = $1
    GROUP BY e.id;
  `;
    const {
      rows
    } = await db.query(sql, [examId]);
    return rows[0] ? new Exam(rows[0]) : null;
  }
  async countQuestions(examId) {
    const sql = `SELECT COUNT(*) AS total FROM questions WHERE exam_id = $1;`;
    const {
      rows
    } = await db.query(sql, [examId]);
    return Number(rows[0].total);
  }
  async findQuestionsSafePage(examId, page, pageSize) {
    const offset = (page - 1) * pageSize;
    const sql = `
    SELECT id, question_type, question_text, option_a, option_b, option_c, option_d,
           CASE WHEN question_type = 'MULTIPLE_CHOICE' THEN cardinality(string_to_array(correct_option, ',')) ELSE NULL END AS selection_count
    FROM questions
    WHERE exam_id = $1
    ORDER BY id ASC
    LIMIT $2 OFFSET $3;
  `;
    const {
      rows
    } = await db.query(sql, [examId, pageSize, offset]);
    return rows.map(row => new ExamQuestionSafe(row));
  }
  async findQuestionsWithAnswer(examId) {
    const sql = `
      SELECT id, question_text, option_a, option_b, option_c, option_d, question_type, accepted_answers, correct_option
      FROM questions
      WHERE exam_id = $1
      ORDER BY id ASC;
    `;
    const {
      rows
    } = await db.query(sql, [examId]);
    return rows;
  }
  async createSession(userId, examId) {
    const sql = `
      INSERT INTO exam_sessions (exam_id, user_id, status)
      VALUES ($1, $2, 'IN_PROGRESS')
      ON CONFLICT (user_id, exam_id) WHERE status = 'IN_PROGRESS'
      DO UPDATE SET exam_id = EXCLUDED.exam_id
      RETURNING id, exam_id, user_id, started_at, status;
    `;
    const {
      rows
    } = await db.query(sql, [examId, userId]);
    return rows[0];
  }
  async findSessionById(sessionId, userId) {
    const sql = `
      SELECT id, exam_id, user_id, started_at, submitted_at, status
      FROM exam_sessions
      WHERE id = $1 AND user_id = $2;
    `;
    const {
      rows
    } = await db.query(sql, [sessionId, userId]);
    return rows[0] || null;
  }
  async markSessionSubmitted(sessionId, client = db) {
    const sql = `
      UPDATE exam_sessions
      SET status = 'SUBMITTED', submitted_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING submitted_at;
    `;
    const {
      rows
    } = await client.query(sql, [sessionId]);
    return rows[0].submitted_at;
  }
  async insertAnswers({
    sessionId,
    answers
  }, client = db) {
    await mapSeries(answers, async a => {
      await client.query(`INSERT INTO exam_answers (session_id, question_id, selected_option)
         VALUES ($1, $2, $3)
         ON CONFLICT (session_id, question_id) DO UPDATE SET selected_option = EXCLUDED.selected_option;`, [sessionId, a.question_id, a.selected_option || null]);
    });
  }
  async insertResult({
    userId,
    examId,
    sessionId,
    score,
    timeSpent
  }, client = db) {
    const sql = `
      INSERT INTO exam_results (user_id, exam_id, session_id, score, time_spent)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id;
    `;
    const {
      rows
    } = await client.query(sql, [userId, examId, sessionId, score, timeSpent]);
    return rows[0].id;
  }
  async findHistoryByUser(userId) {
    const sql = `
      SELECT r.id, r.exam_id, e.title AS exam_title, r.score, r.time_spent, r.submitted_at
      FROM exam_results r
      JOIN exams e ON e.id = r.exam_id
      WHERE r.user_id = $1
      ORDER BY r.id ASC;
    `;
    const {
      rows
    } = await db.query(sql, [userId]);
    return rows;
  }
  async findReusableQuestionsByTopic(topicId) {
    const {
      rows
    } = await db.query(`SELECT DISTINCT q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.question_type, q.accepted_answers, q.correct_option
       FROM questions q JOIN exams e ON e.id = q.exam_id
       WHERE e.topic_id = $1 AND e.exam_type = 'TOPIC'`, [topicId]);
    return rows;
  }
  async findResultBySessionId(userId, sessionId) {
    const {
      rows
    } = await db.query("SELECT id FROM exam_results WHERE user_id = $1 AND session_id = $2 LIMIT 1", [userId, sessionId]);
    return rows[0] ? this.findHistoryDetail(userId, rows[0].id) : null;
  }
  async findHistoryDetail(userId, resultId) {
    const {
      rows
    } = await db.query(`
      SELECT r.id, r.exam_id, e.title AS exam_title, r.score, r.time_spent, r.submitted_at,
             s.id AS session_id,
             CASE WHEN s.id IS NULL THEN NULL ELSE COALESCE(details.review, '[]'::json) END AS review
      FROM exam_results r
      JOIN exams e ON e.id = r.exam_id
      LEFT JOIN exam_sessions s ON s.id = r.session_id AND s.user_id = r.user_id
        AND s.exam_id = r.exam_id AND s.status = 'SUBMITTED'
      LEFT JOIN LATERAL (
        SELECT json_agg(json_build_object(
          'question_id', q.id, 'question_text', q.question_text, 'option_a', q.option_a,
          'option_b', q.option_b, 'option_c', q.option_c, 'option_d', q.option_d,
          'question_type', q.question_type, 'accepted_answers', q.accepted_answers, 'correct_option', q.correct_option, 'selected_option', a.selected_option
        ) ORDER BY q.id) AS review
        FROM questions q
        LEFT JOIN exam_answers a ON a.question_id = q.id AND a.session_id = s.id
        WHERE s.id IS NOT NULL AND q.exam_id = r.exam_id
      ) details ON true
      WHERE r.id = $1 AND r.user_id = $2
    `, [resultId, userId]);
    return rows[0] || null;
  }
  async findActiveSession(userId, examId) {
    const sql = `
    SELECT id, exam_id, user_id, started_at, status
    FROM exam_sessions
    WHERE user_id = $1 AND exam_id = $2 AND status = 'IN_PROGRESS'
    LIMIT 1;
  `;
    const {
      rows
    } = await db.query(sql, [userId, examId]);
    return rows[0] || null;
  }
  async cancelSession(sessionId, userId) {
    const sql = `
    UPDATE exam_sessions
    SET status = 'CANCELLED', submitted_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND user_id = $2 AND status = 'IN_PROGRESS'
    RETURNING id;
  `;
    const {
      rows
    } = await db.query(sql, [sessionId, userId]);
    return rows.length > 0;
  }
  async getClient() {
    return db.pool.connect();
  }
  async findBestScoreByType(userId, examType) {
    const sql = `
    SELECT MAX(er.score) AS best_score
    FROM exam_results er
    JOIN exams e ON e.id = er.exam_id
    WHERE er.user_id = $1 AND e.exam_type = $2;
  `;
    const {
      rows
    } = await db.query(sql, [userId, examType]);
    return rows[0]?.best_score !== null ? Number(rows[0].best_score) : null;
  }
  async findByType(examType) {
    const sql = `
    SELECT e.id, e.topic_id, e.title, e.duration, e.exam_type, COUNT(q.id) AS question_count
    FROM exams e
    LEFT JOIN questions q ON q.exam_id = e.id
    WHERE e.exam_type = $1
    GROUP BY e.id
    ORDER BY e.created_at DESC
    LIMIT 1;
  `;
    const {
      rows
    } = await db.query(sql, [examType]);
    return rows[0] ? new Exam(rows[0]) : null;
  }
  async findQuestionsForTopicLesson(topicId, limit = 5) {
    const sql = `
    SELECT q.id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.question_type, q.accepted_answers, q.correct_option
    FROM questions q
    JOIN exams e ON e.id = q.exam_id
    WHERE e.topic_id = $1 AND e.exam_type = 'TOPIC'
    ORDER BY RANDOM()
    LIMIT $2;
  `;
    const {
      rows
    } = await db.query(sql, [topicId, limit]);
    return rows;
  }
  async findQuestionsByIds(questionIds) {
    if (questionIds.length === 0) return [];
    const sql = `
    SELECT id, question_text, option_a, option_b, option_c, option_d, question_type, accepted_answers, correct_option
    FROM questions
    WHERE id = ANY($1::int[]);
  `;
    const {
      rows
    } = await db.query(sql, [questionIds]);
    return rows;
  }
  async findQuestionsByIdsAndTopic(questionIds, topicId) {
    if (!questionIds || questionIds.length === 0) return [];
    const sql = `
      SELECT q.id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.question_type, q.accepted_answers, q.correct_option
      FROM questions q
      JOIN exams e ON e.id = q.exam_id
      WHERE q.id = ANY($1::int[]) AND e.topic_id = $2 AND e.exam_type = 'TOPIC';
    `;
    const {
      rows
    } = await db.query(sql, [questionIds, topicId]);
    return rows;
  }
  async findManagedPage({
    page = 1,
    limit = 10,
    search = "",
    createdDays,
    topicId = "ALL",
    examType = "ALL",
    sortBy = DEFAULT_LIST_ORDER.sortBy,
    order = DEFAULT_LIST_ORDER.order
  }) {
    const columns = {
      id: "e.id",
      question_count: "question_count",
      duration: "e.duration",
      created_at: "e.created_at"
    };
    const sortColumn = Object.hasOwn(columns, sortBy) ? columns[sortBy] : columns.id;
    const direction = order === "desc" ? "DESC" : "ASC";
    const idTieBreaker = sortColumn === columns.id ? "" : ", e.id ASC";
    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Number.parseInt(limit, 10) || 10);
    const offset = (pageNum - 1) * limitNum;
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    if (search?.trim()) {
      conditions.push(`(e.title ILIKE $${paramIndex} OR t.title ILIKE $${paramIndex} OR e.id::text = $${paramIndex + 1})`);
      params.push(`%${search.trim()}%`, search.trim());
      paramIndex += 2;
    }
    if (topicId && topicId !== "ALL") {
      conditions.push(`e.topic_id = $${paramIndex}`);
      params.push(Number.parseInt(topicId, 10));
      paramIndex++;
    }
    if (examType && examType !== "ALL") {
      conditions.push(`e.exam_type = $${paramIndex}`);
      params.push(examType);
      paramIndex++;
    }
    if (createdDays === "7" || createdDays === "30" || createdDays === "90") {
      conditions.push(`e.created_at >= CURRENT_TIMESTAMP - ($${paramIndex}::int * interval '1 day')`);
      params.push(Number(createdDays));
      paramIndex++;
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const countSql = `
      SELECT COUNT(*) AS total
      FROM exams e
      LEFT JOIN topics t ON e.topic_id = t.id
      ${whereClause}
    `;
    const countRes = await db.query(countSql, params);
    const total = Number.parseInt(countRes.rows[0]?.total || 0, 10);
    const dataSql = `
      SELECT
        e.id,
        e.topic_id,
        e.title,
        e.duration,
        e.exam_type,
        e.created_at,
        t.title AS topic_title,
        t.difficulty AS topic_difficulty,
        COUNT(q.id) AS question_count
      FROM exams e
      LEFT JOIN topics t ON e.topic_id = t.id
      LEFT JOIN questions q ON q.exam_id = e.id
      ${whereClause}
      GROUP BY e.id, t.title, t.difficulty
      ORDER BY ${sortColumn} ${direction} NULLS LAST${idTieBreaker}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    const dataParams = [...params, limitNum, offset];
    const {
      rows
    } = await db.query(dataSql, dataParams);
    return {
      exams: rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    };
  }
  async findManagedDetail(id) {
    const examSql = `
      SELECT
        e.id,
        e.topic_id,
        e.title,
        e.duration,
        e.exam_type,
        e.created_at,
        t.title AS topic_title,
        t.description AS topic_description,
        t.difficulty AS topic_difficulty
      FROM exams e
      LEFT JOIN topics t ON e.topic_id = t.id
      WHERE e.id = $1
      LIMIT 1
    `;
    const examRes = await db.query(examSql, [id]);
    if (examRes.rows.length === 0) {
      return null;
    }
    const questionsSql = `
      SELECT
        id,
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        question_type, accepted_answers, correct_option
      FROM questions
      WHERE exam_id = $1
      ORDER BY id ASC
    `;
    const questionsRes = await db.query(questionsSql, [id]);
    return {
      ...examRes.rows[0],
      questions: questionsRes.rows,
      question_count: questionsRes.rows.length
    };
  }
  async deleteWithRelations(id) {
    return withTransaction(async client => {
      const existing = await client.query("SELECT id, title FROM exams WHERE id = $1 FOR UPDATE", [id]);
      if (!existing.rows.length) return null;
      await client.query("DELETE FROM exam_answers WHERE session_id IN (SELECT id FROM exam_sessions WHERE exam_id = $1)", [id]);
      await client.query("DELETE FROM exam_results WHERE exam_id = $1", [id]);
      await client.query("DELETE FROM exam_sessions WHERE exam_id = $1", [id]);
      await client.query("DELETE FROM questions WHERE exam_id = $1", [id]);
      const result = await client.query("DELETE FROM exams WHERE id = $1 RETURNING id, title", [id]);
      return result.rows[0] || null;
    });
  }
  async createWithQuestions({
    topicId,
    title,
    duration,
    examType,
    questions
  }) {
    return withTransaction(async client => {
      const result = await client.query("INSERT INTO exams (topic_id, title, duration, exam_type) VALUES ($1, $2, $3, $4) RETURNING id", [topicId, title, duration, examType]);
      const examId = result.rows[0].id;
      await mapSeries(questions, async question => {
        await client.query("INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, question_type, accepted_answers, correct_option) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)", [examId, question.question_text, question.option_a ?? "", question.option_b ?? "", question.option_c ?? "", question.option_d ?? "", question.question_type || "SINGLE_CHOICE", JSON.stringify(question.accepted_answers || []), question.correct_option]);
      });
      return examId;
    });
  }
  async saveSubmission({
    userId,
    examId,
    sessionId,
    answers,
    score,
    maxAllowedSeconds,
    outboxEvents = []
  }) {
    return withTransaction(async client => {
      const {
        rows
      } = await client.query(`
        SELECT id, started_at, status,
               FLOOR(EXTRACT(EPOCH FROM (clock_timestamp() - started_at)))::int AS elapsed_seconds
        FROM exam_sessions
        WHERE id = $1 AND user_id = $2 AND exam_id = $3
        FOR UPDATE;
      `, [sessionId, userId, examId]);
      const session = rows[0];
      if (!session) return {
        status: "NOT_FOUND"
      };
      if (session.status !== "IN_PROGRESS") {
        return {
          status: session.status === "SUBMITTED" ? "ALREADY_SUBMITTED" : session.status
        };
      }
      if (session.elapsed_seconds > maxAllowedSeconds) {
        await client.query(`
          UPDATE exam_sessions
          SET status = 'CANCELLED', submitted_at = CURRENT_TIMESTAMP
          WHERE id = $1 AND status = 'IN_PROGRESS';
        `, [sessionId]);
        return {
          status: "EXPIRED"
        };
      }
      const submittedAt = await this.markSessionSubmitted(sessionId, client);
      await this.insertAnswers({
        sessionId,
        answers
      }, client);
      const resultId = await this.insertResult({
        userId,
        examId,
        sessionId,
        score,
        timeSpent: session.elapsed_seconds
      }, client);
      await require("./event-outbox.repository").enqueueWithin(client, outboxEvents.map(event => ({ ...event, payload: { ...event.payload, timeSpentSeconds: session.elapsed_seconds, submittedAt } })));
      return {
        status: "SAVED",
        resultId,
        submittedAt,
        timeSpent: session.elapsed_seconds
      };
    });
  }
}
module.exports = new ExamRepository();
