const topics = require("../topics");
const { publishEvents } = require("./event.producer");
function publishActivityCompleted(payload) {
  return publishEvents(topics.LEARNING_ACTIVITY_COMPLETED, [payload], "LEARNING_ACTIVITY_COMPLETED");
}
module.exports = { publishActivityCompleted };
