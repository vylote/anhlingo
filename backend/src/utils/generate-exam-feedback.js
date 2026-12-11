const OpenAI = require("openai");
const { safeErrorSummary } = require("./safe-error");
const { AI_TIMEOUT_MS, BATCH_SIZE, BATCH_CONCURRENCY } = require("../constants/exam-feedback.constants");
const answerLabel = question => question.question_type === "FILL_BLANK" ? question.correct_text : `${question.correct_option}. ${question.correct_text || ""}`;

async function generateExamFeedback(payload, heartbeat = async () => {}) {
  const questions = payload.wrongQuestions || [];
  if (!questions.length) return { status: "PERFECT", summary: "Bạn đã trả lời đúng toàn bộ câu hỏi.", commonMistakes: [], recommendations: [] };
  if (!process.env.GROQ_API_KEY) return { status: "FAILED", message: "Chưa cấu hình dịch vụ giải thích AI. Bạn vẫn có thể xem đáp án đúng trong phần xem lại bài." };
  const isXai = process.env.GROQ_API_KEY.startsWith("xai-");
  const client = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: isXai ? "https://api.x.ai/v1" : "https://api.groq.com/openai/v1", timeout: AI_TIMEOUT_MS, maxRetries: 0 });
  const batches = [];
  for (let index = 0; index < questions.length; index += BATCH_SIZE) batches.push(questions.slice(index, index + BATCH_SIZE));
  const explanations = new Map();
  let next = 0;
  async function run() {
    while (next < batches.length) {
      const batch = batches[next++];
      for (let attempt = 0; attempt < 2; attempt++) {
        const missing = batch.filter(question => !explanations.has(Number(question.question_number)));
        if (!missing.length) break;
        try {
          const input = missing.map(question => ({ question_number: question.question_number, question: question.question_text, correct_answer: answerLabel(question) }));
          const completion = await client.chat.completions.create({
            model: process.env.GROQ_MODEL || (isXai ? "grok-4-fast" : "llama-3.3-70b-versatile"),
            messages: [{ role: "system", content: "Return only valid JSON. Preserve the exact question_number values. Do not renumber questions." }, { role: "user", content: `Viết một giải thích đáp án tiếng Việt ngắn (tối đa 30 từ) cho từng câu sau: ${JSON.stringify(input)}. Không nhắc lại học viên chọn gì. Trả đúng số thứ tự đã cho, không đánh số lại từ 1. JSON: {"explanations":[{"question_number":2,"explanation":"Lý do đáp án đúng."}]}` }],
            ...(attempt === 0 ? { response_format: { type: "json_object" } } : {}),
            temperature: 0.2,
          });
          const content = (completion.choices[0]?.message?.content || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
          const parsed = JSON.parse(content);
          const entries = Array.isArray(parsed.explanations) ? parsed.explanations : [];
          const allowed = new Set(missing.map(question => Number(question.question_number)));
          for (const entry of entries) {
            const number = Number(entry.question_number);
            if (allowed.has(number) && typeof entry.explanation === "string" && entry.explanation.trim()) explanations.set(number, entry.explanation.trim().replace(/\s+/g, " "));
          }
        } catch (error) {
          console.warn("[Exam feedback batch]", safeErrorSummary(error));
        }
        await heartbeat();
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(BATCH_CONCURRENCY, batches.length) }, run));
  const missingCount = questions.filter(question => !explanations.has(Number(question.question_number))).length;
  if (missingCount) return { status: "FAILED", message: `AI chưa giải thích được đầy đủ bài làm (còn ${missingCount} câu). Vui lòng nhấn Thử lại.`, missingCount };
  return {
    status: "ANALYZED", provider: isXai ? "xAI" : "Groq AI", summary: "", recommendations: [],
    commonMistakes: questions.map(question => `Câu ${question.question_number}: ${question.selected_option ? "Sai" : "Bỏ trống"}\nĐáp án đúng: ${answerLabel(question)}\nGiải thích: ${explanations.get(Number(question.question_number))}`),
  };
}
module.exports = { generateExamFeedback };
