import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from split_senses import extract_senses, normalize_pos




class TestExtractSenses(unittest.TestCase):
    def test_single_word_single_sense(self):
        line = "apple\t@apple /'æpəl/\\n* danh từ\\n- quả táo"
        senses = extract_senses(line)
        self.assertEqual(len(senses), 1)
        self.assertEqual(senses[0]["word"], "apple")
        self.assertEqual(senses[0]["pos"], "noun")
        self.assertEqual(senses[0]["meaning_vi"], "quả táo")
        self.assertEqual(senses[0]["subject"], "")

    def test_multi_sense_multi_pos_keeps_subject(self):
        line = (
            "bank\t@bank /bæŋk/\\n* danh từ\\n- bờ sông"
            "\\n@Chuyên ngành kinh tế\\n* danh từ\\n- ngân hàng"
            "\\n* động từ\\n- gửi vào ngân hàng"
        )
        senses = extract_senses(line)
        self.assertEqual(len(senses), 3)
        self.assertEqual(senses[0]["subject"], "")
        self.assertEqual(senses[0]["meaning_vi"], "bờ sông")
        self.assertEqual(senses[1]["subject"], "Chuyên ngành kinh tế")
        self.assertEqual(senses[1]["meaning_vi"], "ngân hàng")
        self.assertEqual(senses[2]["pos"], "verb")
        self.assertEqual(senses[2]["meaning_vi"], "gửi vào ngân hàng")

    def test_examples_ignored(self):
        line = "run\t@run /rʌn/\\n* động từ\\n=to run home+ chạy về nhà\\n- chạy"
        senses = extract_senses(line)
        self.assertEqual([s["meaning_vi"] for s in senses], ["chạy"])

    def test_dedup_duplicates(self):
        line = "cat\t@cat /kæt/\\n* danh từ\\n- con mèo\\n- con mèo"
        senses = extract_senses(line)
        self.assertEqual(len(senses), 1)

    def test_no_tab_returns_empty(self):
        self.assertEqual(extract_senses("no tab here"), [])

    def test_headword_mismatched_label_still_parsed_as_subject(self):

        line = "ship\t@Chuyên ngành kỹ thuật\\n- con tàu\\n* động từ\\n- vận chuyển"
        senses = extract_senses(line)
        self.assertEqual(senses[0]["subject"], "Chuyên ngành kỹ thuật")
        self.assertEqual(senses[1]["pos"], "verb")

    def test_truncated_word_and_pos(self):

        line = "x" * 200 + "\t@head\\n* " + "d" * 200 + "\\n- nghĩa"
        senses = extract_senses(line)
        self.assertEqual(len(senses[0]["word"]), 150)
        self.assertLessEqual(len(senses[0]["pos"]), 100)

    def test_normalize_pos_prefers_longest_match(self):
        self.assertEqual(normalize_pos("nội động từ"), "verb")
        self.assertEqual(normalize_pos("ngoại động từ"), "verb")
        self.assertEqual(normalize_pos("tính từ xa"), "adjective")


if __name__ == "__main__":
    unittest.main()
