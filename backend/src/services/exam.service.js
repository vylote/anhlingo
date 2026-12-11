require("../config/env");
const { safeErrorSummary } = require("../utils/safe-error");
const wordRepository = require("../repositories/word.repository");
const topicRepository = require("../repositories/topic.repository");
const examRepository = require("../repositories/exam.repository");
const userRepository = require("../repositories/user.repository");
const streakService = require("./streak.service");
const systemSettingService = require("./system-setting.service");
const { ExamReviewItem, ExamResultDetail } = require("../models/exam.model");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");
const PageResponse = require("../models/page-response.model");
const { classifyTier } = require("../utils/tier-classifier");
const examProducer = require("../kafka/producers/exam.producer");
const activityProducer = require("../kafka/producers/activity.producer");
const { CACHE_PREFIX, RECOVERY_PREFIX, RECOVERY_TTL_SECONDS } = require("../constants/exam-feedback.constants");
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const isXai = GROQ_API_KEY && GROQ_API_KEY.startsWith("xai-");
const GROQ_URL = isXai
  ? "https://api.x.ai/v1/chat/completions"
  : "https://api.groq.com/openai/v1/chat/completions";
const ACTIVE_MODEL = isXai
  ? process.env.GROQ_MODEL || "grok-4-fast"
  : GROQ_MODEL;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEFAULT_NETWORK_BUFFER_SECONDS = 15;
const DEFAULT_PAGE_SIZE = 10;
class ExamService {
  async getDetailExam(id) {
    const exam = await examRepository.findById(id);
    if (!exam) {
      throw new AppException(ApplicationCode.EXAM_NOT_FOUND);
    }
    return exam;
  }
  async searchExams({
    topicId,
    title,
    duration,
    page,
    pageSize = DEFAULT_PAGE_SIZE,
  }) {
    const { exams, totalElements } = await examRepository.search({
      topicId,
      title,
      duration,
      page,
      pageSize,
    });
    return PageResponse.of({
      currentPage: page,
      pageSize,
      totalElements,
      data: exams.map((e) => e.toJSON()),
    });
  }
  async getHistory(userId) {
    return examRepository.findHistoryByUser(userId);
  }
  async getHistoryDetail(userId, resultId) {
    const result = await examRepository.findHistoryDetail(userId, resultId);
    if (!result) {
      throw new AppException(ApplicationCode.EXAM_RESULT_NOT_FOUND);
    }
    const review = result.review?.length
      ? result.review.map((item) => new ExamReviewItem(item))
      : null;
    return {
      ...result,
      review,
      correct_count: review
        ? review.filter((item) => item.is_correct).length
        : null,
      total_questions: review?.length ?? null,
    };
  }
  async startExam(params) {
    const { userId, examId, page, pageSize = DEFAULT_PAGE_SIZE } = params;
    const exam = await examRepository.findById(examId);
    if (!exam) {
      throw new AppException(ApplicationCode.EXAM_NOT_FOUND);
    }
    let session = await examRepository.findActiveSession(userId, examId);
    if (session) {
      const startedAt = new Date(session.started_at);
      const elapsedSeconds = Math.floor(
        (Date.now() - startedAt.getTime()) / 1000,
      );
      const networkBuffer = await systemSettingService.get(
        "exam.network_buffer_seconds",
        DEFAULT_NETWORK_BUFFER_SECONDS,
      );
      const maxAllowedSeconds = exam.duration * 60 + networkBuffer;
      if (elapsedSeconds > maxAllowedSeconds) {
        await examRepository.cancelSession(session.id, userId);
        session = null;
      }
    }
    if (!session) {
      session = await examRepository.createSession(userId, examId);
    }
    const [questions, totalElements] = await Promise.all([
      examRepository.findQuestionsSafePage(examId, page, pageSize),
      examRepository.countQuestions(examId),
    ]);
    return {
      session_id: session.id,
      started_at: session.started_at,
      duration: exam.duration,
      questions: PageResponse.of({
        currentPage: page,
        pageSize,
        totalElements,
        data: questions.map((q) => q.toJSON()),
      }).toJSON(),
    };
  }
  async getQuestionsPage({
    userId,
    examId,
    sessionId,
    page,
    pageSize = DEFAULT_PAGE_SIZE,
  }) {
    const session = await examRepository.findSessionById(sessionId, userId);
    if (!session || session.exam_id !== Number(examId)) {
      throw new AppException(ApplicationCode.EXAM_SESSION_NOT_FOUND);
    }
    if (session.status !== "IN_PROGRESS") {
      throw new AppException(ApplicationCode.EXAM_SESSION_INVALID);
    }
    const [questions, totalElements] = await Promise.all([
      examRepository.findQuestionsSafePage(examId, page, pageSize),
      examRepository.countQuestions(examId),
    ]);
    return PageResponse.of({
      currentPage: page,
      pageSize,
      totalElements,
      data: questions.map((q) => q.toJSON()),
    });
  }
  async cancelExam(userId, examId, sessionId) {
    const session = await examRepository.findSessionById(sessionId, userId);
    if (!session || session.exam_id !== Number(examId)) {
      throw new AppException(ApplicationCode.EXAM_SESSION_INVALID);
    }
    if (session.status !== "IN_PROGRESS") {
      return {
        cancelled: false,
        status: session.status,
      };
    }
    const cancelled = await examRepository.cancelSession(sessionId, userId);
    return {
      cancelled,
      status: "CANCELLED",
    };
  }
  async _validateAntiCheat(session, exam, examId) {
    if (!session || session.exam_id !== Number(examId)) {
      throw new AppException(ApplicationCode.EXAM_SESSION_NOT_FOUND);
    }
    if (session.status === "SUBMITTED") {
      throw new AppException(ApplicationCode.EXAM_ALREADY_SUBMITTED);
    }
    if (session.status === "CANCELLED") {
      throw new AppException(ApplicationCode.EXAM_SESSION_CANCELLED);
    }
    const now = new Date();
    const startedAt = new Date(session.started_at);
    const timeSpentSeconds = Math.floor(
      (now.getTime() - startedAt.getTime()) / 1000,
    );
    const networkBuffer = await systemSettingService.get(
      "exam.network_buffer_seconds",
      DEFAULT_NETWORK_BUFFER_SECONDS,
    );
    const maxAllowedSeconds = exam.duration * 60 + networkBuffer;
    if (timeSpentSeconds > maxAllowedSeconds) {
      throw new AppException(ApplicationCode.EXAM_EXPIRED, {
        duration: exam.duration,
      });
    }
    return {
      timeSpentSeconds,
      maxAllowedSeconds,
    };
  }
  _gradeExam(questionsWithAnswer, answers) {
    const answerMap = new Map(
      answers.map((a) => [Number(a.question_id), a.selected_option]),
    );
    let correctCount = 0;
    const review = questionsWithAnswer.map((q) => {
      const selected = answerMap.get(q.id) || null;
      const item = new ExamReviewItem({
        question_id: q.id,
        question_text: q.question_text,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        correct_option: q.correct_option,
        selected_option: selected,
      });
      if (item.is_correct) correctCount++;
      return item;
    });
    const totalQuestions = questionsWithAnswer.length;
    const score =
      totalQuestions > 0
        ? Number(((correctCount / totalQuestions) * 10).toFixed(2))
        : 0;
    return {
      correctCount,
      totalQuestions,
      score,
      review,
    };
  }
  async _recordStreakSafely(userId, timezoneOffsetMinutes) {
    try {
      await streakService.recordActivity(
        userId,
        Number.isInteger(timezoneOffsetMinutes) ? timezoneOffsetMinutes : 0,
      );
    } catch (err) {
      console.error(
        "Lỗi ghi nhận streak sau khi nộp bài thi:",
        safeErrorSummary(err),
      );
    }
  }
  async submitExam(params) {
    const { userId, examId, sessionId, answers, timezoneOffsetMinutes } =
      params;
    const exam = await examRepository.findById(examId);
    if (!exam) {
      throw new AppException(ApplicationCode.EXAM_NOT_FOUND);
    }
    const session = await examRepository.findSessionById(sessionId, userId);
    const { maxAllowedSeconds } = await this._validateAntiCheat(
      session,
      exam,
      examId,
    );
    const questionsWithAnswer =
      await examRepository.findQuestionsWithAnswer(examId);
    const { correctCount, totalQuestions, score, review } = this._gradeExam(
      questionsWithAnswer,
      answers,
    );
    const effectiveTimezoneOffsetMinutes = Number.isInteger(
      timezoneOffsetMinutes,
    )
      ? timezoneOffsetMinutes
      : 0;
    const submission = await examRepository.saveSubmission({
      userId,
      examId,
      sessionId,
      answers,
      score,
      maxAllowedSeconds,
    });
    if (submission.status === "NOT_FOUND") {
      throw new AppException(ApplicationCode.EXAM_SESSION_NOT_FOUND);
    }
    if (submission.status === "ALREADY_SUBMITTED") {
      throw new AppException(ApplicationCode.EXAM_ALREADY_SUBMITTED);
    }
    if (submission.status === "CANCELLED") {
      throw new AppException(ApplicationCode.EXAM_SESSION_CANCELLED);
    }
    if (submission.status === "EXPIRED") {
      throw new AppException(ApplicationCode.EXAM_EXPIRED, {
        duration: exam.duration,
      });
    }
    if (submission.status !== "SAVED") {
      throw new AppException(ApplicationCode.EXAM_SESSION_INVALID);
    }
    const finalTimeSpentSeconds = submission.timeSpent;
    await this._recordStreakSafely(userId, effectiveTimezoneOffsetMinutes);
    let assignedTier = null;
    if (exam.exam_type === "PLACEMENT") {
      const [beginnerMax, intermediateMax] = await Promise.all([
        systemSettingService.get("placement.beginner_max", 5.0),
        systemSettingService.get("placement.intermediate_max", 8.0),
      ]);
      assignedTier = classifyTier(score, {
        beginnerMax,
        intermediateMax,
      });
      await userRepository.updateTier(userId, assignedTier);
    }
    const wrongQuestions = review
      .map((r, index) => {
        const selectedKey = r.selected_option
          ? `option_${r.selected_option.toLowerCase()}`
          : null;
        const correctKey = r.correct_option
          ? `option_${r.correct_option.toLowerCase()}`
          : null;
        return {
          question_number: index + 1,
          question_id: r.question_id,
          question_text: r.question_text,
          selected_option: r.selected_option,
          selected_text: selectedKey ? r[selectedKey] : "Không trả lời",
          correct_option: r.correct_option,
          correct_text: correctKey ? r[correctKey] : "",
          is_correct: r.is_correct,
        };
      })
      .filter((r) => !r.is_correct);
    examProducer
      .publishExamSubmitted({
        userId,
        examId: Number(examId),
        sessionId: Number(sessionId),
        score,
        correctCount,
        totalQuestions,
        timeSpentSeconds: finalTimeSpentSeconds,
        wrongQuestions,
        submittedAt: new Date().toISOString(),
      })
      .catch((err) => {
        console.warn("[Kafka Publish Error]", safeErrorSummary(err));
      });
    activityProducer
      .publishActivityCompleted({
        userId,
        activityType: "EXAM_SUBMITTED",
        referenceId: Number(examId),
        score,
        timezoneOffsetMinutes: effectiveTimezoneOffsetMinutes,
      })
      .catch((err) => {
        console.warn("[Kafka Activity Publish Error]", safeErrorSummary(err));
      });
    const result = new ExamResultDetail({
      session_id: Number(sessionId),
      score,
      correct_count: correctCount,
      total_questions: totalQuestions,
      time_spent: finalTimeSpentSeconds,
      review,
      tier_assigned: assignedTier,
    });
    return result;
  }
  async getAiFeedback(userId, sessionId) {
    const session = await examRepository.findSessionById(sessionId, userId);
    if (!session) {
      throw new AppException(ApplicationCode.EXAM_SESSION_NOT_FOUND);
    }
    const redisClient = require("../config/redis");
    const raw = await redisClient.get(`${CACHE_PREFIX}${sessionId}`);
    if (!raw) {
      if (session.status === "SUBMITTED") {
        const lockKey = `${RECOVERY_PREFIX}${sessionId}`;
        const acquired = await redisClient.set(lockKey, "queued", { NX: true, EX: RECOVERY_TTL_SECONDS });
        if (acquired) {
          this._recoverAiFeedback(userId, session, lockKey).catch(error => {
            console.warn("[AI Feedback Recovery]", safeErrorSummary(error));
          });
        }
      }
      return {
        status: "PROCESSING",
        message: "Hệ thống AI đang phân tích bài thi qua hàng đợi Kafka...",
      };
    }
    const feedback = JSON.parse(raw);
    if (typeof feedback.commonMistakes === "string") {
      const cleaned = feedback.commonMistakes.replace(/\bQ(\d+):/gi, "Câu $1:");
      feedback.commonMistakes = cleaned
        .split(/(?:^|\s+)(?:\d+[\.\)]\s+)/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return feedback;
  }
  async _recoverAiFeedback(userId, session, lockKey) {
    const redisClient = require("../config/redis");
    try {
      const result = await examRepository.findResultBySessionId(userId, session.id);
      if (!result?.review?.length) {
        await redisClient.del(lockKey);
        return;
      }
      const review = result.review.map(item => new ExamReviewItem(item));
      const wrongQuestions = review.map((item, index) => ({
        question_number: index + 1,
        question_id: item.question_id,
        question_text: item.question_text,
        selected_option: item.selected_option,
        selected_text: item.selected_option ? item[`option_${item.selected_option.toLowerCase()}`] : "Không trả lời",
        correct_option: item.correct_option,
        correct_text: item[`option_${item.correct_option.toLowerCase()}`] || "",
        is_correct: item.is_correct,
      })).filter(item => !item.is_correct);
      const sent = await examProducer.publishExamSubmitted({
        userId,
        examId: Number(session.exam_id),
        sessionId: Number(session.id),
        score: Number(result.score),
        correctCount: review.length - wrongQuestions.length,
        totalQuestions: review.length,
        timeSpentSeconds: result.time_spent,
        wrongQuestions,
        submittedAt: result.submitted_at,
      });
      if (!sent) await redisClient.del(lockKey);
    } catch (error) {
      await redisClient.del(lockKey).catch(() => false);
      throw error;
    }
  }
  async getPlacementExam() {
    const exam = await examRepository.findByType("PLACEMENT");
    if (!exam) throw new AppException(ApplicationCode.PLACEMENT_EXAM_NOT_FOUND);
    return exam;
  }

  async getManagedExams(params) {
    return examRepository.findManagedPage(params);
  }

  async getManagedExamDetail(examId) {
    const id = parseInt(examId, 10);
    if (isNaN(id)) throw new AppException(ApplicationCode.EXAM_ID_INVALID);
    const exam = await examRepository.findManagedDetail(id);
    if (!exam) throw new AppException(ApplicationCode.EXAM_NOT_FOUND);
    return exam;
  }

  async deleteExam(examId) {
    const id = parseInt(examId, 10);
    if (isNaN(id)) throw new AppException(ApplicationCode.EXAM_ID_INVALID);
    const deleted = await examRepository.deleteWithRelations(id);
    if (!deleted) throw new AppException(ApplicationCode.EXAM_NOT_FOUND);
    return deleted;
  }

  async generateExam({
    topicId,
    count = 10,
    duration = 15,
    title,
    method = "AUTO",
    examType = "TOPIC",
  }) {
    const questionCount = Math.min(50, Math.max(4, parseInt(count, 10) || 10));
    const examDuration = Math.min(
      180,
      Math.max(5, parseInt(duration, 10) || 15),
    );
    let targetTopic = null;
    let finalTitle = title ? title.trim() : "";
    if (examType === "TOPIC") {
      const tId = parseInt(topicId, 10);
      if (isNaN(tId)) {
        throw new AppException(ApplicationCode.TOPIC_ID_INVALID);
      }
      targetTopic = await topicRepository.findById(tId);
      if (!targetTopic) {
        throw new AppException(ApplicationCode.TOPIC_NOT_FOUND);
      }
      if (!finalTitle) {
        finalTitle = `Đề thi: ${targetTopic.title}`;
      }
    } else {
      if (!finalTitle) {
        finalTitle = "Bài kiểm tra đầu vào (Placement Test)";
      }
    }
    let questions = [];
    let generationSource = "DATABASE";
    const aiEnabled = await systemSettingService.get(
      "ai.enable_generation",
      true,
    );
    if (method === "AI" && !aiEnabled) {
      throw new AppException(ApplicationCode.EXAM_GENERATION_DISABLED);
    }
    if ((method === "AI" || method === "AUTO") && GROQ_API_KEY && aiEnabled) {
      try {
        let prompt;
        if (examType === "PLACEMENT") {
          const [beginnerTopics, intermediateTopics, advancedTopics] =
            await Promise.all([
              topicRepository.findSampleByDifficulty("BEGINNER", 5),
              topicRepository.findSampleByDifficulty("INTERMEDIATE", 5),
              topicRepository.findSampleByDifficulty("ADVANCED", 5),
            ]);
          const topicsByTier = {
            BEGINNER: beginnerTopics,
            INTERMEDIATE: intermediateTopics,
            ADVANCED: advancedTopics,
          };
          prompt = this._buildPlacementPrompt(topicsByTier, questionCount);
        } else {
          prompt = this._buildTopicPrompt(targetTopic, questionCount);
        }
        const parsed = await this._callGroq(prompt);
        questions = this._validateQuestions(parsed);
        generationSource = "AI (Groq/LLM)";
      } catch (aiError) {
        console.warn("AI generation thất bại:", aiError.message);
        if (method === "AI") {
          throw new AppException(ApplicationCode.EXAM_GENERATION_FAILED);
        }
      }
    }
    if (questions.length === 0) {
      if (examType === "TOPIC") {
        questions = await this._generateQuestionsFromDb(
          targetTopic,
          questionCount,
        );
        generationSource = "Kho từ vựng chuẩn (Database)";
      } else {
        throw new AppException(ApplicationCode.PLACEMENT_AI_REQUIRED);
      }
    }
    if (questions.length === 0) {
      throw new AppException(ApplicationCode.EXAM_QUESTIONS_NOT_GENERATED);
    }
    const examId = await examRepository.createWithQuestions({
      topicId: targetTopic ? targetTopic.id : null,
      title: finalTitle,
      duration: examDuration,
      examType,
      questions,
    });
    return {
      id: examId,
      title: finalTitle,
      topicId: targetTopic ? targetTopic.id : null,
      topicTitle: targetTopic ? targetTopic.title : null,
      duration: examDuration,
      examType,
      questionCount: questions.length,
      generationSource,
      questions,
    };
  }

  _buildTopicPrompt(topic, count) {
    return `You are an expert Cambridge/IELTS/TOEIC English test creator.
Generate exactly ${count} multiple-choice English questions (4 options A/B/C/D, strictly 1 correct answer) for the topic: "${topic.title}"${topic.description ? ` (${topic.description})` : ""}.

STRICT REQUIREMENTS:
1. 100% ENGLISH ONLY: Both the question text and all 4 options (A, B, C, D) MUST BE 100% IN ENGLISH. Absolutely DO NOT include any Vietnamese words, sentences, or translations anywhere.
2. Question Styles (mix of the following):
   - Fill-in-the-blank / Contextual sentence (Cloze): e.g. "The manager asked the team to prepare a preliminary ______ before the meeting."
   - Vocabulary definition & usage: e.g. "Which of the following words describes a person/thing that ...?"
   - Synonyms / Contextual meaning: e.g. "Which word is closest in meaning to '...' in the sentence: '...'?"
3. Options:
   - Each option (A, B, C, D) must be a single English word or short English phrase of the same grammatical category.
   - All 4 options must be distinct, valid, plausible English words.
4. Output format: Return ONLY a valid JSON object without markdown code blocks, without extra comments.

Format:
{
  "questions": [
    { "question_text": "...", "option_a": "...", "option_b": "...", "option_c": "...", "option_d": "...", "correct_option": "A" }
  ]
}`;
  }

  _buildPlacementPrompt(topicsByTier, count) {
    const perTier = Math.floor(count / 3);
    const lastTierCount = count - perTier * 2;
    const listTitles = (tier) =>
      (topicsByTier[tier] || []).map((t) => t.title).join(", ") ||
      "(general English)";
    return `You are an expert English language examiner designing a formal Placement Test to accurately assess and classify learners into BEGINNER, INTERMEDIATE, and ADVANCED levels.

Generate exactly ${count} multiple-choice English questions (4 options A/B/C/D, strictly 1 correct answer), arranged from EASIEST to HARDEST:
- ${perTier} BEGINNER questions (A1-A2 level): basic grammar, common everyday vocabulary (topics: ${listTitles("BEGINNER")})
- ${perTier} INTERMEDIATE questions (B1-B2 level): prepositions, phrasal verbs, tenses, collocations (topics: ${listTitles("INTERMEDIATE")})
- ${lastTierCount} ADVANCED questions (C1-C2 level): complex grammar, subtle vocabulary nuances, idioms (topics: ${listTitles("ADVANCED")})

STRICT REQUIREMENTS:
1. 100% ENGLISH ONLY: Both question text and all 4 options (A, B, C, D) MUST BE IN ENGLISH. Never use Vietnamese.
2. Order questions strictly from easiest (question 1) to hardest (question ${count}).
3. All 4 options must be distinct, plausible English words or phrases.
4. Output format: Return ONLY valid JSON, no markdown code blocks.

Format:
{
  "questions": [
    { "question_text": "...", "option_a": "...", "option_b": "...", "option_c": "...", "option_d": "...", "correct_option": "A" }
  ]
}`;
  }

  async _callGroq(prompt, { retries = 3 } = {}) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: ACTIVE_MODEL,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.7,
          response_format: {
            type: "json_object",
          },
        }),
      });
      if (res.status === 429) {
        const wait = 2500 * attempt;
        await sleep(wait);
        continue;
      }
      if (!res.ok) {
        throw new AppException(ApplicationCode.AI_REQUEST_FAILED, {
          status: res.status,
        });
      }
      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new AppException(ApplicationCode.AI_RESPONSE_EMPTY);
      try {
        return JSON.parse(content);
      } catch (e) {
        throw new AppException(ApplicationCode.AI_RESPONSE_INVALID);
      }
    }
    throw new AppException(ApplicationCode.AI_RATE_LIMITED);
  }

  _validateQuestions(parsed) {
    if (!parsed || !Array.isArray(parsed.questions)) {
      throw new AppException(ApplicationCode.AI_QUESTIONS_INVALID);
    }
    const valid = [];
    for (const q of parsed.questions) {
      const opts = [q.option_a, q.option_b, q.option_c, q.option_d];
      const ok =
        typeof q.question_text === "string" &&
        q.question_text.trim().length > 0 &&
        opts.every((o) => typeof o === "string" && o.trim().length > 0) &&
        ["A", "B", "C", "D"].includes(q.correct_option) &&
        new Set(opts.map((o) => o.trim().toLowerCase())).size === 4;
      if (ok) valid.push(q);
    }
    if (valid.length === 0) {
      throw new AppException(ApplicationCode.AI_QUESTIONS_EMPTY);
    }
    return valid;
  }

  async _generateQuestionsFromDb(topic, count) {
    const topicWords = await wordRepository.findExamVocabularyByTopic(topic.id);
    if (topicWords.length < 4) {
      throw new AppException(ApplicationCode.TOPIC_WORDS_INSUFFICIENT, {
        topicTitle: topic.title,
      });
    }
    const otherWords = await wordRepository.findExamDistractorsOutsideTopic(
      topic.id,
    );
    const cleanMeaning = (str) => {
      if (!str) return "";
      const parts = str
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      return parts.slice(0, 2).join(", ");
    };
    const TEMPLATES = [
      (w, t, m) => `Which English word means "${m}" in the context of "${t}"?`,
      (w, t, m) =>
        `Choose the correct word to complete: "The team explored the importance of ______ in our ${t.toLowerCase()} study."`,
      (w, t, m) =>
        `Select the English term that matches the following description: "${m}".`,
      (w, t, m) =>
        `Fill in the blank with the appropriate word: "During our session about ${t.toLowerCase()}, we focused on '______'."`,
      (w, t, m) =>
        `Which of the following English words corresponds to "${m}"?`,
      (w, t, m) =>
        `Choose the word that correctly fits the context: "We need to understand the concept of ______ before continuing the ${t.toLowerCase()} exercise."`,
    ];
    const shuffledTopicWords = [...topicWords].sort(() => 0.5 - Math.random());
    const selectedWords = shuffledTopicWords.slice(
      0,
      Math.min(count, topicWords.length),
    );
    const rawQuestions = [];
    for (let i = 0; i < selectedWords.length; i++) {
      const target = selectedWords[i];
      const meaning = cleanMeaning(target.meaning_vi);
      const templateFn = TEMPLATES[i % TEMPLATES.length];
      const question_text = templateFn(target.word, topic.title, meaning);
      const correctText = target.word;
      const otherEnglishWords = shuffledTopicWords
        .filter((w) => w.id !== target.id)
        .map((w) => w.word)
        .filter((w) => w.toLowerCase() !== correctText.toLowerCase());
      const fallbackWords = otherWords
        .map((w) => w.word)
        .filter((w) => w.toLowerCase() !== correctText.toLowerCase());
      const distractorPool = [
        ...new Set([...otherEnglishWords, ...fallbackWords]),
      ];
      distractorPool.sort(() => 0.5 - Math.random());
      const distractors = distractorPool.slice(0, 3);
      if (distractors.length < 3) continue;
      const allOptions = [correctText, ...distractors].sort(
        () => 0.5 - Math.random(),
      );
      const optLetters = ["A", "B", "C", "D"];
      const correctIndex = allOptions.indexOf(correctText);
      rawQuestions.push({
        question_text,
        option_a: allOptions[0],
        option_b: allOptions[1],
        option_c: allOptions[2],
        option_d: allOptions[3],
        correct_option: optLetters[correctIndex],
      });
    }
    return this._validateQuestions({
      questions: rawQuestions,
    });
  }
}
module.exports = new ExamService();
