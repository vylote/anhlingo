package com.els.app.data.remote.dto;

import com.google.gson.annotations.SerializedName;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * Toàn bộ DTO mới gom trong 1 file cho gọn.
 * Tên field JSON khớp đúng với backend (xem các file *.model.js và *.service.js).
 */
public class ApiModels {

    private ApiModels() { }

    // =====================================================================
    // REQUEST
    // =====================================================================

    @Data
    @AllArgsConstructor
    public static class OnboardingRequest {
        @SerializedName("experience_level") private String experienceLevel; // BEGINNER | EXPERIENCED
        @SerializedName("learning_purpose") private String learningPurpose; // DAILY_COMMUNICATION | CAREER | TRAVEL | HOBBY
    }

    /** PUT /learning-path/goal — chọn mục tiêu học khi needsGoal = true. */
    @Data
    @AllArgsConstructor
    public static class GoalRequest {
        @SerializedName("learning_purpose") private String learningPurpose;
    }

    /** PUT /flashcards/:id — client chỉ báo nhớ / chưa nhớ; server quyết định trạng thái và lịch ôn. */
    @Data
    @AllArgsConstructor
    public static class FlashcardUpdateRequest {
        private Boolean remembered;
        @SerializedName("timezone_offset") private int timezoneOffset; // phút phía Đông UTC (VN = 420)
    }

    @Data
    @AllArgsConstructor
    public static class Answer {
        @SerializedName("question_id") private long questionId;
        @SerializedName("selected_option") private String selectedOption; // "A" | "A,C" | văn bản (điền từ)
    }

    @Data
    @AllArgsConstructor
    public static class SubmitExamRequest {
        @SerializedName("session_id") private long sessionId;
        private List<Answer> answers;
        @SerializedName("timezone_offset") private int timezoneOffset;
    }

    @Data
    @AllArgsConstructor
    public static class CancelExamRequest {
        @SerializedName("session_id") private long sessionId;
    }

    @Data
    @AllArgsConstructor
    public static class PronResult {
        private String word;
        @SerializedName("isCorrect") private boolean correct;
    }

    @Data
    @AllArgsConstructor
    public static class LessonCompleteRequest {
        @SerializedName("session_id") private String sessionId;
        @SerializedName("question_ids") private List<Long> questionIds;
        @SerializedName("quiz_answers") private List<Answer> quizAnswers;
        @SerializedName("pronunciation_results") private List<PronResult> pronunciationResults;
        @SerializedName("timezone_offset") private int timezoneOffset;
    }

    // =====================================================================
    // RESPONSE
    // =====================================================================

    /** GET /exams/sessions/:sessionId/ai-feedback */
    @Data
    public static class AiFeedback {
        private String status;   // PROCESSING | ANALYZED | PERFECT | FAILED | TIMEOUT
        private String message;
        private String summary;
        private String provider;
        private com.google.gson.JsonElement commonMistakes; // mảng chuỗi (hoặc chuỗi cũ)

        /** Mỗi phần tử là lời giải của một câu, đầy đủ, không cắt bớt. */
        public List<String> mistakes() {
            List<String> out = new java.util.ArrayList<>();
            if (commonMistakes == null || commonMistakes.isJsonNull()) return out;
            if (commonMistakes.isJsonArray()) {
                for (com.google.gson.JsonElement e : commonMistakes.getAsJsonArray()) {
                    String s = e.isJsonPrimitive() ? e.getAsString() : e.toString();
                    if (s != null && !s.trim().isEmpty()) out.add(s.trim());
                }
            } else if (commonMistakes.isJsonPrimitive()) {
                String cleaned = commonMistakes.getAsString().replaceAll("(?i)\\bQ(\\d+):", "Câu $1:");
                for (String p : cleaned.split("\\b\\d+[.)]\\s+")) {
                    if (!p.trim().isEmpty()) out.add(p.trim());
                }
            }
            return out;
        }
    }
    @Data
    public static class StreakStatus {
        private int currentStreak;
        private boolean completedToday;
    }

    @Data
    public static class StreakDay {
        private String date;       // "2026-11-02"
        private boolean completed;
    }
    /** GET /gamification/my-stats. rank có thể là số hoặc chuỗi "Chưa xếp hạng". */
    @Data
    public static class MyStats {
        private long totalExp;
        private long weeklyExp;
        private int level;                       // cấp kinh nghiệm (khác tier trình độ)
        private com.google.gson.JsonElement rank;
        private int expInCurrentLevel;
        private int expNeededForNextLevel;

        public String rankText() {
            try {
                if (rank == null || rank.isJsonNull()) return "Chưa xếp hạng";
                com.google.gson.JsonPrimitive p = rank.getAsJsonPrimitive();
                return p.isNumber() ? "#" + p.getAsInt() : p.getAsString();
            } catch (Exception e) {
                return "Chưa xếp hạng";
            }
        }
    }

    /** GET /gamification/leaderboard */
    @Data
    public static class LeaderboardEntry {
        private int rank;
        private String userId;   // Gson đọc được cả số lẫn chuỗi
        private String username;
        private String tier;
        private long exp;
        private int level;
    }
    @Data
    public static class WordDto {
        private Long id;
        private String word;
        private String pronunciation;
        @SerializedName("part_of_speech") private String partOfSpeech;
        @SerializedName("meaning_vi") private String meaningVi;
        @SerializedName("isExternal") private boolean external;
        private double rank;
        /** Các nghĩa khớp theo từ khóa (backend chỉ trả khi có). */
        private java.util.List<DictSense> senses;
    }

    /** Một nghĩa của từ: loại từ, nghĩa tiếng Việt, chủ đề (nếu có). */
    @Data
    public static class DictSense {
        private String pos;
        @SerializedName("meaning_vi") private String meaningVi;
        @SerializedName("topic_id") private Long topicId;
        @SerializedName("topic_title") private String topicTitle;
    }

    @Data
    public static class FlashcardDto {
        private long id;
        @SerializedName("word_id") private long wordId;
        @SerializedName("topic_id") private Long topicId;
        @SerializedName("next_review_at") private String nextReviewAt; // null khi MASTERED
        private String status; // NEW | LEARNING | MASTERED
        private WordDto word;
    }

    @Data
    public static class FlashcardUpdateResult {
        private FlashcardDto flashcard;
        private StreakStatus streak; // có thể null
    }

    @Data
    public static class PathTopic {
        private long id;
        private String title;
        private int orderIndex;
        private String difficulty;
        private int totalWords;
        private int masteredWords;
        private Double bestExamScore;
        private Double bestLessonScore;
        private double masteryPercent; // backend trả số thập phân, ví dụ 4.5
        @SerializedName("isUnlocked") private boolean unlocked;
        @SerializedName("isCurrent") private boolean current;

        /** Chủ đề chưa mở khóa luôn là 0; mở khóa rồi mới lấy giá trị thật (làm tròn). */
        public int masteryInt() {
            return unlocked ? (int) Math.round(masteryPercent) : 0;
        }
    }

    @Data
    public static class LearningPath {
        private Double unlockThreshold;
        private String tier;
        private boolean needsPlacement;
        private boolean needsGoal;
        private List<PathTopic> path;
    }

    @Data
    public static class ExamDto {
        private long id;
        @SerializedName("topic_id") private Long topicId;
        private String title;
        private int duration; // phút
        @SerializedName("question_count") private int questionCount;
        @SerializedName("exam_type") private String examType;
    }

    @Data
    public static class PageDto<T> {
        private int currentPage;
        private int pageSize;
        private int totalPages;
        private int totalElements;
        @SerializedName("isLast") private boolean last;
        private List<T> data;
    }

    @Data
    public static class QuestionDto {
        @SerializedName("question_type") private String questionType;
        @SerializedName("selection_count") private int selectionCount;
        private long id;
        @SerializedName("question_text") private String questionText;
        @SerializedName("option_a") private String optionA;
        @SerializedName("option_b") private String optionB;
        @SerializedName("option_c") private String optionC;
        @SerializedName("option_d") private String optionD;
    }

    @Data
    public static class ExamStartResult {
        @SerializedName("session_id") private long sessionId;
        @SerializedName("started_at") private String startedAt;
        private int duration;
        private PageDto<QuestionDto> questions;
    }

    @Data
    public static class ReviewItem {
        @SerializedName("question_id") private long questionId;
        @SerializedName("question_text") private String questionText;
        @SerializedName("correct_option") private String correctOption;
        @SerializedName("selected_option") private String selectedOption;
        @SerializedName("is_correct") private boolean correct;
    }

    @Data
    public static class ExamResult {
        private double score; // thang 10
        @SerializedName("correct_count") private int correctCount;
        @SerializedName("total_questions") private int totalQuestions;
        @SerializedName("time_spent") private int timeSpent; // giây
        @SerializedName("tier_assigned") private String tierAssigned; // chỉ có khi thi đầu vào
        private List<ReviewItem> review;
    }

    @Data
    public static class ExamHistoryItem {
        private long id;
        @SerializedName("exam_id") private long examId;
        @SerializedName("exam_title") private String examTitle;
        private double score;
        @SerializedName("time_spent") private int timeSpent;
        @SerializedName("submitted_at") private String submittedAt;
    }
    @Data
    public static class HistoryQuestion {
        @SerializedName("question_id") private long questionId;
        @SerializedName("question_type") private String questionType;
        @SerializedName("question_text") private String questionText;
        @SerializedName("option_a") private String optionA;
        @SerializedName("option_b") private String optionB;
        @SerializedName("option_c") private String optionC;
        @SerializedName("option_d") private String optionD;
        @SerializedName("accepted_answers") private List<String> acceptedAnswers;
        @SerializedName("correct_option") private String correctOption;
        @SerializedName("selected_option") private String selectedOption;
        @SerializedName("is_correct") private boolean correct;
    }

    @Data
    public static class ExamHistoryDetail {
        private long id;
        @SerializedName("exam_id") private long examId;
        @SerializedName("exam_title") private String examTitle;
        private double score;
        @SerializedName("time_spent") private int timeSpent;
        @SerializedName("submitted_at") private String submittedAt;
        @SerializedName("session_id") private Long sessionId;
        private List<HistoryQuestion> review;
        @SerializedName("correct_count") private Integer correctCount;
        @SerializedName("total_questions") private Integer totalQuestions;
    }
    @Data
    public static class LessonWord {
        private long wordId;
        private String word;
        private String pronunciation;
        private String meaningVi;
    }

    @Data
    public static class LessonQuestion {
        private long id;
        private String questionText;
        private String optionA;
        private String optionB;
        private String optionC;
        private String optionD;
    }

    @Data
    public static class PronWord {
        private String word;
        private String pronunciation;
    }

    @Data
    public static class LessonDto {
        private String sessionId;
        private long revision;
        private LessonProgress progress;
        private List<LessonWord> vocabulary;
        private List<LessonQuestion> questions;
        private List<PronWord> pronunciationWords;
    }

    /** Snapshot tiến độ, gửi/nhận đầy đủ (không merge từng trường). */
    @Data
    public static class LessonProgress {
        private String phase = "learn"; // learn | quiz | pronunciation
        private int quizIndex = 0;
        private java.util.Map<String, String> quizAnswers = new java.util.HashMap<>();
        private int pronIndex = 0;
        private java.util.Map<String, Boolean> pronResults = new java.util.HashMap<>();
    }

    @Data
    @AllArgsConstructor
    public static class SaveProgressRequest {
        private String sessionId;
        private long revision;
        private LessonProgress progress;
    }

    @Data
    public static class SaveProgressResult {
        private boolean conflict;
        private long revision;
        private LessonProgress progress;
    }

    @Data
    public static class LessonResult {
        private double quizScore;          // 0-100
        private double pronunciationScore; // 0-100
        private double combinedScore;      // 0-100
    }

    @Data
    public static class WeakWord {
        private long wordId;
        private String word;
        private int failCount;
    }

    @Data
    public static class WeakWordsData {
        private List<WeakWord> userWeakWords;
    }
    @Data
    public static class TopicDto {
        private long id;
        private String title;
        private String description;
        private String difficulty;                       // chỉ có ở /admin/topics
        @SerializedName("order_index") private Integer orderIndex;
    }

    // =====================================================================
    // ADMIN
    // =====================================================================

    @Data
    public static class Pagination {
        private int total;
        private int page;
        private int limit;
        private int totalPages;
    }

    @Data
    public static class AdminUserItem {
        private long id;
        private String username;
        private String email;
        private String tier;
        @SerializedName("experience_level") private String experienceLevel;
        @SerializedName("learning_purpose") private String learningPurpose;
        @SerializedName("created_at") private String createdAt;
        @SerializedName("role_id") private long roleId;
        @SerializedName("role_code") private String roleCode;
        @SerializedName("role_name") private String roleName;
    }

    @Data
    public static class AdminUserPage {
        private List<AdminUserItem> users;
        private Pagination pagination;
    }

    @Data
    public static class UserStats {
        private int totalUsers;
        private int totalStudents;
        private int totalAdmins;
        private int newUsersWeek;
    }

    @Data
    public static class RoleDto {
        private long id;
        private String code;
        private String name;
        private String description;
    }

    @Data
    @AllArgsConstructor
    public static class UpdateUserRoleRequest {
        @SerializedName("role_id") private long roleId;
    }

    @Data
    public static class PermissionDto {
        private long id;
        private String code;
        private String name;
        private String description;
        private String groupKey;
        private String groupName;
    }

    @Data
    public static class RolePermissionData {
        private List<RoleDto> roles;
        private List<PermissionDto> permissions;
        private java.util.Map<String, List<Long>> rolePermissions; // roleId -> danh sách permissionId
    }

    @Data
    @AllArgsConstructor
    public static class UpdateRolePermissionsRequest {
        private List<Long> permissionIds;
    }

    @Data
    public static class AdminExamItem {
        private long id;
        @SerializedName("topic_id") private Long topicId;
        private String title;
        private int duration;
        @SerializedName("exam_type") private String examType;
        @SerializedName("created_at") private String createdAt;
        @SerializedName("topic_title") private String topicTitle;
        @SerializedName("topic_difficulty") private String topicDifficulty;
        @SerializedName("question_count") private int questionCount;
    }

    @Data
    public static class AdminExamPage {
        private List<AdminExamItem> exams;
        private Pagination pagination;
    }

    @Data
    public static class AdminQuestion {
        private long id;
        @SerializedName("question_text") private String questionText;
        @SerializedName("option_a") private String optionA;
        @SerializedName("option_b") private String optionB;
        @SerializedName("option_c") private String optionC;
        @SerializedName("option_d") private String optionD;
        @SerializedName("correct_option") private String correctOption;
    }

    @Data
    public static class AdminExamDetail {
        private long id;
        private String title;
        private int duration;
        @SerializedName("exam_type") private String examType;
        @SerializedName("topic_title") private String topicTitle;
        @SerializedName("question_count") private int questionCount;
        private List<AdminQuestion> questions;
    }

    @Data
    @AllArgsConstructor
    public static class GenerateExamRequest {
        private String examType;   // TOPIC | PLACEMENT
        private Long topicId;      // null khi PLACEMENT (Gson bỏ qua field null)
        private String title;      // null/"" -> backend tự đặt tên
        private int count;         // 4..50
        private int duration;      // 5..180 phút
        private String method;     // AUTO | AI | DATABASE
    }

    @Data
    public static class GeneratedExam {
        private long id;
        private String title;
    }

    @Data
    public static class SettingItem {
        private String key;
        private String rawValue;
        private String dataType;
        private String groupName;
        private String label;
        private String description;
    }

    @Data
    public static class SettingsData {
        private List<SettingItem> settings;
    }

    @Data
    @AllArgsConstructor
    public static class UpdateSettingsRequest {
        private java.util.Map<String, String> settings;
    }
}