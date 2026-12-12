const withTransaction = require("./transaction");
const { shuffleQuestionOptions } = require("../utils/lesson-option-order");
const { OPTION_LETTERS } = require("../constants/lesson.constants");
const {
  mapSeries
} = require("../utils/async-series");
const db = require("../config/db");
class WordQuestionRepository {
  async findByWordIds(wordIds) {
    if (!wordIds || wordIds.length === 0) return [];
    const sql = `
      SELECT id, word_id, question_text, option_a, option_b, option_c, option_d, correct_option
      FROM word_questions
      WHERE word_id = ANY($1::int[]);
    `;
    const {
      rows
    } = await db.query(sql, [wordIds]);
    return rows;
  }
  async findByIdsAndTopic(questionIds, topicId) {
    if (!questionIds || questionIds.length === 0) return [];
    const sql = `
      SELECT wq.id, wq.word_id, wq.question_text,
             wq.option_a, wq.option_b, wq.option_c, wq.option_d, wq.correct_option
      FROM word_questions wq
      JOIN words w ON w.id = wq.word_id
      WHERE wq.id = ANY($1::int[]) AND w.topic_id = $2
      ORDER BY array_position($1::int[], wq.id);
    `;
    const {
      rows
    } = await db.query(sql, [questionIds, topicId]);
    return rows;
  }
  async saveBatch(questions) {
    if (!questions || questions.length === 0) return [];
    const results = [];
    await mapSeries(questions, async question => {
      const q = shuffleQuestionOptions(question);
      const sql = `
        INSERT INTO word_questions (word_id, question_text, option_a, option_b, option_c, option_d, correct_option)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id;
      `;
      const {
        rows
      } = await db.query(sql, [q.wordId, q.questionText, q.optionA, q.optionB, q.optionC, q.optionD, q.correctOption]);
      results.push({
        ...q,
        id: rows[0].id
      });
    });
    return results;
  }
  async randomizeBankOptions() {
    return withTransaction(async client => {
      await client.query("LOCK TABLE lesson_sessions, word_questions IN SHARE ROW EXCLUSIVE MODE");
      const { rows: bank } = await client.query("SELECT * FROM word_questions ORDER BY id");
      const byId = new Map(bank.map(question => [question.id, question]));
      const { rows: sessions } = await client.query("SELECT id,lesson FROM lesson_sessions WHERE NOT (lesson ? '_answerKey')");
      let preserved = 0;
      for (const session of sessions) {
        const answerKey = {};
        for (const question of session.lesson.questions) {
          const original = byId.get(question.id);
          if (!original) throw new Error("Cannot preserve lesson session answer key");
          const correct = original[`option_${original.correct_option.toLowerCase()}`];
          const matches = OPTION_LETTERS.filter(letter => question[`option${letter}`] === correct);
          if (matches.length !== 1) throw new Error("Ambiguous lesson session answer key");
          answerKey[question.id] = matches[0];
        }
        await client.query("UPDATE lesson_sessions SET lesson=$2 WHERE id=$1", [session.id, JSON.stringify({ ...session.lesson, _answerKey: answerKey })]);
        preserved++;
      }
      const distribution = Object.fromEntries(OPTION_LETTERS.map(letter => [letter, 0]));
      for (const question of bank) {
        const shuffled = shuffleQuestionOptions({ correctOption: question.correct_option, optionA: question.option_a, optionB: question.option_b, optionC: question.option_c, optionD: question.option_d });
        await client.query("UPDATE word_questions SET option_a=$2,option_b=$3,option_c=$4,option_d=$5,correct_option=$6 WHERE id=$1", [question.id, shuffled.optionA, shuffled.optionB, shuffled.optionC, shuffled.optionD, shuffled.correctOption]);
        distribution[shuffled.correctOption]++;
      }
      return { questions: bank.length, preservedSessions: preserved, distribution };
    });
  }
  async findWordsWithoutQuestions(topicId, limit = 10) {
    const sql = `
      SELECT w.id, w.word, w.meaning_vi, w.pronunciation
      FROM words w
      LEFT JOIN word_questions wq ON wq.word_id = w.id
      WHERE w.topic_id = $1 AND wq.id IS NULL
      LIMIT $2;
    `;
    const {
      rows
    } = await db.query(sql, [topicId, limit]);
    return rows;
  }
}
module.exports = new WordQuestionRepository();
