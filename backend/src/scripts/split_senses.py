import argparse
import os

import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

script_dir = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(script_dir, "..", "..", ".env"))
load_dotenv()

DEFAULT_FILE = os.path.join(script_dir, "..", "data", "stardict_en_vi.txt")



POS_MAP = {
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
}

POS_NAMES = sorted(
    ["nội động từ", "ngoại động từ", "động từ", "danh từ", "tính từ", "phó từ",
     "giới từ", "liên từ", "thán từ", "đại từ", "mạo từ", "số từ"],
    key=len, reverse=True,
)


def resolve_data_file(value, root):
    directory = os.path.realpath(root)
    candidate = os.path.realpath(value)
    if os.path.commonpath([directory, candidate]) != directory or not os.path.isfile(candidate):
        raise ValueError("Input file must be an existing file inside the script data directory")
    return candidate


def normalize_pos(pos_text):
    text = pos_text.strip()
    for name in POS_NAMES:
        if text.startswith(name):
            return POS_MAP[name]
    return text[:100]


def truncate(value, max_len):
    if not value:
        return value
    return value if len(value) <= max_len else value[:max_len]


def sense_subject(head, word):
    if not head.startswith("@"):
        return ""
    text = head[1:].lstrip()
    key = word.lower().rstrip()
    boundary = text[len(key):len(key) + 1]
    if text.startswith(key) and (not boundary or not boundary.isalpha()):
        return ""
    return text.strip()


def append_sense(senses, seen, word, pos, subject, token):
    meaning = token[1:].strip()
    key = (pos, meaning)
    if not meaning or key in seen:
        return
    seen.add(key)
    senses.append({"word": truncate(word, 150), "pos": truncate(pos, 100),
                   "subject": truncate(subject, 255), "meaning_vi": meaning})


def parse_sense_tokens(word, tokens):
    pos = ""
    subject = sense_subject(tokens[0], word)
    seen = set()
    senses = []
    for token in tokens[1:]:
        if token.startswith("!"):
            break
        if token.startswith("*"):
            pos = normalize_pos(token[1:])
        elif token.startswith("@"):
            subject = token[1:].strip()
        elif token.startswith("-"):
            append_sense(senses, seen, word, pos, subject, token)
    return senses


def extract_senses(line):
    line = line.rstrip("\r").rstrip("\n")
    tab = line.find("\t")
    if tab == -1:
        return []
    word = line[:tab].strip()
    if not word:
        return []
    tokens = [token.strip() for token in line[tab + 1:].split("\\n") if token.strip()]
    return parse_sense_tokens(word, tokens) if tokens else []


def iter_senses(path, limit=None):

    count = 0
    with open(resolve_data_file(path, os.path.join(script_dir, "..", "data")), "r", encoding="utf-8", errors="replace") as fh:
        for raw in fh:
            for sense in extract_senses(raw):
                yield (sense["word"], sense["pos"], sense["subject"], sense["meaning_vi"])
                count += 1
                if limit is not None and count >= limit:
                    return


def resolve_word_ids(cur, words):

    if not words:
        return {}
    cur.execute(
        "SELECT id, lower(word) AS w FROM words WHERE lower(word) = ANY(%s)",
        [list(words)],
    )
    return {row["w"]: row["id"] for row in cur.fetchall()}


def upsert_batch(cur, rows):

    if not rows:
        return 0
    cur.execute(
        """
        INSERT INTO dict_senses (word_id, pos, subject, meaning_vi)
        SELECT u.word_id, u.pos, u.subject, u.meaning_vi
        FROM unnest(%s::int[], %s::text[], %s::text[], %s::text[])
             AS u(word_id, pos, subject, meaning_vi)
        ON CONFLICT (word_id, pos, meaning_vi) DO UPDATE
          SET subject = EXCLUDED.subject
        """,
        [ [r[0] for r in rows], [r[1] for r in rows],
          [r[2] for r in rows], [r[3] for r in rows] ],
    )
    return cur.rowcount


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--file", default=DEFAULT_FILE)
    parser.add_argument("--limit", type=int, default=None, help="max senses to emit")
    parser.add_argument("--batch", type=int, default=1000)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if not os.path.exists(args.file):
        print(f"Lỗi: không tìm thấy từ điển tại {args.file}")
        return

    if args.dry_run:
        total = sum(1 for _ in iter_senses(args.file, args.limit))
        print(f"[DRY-RUN] Đã phân tích {total} sense (không ghi DB).")
        return

    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        print("Lỗi: không tìm thấy DATABASE_URL trong .env")
        return
    conn = psycopg2.connect(db_url)
    try:
        run_structured(conn, args)
    finally:
        conn.close()


def run_structured(conn, args):
    cur = conn.cursor(cursor_factory=RealDictCursor)
    processed = 0
    kept = 0
    pending = []

    def flush():
        nonlocal kept
        if not pending:
            return
        ids = resolve_word_ids(cur, {e[0].lower() for e in pending})
        rows = {}
        for (word, pos, subject, meaning) in pending:
            wid = ids.get(word.lower())
            if wid is None:
                continue
            rows[(wid, pos, meaning)] = (wid, pos, subject, meaning)
        kept += upsert_batch(cur, list(rows.values()))
        del pending[:]

    for entry in iter_senses(args.file, args.limit):
        processed += 1
        pending.append(entry)
        if len(pending) >= args.batch:
            flush()
    flush()
    conn.commit()

    cur.execute("SELECT count(*) AS c FROM dict_senses")
    total = cur.fetchone()["c"]
    print(f"\nHoàn tất. Phân tích {processed} sense, giữ {kept} (có trong bảng words).")
    print(f"Tổng số sense hiện có trong dict_senses: {total}")


if __name__ == "__main__":
    main()
