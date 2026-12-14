export const SETTING_GROUP_ORDER = ["LEARNING", "XP", "PLACEMENT", "EXAM", "SYSTEM", "AI"];

export const LEARNING_SETTING_SECTIONS = [
  { title: "Trọng số thành thạo", keys: ["learning.vocab_weight", "learning.exam_weight", "learning.lesson_weight"] },
  { title: "Nội dung bài học", keys: ["learning.words_per_lesson", "learning.questions_per_lesson"] },
  { title: "Ôn tập hằng ngày", keys: ["learning.flashcard_daily_target"] },
  { title: "Mở khóa lộ trình", keys: ["learning.unlock_threshold"] },
];

export function getSettingSections(groupName, items) {
  if (groupName !== "LEARNING") return [{ title: null, items }];
  const byKey = new Map(items.map(item => [item.key, item]));
  const sections = LEARNING_SETTING_SECTIONS.map(section => ({
    title: section.title,
    items: section.keys.map(key => byKey.get(key)).filter(Boolean),
  })).filter(section => section.items.length);
  const knownKeys = new Set(LEARNING_SETTING_SECTIONS.flatMap(section => section.keys));
  const remaining = items.filter(item => !knownKeys.has(item.key));
  if (remaining.length) sections.push({ title: "Cấu hình khác", items: remaining });
  return sections;
}
