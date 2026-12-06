const topicService = require("../services/topic.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");

class TopicController {
  async getAll(req, res, next) {
    try {
      const topics = await topicService.getAllTopics();
      return ApiResponse.send(res, ApplicationCode.TOPICS_FETCHED, topics);
    } catch (error) {
      next(error);
    }
  }

  async getTopics(req, res, next) {
    try {
      const topics = await topicService.getAllTopics();
      return ApiResponse.send(res, ApplicationCode.TOPICS_FETCHED, topics);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TopicController();
