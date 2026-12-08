class Flashcard {
  constructor({
    id,
    user_id,
    word_id,
    topic_id,
    status,
    last_reviewed,
    repetition,
    interval_days,
    ease_factor,
    next_review_at,
    created_at,
    word,
  }) {
    this.id = id;
    this.user_id = user_id;
    this.word_id = word_id;
    this.topic_id = topic_id;
    this.status = status || "NEW";
    this.last_reviewed = last_reviewed || null;
    this.repetition = repetition ?? 0;
    this.interval_days = interval_days ?? 0;
    this.ease_factor = ease_factor ?? 2.5;
    this.next_review_at = next_review_at || null;
    this.created_at = created_at || null;
    this.word = word || null;
  }
  toJSON() {
    const json = {
      id: this.id,
      user_id: this.user_id,
      word_id: this.word_id,
      topic_id: this.topic_id,
      status: this.status,
      last_reviewed: this.last_reviewed,
      repetition: this.repetition,
      interval_days: this.interval_days,
      ease_factor: Number(this.ease_factor),
      next_review_at: this.next_review_at,
      created_at: this.created_at,
    };
    if (this.word) {
      json.word =
        typeof this.word.toJSON === "function" ? this.word.toJSON() : this.word;
    }
    return json;
  }
}
module.exports = Flashcard;
