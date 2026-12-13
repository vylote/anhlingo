const { weeklyRankingKey } = require("../utils/weekly-ranking");
const { WEEK_RETENTION_SECONDS } = require("../constants/gamification.constants");
const redis = require("../config/redis");
const repository = require("../repositories/mastery-reward.repository");
const { mapSeries } = require("../utils/async-series");
const { safeErrorSummary } = require("../utils/safe-error");
const APPLY_REWARD = `
if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end
local totalType = redis.call('TYPE', KEYS[2]).ok
local rankType = redis.call('TYPE', KEYS[3]).ok
if totalType ~= 'none' and totalType ~= 'string' then return redis.error_reply('Invalid EXP key type') end
if rankType ~= 'none' and rankType ~= 'zset' then return redis.error_reply('Invalid leaderboard key type') end
local current = redis.call('GET', KEYS[2])
if current and (not tonumber(current) or tonumber(current) ~= math.floor(tonumber(current))) then return redis.error_reply('Invalid EXP value') end
redis.call('INCRBY', KEYS[2], ARGV[1])
redis.call('ZINCRBY', KEYS[3], ARGV[1], ARGV[2])
redis.call('EXPIRE', KEYS[3], ARGV[3])
redis.call('SET', KEYS[1], '1')
return 1
`;
class MasteryRewardService {
  async sync(userId) {
    try {
      const pending = await repository.findPending(userId);
      await mapSeries(pending, async reward => {
        await redis.eval(APPLY_REWARD, {
          keys: [`flashcard:mastery:exp:${userId}:${reward.word_id}`, `user:exp:${userId}`, weeklyRankingKey(reward.created_at)],
          arguments: [String(reward.exp), String(userId), String(WEEK_RETENTION_SECONDS)],
        });
        await repository.markApplied(userId, reward.word_id);
      });
    } catch (error) {
      console.warn("[Mastery EXP] Chưa đồng bộ được phần thưởng:", safeErrorSummary(error));
    }
  }
}
module.exports = new MasteryRewardService();
