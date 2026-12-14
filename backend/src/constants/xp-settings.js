const settings = require("../../../shared/default-settings.json");

const XP_DEFAULTS = Object.freeze(Object.fromEntries(
  settings.filter(item => item.group_name === "XP").map(item => [item.key, Number(item.value)]),
));

function isValidXpSetting(key, value) {
  const min = key === "xp.per_level" ? 1 : 0;
  const max = key === "xp.lesson_threshold" ? 100 : 10000;
  return Number.isInteger(value) && value >= min && value <= max;
}

function resolveXpSettings(settings) {
  return Object.fromEntries(Object.entries(XP_DEFAULTS).map(([key, fallback]) =>
    [key, isValidXpSetting(key, settings[key]) ? settings[key] : fallback],
  ));
}

function calculateExpGained(activityType, score = 0, xp = XP_DEFAULTS) {
  switch (activityType) {
    case "LESSON_COMPLETED": {
      const baseExp = xp["xp.lesson_base"];
      const bonusExp = score >= xp["xp.lesson_threshold"] ? xp["xp.lesson_bonus"] : 0;
      return baseExp + bonusExp;
    }
    case "EXAM_SUBMITTED": {
      return Math.max(xp["xp.exam_minimum"], Math.round(Number(score) * xp["xp.exam_multiplier"]));
    }
    case "FLASHCARD_REVIEWED": {
      return 0;
    }
    default:
      return 0;
  }
}
module.exports = { calculateExpGained, XP_DEFAULTS, isValidXpSetting, resolveXpSettings };
