const fs = require("fs");
const readline = require("readline");
const path = require("path");
const BATCH_SIZE = 500;

const POS_MAP = {
  "danh từ": "noun",
  "động từ": "verb",
  "nội động từ": "verb",
  "ngoại động từ": "verb",
  "tính từ": "adjective",
  "phó từ": "adverb",
  "giới từ": "preposition",
  "liên từ": "conjunction",
  "thán từ": "interjection",
  "đại từ": "pronoun",
  "mạo từ": "article",
  "số từ": "numeral",
};

const POS_NAMES = [
  "nội động từ",
  "ngoại động từ",
  "động từ",
  "danh từ",
  "tính từ",
  "phó từ",
  "giới từ",
  "liên từ",
  "thán từ",
  "đại từ",
  "mạo từ",
  "số từ",
];
// Sắp theo độ dài giảm dần -> ưu tiên khớp cụm dài hơn trước (vd "nội động từ" trước "động từ")
const SORTED_POS_NAMES = [...POS_NAMES].sort((a, b) => b.length - a.length);

function extractPosName(rawPosText) {
  const text = rawPosText.trim();
  for (const pos of SORTED_POS_NAMES) {
    if (text.startsWith(pos)) return pos;
  }
  return text; // Không khớp mẫu nào -> giữ nguyên, hiếm gặp, nên rà soát log riêng
}

function normalizePos(posText) {
  const posName = extractPosName(posText); // "tính từ farther,..." -> "tính từ"
  const mapped = POS_MAP[posName];
  return mapped || truncate(posName, 100); // fallback giờ cũng đã sạch, không còn dính đuôi
}

function extractPronunciation(header, word) {
  if (!header?.startsWith("@")) return "";

  const entry = header.slice(1).trimStart();
  if (entry.slice(0, word.length).toLowerCase() !== word.toLowerCase()) return "";

  // A pronunciation follows the headword as /.../ or [...]. Do not interpret
  // slashes in the headword or in a subject label as phonetic notation.
  const match = entry.slice(word.length).match(/^\s+(\/[^/]+\/|\[[^\[\]]+\])/);
  return match?.[1] ?? "";
}

function parseLine(rawLine) {
  const line = rawLine.replace(/\r$/, "");
  const tabIndex = line.indexOf("\t"); //TODO: tôi ưu hơn split("\t") vì indexOf("\t") tìm tab đầu tiên rồi cắt chuỗi
  if (tabIndex === -1) return null;

  const word = line.slice(0, tabIndex).trim();
  if (!word) return null;

  const rawDef = line.slice(tabIndex + 1);
  const tokens = rawDef
    .split("\\n")
    .map((t) => t.trim())
    .filter(Boolean);

  const pronunciation = extractPronunciation(tokens[0], word);

  let partOfSpeech = "";
  let firstPosText = null;
  const meanings = [];
  let collecting = true;

  for (const t of tokens) {
    if (t.startsWith("!")) break;

    if (t.startsWith("*")) {
      const posText = t.replace(/^\*\s*/, "").trim();
      if (firstPosText === null) {
        firstPosText = posText;
        partOfSpeech = normalizePos(posText); // dùng hàm mới
        collecting = true;
      } else {
        collecting = posText === firstPosText;
      }
      continue;
    }
    if (t.startsWith("=")) continue;
    if (t.startsWith("@")) continue;
    if (t.startsWith("-") && collecting) {
      meanings.push(t.replace(/^-\s*/, "").trim());
      if (meanings.length >= 5) break;
    }
  }

  if (meanings.length === 0) return null;

  return {
    word: truncate(word, 150),
    pronunciation: truncate(pronunciation, 150),
    part_of_speech: partOfSpeech,
    meaning_vi: meanings.join(", "),
  };
}

function truncate(str, maxLen) {
  if (!str) return str;
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

async function upsertBatch(db, batch) {
  // A multi-row upsert cannot touch one key twice. Keep the first spelling,
  // the latest entry's meaning/POS, and the latest non-empty pronunciation.
  return db.query(
    `WITH entries AS (
       SELECT *, lower(word) AS word_key
       FROM unnest($1::text[], $2::text[], $3::text[], $4::text[])
         WITH ORDINALITY AS t(word, pronunciation, part_of_speech, meaning_vi, ord)
     ), merged AS (
       SELECT DISTINCT ON (word_key)
         first_value(word) OVER (PARTITION BY word_key ORDER BY ord) AS word,
         first_value(pronunciation) OVER (
           PARTITION BY word_key ORDER BY (pronunciation <> '') DESC, ord DESC
         ) AS pronunciation,
         part_of_speech, meaning_vi
       FROM entries
       ORDER BY word_key, ord DESC
     )
     INSERT INTO words (word, pronunciation, part_of_speech, meaning_vi)
     SELECT word, pronunciation, part_of_speech, meaning_vi FROM merged
     ON CONFLICT (lower(word)) DO UPDATE SET
       pronunciation = coalesce(nullif(EXCLUDED.pronunciation, ''), words.pronunciation),
       part_of_speech = EXCLUDED.part_of_speech,
       meaning_vi = EXCLUDED.meaning_vi`,
    [
      batch.map((entry) => entry.word),
      batch.map((entry) => entry.pronunciation),
      batch.map((entry) => entry.part_of_speech),
      batch.map((entry) => entry.meaning_vi),
    ],
  );
}

async function importDictionary(db, filePath) {
  console.log(`Bắt đầu import từ: ${filePath}`);

  const { rows } = await db.query("SELECT to_regclass('words') AS words_table");
  if (!rows[0].words_table) {
    throw new Error("Chưa có bảng words. Hãy nạp src/docs/schema.sql trước.");
  }

  const rl = readline.createInterface({
    input: fs.createReadStream(filePath),
    crlfDelay: Infinity,
  });

  let batch = [];
  let totalImported = 0;
  let totalSkipped = 0;

  const flushBatch = async () => {
    if (batch.length === 0) return;
    await upsertBatch(db, batch);
    totalImported += batch.length;
    console.log(`Đã xử lý: ${totalImported} mục từ...`);
    batch = [];
  };

  for await (const line of rl) {
    const parsed = parseLine(line);
    if (!parsed) {
      totalSkipped++;
      continue;
    }
    batch.push(parsed);
    if (batch.length >= BATCH_SIZE) {
      await flushBatch();
    }
  }
  await flushBatch();

  console.log(
    `\nHoàn tất. Đã xử lý: ${totalImported} mục từ. Bỏ qua (không parse được): ${totalSkipped} dòng.`,
  );
}

async function main() {
  require("dotenv").config();
  const { pool } = require("../config/db");
  const bundledPath = path.join(__dirname, "../data/stardict_en_vi.txt");
  const filePath = process.argv[2] || (fs.existsSync(bundledPath)
    ? bundledPath
    : "./data/stardict_en_vi.txt");
  try {
    await importDictionary(pool, filePath);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Lỗi import:", error);
    process.exitCode = 1;
  });
}

module.exports = { importDictionary, parseLine };
