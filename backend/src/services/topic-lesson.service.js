const { orderLessonOptions } = require("../utils/lesson-option-order");
const { OPTION_LETTERS } = require("../constants/lesson.constants");
const {
  mapSeries
} = require("../utils/async-series");
const {
  generateLessonQuestions
} = require("../utils/generate-lesson-questions");
const wordRepository = require("../repositories/word.repository");
const {
  safeErrorSummary
} = require("../utils/safe-error");
const wordQuestionRepository = require("../repositories/word-question.repository");
const lessonRepository = require("../repositories/lesson.repository");
const streakService = require("./streak.service");
const systemSettingService = require("./system-setting.service");
const vocabProducer = require("../kafka/producers/vocab.producer");
const AppException = require("../exceptions/app.exception");
const {
  ApplicationCode
} = require("../common/application-code");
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
  async _generateFallbackQuestions(words) {
    const excludeIds = words.map(w => w.id);
    const distractorWords = await wordRepository.findDistractorWords(excludeIds, 35);
    return words.map(targetWord => {
      const correctWord = targetWord.word.trim();
      const otherLessonWords = words.filter(w => w.id !== targetWord.id).map(w => w.word.trim());
      const allWrongOptions = Array.from(new Set([...otherLessonWords, ...distractorWords])).filter(w => w && w.toLowerCase() !== correctWord.toLowerCase());
      const selectedWrong = shuffleArray(allWrongOptions).slice(0, 3);
      const fallbackOptions = ["example", "practice", "lesson"];
      let fbIdx = 0;
      while (selectedWrong.length < 3) {
        selectedWrong.push(fallbackOptions[fbIdx++] || `word_${selectedWrong.length + 1}`);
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
        correctOption
      };
    });
  }
  async getLesson(topicId, userId = null) {
    await require("./learning-path.service").assertTopicUnlocked(userId, topicId);
    const existing = await lessonRepository.getActiveSession(userId, topicId);
    if (existing) return this.sessionResponse(await this.prepareUnansweredSession(existing));
    const wordsPerLesson = await systemSettingService.get("learning.words_per_lesson", 10);
    const words = await wordRepository.findRandomByTopic(topicId, wordsPerLesson);
    if (words.length === 0) {
      throw new AppException(ApplicationCode.TOPIC_VOCABULARY_EMPTY);
    }
    const wordIds = words.map(w => w.id);
    const existingRows = await wordQuestionRepository.findByWordIds(wordIds);
    const existingMap = new Map(existingRows.map(q => [q.word_id, q]));
    const missingWords = words.filter(w => !existingMap.has(w.id));
    if (missingWords.length > 0) {
      let newlyGenerated = null;
      try {
        newlyGenerated = await generateLessonQuestions(missingWords);
      } catch (aiErr) {
        console.warn("[TopicLesson AI Gen Warning - Using fallback]", aiErr.message);
      }
      if (!newlyGenerated || newlyGenerated.length === 0) {
        newlyGenerated = await this._generateFallbackQuestions(missingWords);
      }
      try {
        const toSave = newlyGenerated.map(q => ({
          wordId: q.wordId,
          questionText: q.questionText,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctOption: q.correctOption
        }));
        const savedRows = await wordQuestionRepository.saveBatch(toSave);
        savedRows.forEach(r => {
          existingMap.set(r.wordId, {
            id: r.id,
            word_id: r.wordId,
            question_text: r.questionText,
            option_a: r.optionA,
            option_b: r.optionB,
            option_c: r.optionC,
            option_d: r.optionD,
            correct_option: r.correctOption
          });
        });
      } catch (saveErr) {
        console.warn("[WordQuestion DB Save Warning]", saveErr.message);
      }
    }
    const finalQuestions = words.map(w => {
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
        correctOption: q.correct_option
      };
    });
    const ordered = orderLessonOptions(finalQuestions);
    const lesson = {
      _answerKey: ordered._answerKey,
      vocabulary: words.map(w => ({
        wordId: w.id,
        word: w.word,
        pronunciation: w.pronunciation,
        meaningVi: w.meaning_vi
      })),
      questions: ordered.questions,
      pronunciationWords: words.map(w => ({
        word: w.word,
        pronunciation: w.pronunciation
      }))
    };
    return this.sessionResponse(await lessonRepository.createSession(userId, topicId, lesson));
  }
  async prepareUnansweredSession(session) {
    if (session.lesson._answerKey || ![undefined, "learn"].includes(session.progress?.phase) || Object.keys(session.progress?.quizAnswers || {}).length) return session;
    const questions = session.lesson.questions;
    const bank = await wordQuestionRepository.findByIdsAndTopic(questions.map(q => q.id), session.topic_id);
    const prepared = [];
    for (const question of questions) {
      const original = bank.find(q => q.id === question.id);
      if (!original) return session;
      const correct = original[`option_${original.correct_option.toLowerCase()}`];
      const matching = OPTION_LETTERS.filter(letter => question[`option${letter}`] === correct);
      if (matching.length !== 1) return session;
      prepared.push({ ...question, correctOption: matching[0] });
    }
    const ordered = orderLessonOptions(prepared);
    const saved = await lessonRepository.updateUnansweredOptions(session, { ...session.lesson, ...ordered });
    return saved || await lessonRepository.getSession(session.user_id, session.topic_id, session.id);
  }
  sessionResponse(session) {
    const { _answerKey, ...publicLesson } = session.lesson;
    return {
      ...publicLesson,
      sessionId: session.id,
      revision: session.revision,
      progress: session.progress
    };
  }
  async saveProgress(userId, topicId, payload) {
    const {
      sessionId,
      revision,
      progress
    } = payload || {};
    if (typeof sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(sessionId) || !Number.isInteger(revision) || revision < 0 || !progress || typeof progress !== "object") throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const session = await lessonRepository.getSession(userId, topicId, sessionId);
    if (!session || session.completed_at) throw new AppException(ApplicationCode.LESSON_QUESTIONS_INVALID);
    const lesson = session.lesson;
    if (!["learn", "quiz", "pronunciation"].includes(progress.phase) || !Number.isInteger(progress.quizIndex) || progress.quizIndex < 0 || progress.quizIndex >= lesson.questions.length || !Number.isInteger(progress.pronIndex) || progress.pronIndex < 0 || progress.pronIndex >= lesson.pronunciationWords.length) throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const answers = progress.quizAnswers;
    const pronunciation = progress.pronResults;
    if (!answers || !pronunciation || Array.isArray(answers) || Array.isArray(pronunciation) || typeof answers !== "object" || typeof pronunciation !== "object" || Object.entries(answers).some(([id, value]) => !lesson.questions.some(q => String(q.id) === id) || !["A", "B", "C", "D"].includes(value)) || Object.entries(pronunciation).some(([word, value]) => !lesson.pronunciationWords.some(w => w.word === word) || typeof value !== "boolean")) throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const saved = await lessonRepository.saveProgress(userId, topicId, sessionId, revision, {
      phase: progress.phase,
      quizIndex: progress.quizIndex,
      pronIndex: progress.pronIndex,
      quizAnswers: answers,
      pronResults: pronunciation
    });
    return saved ? {
      conflict: false,
      ...this.sessionResponse(saved)
    } : {
      conflict: true,
      ...this.sessionResponse(await lessonRepository.getSession(userId, topicId, sessionId))
    };
  }
  gradeQuiz(questionsWithAnswer, answers) {
    const answerMap = new Map(answers.map(a => [Number(a.question_id), a.selected_option]));
    let correctCount = 0;
    for (const q of questionsWithAnswer) {
      const correct = q.correctOption || q.correct_option;
      if (answerMap.get(q.id) === correct) correctCount++;
    }
    return questionsWithAnswer.length > 0 ? correctCount / questionsWithAnswer.length * 100 : 0;
  }
  async _recordStreakSafely(userId, timezoneOffsetMinutes) {
    try {
      await streakService.recordActivity(userId, Number.isInteger(timezoneOffsetMinutes) ? timezoneOffsetMinutes : 0);
    } catch (err) {
      console.error("Lỗi ghi nhận streak sau khi hoàn thành bài học:", safeErrorSummary(err));
    }
  }
  _publishFailedVocabulary({ userId, topicId, questionsWithAnswer, quizAnswers, pronunciationResults }) {
    const failedItems = [];
    for (const q of questionsWithAnswer) {
      const selected = quizAnswers.find(a => Number(a.question_id) === q.id)?.selected_option;
      const correct = q.correctOption || q.correct_option;
      if (selected && selected !== correct && q.word) {
        failedItems.push({
          word: q.word,
          wordId: q.wordId || q.id,
          reason: "Chọn sai từ vựng trong bài trắc nghiệm"
        });
      }
    }
    for (const item of pronunciationResults.filter(r => !r.isCorrect)) {
      if (!failedItems.some(f => f.word.toLowerCase() === item.word.toLowerCase())) {
        failedItems.push({
          word: item.word,
          wordId: null,
          reason: "Phát âm chưa chuẩn trong bài học chủ đề"
        });
      }
    }
    if (failedItems.length > 0) {
      (async () => {
        try {
          const events = [];
          await mapSeries(failedItems, async item => {
            let wordObj = await wordRepository.findByExactWord(item.word);
            if (wordObj) {
              events.push({
                userId,
                wordId: wordObj.id,
                word: wordObj.word,
                topicId: Number(topicId),
                eventType: "VOCAB_FAILED",
                mistakeDetail: item.reason,
                timestamp: Date.now()
              });
            }
          });
          if (events.length > 0) {
            await vocabProducer.publishBatchVocabEvents(events);
          }
        } catch (vocabErr) {
          console.warn("[Kafka Vocab Publish Error]", safeErrorSummary(vocabErr));
        }
      })().catch(error => {
        console.warn("[Vocab Publish]", safeErrorSummary(error));
      });
    }
  }
  async completeLesson({
    userId,
    topicId,
    questionIds,
    sessionId,
    quizAnswers,
    pronunciationResults,
    timezoneOffsetMinutes
  }) {
    if (typeof sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(sessionId)) throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const session = await lessonRepository.getSession(userId, topicId, sessionId);
    if (!session) throw new AppException(ApplicationCode.LESSON_QUESTIONS_INVALID);
    if (session.completed_at) return session.result;
    if (questionIds.length !== session.lesson.questions.length || questionIds.some(id => !session.lesson.questions.some(q => q.id === id)) || pronunciationResults.length !== session.lesson.pronunciationWords.length || new Set(pronunciationResults.map(r => r.word)).size !== pronunciationResults.length || pronunciationResults.some(r => !session.lesson.pronunciationWords.some(w => w.word === r.word))) throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
    const bankQuestions = await wordQuestionRepository.findByIdsAndTopic(questionIds, topicId);
    const questionsWithAnswer = bankQuestions.map(question => ({ ...question, correctOption: session.lesson._answerKey?.[question.id] || question.correct_option }));
    if (!questionsWithAnswer || questionsWithAnswer.length === 0) {
      throw new AppException(ApplicationCode.LESSON_QUESTIONS_INVALID);
    }
    const quizScore = this.gradeQuiz(questionsWithAnswer, quizAnswers);
    const totalPronounced = pronunciationResults.length;
    const correctPronounced = pronunciationResults.filter(r => r.isCorrect).length;
    const pronunciationScore = totalPronounced > 0 ? correctPronounced / totalPronounced * 100 : 0;
    const effectiveTimezoneOffsetMinutes = Number.isInteger(timezoneOffsetMinutes) ? timezoneOffsetMinutes : 0;
    const combinedScore = (quizScore + pronunciationScore) / 2;
    const outboxEvents = [{ topic: require("../kafka/topics").LEARNING_ACTIVITY_COMPLETED, payload: { userId, activityType: "LESSON_COMPLETED", referenceId: Number(topicId), sessionId, score: Math.round((combinedScore + Number.EPSILON) * 100) / 100, timezoneOffsetMinutes: effectiveTimezoneOffsetMinutes, eventType: "LEARNING_ACTIVITY_COMPLETED" } }];
    const attempt = await lessonRepository.finishSession({
      sessionId,
      userId,
      topicId,
      quizScore: Math.round(quizScore * 100) / 100,
      pronunciationScore: Math.round(pronunciationScore * 100) / 100,
      outboxEvents
    });
    if (attempt.replayed) return attempt;
    await this._recordStreakSafely(userId, effectiveTimezoneOffsetMinutes);
    this._publishFailedVocabulary({ userId, topicId, questionsWithAnswer, quizAnswers, pronunciationResults });
    return {
      quizScore: Math.round((quizScore + Number.EPSILON) * 100) / 100,
      pronunciationScore: Math.round((pronunciationScore + Number.EPSILON) * 100) / 100,
      combinedScore: Math.round((combinedScore + Number.EPSILON) * 100) / 100,
      completedAt: attempt.completedAt
    };
  }
}
module.exports = new TopicLessonService();
