const { isCorrectAnswer } = require("../utils/exam-answer");
class Exam {
  constructor({ id, topic_id, title, duration, question_count, exam_type }) {
    this.id = id;
    this.topic_id = topic_id;
    this.title = title;
    this.duration = duration;
    this.question_count = Number(question_count) || 0;
    this.exam_type = exam_type;
  }
  toJSON() {
    return {
      id: this.id,
      topic_id: this.topic_id,
      title: this.title,
      duration: this.duration,
      question_count: this.question_count,
      exam_type: this.exam_type,
    };
  }
}
class ExamQuestionSafe {
  constructor({ id, question_text, option_a, option_b, option_c, option_d, question_type = "SINGLE_CHOICE", selection_count }) {
    this.question_type = question_type;
    this.selection_count = selection_count;
    this.id = id;
    this.question_text = question_text;
    this.option_a = option_a;
    this.option_b = option_b;
    this.option_c = option_c;
    this.option_d = option_d;
  }
  toJSON() {
    return {
      id: this.id,
      question_type: this.question_type,
      selection_count: this.selection_count,
      question_text: this.question_text,
      option_a: this.option_a,
      option_b: this.option_b,
      option_c: this.option_c,
      option_d: this.option_d,
    };
  }
}
class ExamReviewItem {
  constructor({
    question_id,
    question_text,
    option_a,
    option_b,
    option_c,
    option_d,
    correct_option,
    selected_option,
    question_type = "SINGLE_CHOICE",
    accepted_answers = [],
  }) {
    this.question_type = question_type;
    this.accepted_answers = accepted_answers;
    this.question_id = question_id;
    this.question_text = question_text;
    this.option_a = option_a;
    this.option_b = option_b;
    this.option_c = option_c;
    this.option_d = option_d;
    this.correct_option = correct_option;
    this.selected_option = selected_option || null;
    this.is_correct = isCorrectAnswer(this, this.selected_option);
  }
  toJSON() {
    return {
      question_id: this.question_id,
      question_type: this.question_type,
      selection_count: this.selection_count,
      question_text: this.question_text,
      option_a: this.option_a,
      option_b: this.option_b,
      option_c: this.option_c,
      option_d: this.option_d,
      accepted_answers: this.accepted_answers,
      correct_option: this.correct_option,
      selected_option: this.selected_option,
      is_correct: this.is_correct,
    };
  }
}
class ExamResultDetail {
  constructor({
    session_id,
    score,
    correct_count,
    total_questions,
    time_spent,
    review,
    tier_assigned,
  }) {
    this.session_id = session_id;
    this.score = score;
    this.correct_count = correct_count;
    this.total_questions = total_questions;
    this.time_spent = time_spent;
    this.review = review;
    this.tier_assigned = tier_assigned;
  }
  toJSON() {
    return {
      session_id: this.session_id,
      score: this.score,
      correct_count: this.correct_count,
      total_questions: this.total_questions,
      time_spent: this.time_spent,
      review: this.review.map((r) => r.toJSON()),
      tier_assigned: this.tier_assigned,
    };
  }
}
module.exports = {
  Exam,
  ExamQuestionSafe,
  ExamReviewItem,
  ExamResultDetail,
};
