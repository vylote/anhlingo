const withTransaction = require("./transaction");
const wordRepository = require("./word.repository");
const db = require("../config/db");
const Flashcard = require("../models/flashcard.model");
const Word = require("../models/word.model");
const { supermemo } = require("supermemo");
class FlashcardRepository {
  async bulkInsertNew(userId, topicId, wordItems, client = db) {
    for (const w of wordItems) {
      await client.query(
        `INSERT INTO flashcards (user_id, word_id, topic_id, status)
         VALUES ($1, $2, $3, 'NEW')
         ON CONFLICT (user_id, word_id) DO NOTHING;`,
        [userId, w.id, topicId],
      );
    }
  }
  async findByUser(userId) {
    const sql = `
            SELECT f.id, f.user_id, f.word_id, f.topic_id, f.status, f.last_reviewed,
              f.repetition, f.interval_days, f.ease_factor, f.next_review_at,
             w.word, w.pronunciation, w.part_of_speech, w.meaning_vi
      FROM flashcards f
      JOIN words w ON w.id = f.word_id
      WHERE f.user_id = $1
      ORDER BY f.id ASC;
    `;
    const { rows } = await db.query(sql, [userId]);
    return this._mapRows(rows);
  }
  async findByUserAndTopic(userId, topicId, client = db) {
    const sql = `
        SELECT f.id, f.user_id, f.word_id, f.topic_id, f.status, f.last_reviewed,
          f.repetition, f.interval_days, f.ease_factor, f.next_review_at,
           w.word, w.pronunciation, w.part_of_speech, w.meaning_vi
    FROM flashcards f
    JOIN words w ON w.id = f.word_id
        WHERE f.user_id = $1 AND f.topic_id = $2 AND f.status != 'MASTERED'
          AND (f.next_review_at IS NULL OR f.next_review_at <= CURRENT_TIMESTAMP)
    ORDER BY f.id ASC;
  `;
    const { rows } = await client.query(sql, [userId, topicId]);
    return this._mapRows(rows);
  }
  async findAllByUserAndTopic(userId, topicId) {
    const sql = `
        SELECT f.id, f.user_id, f.word_id, f.topic_id, f.status, f.last_reviewed,
          f.repetition, f.interval_days, f.ease_factor, f.next_review_at,
           w.word, w.pronunciation, w.part_of_speech, w.meaning_vi
    FROM flashcards f
    JOIN words w ON w.id = f.word_id
    WHERE f.user_id = $1 AND f.topic_id = $2
    ORDER BY f.id ASC;
  `;
    const { rows } = await db.query(sql, [userId, topicId]);
    return this._mapRows(rows);
  }
  async reviewCard(id, userId, quality) {
    return withTransaction(async (client) => {
      const { rows } = await client.query(
        `
        SELECT id, user_id, word_id, topic_id, status,
               repetition, interval_days, ease_factor, next_review_at,
               next_review_at IS NULL OR next_review_at <= CURRENT_TIMESTAMP AS is_due
        FROM flashcards
        WHERE id = $1 AND user_id = $2
        FOR UPDATE;
      `,
        [id, userId],
      );
      const card = rows[0];
      if (!card) return null;
      if (!card.is_due) return { notDue: true };
      const schedule = supermemo(
        {
          repetition: card.repetition,
          interval: card.interval_days,
          efactor: Number(card.ease_factor),
        },
        quality,
      );
      const status =
        schedule.repetition >= 4 && schedule.interval >= 21
          ? "MASTERED"
          : "LEARNING";
      const updated = await client.query(
        `
        UPDATE flashcards
        SET status = $1,
            repetition = $2,
            interval_days = $3,
            ease_factor = $4,
            last_reviewed = CURRENT_TIMESTAMP,
            next_review_at = CURRENT_TIMESTAMP + ($5 * INTERVAL '1 day')
        WHERE id = $6 AND user_id = $7
        RETURNING id, user_id, word_id, topic_id, status, last_reviewed,
                  repetition, interval_days, ease_factor, next_review_at;
      `,
        [
          status,
          schedule.repetition,
          schedule.interval,
          schedule.efactor,
          schedule.interval,
          id,
          userId,
        ],
      );
      return updated.rows[0] ? new Flashcard(updated.rows[0]) : null;
    });
  }
  async upsertFailedWordFlashcard(userId, wordId, topicId) {
    const sql = `
      INSERT INTO flashcards (user_id, word_id, topic_id, status, last_reviewed)
      VALUES ($1, $2, $3, 'LEARNING', CURRENT_TIMESTAMP)
      ON CONFLICT (user_id, word_id)
      DO UPDATE SET status = 'LEARNING', repetition = 0, interval_days = 0,
            ease_factor = 2.50, next_review_at = CURRENT_TIMESTAMP,
            last_reviewed = CURRENT_TIMESTAMP
      RETURNING id, user_id, word_id, topic_id, status, last_reviewed,
            repetition, interval_days, ease_factor, next_review_at;
    `;
    const { rows } = await db.query(sql, [userId, wordId, topicId]);
    return rows[0] ? new Flashcard(rows[0]) : null;
  }
  async deleteById(id, userId) {
    const sql = `DELETE FROM flashcards WHERE id = $1 AND user_id = $2 RETURNING id;`;
    const { rows } = await db.query(sql, [id, userId]);
    return rows.length > 0;
  }
  async countTodayMastered(userId, timezoneOffsetMinutes) {
    const sql = `
      SELECT COUNT(*)
      FROM flashcards
      WHERE user_id = $1
        AND last_reviewed IS NOT NULL
        AND (last_reviewed AT TIME ZONE 'UTC' + ($2 * INTERVAL '1 minute'))::date =
            (CURRENT_TIMESTAMP AT TIME ZONE 'UTC' + ($2 * INTERVAL '1 minute'))::date;
    `;
    const { rows } = await db.query(sql, [userId, timezoneOffsetMinutes]);
    return parseInt(rows[0].count, 10);
  }
  _mapRows(rows) {
    return rows.map(
      (row) =>
        new Flashcard({
          id: row.id,
          user_id: row.user_id,
          word_id: row.word_id,
          topic_id: row.topic_id,
          status: row.status,
          last_reviewed: row.last_reviewed,
          repetition: row.repetition,
          interval_days: row.interval_days,
          ease_factor: row.ease_factor,
          next_review_at: row.next_review_at,
          created_at: row.created_at,
          word: new Word({
            id: row.word_id,
            word: row.word,
            pronunciation: row.pronunciation,
            part_of_speech: row.part_of_speech,
            meaning_vi: row.meaning_vi,
            isExternal: false,
          }),
        }),
    );
  }

  async findOrCreateUnmasteredSet(userId, topicId, limit) {
    return withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock($1::int, $2::int)", [
        userId,
        topicId,
      ]);
      let current = await this.findByUserAndTopic(userId, topicId, client);
      if (current.length === 0) {
        const words = await wordRepository.findRandomByTopicExcludingOwned(
          topicId,
          userId,
          limit,
          client,
        );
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
