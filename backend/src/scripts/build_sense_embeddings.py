"""
Compute semantic embeddings for every sense in `dict_senses` and, in the same
pass, tag each sense with its best topic (Feature 1, tasks 3 & 4).

Both the per-sense topic tag and the stored embedding come from the SAME
multilingual model, so they live in one consistent vector space. Topic seeds
(titles + descriptions) are read from `topic_config.json`, exactly like
`classify_topics.py` does, which keeps topic tagging consistent with the
existing single-topic tagging.

Usage (loads DATABASE_URL from ../.env; model = paraphrase-multilingual-MiniLM-L12-v2):
    python src/scripts/build_sense_embeddings.py                 # full corpus, resumable
    python src/scripts/build_sense_embeddings.py --limit 2000    # first 2000 unembedded senses
    python src/scripts/build_sense_embeddings.py --min-topic 0.45  # topic threshold

The script is RESUMABLE: it only processes senses whose embedding is NULL and
commits every batch, so an interrupted run can simply be re-invoked.
"""

import argparse
import json
import os
import re

import torch
import psycopg2
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer, util

script_dir = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(script_dir, "..", "..", ".env"))
load_dotenv()

MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"
TOPIC_CONFIG = os.path.join(script_dir, "topic_config.json")


def load_topic_seeds():
    with open(TOPIC_CONFIG, "r", encoding="utf-8") as fh:
        cfg = json.load(fh)
    titles = list(cfg.keys())
    seeds = list(cfg.values())
    return titles, seeds


def connect():
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        raise SystemExit("Lỗi: không tìm thấy DATABASE_URL trong .env")
    return psycopg2.connect(db_url)


def encode_topic_examples(model, seeds):
    examples = [[seed, *[term.strip() for term in seed.split(",") if term.strip()]] for seed in seeds]
    vectors = model.encode([text for group in examples for text in group], convert_to_tensor=True)
    return vectors, [len(group) for group in examples]


def score_senses(model, meanings, topic_vectors, group_sizes, batch_size=64):
    texts = [re.sub(r"^\([^)]*\)\s+", "", meaning) for meaning in meanings]
    vectors = model.encode(texts, batch_size=batch_size, convert_to_tensor=True)
    sims = util.cos_sim(vectors, topic_vectors)
    candidates = [group.max(dim=1).values for group in sims.split(group_sizes, dim=1)]
    scores, indices = torch.stack(candidates, dim=1).max(dim=1)
    return vectors, scores, indices


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=None, help="max senses to process this run")
    parser.add_argument("--batch", type=int, default=256)
    parser.add_argument("--min-topic", type=float, default=0.45, help="cosine threshold for topic tag")
    parser.add_argument("--word", help="only process senses of this headword")
    parser.add_argument("--refresh", action="store_true", help="retag the given --word")
    args = parser.parse_args()
    if args.refresh and not args.word:
        parser.error("--refresh requires --word")

    titles, seeds = load_topic_seeds()
    model = SentenceTransformer(MODEL_NAME)
    topic_vecs, group_sizes = encode_topic_examples(model, seeds)

    conn = connect()
    cur = conn.cursor()

    # Map topic title -> topics.id once for the whole run (mirrors classify_topics.py).
    title_to_topic_id = {}
    for title in titles:
        cur.execute("SELECT id FROM topics WHERE lower(title) = lower(%s) LIMIT 1", [title])
        row = cur.fetchone()
        if not row:
            cur.execute(
                "INSERT INTO topics (title, description) VALUES (%s, %s) RETURNING id",
                [title, title],
            )
            row = cur.fetchone()
            conn.commit()
        title_to_topic_id[title] = row[0]

    processed = 0
    tagged = 0
    last_id = 0

    while args.limit is None or processed < args.limit:
        cur.execute(
            """
            SELECT ds.id, ds.meaning_vi
            FROM dict_senses ds JOIN words w ON w.id = ds.word_id
            WHERE ds.id > %s AND (%s OR ds.embedding IS NULL)
              AND (%s::text IS NULL OR lower(w.word) = lower(%s))
            ORDER BY ds.id
            LIMIT %s
            """,
            [last_id, args.refresh, args.word, args.word, args.batch if args.limit is None else min(args.batch, args.limit - processed)],
        )
        rows = cur.fetchall()
        if not rows:
            break

        sense_ids = [r[0] for r in rows]
        last_id = sense_ids[-1]
        vecs, best_score, best_idx = score_senses(model, [r[1] for r in rows], topic_vecs, group_sizes, args.batch)

        for i, sid in enumerate(sense_ids):
            topic_id = (
                title_to_topic_id[titles[int(best_idx[i])]]
                if best_score[i] >= args.min_topic else None
            )
            emb = [round(float(x), 6) for x in vecs[i]]
            cur.execute(
                "UPDATE dict_senses SET embedding = %s, topic_id = %s WHERE id = %s",
                [json.dumps(emb), topic_id, sid],
            )
            if topic_id is not None:
                tagged += 1
            processed += 1

        conn.commit()
        print(f"batch done. processed={processed} tagged={tagged}")

    cur.execute("SELECT count(embedding) AS n, count(topic_id) AS t FROM dict_senses")
    n, t = cur.fetchone()
    print(f"\nHoàn tất. senses={n} đã có embedding, trong đó có {t} được gán chủ đề.")
    conn.close()


if __name__ == "__main__":
    main()