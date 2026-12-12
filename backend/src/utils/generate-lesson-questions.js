const { requestAiJson } = require("./ai-json-request");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
async function generateLessonQuestions(words) {
  if (!process.env.GROQ_API_KEY || !words.length) return [];
    const prompt = `You are an expert Cambridge English exam creator.
Generate exactly ${words.length} multiple-choice English questions to test these ${words.length} vocabulary words:
${words.map((w, i) => `${i + 1}. "${w.word}" (Meaning: ${w.meaning_vi})`).join("\n")}

STRICT REQUIREMENTS:
1. Generate exactly 1 question for each word, in the exact same order.
2. Style: Contextual sentence with fill-in-the-blank (Cloze) where the target word fits in the blank "______", OR natural definition question.
3. 100% IN ENGLISH: Question and all options A, B, C, D must be 100% in natural English.
4. Exactly one correct option. The other 3 options must be plausible English words.
5. Vary the correct option position across A, B, C and D; do not always put the target in option A.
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
  const parsed = await requestAiJson(prompt, { temperature: 0.6, retries: 1 });
  if (!Array.isArray(parsed?.questions) || parsed.questions.length !== words.length) throw new AppException(ApplicationCode.AI_QUESTIONS_INVALID);
  return words.map((target, index) => {
    const question = parsed.questions[index];
    if (!question || typeof question.question_text !== "string" || !["A","B","C","D"].includes(question.correct_option) || ["option_a","option_b","option_c","option_d"].some(key => typeof question[key] !== "string" || !question[key].trim())) throw new AppException(ApplicationCode.AI_QUESTIONS_INVALID);
    return { wordId: target.id, word: target.word, questionText: question.question_text, optionA: question.option_a, optionB: question.option_b, optionC: question.option_c, optionD: question.option_d, correctOption: question.correct_option };
  });
}
module.exports = { generateLessonQuestions };
