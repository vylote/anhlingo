const wordService = require("../services/word.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");

class WordController {

  async searchWords(req, res, next) {
    try {
      const { source, results } = await wordService.searchWords(req.query.q);

      const codeBySource = { local: ApplicationCode.WORD_SEARCH_LOCAL, "local-meaning": ApplicationCode.WORD_SEARCH_MEANING, external: ApplicationCode.WORD_SEARCH_EXTERNAL };

      return ApiResponse.send(res, codeBySource[source] || ApplicationCode.SUCCESS, results);
    } catch (error) {
      next(error);
    }
  }

  async getWeakWordsAnalytics(req, res, next) {
    try {
      const userId = req.user?.id || null;
      const limit = parseInt(req.query.limit, 10) || 5;
      const data = await wordService.getWeakWordsAnalytics(userId, limit);

      return ApiResponse.send(res, ApplicationCode.WEAK_WORD_ANALYTICS_FETCHED, data);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new WordController();