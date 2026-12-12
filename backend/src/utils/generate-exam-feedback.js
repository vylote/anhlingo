const OpenAI = require("openai");
const { safeErrorSummary } = require("./safe-error");
const { AI_TIMEOUT_MS, BATCH_SIZE, BATCH_CONCURRENCY } = require("../constants/exam-feedback.constants");
const answerLabel = question => question.question_type === "FILL_BLANK" ? question.correct_text : `${question.correct_option}. ${question.correct_text || ""}`;
function acceptExplanations(completion, missing, explanations) {
  const content = (completion.choices[0]?.message?.content || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  const parsed = JSON.parse(content);
  const entries = Array.isArray(parsed.explanations) ? parsed.explanations : [];
  const allowed = new Set(missing.map(question => Number(question.question_number)));
  for (const entry of entries) {
    const number = Number(entry.question_number);
    if (!allowed.has(number) || typeof entry.explanation !== "string" || !entry.explanation.trim()) continue;
    explanations.set(number, entry.explanation.trim().replace(/\s+/g, " "));
  }
}
function buildRequest(missing, isXai, attempt) {
  const input = missing.map(question => ({ question_number: question.question_number, question: question.question_text, correct_answer: answerLabel(question) }));
  return {
    model: process.env.GROQ_MODEL || (isXai ? "grok-4-fast" : "llama-3.3-70b-versatile"),
    messages: [
      { role: "system", content: "Return only valid JSON. Preserve the exact question_number values. Do not renumber questions." },
      { role: "user", content: `Viết một giải thích đáp án tiếng Việt ngắn (tối đa 30 từ) cho từng câu sau: ${JSON.stringify(input)}. Không nhắc lại học viên chọn gì. Trả đúng số thứ tự đã cho, không đánh số lại từ 1. JSON: {"explanations":[{"question_number":2,"explanation":"Lý do đáp án đúng."}]}` },
    ],
    ...(attempt === 0 ? { response_format: { type: "json_object" } } : {}),
    temperature: 0.2,
  };
}
async function explainBatch(context, batch, attempt = 0) {
  const { client, isXai, explanations, heartbeat } = context;
  const missing = batch.filter(question => !explanations.has(Number(question.question_number)));
  if (!missing.length || attempt >= 2) return;
  try {
    const completion = await client.chat.completions.create(buildRequest(missing, isXai, attempt));
    acceptExplanations(completion, missing, explanations);
  } catch (error) {
    console.warn("[Exam feedback batch]", safeErrorSummary(error));
  }
  await heartbeat();
  return explainBatch(context, batch, attempt + 1);
}
async function performExamFeedback(payload, heartbeat = async () => {}) {
  const questions = payload.wrongQuestions || [];
  if (!questions.length) return { status: "PERFECT", summary: "Bạn đã trả lời đúng toàn bộ câu hỏi.", commonMistakes: [], recommendations: [] };
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return { status: "FAILED", message: "Chưa cấu hình dịch vụ giải thích AI. Bạn vẫn có thể xem đáp án đúng trong phần xem lại bài." };
  const isXai = apiKey.startsWith("xai-");
  const client = new OpenAI({ apiKey, baseURL: isXai ? "https://api.x.ai/v1" : "https://api.groq.com/openai/v1", timeout: AI_TIMEOUT_MS, maxRetries: 0 });
  const batches = [];
  for (let index = 0; index < questions.length; index += BATCH_SIZE) batches.push(questions.slice(index, index + BATCH_SIZE));
  const explanations = new Map();
  const context = { client, isXai, explanations, heartbeat };
  let next = 0;
  async function run() {
    if (next >= batches.length) return;
    const batch = batches[next++];
    await explainBatch(context, batch);
    return run();
  }
  await Promise.all(Array.from({ length: Math.min(BATCH_CONCURRENCY, batches.length) }, run));
  const missingCount = questions.filter(question => !explanations.has(Number(question.question_number))).length;
  if (missingCount) return { status: "FAILED", message: `AI chưa giải thích được đầy đủ bài làm (còn ${missingCount} câu). Vui lòng nhấn Thử lại.`, missingCount };
  return {
    status: "ANALYZED", provider: isXai ? "xAI" : "Groq AI", summary: "", recommendations: [],
    commonMistakes: questions.map(question => `Câu ${question.question_number}: ${question.selected_option ? "Sai" : "Bỏ trống"}\nĐáp án đúng: ${answerLabel(question)}\nGiải thích: ${explanations.get(Number(question.question_number))}`),
  };
}
async function generateExamFeedback(...args) {
  const started = Date.now();
  let success = false;
  let measured = false;
  try { const result = await performExamFeedback(...args); success = result.status === "ANALYZED"; measured = result.status !== "PERFECT"; return result; }
  catch (error) { measured = true; throw error; }
  finally { if (measured) await require("../services/monitoring.service").recordAiTask("feedback", success, Date.now() - started); }
}
module.exports = { generateExamFeedback };
