INSERT INTO system_settings (key, value, data_type, group_name, label, description)
VALUES
  ('xp.lesson_base', '50', 'number', 'XP', 'XP hoàn thành bài học', 'Cộng khi phiên học được lưu hoàn tất.'),
  ('xp.lesson_bonus', '20', 'number', 'XP', 'XP thưởng bài học', 'Cộng thêm khi điểm chung đạt ngưỡng thưởng.'),
  ('xp.lesson_threshold', '80', 'number', 'XP', 'Ngưỡng thưởng bài học (%)', 'Điểm chung tối thiểu để nhận XP thưởng.'),
  ('xp.exam_multiplier', '10', 'number', 'XP', 'XP cho mỗi điểm thi', 'Nhân với điểm thi trên thang 10 rồi làm tròn.'),
  ('xp.exam_minimum', '20', 'number', 'XP', 'XP tối thiểu khi nộp đề', 'Đặt 0 để bỏ mức sàn.'),
  ('xp.flashcard_mastery', '15', 'number', 'XP', 'XP thành thạo một từ', 'Thưởng lần đầu đạt thành thạo trên mỗi tài khoản.'),
  ('xp.per_level', '100', 'number', 'XP', 'XP cho mỗi cấp', 'Thay đổi giá trị này sẽ tính lại cấp từ tổng XP hiện có.')
ON CONFLICT (key) DO NOTHING;
