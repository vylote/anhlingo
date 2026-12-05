# Role
You are a senior full-stack engineer working on "Multi-platform-English-learning-system"
(backend: Node.js + Kafka + SQL; frontend-web: React). Read the existing code before changing
anything, follow current conventions, and keep changes incremental and testable.

# 1. Current system (already implemented, do not rebuild)

## 1.1 Exam generation and post-exam feedback
- Admin generates topic exams or placement exams via Groq (`admin-exam.service.js`).
- Backend grades by answer key (`exam.service.js`); a Kafka worker
  (`exam-grading.consumer.js`) uses scores + wrong answers to produce JSON feedback.
- Writing grading by rubric is NOT implemented; it would be a separate flow.

## 1.2 Pronunciation practice (web)
- `PronunciationPractice.jsx`: browser TTS reads a model word, then the recognized text is
  compared with the target word.
- Recording and model-reading parts are reusable for AI conversation.
- Phoneme, stress and intonation scoring does NOT exist and needs a dedicated evaluator.

## 1.3 Placement, learning path, review
- Placement by score thresholds (`exam.service.js`), path ordered by level and learning goal
  (`learning-path.service.js`), lessons unlocked by mastery.
- Daily flashcards (`flashcard.service.js`) and frequently-missed-word stats (`word.service.js`).
- Foundation for per-card review scheduling and weak-skill practice.

# 2. Upgrades to implement (in priority order)

## Feature 1: Smart dictionary
Problem: `word.repository.js` only does exact match on English headwords; `classify_topics.py`
assigns ONE topic to a merged Vietnamese meaning string.
Tasks:
1. Split StarDict entries into individual senses (one row per meaning).
2. Support reverse lookup: `ngân hàng` -> `bank`.
3. Tag topics per sense (e.g. bank/financial -> Tài chính, bank/riverside -> Địa lý).
4. Add embeddings for meaning-based queries (e.g. `chỗ gửi và rút tiền` -> `bank`).
5. Evaluate on a labeled polysemy test set (report top-1 / top-5 accuracy).

## Feature 3: AI writing grading and conversation
1. Writing grading: rubric, JSON Schema for errors and correction suggestions, and graded
   sample essays used as reference (few-shot / retrieval).
2. AI conversation: ASR -> LLM -> TTS pipeline, reusing the existing recording and model-reading code.
3. Teacher dashboard comes LAST, after per-class data and view permissions exist.

# 3. Working rules
- First, output a short plan: files to touch, DB migrations, new endpoints, risks.
- Implement one feature at a time; wait for my confirmation before starting the next.
- Add tests for each feature and update docs and API specs.
- Validate all LLM outputs against a JSON Schema; never trust raw model output.
- Don't break existing exam, Kafka, flashcard or learning-path flows.
- Ask me before making any breaking schema change.

# 4. Deliverable for this turn
Start with Feature 1 only: plan, then migrations and code, then the evaluation set and results.