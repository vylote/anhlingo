import argparse
import csv
from collections import Counter
from pathlib import Path

from sentence_transformers import SentenceTransformer

from split_senses import DEFAULT_FILE, iter_senses
from build_sense_embeddings import (
    MODEL_NAME,
    encode_topic_examples,
    load_topic_seeds,
    score_senses,
)


def report_threshold(threshold, expected, predictions, titles):
    counts = Counter()
    for gold, (score, index) in zip(expected.values(), predictions, strict=True):
        if score < threshold:
            counts["abstained"] += 1
        elif titles[index] == gold:
            counts["correct"] += 1
        else:
            counts["incorrect"] += 1
    suggested = counts["correct"] + counts["incorrect"]
    precision = f"{counts['correct'] / suggested:.1%}" if suggested else "n/a"
    print(f"threshold={threshold:.2f} correct={counts['correct']} incorrect={counts['incorrect']} "
          f"abstained={counts['abstained']} precision={precision} coverage={suggested / len(expected):.1%}")


def main():
    parser = argparse.ArgumentParser(description="Evaluate topic suggestions against StarDict senses without writing to the database.")
    parser.add_argument("--threshold", type=float, nargs="+", default=[0.45, 0.55, 0.65, 0.75])
    args = parser.parse_args()
    fixture = Path(__file__).with_name("data") / "sense_topic_test_set.tsv"
    with fixture.open(encoding="utf-8") as source:
        cases = list(csv.DictReader(source, delimiter="\t"))

    expected = {(case["word"], case["meaning_vi"]): case["expected_topic"] for case in cases}
    if not cases or len(expected) != len(cases):
        raise SystemExit("Evaluation data must contain at least one case and no duplicate senses.")
    missing = set(expected)
    for word, _, _, meaning in iter_senses(DEFAULT_FILE):
        missing.discard((word.lower(), meaning))
    if missing:
        raise SystemExit(f"Senses missing from StarDict: {sorted(missing)}")

    titles, seeds = load_topic_seeds()
    if unknown := set(expected.values()) - set(titles):
        raise SystemExit(f"Unknown topic labels: {sorted(unknown)}")
    model = SentenceTransformer(MODEL_NAME)
    topic_vectors, groups = encode_topic_examples(model, seeds)
    _, scores, indices = score_senses(model, [meaning for (_, meaning), _topic in expected.items()], topic_vectors, groups)
    predictions = list(zip(scores.tolist(), indices.tolist(), strict=True))

    for threshold in args.threshold:
        report_threshold(threshold, expected, predictions, titles)

    threshold = args.threshold[0]
    for ((word, meaning), gold), (score, index) in zip(expected.items(), predictions, strict=True):
        if score >= threshold and titles[index] != gold:
            print(f"wrong: {word} | {meaning} | {gold} -> {titles[index]} ({score:.3f})")


if __name__ == "__main__":
    main()
