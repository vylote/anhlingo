const wordRepository = require("../repositories/word.repository");
const { safeErrorSummary } = require("../utils/safe-error");
const wordQuestionRepository = require("../repositories/word-question.repository");
const lessonRepository = require("../repositories/lesson.repository");
const streakService = require("./streak.service");
const systemSettingService = require("./system-setting.service");
const activityProducer = require("../kafka/producers/activity.producer");
const vocabProducer = require("../kafka/producers/vocab.producer");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function cleanMeaning(rawMeaning) {
  if (!rawMeaning) return "";
  let cleaned = rawMeaning.split(/[;\n]/)[0].trim();
  cleaned = cleaned.replace(/^\([^)]+\)\s*/, "").trim();
  if (cleaned.length > 75) {
    cleaned = cleaned.substring(0, 75).trim() + "...";
  }
  return cleaned;
}
class TopicLessonService {
  async _generateAiQuestions(words) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey || words.length === 0) return [];
    const prompt = `You are an expert Cambridge English exam creator.
Generate exactly ${words.length} multiple-choice English questions to test these ${words.length} vocabulary words:
${words.map((w, i) => `${i + 1}. "${w.word}" (Meaning: ${w.meaning_vi})`).join("\n")}

STRICT REQUIREMENTS:
1. Generate exactly 1 question for each word, in the exact same order.
2. Style: Contextual sentence with fill-in-the-blank (Cloze) where the target word fits in the blank "______", OR natural definition question.
3. 100% IN ENGLISH: Question and all options A, B, C, D must be 100% in natural English.
4. Exactly one correct option. The other 3 options must be plausible English words.
5. Return ONLY a valid JSON object matching:
{
  "questions": [
    {
      "word": "...",
      "question_text": "...",
      "option_a": "...",
      "option_b": "...",
      "option_c": "...",
      "option_d": "...",
      "correct_option": "A"
    }
  ]
}`;
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: {
          type: "json_object",
        },
        temperature: 0.6,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      throw new AppException(ApplicationCode.AI_REQUEST_FAILED, {
        status: res.status,
      });
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);
    if (
      !parsed ||
      !Array.isArray(parsed.questions) ||
      parsed.questions.length === 0
    ) {
      throw new AppException(ApplicationCode.AI_RESPONSE_INVALID);
    }
    return words.map((targetWord, idx) => {
      const aiQ = parsed.questions[idx] || parsed.questions[0];
      return {
        wordId: targetWord.id,
        word: targetWord.word,
        questionText:
          aiQ.question_text ||
          `Which English word means: "${cleanMeaning(targetWord.meaning_vi)}"?`,
        optionA: aiQ.option_a,
        optionB: aiQ.option_b,
        optionC: aiQ.option_c,
        optionD: aiQ.option_d,
        correctOption: ["A", "B", "C", "D"].includes(aiQ.correct_option)
          ? aiQ.correct_option
          : "A",
      };
    });
  }
  async _generateFallbackQuestions(words) {
    const excludeIds = words.map((w) => w.id);
    const distractorWords = await wordRepository.findDistractorWords(
      excludeIds,
      35,
    );
    const OPTION_LETTERS = ["A", "B", "C", "D"];
    return words.map((targetWord) => {
      const correctWord = targetWord.word.trim();
      const otherLessonWords = words
        .filter((w) => w.id !== targetWord.id)
        .map((w) => w.word.trim());
      const allWrongOptions = Array.from(
        new Set([...otherLessonWords, ...distractorWords]),
      ).filter((w) => w && w.toLowerCase() !== correctWord.toLowerCase());
      const selectedWrong = shuffleArray(allWrongOptions).slice(0, 3);
      const fallbackOptions = ["example", "practice", "lesson"];
      let fbIdx = 0;
      while (selectedWrong.length < 3) {
        selectedWrong.push(
          fallbackOptions[fbIdx++] || `word_${selectedWrong.length + 1}`,
        );
      }
      const options = shuffleArray([correctWord, ...selectedWrong]);
      const correctIndex = options.indexOf(correctWord);
      const correctOption = OPTION_LETTERS[correctIndex];
      return {
        wordId: targetWord.id,
        word: targetWord.word,
        questionText: `Which English word means: "${cleanMeaning(targetWord.meaning_vi)}"?`,
        optionA: options[0],
        optionB: options[1],
        optionC: options[2],
        optionD: options[3],
        correctOption,
      };
    });
  }
  async getLesson(topicId, userId = null) {
    const existing = await lessonRepository.getActiveSession(userId, topicId);
    if (existing) return this.sessionResponse(existing);
    const wordsPerLesson = await systemSettingService.get(
      "learning.words_per_lesson",
      10,
    );
    const words = await wordRepository.findRandomByTopic(
      topicId,
      wordsPerLesson,
    );
    if (words.length === 0) {
      throw new AppException(ApplicationCode.TOPIC_VOCABULARY_EMPTY);
    }
    const wordIds = words.map((w) => w.id);
    const existingRows = await wordQuestionRepository.findByWordIds(wordIds);
    const existingMap = new Map(existingRows.map((q) => [q.word_id, q]));
    const missingWords = words.filter((w) => !existingMap.has(w.id));
    if (missingWords.length > 0) {
      let newlyGenerated = null;
      try {
        newlyGenerated = await this._generateAiQuestions(missingWords);
      } catch (aiErr) {
        console.warn(
          "[TopicLesson AI Gen Warning - Using fallback]",
          aiErr.message,
        );
      }
      if (!newlyGenerated || newlyGenerated.length === 0) {
        newlyGenerated = await this._generateFallbackQuestions(missingWords);
      }
      try {
        const toSave = newlyGenerated.map((q) => ({
          wordId: q.wordId,
          questionText: q.questionText,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctOption: q.correctOption,
        }));
        const savedRows = await wordQuestionRepository.saveBatch(toSave);
        savedRows.forEach((r) => {
          existingMap.set(r.wordId, {
            id: r.id,
            word_id: r.wordId,
            question_text: r.questionText,
            option_a: r.optionA,
            option_b: r.optionB,
            option_c: r.optionC,
            option_d: r.optionD,
            correct_option: r.correctOption,
          });
        });
      } catch (saveErr) {
        console.warn("[WordQuestion DB Save Warning]", saveErr.message);
      }
    }
    const finalQuestions = words.map((w) => {
      const q = existingMap.get(w.id);
      return {
        id: q.id,
        word: w.word,
        wordId: w.id,
        questionText: q.question_text,
        optionA: q.option_a,
        optionB: q.option_b,
        optionC: q.option_c,
        optionD: q.option_d,
        correctOption: q.correct_option,
      };
    });
    const lesson = {
      vocabulary: words.map((w) => ({
        wordId: w.id,
        word: w.word,
        pronunciation: w.pronunciation,
        meaningVi: w.meaning_vi,
      })),
      questions: finalQuestions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
      })),
      pronunciationWords: words.map((w) => ({
        word: w.word,
        pronunciation: w.pronunciation,
      })),
    };
    return this.sessionResponse(await lessonRepository.createSession(userId, topicId, lesson));
  }
  sessionResponse(session) {
    return { ...session.lesson, sessionId: session.id, revision: session.revision, progress: session.progress };
  }
  async saveProgress(userId, topicId, payload) {
    const { sessionId, revision, progress } = payload || {};
    if (typeof sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(sessionId) || !Number.isInteger(revision) || revision < 0 || !progress || typeof progress !== "object") throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const session = await lessonRepository.getSession(userId, topicId, sessionId);
    if (!session || session.completed_at) throw new AppException(ApplicationCode.LESSON_QUESTIONS_INVALID);
    const lesson = session.lesson;
    if (!["learn","quiz","pronunciation"].includes(progress.phase) || !Number.isInteger(progress.quizIndex) || progress.quizIndex < 0 || progress.quizIndex >= lesson.questions.length || !Number.isInteger(progress.pronIndex) || progress.pronIndex < 0 || progress.pronIndex >= lesson.pronunciationWords.length) throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const answers = progress.quizAnswers;
    const pronunciation = progress.pronResults;
    if (!answers || !pronunciation || Array.isArray(answers) || Array.isArray(pronunciation) || typeof answers !== "object" || typeof pronunciation !== "object" || Object.entries(answers).some(([id,value]) => !lesson.questions.some(q => String(q.id) === id) || !["A","B","C","D"].includes(value)) || Object.entries(pronunciation).some(([word,value]) => !lesson.pronunciationWords.some(w => w.word === word) || typeof value !== "boolean")) throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const saved = await lessonRepository.saveProgress(userId, topicId, sessionId, revision, { phase: progress.phase, quizIndex: progress.quizIndex, pronIndex: progress.pronIndex, quizAnswers: answers, pronResults: pronunciation });
    return saved ? { conflict: false, ...this.sessionResponse(saved) } : { conflict: true, ...this.sessionResponse(await lessonRepository.getSession(userId, topicId, sessionId)) };
  }
  gradeQuiz(questionsWithAnswer, answers) {
    const answerMap = new Map(
      answers.map((a) => [Number(a.question_id), a.selected_option]),
    );
    let correctCount = 0;
    for (const q of questionsWithAnswer) {
      const correct = q.correctOption || q.correct_option;
      if (answerMap.get(q.id) === correct) correctCount++;
    }
    return questionsWithAnswer.length > 0
      ? (correctCount / questionsWithAnswer.length) * 100
      : 0;
  }
  async _recordStreakSafely(userId, timezoneOffsetMinutes) {
    try {
      await streakService.recordActivity(
        userId,
        Number.isInteger(timezoneOffsetMinutes) ? timezoneOffsetMinutes : 0,
      );
    } catch (err) {
      console.error(
        "Lỗi ghi nhận streak sau khi hoàn thành bài học:",
        safeErrorSummary(err),
      );
    }
  }
  async completeLesson({
    userId,
    topicId,
    questionIds,
    sessionId,
    quizAnswers,
    pronunciationResults,
    timezoneOffsetMinutes,
  }) {
    if (typeof sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(sessionId)) throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const session = await lessonRepository.getSession(userId, topicId, sessionId);
    if (!session) throw new AppException(ApplicationCode.LESSON_QUESTIONS_INVALID);
    if (session.completed_at) return session.result;
    if (questionIds.length !== session.lesson.questions.length || questionIds.some(id => !session.lesson.questions.some(q => q.id === id)) || pronunciationResults.length !== session.lesson.pronunciationWords.length || new Set(pronunciationResults.map(r => r.word)).size !== pronunciationResults.length || pronunciationResults.some(r => !session.lesson.pronunciationWords.some(w => w.word === r.word))) throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const questionsWithAnswer = await wordQuestionRepository.findByIdsAndTopic(questionIds, topicId);
    if (!questionsWithAnswer || questionsWithAnswer.length === 0) {
      throw new AppException(ApplicationCode.LESSON_QUESTIONS_INVALID);
    }
    const quizScore = this.gradeQuiz(questionsWithAnswer, quizAnswers);
    const totalPronounced = pronunciationResults.length;
    const correctPronounced = pronunciationResults.filter(
      (r) => r.isCorrect,
    ).length;
    const pronunciationScore =
      totalPronounced > 0 ? (correctPronounced / totalPronounced) * 100 : 0;
    const attempt = await lessonRepository.finishSession({
      sessionId,
      userId,
      topicId,
      quizScore: Math.round(quizScore * 100) / 100,
      pronunciationScore: Math.round(pronunciationScore * 100) / 100,
    });
    if (attempt.replayed) return attempt;
    const effectiveTimezoneOffsetMinutes = Number.isInteger(
      timezoneOffsetMinutes,
    )
      ? timezoneOffsetMinutes
      : 0;
    await this._recordStreakSafely(userId, effectiveTimezoneOffsetMinutes);
    const combinedScore = (quizScore + pronunciationScore) / 2;
    activityProducer
      .publishActivityCompleted({
        userId,
        activityType: "LESSON_COMPLETED",
        referenceId: Number(topicId),
        score: Math.round((combinedScore + Number.EPSILON) * 100) / 100,
        timezoneOffsetMinutes: effectiveTimezoneOffsetMinutes,
      })
      .catch((err) => {
        console.warn("[Kafka Activity Publish Error]", safeErrorSummary(err));
      });
    const failedItems = [];
    for (const q of questionsWithAnswer) {
      const selected = quizAnswers.find(
        (a) => Number(a.question_id) === q.id,
      )?.selected_option;
      const correct = q.correctOption || q.correct_option;
      if (selected && selected !== correct && q.word) {
        failedItems.push({
          word: q.word,
          wordId: q.wordId || q.id,
          reason: "Chọn sai từ vựng trong bài trắc nghiệm",
        });
      }
    }
    for (const item of pronunciationResults.filter((r) => !r.isCorrect)) {
      if (
        !failedItems.some(
          (f) => f.word.toLowerCase() === item.word.toLowerCase(),
        )
      ) {
        failedItems.push({
          word: item.word,
          wordId: null,
          reason: "Phát âm chưa chuẩn trong bài học chủ đề",
        });
      }
    }
    if (failedItems.length > 0) {
      (async () => {
        try {
          const events = [];
          for (const item of failedItems) {
            let wordObj = await wordRepository.findByExactWord(item.word);
            if (wordObj) {
              events.push({
                userId,
                wordId: wordObj.id,
                word: wordObj.word,
                topicId: Number(topicId),
                eventType: "VOCAB_FAILED",
                mistakeDetail: item.reason,
                timestamp: Date.now(),
              });
            }
          }
          if (events.length > 0) {
            await vocabProducer.publishBatchVocabEvents(events);
          }
        } catch (vocabErr) {
          console.warn("[Kafka Vocab Publish Error]", vocabErr.message);
        }
      })();
    }
    return {
      quizScore: Math.round((quizScore + Number.EPSILON) * 100) / 100,
      pronunciationScore:
        Math.round((pronunciationScore + Number.EPSILON) * 100) / 100,
      combinedScore: Math.round((combinedScore + Number.EPSILON) * 100) / 100,
      completedAt: attempt.completedAt,
    };
  }
}
module.exports = new TopicLessonService();
