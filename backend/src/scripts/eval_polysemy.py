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


def resolve_data_file(value, root):
    directory = os.path.realpath(root)
    candidate = os.path.realpath(value)
    if os.path.commonpath([directory, candidate]) != directory or not os.path.isfile(candidate):
        raise ValueError("Input file must be an existing file inside the script data directory")
    return candidate


def load_corpus(conn):
    cur = conn.cursor()
    cur.execute("SELECT id, title FROM topics")
    topic_title = {row[0]: row[1] for row in cur.fetchall()}


    cur.execute("SELECT id, word FROM words")
    word_info = {row[0]: row[1] for row in cur.fetchall()}


    cur.execute(
        "SELECT word_id, pos, meaning_vi, topic_id, "
        "embedding AS emb "
        "FROM dict_senses WHERE embedding IS NOT NULL"
    )
    per_word = {}
    for wid, pos, meaning, topic_id, emb_json in cur.fetchall():
        if not emb_json:
            continue
        vec = tuple(float(x) for x in json.loads(emb_json))
        per_word.setdefault(wid, []).append((vec, topic_title.get(topic_id), pos, meaning))

    return word_info, per_word


def evaluate_topic(case, seen, expected):
    if not case.get("expected_topic"):
        return 0, 0, ""
    topic = next((value[2] for value in seen.values() if value[0] == expected), None)
    ok = topic == case["expected_topic"]
    suffix = "OK" if ok else "XX"
    return 1, int(ok), f"{topic or '(none)'} {suffix}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--set", default=DEFAULT_SET)
    args = parser.parse_args()

    with open(resolve_data_file(args.set, os.path.join(script_dir, "data")), "r", encoding="utf-8") as fh:
        cases = json.load(fh)["cases"]

    model = SentenceTransformer(MODEL_NAME)
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    word_info, per_word = load_corpus(conn)
    conn.close()


    order = []
    for wid, rows in per_word.items():
        for (vec, topic, pos, meaning) in rows:
            order.append((wid, vec, topic, pos, meaning))
    import numpy as np
    if not order:
        raise SystemExit("Chưa có embedding để đánh giá.")
    all_vecs = np.asarray([o[1] for o in order], dtype=np.float32)
    all_vecs /= np.linalg.norm(all_vecs, axis=1, keepdims=True).clip(min=1e-9)
    all_meta = list(order)

    query_vecs = model.encode([c["query"] for c in cases], convert_to_numpy=True)
    top1 = top5 = 0
    topic_hit = topic_total = 0

    print(f"\n{'QUERY':60}  {'EXPECTED':12}  {'TOP1':12}  {'inTop5':8}  {'topic'}")
    for case, qv in zip(cases, query_vecs):
        qv = qv / (np.linalg.norm(qv) + 1e-9)
        scores = all_vecs @ qv
        order_idx = np.argsort(scores)[::-1]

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

        counted, hit, topic_cell = evaluate_topic(case, seen, expected)
        topic_total += counted
        topic_hit += hit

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
