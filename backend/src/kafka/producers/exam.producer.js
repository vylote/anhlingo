const topics = require("../topics");
const { publishEvents } = require("./event.producer");
function publishExamSubmitted(payload) {
  return publishEvents(topics.EXAM_SUBMITTED, [payload], "EXAM_SUBMITTED");
}
module.exports = { publishExamSubmitted };
