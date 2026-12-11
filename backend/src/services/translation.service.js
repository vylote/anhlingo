const translate = require("google-translate-api-x");
const { safeErrorSummary } = require("../utils/safe-error");
const { EXTERNAL_TIMEOUT_MS } = require("../constants/dictionary.constants");
class TranslationService {
  async translateToVietnamese(text) {
    if (!text || !text.trim()) return text;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), EXTERNAL_TIMEOUT_MS);
    try {
      const res = await translate(text, {
        from: "en",
        to: "vi",
        requestOptions: { signal: controller.signal },
      });
      return typeof res.text === "string" ? res.text : text;
    } catch (error) {
      console.error("Lỗi gọi thư viện dịch thuật:", safeErrorSummary(error));
      return text;
    } finally {
      clearTimeout(timeout);
    }
  }
  async translateWordConcise(word) {
    if (!word || !word.trim()) return null;
    const translated = await this.translateToVietnamese(word.trim());
    if (!translated || translated.toLowerCase() === word.trim().toLowerCase()) {
      return null;
    }
    return translated.charAt(0).toUpperCase() + translated.slice(1);
  }
}
module.exports = new TranslationService();
