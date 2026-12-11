const db = require("../config/db");
const Word = require("../models/word.model");
const { LOOKUP_TIMEOUT_MS, VIETNAMESE_ACCENTS, VIETNAMESE_ASCII } = require("../constants/dictionary.constants");
class WordRepository {
  async fetchSensesByWordIds(wordIds, perWord = 8) {
    if (!wordIds || wordIds.length === 0) return new Map();
    const { rows } = await db.query({
      query_timeout: LOOKUP_TIMEOUT_MS,
      text: `
      SELECT ds.word_id, ds.pos, ds.meaning_vi, ds.topic_id, t.title AS topic_title
      FROM dict_senses ds
      LEFT JOIN topics t ON t.id = ds.topic_id
      WHERE ds.word_id = ANY($1)
      ORDER BY ds.word_id, ds.id
      `,
      values: [wordIds],
    });
    const map = new Map();
    for (const r of rows) {
      if (!map.has(r.word_id)) map.set(r.word_id, []);
      const list = map.get(r.word_id);
      if (list.length < perWord) {
        list.push({
          pos: r.pos || "",
          meaning_vi: r.meaning_vi,
          topic_id: r.topic_id ?? null,
          topic_title: r.topic_title || undefined,
        });
      }
    }
    return map;
  }
  async searchByFullText(originalQuery) {
    const trimmed = originalQuery.trim();
    const sql = `
    SELECT id, word, pronunciation, part_of_speech, meaning_vi
    FROM words
    WHERE LOWER(word) = LOWER($1)
    LIMIT 1;
  `;
    const { rows } = await db.query({ text: sql, values: [trimmed], query_timeout: LOOKUP_TIMEOUT_MS });
    if (rows.length === 0) return [];
    const senses = await this.fetchSensesByWordIds(rows.map((r) => r.id));
    return rows.map(
      (row) =>
        new Word({
          ...row,
          isExternal: false,
          senses: senses.get(row.id) || [],
        }),
    );
  }
  async searchByMeaning(rawQuery, limit = 5) {
    const q = rawQuery.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d").replaceAll("Đ", "D").toLowerCase();
    if (!q) return [];
    const gloss = q.replace(/^(con|qua)\s+/iu, "");
    const escaped = q.replace(/[\\%_]/g, String.raw`\$&`);
    const { rows } = await db.query({
      query_timeout: LOOKUP_TIMEOUT_MS,
      text: `
      SELECT w.id AS word_id, w.word, w.pronunciation, w.part_of_speech,
             w.meaning_vi AS word_meaning,
             ds.pos AS pos, ds.meaning_vi AS sense, ds.topic_id AS sense_topic_id,
             t.title AS sense_topic_title,
             CASE
               WHEN lower(regexp_replace(translate(lower(ds.meaning_vi), $6, $7), '^[(][^)]*[)] +', '')) IN (lower($1), lower($4)) THEN 2
               WHEN translate(lower(ds.meaning_vi), $6, $7) ILIKE $2 THEN 1 + similarity(translate(lower(ds.meaning_vi), $6, $7), $1)
               ELSE similarity(translate(lower(ds.meaning_vi), $6, $7), $1)
             END AS rank
      FROM dict_senses ds
      JOIN words w ON w.id = ds.word_id
      LEFT JOIN topics t ON t.id = ds.topic_id
      WHERE translate(lower(ds.meaning_vi), $6, $7) ILIKE $2
         OR translate(lower(ds.meaning_vi), $6, $7) % $1
         OR translate(lower(ds.meaning_vi), $6, $7) ILIKE $5
      ORDER BY rank DESC, (ds.pos = 'verb'), length(w.word), ds.id ASC
      LIMIT $3
      `,
      values: [q, `%${escaped}%`, limit * 4, gloss, gloss.replace(/[\\%_]/g, String.raw`\$&`), VIETNAMESE_ACCENTS, VIETNAMESE_ASCII],
    });
    const byId = new Map();
    for (const r of rows) {
      if (!byId.has(r.word_id)) {
        byId.set(r.word_id, {
          id: r.word_id,
          word: r.word,
          pronunciation: r.pronunciation,
          part_of_speech: r.part_of_speech,
          meaning_vi: r.word_meaning,
          rank: 0,
          senses: [],
        });
      }
      const entry = byId.get(r.word_id);
      entry.rank = Math.max(entry.rank, Number(r.rank));
      if (entry.senses.length < 4) {
        entry.senses.push({
          pos: r.pos || "",
          meaning_vi: r.sense,
          topic_id: r.sense_topic_id ?? null,
          topic_title: r.sense_topic_title || undefined,
        });
      }
    }
    const results = [...byId.values()]
      .sort((a, b) => b.rank - a.rank)
      .slice(0, limit);
    return results.map(
      (e) =>
        new Word({
          ...e,
          isExternal: false,
        }),
    );
  }
  async upsert(wordData, client = db) {
    const sql = `
      INSERT INTO words (word, pronunciation, part_of_speech, meaning_vi)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (LOWER(word)) DO UPDATE 
      SET 
        pronunciation = EXCLUDED.pronunciation,
        part_of_speech = EXCLUDED.part_of_speech,
        meaning_vi = EXCLUDED.meaning_vi
      RETURNING id;
    `;
    const { rows } = await client.query(sql, [
      wordData.word.trim(),
      wordData.pronunciation || "",
      wordData.part_of_speech || "noun",
      wordData.meaning_vi || "",
    ]);
    return rows[0].id;
  }
  async findRandomByTopicExcludingOwned(topicId, userId, limit, client = db) {
    const sql = `
    SELECT id, word, pronunciation, part_of_speech, meaning_vi, topic_id
    FROM words w
    WHERE w.topic_id = $1
      AND w.id NOT IN (SELECT word_id FROM flashcards WHERE user_id = $2)
    ORDER BY RANDOM()
    LIMIT $3;
  `;
    const { rows } = await client.query(sql, [topicId, userId, limit]);
    return rows.map(
      (row) =>
        new Word({
          ...row,
          isExternal: false,
        }),
    );
  }
  async findRandomByTopic(topicId, limit) {
    const sql = `
    SELECT id, word, pronunciation, part_of_speech, meaning_vi
    FROM words
    WHERE topic_id = $1
    ORDER BY RANDOM()
    LIMIT $2;
  `;
    const { rows } = await db.query(sql, [topicId, limit]);
    return rows.map(
      (row) =>
        new Word({
          ...row,
          isExternal: false,
        }),
    );
  }
  async findByExactWord(word) {
    const { rows } = await db.query(
      `SELECT id, word, topic_id, pronunciation, part_of_speech, meaning_vi
       FROM words 
       WHERE LOWER(word) = LOWER($1) 
       LIMIT 1;`,
      [word.trim()],
    );
    return rows[0]
      ? new Word({
          ...rows[0],
          isExternal: false,
        })
      : null;
  }
  async findDistractorWords(excludeWordIds = [], limit = 15) {
    let sql = `SELECT id, word FROM words`;
    const params = [];
    if (excludeWordIds.length > 0) {
      sql += ` WHERE id != ALL($1::int[])`;
      params.push(excludeWordIds);
    }
    sql += ` ORDER BY RANDOM() LIMIT $${params.length + 1};`;
    params.push(limit);
    const { rows } = await db.query(sql, params);
    return rows.map((r) => r.word).filter(Boolean);
  }
  async findDistractorMeanings(excludeWordIds = [], limit = 15) {
    let sql = `SELECT id, meaning_vi FROM words`;
    const params = [];
    if (excludeWordIds.length > 0) {
      sql += ` WHERE id != ALL($1::int[])`;
      params.push(excludeWordIds);
    }
    sql += ` ORDER BY RANDOM() LIMIT $${params.length + 1};`;
    params.push(limit);
    const { rows } = await db.query(sql, params);
    return rows.map((r) => r.meaning_vi).filter(Boolean);
  }

  async findExamVocabularyByTopic(topicId) {
    const { rows } = await db.query(
      "SELECT id, word, pronunciation, part_of_speech, meaning_vi FROM words WHERE topic_id = $1",
      [topicId],
    );
    return rows;
  }

  async findExamDistractorsOutsideTopic(topicId, limit = 150) {
    const { rows } = await db.query(
      "SELECT id, word, meaning_vi, part_of_speech FROM words WHERE topic_id != $1 AND topic_id IS NOT NULL ORDER BY RANDOM() LIMIT $2",
      [topicId, limit],
    );
    return rows;
  }
}
module.exports = new WordRepository();
