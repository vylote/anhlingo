const wordRepository = require("../repositories/word.repository");
const Word = require("../models/word.model");
const translationService = require("./translation.service");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");
const redisClient = require("../config/redis");
const { safeErrorSummary } = require("../utils/safe-error");
const MW_COLLEGIATE_KEY = process.env.MW_COLLEGIATE_API_KEY;
const MW_LEARNERS_KEY = process.env.MW_LEARNERS_API_KEY;
const { EXTERNAL_TIMEOUT_MS: MW_TIMEOUT_MS, MAX_QUERY_WORDS, MAX_QUERY_LENGTH, CACHE_TIMEOUT_MS, CACHE_KEY_PREFIX, CACHE_TTL_SECONDS } = require("../constants/dictionary.constants");
class WordService {
  async fetchFromMerriamWebster(word, dictType) {
    const isCollegiate = dictType === "collegiate";
    const apiKey = isCollegiate ? MW_COLLEGIATE_KEY : MW_LEARNERS_KEY;
    if (!apiKey) {
      console.error(`Thiếu API key Merriam-Webster (${dictType})`);
      return null;
    }
    const baseUrl = isCollegiate
      ? "https://www.dictionaryapi.com/api/v3/references/collegiate/json"
      : "https://www.dictionaryapi.com/api/v3/references/learners/json";
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), MW_TIMEOUT_MS);
    try {
      const response = await fetch(
        `${baseUrl}/${encodeURIComponent(word)}?key=${apiKey}`,
        {
          signal: controller.signal,
        },
      );
      if (!response.ok) {
        console.error(
          `Merriam-Webster (${dictType}) HTTP lỗi:`,
          response.status,
        );
        return null;
      }
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) return null;
      if (typeof data[0] === "string") return null;
      const validEntries = data.filter(
        (e) => e && Array.isArray(e.shortdef) && e.shortdef.length > 0,
      );
      if (validEntries.length === 0) return null;
      const entry =
        validEntries.find(
          (e) => e.meta?.id?.split(":")[0].toLowerCase() === word.toLowerCase(),
        ) ||
        validEntries.find(
          (e) =>
            Array.isArray(e.meta?.stems) &&
            e.meta.stems.some((s) => s.toLowerCase() === word.toLowerCase()),
        ) ||
        validEntries[0];
      return {
        headword: word,
        pronunciation: this.extractMwPronunciation(entry),
        partOfSpeech: entry.fl || "",
      };
    } catch (error) {
      if (error.name === "AbortError") {
        console.error(
          `Merriam-Webster (${dictType}) timeout sau ${MW_TIMEOUT_MS}ms:`,
          word,
        );
      } else {
        console.error(
          `Lỗi gọi Merriam-Webster (${dictType}):`,
          safeErrorSummary(error),
        );
      }
      return null;
    } finally {
      clearTimeout(timeoutId);
    }
  }
  extractMwPronunciation(entry) {
    const hwiPrs = entry.hwi?.prs;
    if (hwiPrs && hwiPrs.length > 0) {
      const first = hwiPrs[0];
      if (first.ipa) return `/${first.ipa}/`;
      if (first.mw) return `/${first.mw}/`;
    }
    if (Array.isArray(entry.vrs)) {
      for (const variant of entry.vrs) {
        const vPrs = variant.prs;
        if (vPrs && vPrs.length > 0) {
          const first = vPrs[0];
          if (first.ipa) return `/${first.ipa}/`;
          if (first.mw) return `/${first.mw}/`;
        }
      }
    }
    return "";
  }
  async fetchFromExternalApi(word) {
    let mwResult = await this.fetchFromMerriamWebster(word, "collegiate");
    if (!mwResult) {
      mwResult = await this.fetchFromMerriamWebster(word, "learners");
    }
    if (!mwResult) return null;
    const definitionVi = await translationService.translateWordConcise(
      mwResult.headword,
    );
    if (!definitionVi) return null;
    return new Word({
      id: null,
      word: mwResult.headword,
      pronunciation: mwResult.pronunciation,
      part_of_speech: mwResult.partOfSpeech,
      meaning_vi: definitionVi,
      isExternal: true,
    });
  }
  validateQuery(queryStr) {
    if (typeof queryStr !== "string" || !queryStr.trim()) {
      throw new AppException(ApplicationCode.DICTIONARY_QUERY_REQUIRED);
    }
    if (queryStr.length > MAX_QUERY_LENGTH) {
      throw new AppException(ApplicationCode.DICTIONARY_QUERY_TOO_LONG);
    }
    const wordCount = queryStr.split(/\s+/).filter(Boolean).length;
    if (wordCount > MAX_QUERY_WORDS) {
      throw new AppException(ApplicationCode.DICTIONARY_QUERY_TOO_MANY_WORDS);
    }
  }
  async getCachedResult(cacheKey) {
    try {
      const cached = await redisClient.withAbortSignal(AbortSignal.timeout(CACHE_TIMEOUT_MS)).get(cacheKey);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      console.error(
        "Lỗi đọc Redis cache (bỏ qua, tra trực tiếp):",
        safeErrorSummary(error),
      );
      return null;
    }
  }
  async setCachedResult(cacheKey, response) {
    try {
      await redisClient.withAbortSignal(AbortSignal.timeout(CACHE_TIMEOUT_MS)).set(cacheKey, JSON.stringify(response), {
        EX: CACHE_TTL_SECONDS,
      });
    } catch (error) {
      console.error("Lỗi ghi Redis cache:", safeErrorSummary(error));
    }
  }
  isStrictSingleWord(queryStr) {
    return (
      queryStr.length <= MAX_QUERY_LENGTH &&
      queryStr.split(/\s+/).filter(Boolean).length <= MAX_QUERY_WORDS
    );
  }
  async searchWords(rawQuery) {
    this.validateQuery(rawQuery);
    const queryStr = rawQuery.trim().normalize("NFC").replace(/\s+/g, " ");
    this.validateQuery(queryStr);
    const cacheKey = `${CACHE_KEY_PREFIX}${queryStr.toLowerCase()}`;
    const cachedResponse = await this.getCachedResult(cacheKey);
    if (cachedResponse) {
      return cachedResponse;
    }
    const localResults = await wordRepository.searchByFullText(queryStr);
    if (localResults.length > 0) {
      const response = {
        source: "local",
        results: localResults,
      };
      await this.setCachedResult(cacheKey, response);
      return response;
    }
    try {
      const meaningResults = await wordRepository.searchByMeaning(queryStr, 5);
      if (meaningResults.length > 0) {
        const response = {
          source: "local-meaning",
          results: meaningResults,
        };
        await this.setCachedResult(cacheKey, response);
        return response;
      }
    } catch (error) {
      console.error(
        "Lỗi tra cứu theo nghĩa (bỏ qua, dùng fallback phía dưới):",
        safeErrorSummary(error),
      );
    }
    if (this.isStrictSingleWord(queryStr)) {
      const externalWord = await this.fetchFromExternalApi(queryStr);
      if (externalWord) {
        const cachedId = await wordRepository.upsert(externalWord);
        externalWord.id = cachedId;
        const response = {
          source: "external",
          results: [externalWord],
        };
        await this.setCachedResult(cacheKey, response);
        return response;
      }
    }
    throw new AppException(ApplicationCode.WORD_NOT_FOUND);
  }
  async upsertWord(wordData, client) {
    return wordRepository.upsert(wordData, client);
  }
  async getWeakWordsAnalytics(userId, limit = 5) {
    const parseWeakEntries = async (key) => {
      let raw = [];
      try {
        raw = await redisClient.zRangeWithScores(key, 0, limit - 1, {
          REV: true,
        });
      } catch (_) {}
      if (!raw || raw.length === 0) return [];
      const list = [];
      for (const item of raw) {
        const wordId = parseInt(item.value, 10);
        const failCount = Math.round(item.score);
        let wordText = `Từ #${wordId}`;
        const cachedMeta = await redisClient
          .hGetAll(`word:meta:${wordId}`)
          .catch(() => ({}));
        if (cachedMeta && cachedMeta.word) {
          wordText = cachedMeta.word;
        }
        list.push({
          wordId,
          word: wordText,
          failCount,
        });
      }
      return list;
    };
    const userWeakWords = userId
      ? await parseWeakEntries(`analytics:weak_words:user:${userId}`)
      : [];
    const globalWeakWords = await parseWeakEntries(
      "analytics:weak_words:global",
    );
    return {
      userWeakWords,
      globalWeakWords,
    };
  }
}
module.exports = new WordService();
