const db = require("../config/db");
class MasteryRewardRepository {
  async findPending(userId) {
    const { rows } = await db.query("SELECT word_id,exp,created_at FROM flashcard_mastery_rewards WHERE user_id=$1 AND applied=FALSE ORDER BY created_at,word_id LIMIT 100", [userId]);
    return rows;
  }
  async markApplied(userId, wordId) {
    await db.query("UPDATE flashcard_mastery_rewards SET applied=TRUE WHERE user_id=$1 AND word_id=$2", [userId,wordId]);
  }
}
module.exports = new MasteryRewardRepository();
