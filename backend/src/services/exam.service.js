const { generatePlannedQuestions } = require("../utils/generate-exam-questions");
const { policy: examPolicy, getExamPlan } = require("../constants/exam-question.constants");
require("../config/env");
const { safeErrorSummary } = require("../utils/safe-error");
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
const { isEnglishExamQuestion, hasMixedQuestionTypes, selectGeneratedQuestions } = require("../utils/exam-question-validation");
const { isValidAnswer, answerText } = require("../utils/exam-answer");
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
    const byId = new Map(questionsWithAnswer.map(question => [Number(question.id), question]));
    if (answers.some(answer => !byId.has(Number(answer.question_id)) || !isValidAnswer(byId.get(Number(answer.question_id)), answer.selected_option))) {
      throw new AppException(ApplicationCode.EXAM_SUBMISSION_INVALID);
    }
    let correctCount = 0;
    const review = questionsWithAnswer.map((q) => {
      const selected = answerMap.get(q.id) || null;
      const item = new ExamReviewItem({
        question_type: q.question_type,
        accepted_answers: q.accepted_answers,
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
        return {
          question_type: r.question_type,
          question_number: index + 1,
          question_id: r.question_id,
          question_text: r.question_text,
          selected_option: r.selected_option,
          selected_text: answerText(r, r.selected_option),
          correct_option: r.correct_option,
          correct_text: answerText(r, r.correct_option),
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
  async getAiFeedback(userId, sessionId, { retry = false } = {}) {
    const session = await examRepository.findSessionById(sessionId, userId);
    if (!session) {
      throw new AppException(ApplicationCode.EXAM_SESSION_NOT_FOUND);
    }
    const redisClient = require("../config/redis");
    const cacheKey = `${CACHE_PREFIX}${sessionId}`;
    let raw = await redisClient.get(cacheKey);
    if (raw) {
      const cached = JSON.parse(raw);
      const legacyFallback = cached.provider === "Offline Rule Engine" || (Array.isArray(cached.commonMistakes) && cached.commonMistakes.some(item => typeof item === "string" && item.includes("Chưa có giải thích AI")));
      if (legacyFallback || (retry && cached.status === "FAILED")) {
        await redisClient.eval("if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1], KEYS[2]) else return 0 end", {
          keys: [cacheKey, `${RECOVERY_PREFIX}${sessionId}`], arguments: [raw],
        });
        raw = await redisClient.get(cacheKey);
      }
    }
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
        question_type: item.question_type,
        question_number: index + 1,
        question_id: item.question_id,
        question_text: item.question_text,
        selected_option: item.selected_option,
        selected_text: answerText(item, item.selected_option),
        correct_option: item.correct_option,
        correct_text: answerText(item, item.correct_option),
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
    count = examPolicy.minQuestions,
    duration,
    title,
    method = "AUTO",
    examType = "TOPIC",
  }) {
    const questionCount = Number(count);
    let plan;
    try { plan = getExamPlan(questionCount); } catch {
      throw new AppException(ApplicationCode.EXAM_GENERATION_COUNT_INVALID, { min: examPolicy.minQuestions, max: examPolicy.maxQuestions });
    }
    const examDuration = duration == null ? plan.minimumDurationMinutes : Number(duration);
    if (!Number.isInteger(examDuration) || examDuration < plan.minimumDurationMinutes || examDuration > examPolicy.maxDurationMinutes) {
      throw new AppException(ApplicationCode.EXAM_GENERATION_DURATION_INVALID, { count: questionCount, min: plan.minimumDurationMinutes, max: examPolicy.maxDurationMinutes });
    }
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
    let generationError = null;
    const aiEnabled = await systemSettingService.get(
      "ai.enable_generation",
      true,
    );
    if (method === "AI" && !GROQ_API_KEY) {
      throw new AppException(ApplicationCode.AI_CONFIGURATION_REQUIRED);
    }
    if (method === "AI" && !aiEnabled) {
      throw new AppException(ApplicationCode.EXAM_GENERATION_DISABLED);
    }
    if ((method === "AI" || method === "AUTO") && GROQ_API_KEY && aiEnabled) {
      try {
        const context = examType === "PLACEMENT" ? "Placement test covering everyday English, grammar and vocabulary from A1 to C2" : `${targetTopic.title}. ${targetTopic.description || ""}`;
        questions = await generatePlannedQuestions(context, questionCount, prompt => this._callGroq(prompt));
        questions = this._validateQuestions({ questions }, questionCount);
        generationSource = "AI (Groq/LLM)";
      } catch (aiError) {
        generationError = aiError;
        console.warn("AI generation thất bại:", safeErrorSummary(aiError));
        if (method === "AI") {
          throw aiError;
        }
      }
    }
    if (questions.length === 0) {
      if (examType === "TOPIC") {
        try {
          questions = await this._generateQuestionsFromDb(targetTopic, questionCount);
        } catch (error) {
          if (generationError) throw generationError;
          if (!GROQ_API_KEY && method !== "DATABASE") throw new AppException(ApplicationCode.AI_CONFIGURATION_REQUIRED);
          if (!aiEnabled && method !== "DATABASE") throw new AppException(ApplicationCode.EXAM_GENERATION_DISABLED);
          throw error;
        }
        generationSource = "Ngân hàng câu hỏi (Database)";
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
      distribution: plan.distribution,
      minimumDuration: plan.minimumDurationMinutes,
      generationSource,
      questions,
    };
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

  _validateQuestions(parsed, expectedCount) {
    const selected = selectGeneratedQuestions(parsed, expectedCount);
    parsed = { questions: selected };
    if (!Array.isArray(parsed?.questions) || !parsed.questions.length
        || !parsed.questions.every(isEnglishExamQuestion)
        || (expectedCount && parsed.questions.length !== expectedCount)
        || (expectedCount >= 3 && !hasMixedQuestionTypes(parsed.questions))) {
      throw new AppException(ApplicationCode.AI_QUESTIONS_INVALID);
    }
    return parsed.questions;
  }

  async _generateQuestionsFromDb(topic, count) {
    const candidates = await examRepository.findReusableQuestionsByTopic(topic.id);
    const questions = selectGeneratedQuestions({ questions: candidates.sort(() => Math.random() - 0.5) }, count);
    if (questions.length !== count) {
      throw new AppException(ApplicationCode.EXAM_QUESTIONS_NOT_GENERATED);
    }
    return questions;
  }

}
module.exports = new ExamService();
