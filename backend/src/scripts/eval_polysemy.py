"""
Feature 1 evaluation: measure how well meaning-based (semantic) search surfaces
the correct headword for a polysemous Vietnamese description.

For each labeled case (a Vietnamese description of a specific SENSE) it:
  1. Embeds the query with the same multilingual model used for the senses.
  2. Ranks every headword in `dict_senses` (that has embeddings) by the MAXIMUM
     cosine between the query and any of that headword's senses.
  3. Reports top-1 and top-5 headword accuracy, plus (when a case carries
     `expected_topic`) whether the best sense of the correct word is tagged
     with that topic.

This is the "top-1 / top-5 accuracy" deliverable for Feature 1 (tasks 5). The
candidate space is the full embedded corpus, so the numbers reflect real
retrieval difficulty, not a hand-picked shortlist.

Usage:
    python src/scripts/eval_polysemy.py
"""

import argparse
import json
import os

import psycopg2
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer, util

script_dir = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(script_dir, "..", "..", ".env"))
load_dotenv()

MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"
DEFAULT_SET = os.path.join(script_dir, "data", "polysemy_test_set.json")


def load_corpus(conn):
    cur = conn.cursor()
    cur.execute("SELECT id, title FROM topics")
    topic_title = {row[0]: row[1] for row in cur.fetchall()}

    # Unique headword metadata.
    cur.execute("SELECT id, word FROM words")
    word_info = {row[0]: row[1] for row in cur.fetchall()}

    # Every embedded sense.
    cur.execute(
        "SELECT word_id, pos, meaning_vi, topic_id, "
        "embedding AS emb "
        "FROM dict_senses WHERE embedding IS NOT NULL"
    )
    per_word = {}  # word_id -> list of (tuple_vec, topic_title, pos, meaning)
    for wid, pos, meaning, topic_id, emb_json in cur.fetchall():
        if not emb_json:
            continue
        vec = tuple(float(x) for x in json.loads(emb_json))
        per_word.setdefault(wid, []).append((vec, topic_title.get(topic_id), pos, meaning))

    return word_info, per_word


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--set", default=DEFAULT_SET)
    args = parser.parse_args()

    with open(args.set, "r", encoding="utf-8") as fh:
        cases = json.load(fh)["cases"]

    model = SentenceTransformer(MODEL_NAME)
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    word_info, per_word = load_corpus(conn)
    conn.close()

    # Stack all senses into one matrix for a single matmul per query.
    order = []
    for wid, rows in per_word.items():
        for (vec, topic, pos, meaning) in rows:
            order.append((wid, vec, topic, pos, meaning))
    import numpy as np
    if not order:
        raise SystemExit("Chưa có embedding để đánh giá.")
    all_vecs = np.asarray([o[1] for o in order], dtype=np.float32)
    all_vecs /= np.linalg.norm(all_vecs, axis=1, keepdims=True).clip(min=1e-9)
    all_meta = [o for o in order]

    query_vecs = model.encode([c["query"] for c in cases], convert_to_numpy=True)
    top1 = top5 = 0
    topic_hit = topic_total = 0

    print(f"\n{'QUERY':60}  {'EXPECTED':12}  {'TOP1':12}  {'inTop5':8}  {'topic'}")
    for case, qv in zip(cases, query_vecs):
        qv = qv / (np.linalg.norm(qv) + 1e-9)
        scores = all_vecs @ qv
        order_idx = np.argsort(scores)[::-1]
        # collapse to best sense per headword
        seen = {}
        for rank in order_idx:
            wid, vec, topic, pos, meaning = all_meta[rank]
            if wid not in seen:
                seen[wid] = (word_info[wid].lower(), float(scores[rank]), topic, pos, meaning)
        ranked = sorted(seen.items(), key=lambda kv: kv[1][1], reverse=True)
        top1_word = ranked[0][1][0]
        expected = case["expected_word"].lower()
        in_top1 = top1_word == expected
        in_top5 = expected in [r[1][0] for r in ranked[:5]]
        top1 += int(in_top1)
        top5 += int(in_top5)

        topic_cell = ""
        if case.get("expected_topic"):
            topic_total += 1
            # best sense of the EXPECTED word
            topic = next((v[2] for v in seen.values() if v[0] == expected), None)
            ok = topic == case["expected_topic"]
            topic_hit += int(ok)
            topic_cell = f"{topic or '(none)'} {'OK' if ok else 'XX'}"

        print(f"{case['query'][:60]:60}  {expected:12}  {top1_word:12}  {str(in_top5):8}  {topic_cell}")

    n = len(cases)
    print("\n================= RESULT =================")
    print(f"cases               : {n}")
    print(f"top-1 accuracy      : {top1}/{n}  ({100*top1/n:.1f}%)")
    print(f"top-5 accuracy      : {top5}/{n}  ({100*top5/n:.1f}%)")
    if topic_total:
        print(f"topic accuracy      : {topic_hit}/{topic_total}  ({100*topic_hit/topic_total:.1f}%)")
    print(f"embedded words      : {len(per_word)}/{len(word_info)}")


if __name__ == "__main__":
    main()