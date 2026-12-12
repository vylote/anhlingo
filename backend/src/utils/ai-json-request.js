const { setTimeout: delay } = require("node:timers/promises");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const { TIMEOUT_MS, RETRY_COUNT, RETRY_DELAY_MS } = require("../constants/ai-request.constants");
async function performAiJsonRequest(prompt, { retries = RETRY_COUNT, temperature = 0.7 } = {}) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new AppException(ApplicationCode.AI_CONFIGURATION_REQUIRED);
  const isXai = apiKey.startsWith("xai-");
  const url = isXai ? "https://api.x.ai/v1/chat/completions" : "https://api.groq.com/openai/v1/chat/completions";
  const model = process.env.GROQ_MODEL || (isXai ? "grok-4-fast" : "openai/gpt-oss-120b");
  async function attempt(number) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature, response_format: { type: "json_object" } }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 429) {
      await response.body?.cancel();
      if (number >= retries) throw new AppException(ApplicationCode.AI_RATE_LIMITED);
      await delay(RETRY_DELAY_MS * number);
      return attempt(number + 1);
    }
    if (!response.ok) throw new AppException(ApplicationCode.AI_REQUEST_FAILED, { status: response.status });
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new AppException(ApplicationCode.AI_RESPONSE_EMPTY);
    try { return JSON.parse(content); }
    catch { throw new AppException(ApplicationCode.AI_RESPONSE_INVALID); }
  }
  return attempt(1);
}
async function requestAiJson(...args) {
  const started = Date.now();
  let success = false;
  try { const result = await performAiJsonRequest(...args); success = true; return result; }
  finally { await require("../services/monitoring.service").recordAiTask("generation", success, Date.now() - started); }
}
module.exports = { requestAiJson };
