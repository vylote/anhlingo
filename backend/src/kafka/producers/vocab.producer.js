const topics = require("../topics");
const { publishEvents } = require("./event.producer");
function publishVocabEvent(payload) {
  return publishBatchVocabEvents([payload]);
}
function publishBatchVocabEvents(events) {
  return publishEvents(topics.VOCAB_EVENTS, events, "VOCAB_FAILED");
}
module.exports = { publishVocabEvent, publishBatchVocabEvents };
