const redis = require("../config/redis");
const { weeklyRankingKey } = require("../utils/weekly-ranking");
const policy = require("../constants/gamification.constants");
const APPLY_EXP = `
if redis.call('EXISTS',KEYS[1]) == 1 then return redis.call('GET',KEYS[2]) or '0' end
local totalType=redis.call('TYPE',KEYS[2]).ok
local rankType=redis.call('TYPE',KEYS[3]).ok
if totalType~='none' and totalType~='string' then return redis.error_reply('Invalid total EXP type') end
if rankType~='none' and rankType~='zset' then return redis.error_reply('Invalid ranking type') end
local old=redis.call('GET',KEYS[2])
if old and (not tonumber(old) or tonumber(old)~=math.floor(tonumber(old))) then return redis.error_reply('Invalid EXP value') end
local total=redis.call('INCRBY',KEYS[2],ARGV[1])
redis.call('ZINCRBY',KEYS[3],ARGV[1],ARGV[2])
redis.call('EXPIRE',KEYS[3],ARGV[3])
redis.call('SET',KEYS[1],'1')
return tostring(total)
`;
class GamificationRepository {
  async applyActivity({userId, amount, eventId, at}) {
    return Number(await redis.eval(APPLY_EXP, {
      keys: [`${policy.PROCESSED_PREFIX}${eventId}`, `user:exp:${userId}`, weeklyRankingKey(at)],
      arguments: [String(amount), String(userId), String(policy.WEEK_RETENTION_SECONDS)],
    }));
  }
}
module.exports = new GamificationRepository();
