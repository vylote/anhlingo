const { randomInt } = require("node:crypto");
const { OPTION_LETTERS } = require("../constants/lesson.constants");
function shuffleQuestionOptions(question) {
  if (!OPTION_LETTERS.includes(question.correctOption) || OPTION_LETTERS.some(letter => typeof question[`option${letter}`] !== "string")) throw new Error("Invalid lesson answer key");
  const order = [...OPTION_LETTERS];
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const result = { ...question, correctOption: OPTION_LETTERS[order.indexOf(question.correctOption)] };
  OPTION_LETTERS.forEach((letter, index) => { result[`option${letter}`] = question[`option${order[index]}`]; });
  return result;
}
function orderLessonOptions(questions) {
  const answerKey = {};
  const ordered = questions.map(question => {
    const shuffled = shuffleQuestionOptions(question);
    const result = { id: question.id, questionText: question.questionText };
    for (const letter of OPTION_LETTERS) result[`option${letter}`] = shuffled[`option${letter}`];
    answerKey[question.id] = shuffled.correctOption;
    return result;
  });
  return { questions: ordered, _answerKey: answerKey };
}
module.exports = { orderLessonOptions, shuffleQuestionOptions };
