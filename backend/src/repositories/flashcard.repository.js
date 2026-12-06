const withTransaction = require("./transaction");
const wordRepository = require("./word.repository");
const db = require("../config/db");
const Flashcard = require("../models/flashcard.model");
const Word = require("../models/word.model");
class FlashcardRepository {

  async bulkInsertNew(userId, topicId, wordItems, client = db) {
    for (const w of wordItems) {
      await client.query(`INSERT INTO flashcards (user_id, word_id, topic_id, status)
         VALUES ($1, $2, $3, 'NEW')
         ON CONFLICT (user_id, word_id) DO NOTHING;`, [userId, w.id, topicId]);
    }
  }
  async findByUser(userId) {
    const sql = `
      SELECT f.id, f.user_id, f.word_id, f.topic_id, f.status, f.last_reviewed,
             w.word, w.pronunciation, w.part_of_speech, w.meaning_vi
      FROM flashcards f
      JOIN words w ON w.id = f.word_id
      WHERE f.user_id = $1
      ORDER BY f.id ASC;
    `;
    const {
      rows
    } = await db.query(sql, [userId]);
    return this._mapRows(rows);
  }
  async findByUserAndTopic(userId, topicId, client = db) {
    const sql = `
    SELECT f.id, f.user_id, f.word_id, f.topic_id, f.status, f.last_reviewed,
           w.word, w.pronunciation, w.part_of_speech, w.meaning_vi
    FROM flashcards f
    JOIN words w ON w.id = f.word_id
    WHERE f.user_id = $1 AND f.topic_id = $2 AND f.status != 'MASTERED'
    ORDER BY f.id ASC;
  `;
    const {
      rows
    } = await client.query(sql, [userId, topicId]);
    return this._mapRows(rows);
  }
  async findAllByUserAndTopic(userId, topicId) {
    const sql = `
    SELECT f.id, f.user_id, f.word_id, f.topic_id, f.status, f.last_reviewed,
           w.word, w.pronunciation, w.part_of_speech, w.meaning_vi
    FROM flashcards f
    JOIN words w ON w.id = f.word_id
    WHERE f.user_id = $1 AND f.topic_id = $2
    ORDER BY f.id ASC;
  `;
    const {
      rows
    } = await db.query(sql, [userId, topicId]);
    return this._mapRows(rows);
  }
  async updateStatus(id, userId, status) {
    const sql = `
      UPDATE flashcards
      SET status = $1, last_reviewed = CURRENT_TIMESTAMP
      WHERE id = $2 AND user_id = $3
      RETURNING id, user_id, word_id, topic_id, status, last_reviewed;
    `;
    const {
      rows
    } = await db.query(sql, [status, id, userId]);
    return rows[0] ? new Flashcard(rows[0]) : null;
  }
  async upsertFailedWordFlashcard(userId, wordId, topicId) {
    const sql = `
      INSERT INTO flashcards (user_id, word_id, topic_id, status, last_reviewed)
      VALUES ($1, $2, $3, 'LEARNING', CURRENT_TIMESTAMP)
      ON CONFLICT (user_id, word_id)
      DO UPDATE SET status = 'LEARNING', last_reviewed = CURRENT_TIMESTAMP
      RETURNING id, user_id, word_id, topic_id, status, last_reviewed;
    `;
    const {
      rows
    } = await db.query(sql, [userId, wordId, topicId]);
    return rows[0] ? new Flashcard(rows[0]) : null;
  }
  async deleteById(id, userId) {
    const sql = `DELETE FROM flashcards WHERE id = $1 AND user_id = $2 RETURNING id;`;
    const {
      rows
    } = await db.query(sql, [id, userId]);
    return rows.length > 0;
  }
  async countTodayMastered(userId, timezoneOffsetMinutes) {
    const sql = `
      SELECT COUNT(*)
      FROM flashcards
      WHERE user_id = $1
        AND status = 'MASTERED'
        AND last_reviewed IS NOT NULL
        AND (last_reviewed AT TIME ZONE 'UTC' + ($2 * INTERVAL '1 minute'))::date =
            (CURRENT_TIMESTAMP AT TIME ZONE 'UTC' + ($2 * INTERVAL '1 minute'))::date;
    `;
    const {
      rows
    } = await db.query(sql, [userId, timezoneOffsetMinutes]);
    return parseInt(rows[0].count, 10);
  }
  _mapRows(rows) {
    return rows.map(row => new Flashcard({
      id: row.id,
      user_id: row.user_id,
      word_id: row.word_id,
      topic_id: row.topic_id,
      status: row.status,
      last_reviewed: row.last_reviewed,
      created_at: row.created_at,
      word: new Word({
        id: row.word_id,
        word: row.word,
        pronunciation: row.pronunciation,
        part_of_speech: row.part_of_speech,
        meaning_vi: row.meaning_vi,
        isExternal: false
      })
    }));
  }

  async findOrCreateUnmasteredSet(userId, topicId, limit) {
    return withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock($1::int, $2::int)", [userId, topicId]);
      let current = await this.findByUserAndTopic(userId, topicId, client);
      if (current.length === 0) {
        const words = await wordRepository.findRandomByTopicExcludingOwned(topicId, userId, limit, client);
        if (words.length > 0) {
          await this.bulkInsertNew(userId, topicId, words, client);
          current = await this.findByUserAndTopic(userId, topicId, client);
        }
      }
      return current;
    });
  }
}
module.exports = new FlashcardRepository();
