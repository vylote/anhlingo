package com.els.app.ui.auth;

import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.CountDownTimer;
import android.view.View;
import android.widget.TextView;
import android.widget.EditText;
import android.widget.CheckBox;
import android.view.ViewGroup;
import android.text.TextWatcher;
import android.text.Editable;
import android.text.InputFilter;
import com.els.app.BuildConfig;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.widget.NestedScrollView;

import com.els.app.R;
import com.els.app.data.remote.api.AuthApiService;
import com.els.app.data.remote.api.LearningApiService;
import com.els.app.data.remote.dto.ApiModels;
import com.els.app.data.remote.dto.response.UserResponse;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;
import com.els.app.ui.NavHelper;
import com.els.app.util.Labels;
import com.els.app.util.SessionManager;
import com.els.app.util.TimeUtil;
import com.google.android.material.button.MaterialButton;

import org.json.JSONException;
import org.json.JSONObject;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Làm bài thi - dùng cho CẢ HAI trường hợp:
 *   - Đề thi thường : Intent có EXTRA_EXAM_ID
 *   - Thi đầu vào   : Intent có EXTRA_PLACEMENT = true (tương đương PlacementTestPage.jsx)
 * Luồng API: (placement-exam) -> start -> [làm bài] -> submit   (hoặc cancel nếu thoát giữa chừng)
 *
 * Bản nháp đáp án lưu native theo userId + examId + sessionId (KHÔNG đồng bộ giữa thiết bị).
 */
public class QuizActivity extends AppCompatActivity {

    public static final String EXTRA_EXAM_ID = "exam_id";
    public static final String EXTRA_PLACEMENT = "placement";

    private static final String[] LETTERS = {"A", "B", "C", "D"};

    private LearningApiService api;
    private long examId;
    private boolean placement;
    private long sessionId;
    private boolean submitting = false;
    private boolean finished = false;
    private boolean timeUp = false;
    private String startedAtIso;

    private SharedPreferences draftPrefs;
    private long userId;

    private final List<ApiModels.QuestionDto> questions = new ArrayList<>();
    private final Map<Long, String> answers = new HashMap<>();
    private int current = 0;
    private CountDownTimer timer;
    private int departures = 0;
    private boolean wentBackground = false;

    private TextView tvQuestionCounter, tvTimer, tvQuestionType, tvQuestionText;
    private android.widget.ProgressBar progressBarQuiz;
    private NestedScrollView scrollContent, scrollResult;
    private MaterialButton btnNextQuestion;
    private final CheckBox[] optionChecks = new CheckBox[4];
    private EditText fillAnswer;
    private boolean bindingAnswer;
    private final CardView[] optionCards = new CardView[4];
    private final TextView[] optionTexts = new TextView[4];

    private TextView tvResultEmoji, tvResultTitle, tvResultScore, tvResultCorrect, tvResultWrong;
    private ApiModels.ExamResult lastResult;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_quiz);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        api = RetrofitClient.create(this, LearningApiService.class);
        draftPrefs = getSharedPreferences("ExamDraft", MODE_PRIVATE);
        userId = new SessionManager(this).getUserId();
        placement = getIntent().getBooleanExtra(EXTRA_PLACEMENT, false);
        examId = getIntent().getLongExtra(EXTRA_EXAM_ID, 0);
        if (!placement && examId <= 0) {
            // Chưa chọn đề -> chuyển sang màn chọn đề thay vì báo lỗi
            startActivity(new Intent(this, ExamListActivity.class));
            finish();
            return;
        }

        initViews();

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                confirmExit();
            }
        });

        loadExam();
    }

    private void initViews() {
        tvQuestionCounter = findViewById(R.id.tvQuestionCounter);
        tvTimer = findViewById(R.id.tvTimer);
        progressBarQuiz = findViewById(R.id.progressBarQuiz);
        tvQuestionType = findViewById(R.id.tvQuestionType);
        tvQuestionText = findViewById(R.id.tvQuestionText);
        fillAnswer = findViewById(R.id.etFillAnswer);
        fillAnswer.setFilters(new InputFilter[]{new InputFilter.LengthFilter(BuildConfig.MAX_EXAM_ANSWER_LENGTH)});
        fillAnswer.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence value, int start, int count, int after) { }
            public void onTextChanged(CharSequence value, int start, int before, int count) { }
            public void afterTextChanged(Editable value) {
                if (bindingAnswer || submitting || timeUp || questions.isEmpty()) return;
                ApiModels.QuestionDto question = questions.get(current);
                if (!"FILL_BLANK".equals(question.getQuestionType())) return;
                if (value.toString().trim().isEmpty()) answers.remove(question.getId());
                else answers.put(question.getId(), value.toString());
                saveDraft();
                btnNextQuestion.setEnabled(answers.containsKey(question.getId()));
            }
        });
        scrollContent = findViewById(R.id.scrollContent);
        scrollResult = findViewById(R.id.scrollResult);
        btnNextQuestion = findViewById(R.id.btnNextQuestion);

        int[] cardIds = {R.id.cardOptionA, R.id.cardOptionB, R.id.cardOptionC, R.id.cardOptionD};
        int[] textIds = {R.id.tvOptionTextA, R.id.tvOptionTextB, R.id.tvOptionTextC, R.id.tvOptionTextD};
        for (int i = 0; i < 4; i++) {
            final int index = i;
            optionCards[i] = findViewById(cardIds[i]);
            optionTexts[i] = findViewById(textIds[i]);
            optionChecks[i] = new CheckBox(this);
            optionChecks[i].setContentDescription("Chọn " + LETTERS[i]);
            optionChecks[i].setOnClickListener(v -> selectOption(index));
            ((ViewGroup) optionCards[i].getChildAt(0)).addView(optionChecks[i], 0);
            optionCards[i].setOnClickListener(v -> selectOption(index));
        }

        tvResultEmoji = findViewById(R.id.tvResultEmoji);
        tvResultTitle = findViewById(R.id.tvResultTitle);
        tvResultScore = findViewById(R.id.tvResultScore);
        tvResultCorrect = findViewById(R.id.tvResultCorrect);
        tvResultWrong = findViewById(R.id.tvResultWrong);

        findViewById(R.id.btnClose).setOnClickListener(v -> confirmExit());
        btnNextQuestion.setOnClickListener(v -> onNextClicked());
        findViewById(R.id.btnReviewAnswers).setOnClickListener(v -> showReview());
        findViewById(R.id.btnFinishQuiz).setOnClickListener(v -> onFinishClicked());
    }

    // ------------------------------------------------------------------
    // 1) Tải đề + bắt đầu phiên
    // ------------------------------------------------------------------
    private void loadExam() {
        tvQuestionText.setText("Đang tải đề thi...");
        tvQuestionType.setText(placement ? "Kiểm tra đầu vào" : "Đề thi");
        btnNextQuestion.setEnabled(false);

        if (placement) {
            api.getPlacementExam().enqueue(new ApiCallback<ApiModels.ExamDto>() {
                @Override
                public void onSuccess(ApiModels.ExamDto exam) {
                    examId = exam.getId();
                    startExam();
                }

                @Override
                public void onError(String message) {
                    fail(message);
                }
            });
        } else {
            startExam();
        }
    }

    private void startExam() {
        // pageSize=100: lấy toàn bộ câu hỏi trong 1 lần (web chia trang 10 câu)
        api.startExam(examId, 1, 100).enqueue(new ApiCallback<ApiModels.ExamStartResult>() {
            @Override
            public void onSuccess(ApiModels.ExamStartResult r) {
                sessionId = r.getSessionId();
                startedAtIso = r.getStartedAt();
                questions.clear();
                if (r.getQuestions() != null && r.getQuestions().getData() != null) {
                    questions.addAll(r.getQuestions().getData());
                }
                if (questions.isEmpty()) {
                    fail("Đề thi chưa có câu hỏi.");
                    return;
                }
                restoreDraft();
                departures = draftPrefs.getInt(draftKey() + "_dep", 0);
                startTimer(r.getDuration(), r.getStartedAt());
                showQuestion(current);
            }

            @Override
            public void onError(String message) {
                fail(message);
            }
        });
    }

    private void fail(String message) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show();
        finish();
    }

    // ------------------------------------------------------------------
    // 2) Đồng hồ đếm ngược (tính theo started_at của server để tiếp tục phiên dở)
    // ------------------------------------------------------------------
    private void startTimer(int durationMinutes, String startedAt) {
        long totalSeconds = durationMinutes * 60L;
        long remaining = totalSeconds;
        try {
            long elapsed = (System.currentTimeMillis() - Instant.parse(startedAt).toEpochMilli()) / 1000;
            remaining = Math.min(totalSeconds, Math.max(5, totalSeconds - elapsed));
        } catch (Exception ignored) {
            // lệch giờ / sai định dạng -> dùng đủ thời gian
        }

        if (timer != null) timer.cancel();
        timer = new CountDownTimer(remaining * 1000, 1000) {
            @Override
            public void onTick(long ms) {
                long s = ms / 1000;
                tvTimer.setText(String.format(Locale.getDefault(), "⏱ %02d:%02d", s / 60, s % 60));
            }

            @Override
            public void onFinish() {
                tvTimer.setText("⏱ 00:00");
                timeUp = true;               // khóa sửa đáp án
                fillAnswer.setEnabled(false);
                Toast.makeText(QuizActivity.this, "Hết giờ! Đang nộp bài...", Toast.LENGTH_SHORT).show();
                submit();
            }
        }.start();
    }

    // ------------------------------------------------------------------
    // 3) Hiển thị câu hỏi / chọn đáp án
    // ------------------------------------------------------------------
    private void showQuestion(int index) {
        current = index;
        saveDraft();
        ApiModels.QuestionDto q = questions.get(index);

        tvQuestionCounter.setText("Câu " + (index + 1) + "/" + questions.size());
        progressBarQuiz.setProgress(((index + 1) * 100) / questions.size());
        tvQuestionText.setText(q.getQuestionText());

        boolean fill = "FILL_BLANK".equals(q.getQuestionType());
        tvQuestionType.setText(fill ? "Điền từ" : "MULTIPLE_CHOICE".equals(q.getQuestionType()) ? "Chọn " + q.getSelectionCount() + " đáp án đúng" : "TRUE_FALSE".equals(q.getQuestionType()) ? "Đúng / Sai" : "Chọn một đáp án");
        fillAnswer.setVisibility(fill ? View.VISIBLE : View.GONE);
        for (int i = 0; i < optionCards.length; i++) {
            optionCards[i].setVisibility(fill || ("TRUE_FALSE".equals(q.getQuestionType()) && i >= 2) ? View.GONE : View.VISIBLE);
            optionChecks[i].setVisibility("MULTIPLE_CHOICE".equals(q.getQuestionType()) ? View.VISIBLE : View.GONE);
        }
        bindingAnswer = true;
        fillAnswer.setText(fill ? answers.getOrDefault(q.getId(), "") : "");
        bindingAnswer = false;
        String[] opts = {q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD()};
        for (int i = 0; i < 4; i++) optionTexts[i].setText(opts[i]);

        highlight(answers.get(q.getId()));
        btnNextQuestion.setText(index == questions.size() - 1 ? "Nộp bài" : "Câu tiếp theo");
    }

    private void selectOption(int index) {
        if (submitting || timeUp || questions.isEmpty()) return;
        ApiModels.QuestionDto question = questions.get(current);
        String value = LETTERS[index];
        if ("MULTIPLE_CHOICE".equals(question.getQuestionType())) {
            java.util.TreeSet<String> selected = new java.util.TreeSet<>();
            String existing = answers.get(question.getId());
            if (existing != null) java.util.Collections.addAll(selected, existing.split(","));
            if (!selected.add(value)) {
                selected.remove(value);
            } else if (question.getSelectionCount() > 0
                    && selected.size() > question.getSelectionCount()) {
                Toast.makeText(this, "Chỉ được chọn tối đa " + question.getSelectionCount()
                        + " đáp án. Bỏ bớt một đáp án trước khi chọn thêm.", Toast.LENGTH_SHORT).show();
                return;
            }
            value = String.join(",", selected);
        }
        if (value.isEmpty()) answers.remove(question.getId());
        else answers.put(question.getId(), value);
        saveDraft();
        highlight(value.isEmpty() ? null : value);
    }

    private void highlight(String selectedLetter) {
        for (int i = 0; i < 4; i++) {
            boolean selected = selectedLetter != null && java.util.Arrays.asList(selectedLetter.split(",")).contains(LETTERS[i]);
            optionChecks[i].setChecked(selected);
            optionCards[i].setCardBackgroundColor(selected ? 0xFFE0E7FF : 0xFFFFFFFF);
        }
        btnNextQuestion.setEnabled(selectedLetter != null);
    }

    private void onNextClicked() {
        if (timeUp) {          // hết giờ: nút chỉ dùng để thử nộp lại
            submit();
            return;
        }
        if (current < questions.size() - 1) {
            showQuestion(current + 1);
        } else {
            new AlertDialog.Builder(this)
                    .setTitle("Nộp bài?")
                    .setMessage("Bạn đã trả lời " + answers.size() + "/" + questions.size() + " câu.")
                    .setPositiveButton("Nộp bài", (d, w) -> submit())
                    .setNegativeButton("Xem lại", null)
                    .show();
        }
    }

    // ------------------------------------------------------------------
    // 4) Nộp bài
    // ------------------------------------------------------------------
    private void submit() {
        if (submitting || finished) return;
        submitting = true;
        btnNextQuestion.setEnabled(false);
        if (timer != null) timer.cancel();

        List<ApiModels.Answer> list = new ArrayList<>();
        for (Map.Entry<Long, String> e : answers.entrySet()) {
            list.add(new ApiModels.Answer(e.getKey(), e.getValue()));
        }

        api.submitExam(examId, new ApiModels.SubmitExamRequest(
                        sessionId, list, TimeUtil.offsetMinutes()))
                .enqueue(new ApiCallback<ApiModels.ExamResult>() {
                    @Override
                    public void onSuccess(ApiModels.ExamResult result) {
                        finished = true;
                        clearDraft();
                        showResult(result);
                    }

                    @Override
                    public void onError(String message) {
                        submitting = false;
                        btnNextQuestion.setEnabled(true);
                        if (timeUp) btnNextQuestion.setText("Thử nộp lại");
                        // Có thể server đã lưu nhưng response bị mất: kiểm tra lịch sử
                        recoverIfAlreadySubmitted(message);
                    }
                });
    }

    /** Backend báo lỗi khi nộp lại phiên đã nộp: xem lịch sử để biết bài đã được chấm chưa. */
    private void recoverIfAlreadySubmitted(String errorMessage) {
        api.getExamHistory().enqueue(new ApiCallback<List<ApiModels.ExamHistoryItem>>() {
            @Override
            public void onSuccess(List<ApiModels.ExamHistoryItem> list) {
                ApiModels.ExamHistoryItem hit = null;
                try {
                    long started = Instant.parse(startedAtIso).toEpochMilli();
                    if (list != null) {
                        for (ApiModels.ExamHistoryItem it : list) {
                            if (it.getExamId() == examId && it.getSubmittedAt() != null
                                    && Instant.parse(it.getSubmittedAt()).toEpochMilli() >= started) {
                                hit = it;
                                break;
                            }
                        }
                    }
                } catch (Exception ignored) { }

                if (hit == null) {
                    Toast.makeText(QuizActivity.this, errorMessage, Toast.LENGTH_LONG).show();
                    return;
                }
                finished = true;
                clearDraft();
                if (timer != null) timer.cancel();
                if (isFinishing() || isDestroyed()) return;
                new AlertDialog.Builder(QuizActivity.this)
                        .setTitle("Bài thi đã được nộp")
                        .setMessage(String.format(Locale.getDefault(),
                                "Bài của bạn đã được chấm trước đó: %.1f/10.", hit.getScore()))
                        .setCancelable(false)
                        .setPositiveButton("Tiếp tục", (d, w) -> {
                            if (placement) {
                                onFinishClicked();
                            } else {
                                startActivity(new Intent(QuizActivity.this, ExamHistoryActivity.class));
                                finish();
                            }
                        })
                        .show();
            }

            @Override
            public void onError(String message) {
                Toast.makeText(QuizActivity.this, errorMessage, Toast.LENGTH_LONG).show();
            }
        });
    }

    private void showResult(ApiModels.ExamResult r) {
        lastResult = r;
        scrollContent.setVisibility(View.GONE);
        btnNextQuestion.setVisibility(View.GONE);
        scrollResult.setVisibility(View.VISIBLE);

        tvResultEmoji.setText("🎉");
        tvResultTitle.setText(placement && r.getTierAssigned() != null
                ? "Trình độ của bạn: " + Labels.tier(r.getTierAssigned())
                : "Hoàn thành bài thi!");
        tvResultScore.setText(String.format(Locale.getDefault(), "%.1f/10", r.getScore()));
        tvResultCorrect.setText("Đúng: " + r.getCorrectCount() + " câu");
        tvResultWrong.setText("Sai: " + (r.getTotalQuestions() - r.getCorrectCount()) + " câu");
    }

    private void showReview() {
        if (lastResult == null || lastResult.getReview() == null) return;
        Intent i = new Intent(this, ExamReviewActivity.class);
        i.putExtra(ExamReviewActivity.EXTRA_REVIEW_JSON,
                new com.google.gson.Gson().toJson(lastResult.getReview()));
        i.putExtra(ExamReviewActivity.EXTRA_SCORE, lastResult.getScore());
        i.putExtra(ExamReviewActivity.EXTRA_SESSION_ID, sessionId);
        startActivity(i);
    }

    private void onFinishClicked() {
        if (!placement) {
            finish();
            return;
        }
        // Thi đầu vào xong: backend đã cập nhật tier -> lấy lại hồ sơ rồi vào Home
        RetrofitClient.create(this, AuthApiService.class).me()
                .enqueue(new ApiCallback<UserResponse>() {
                    @Override
                    public void onSuccess(UserResponse user) {
                        new SessionManager(QuizActivity.this).saveUser(user);
                        NavHelper.routeAfterAuth(QuizActivity.this);
                    }

                    @Override
                    public void onError(String message) {
                        Toast.makeText(QuizActivity.this, message, Toast.LENGTH_LONG).show();
                    }
                });
    }

    // ------------------------------------------------------------------
    // 5) Thoát giữa chừng -> huỷ phiên (chỉ khi người dùng chủ động xác nhận)
    // ------------------------------------------------------------------
    private void confirmExit() {
        if (finished || questions.isEmpty()) {
            finish();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle("Thoát bài thi?")
                .setMessage("Tiến độ làm bài sẽ không được lưu.")
                .setPositiveButton("Thoát", (d, w) -> {
                    clearDraft();
                    api.cancelExam(examId, new ApiModels.CancelExamRequest(sessionId))
                            .enqueue(new ApiCallback<Object>() {
                                @Override public void onSuccess(Object result) { }
                                @Override public void onError(String message) { }
                            });
                    finish();
                })
                .setNegativeButton("Tiếp tục làm", null)
                .show();
    }

    // ------------------------------------------------------------------
    // 6) Bản nháp native theo tài khoản / đề / phiên
    // ------------------------------------------------------------------
    private String draftKey() {
        return "d_" + userId + "_" + examId + "_" + sessionId;
    }

    private void saveDraft() {
        if (sessionId == 0 || finished) return;
        try {
            JSONObject o = new JSONObject();
            o.put("current", current);
            JSONObject a = new JSONObject();
            for (Map.Entry<Long, String> e : answers.entrySet()) {
                a.put(String.valueOf(e.getKey()), e.getValue());
            }
            o.put("answers", a);
            draftPrefs.edit().putString(draftKey(), o.toString()).apply();
        } catch (JSONException ignored) { }
    }

    private void restoreDraft() {
        String s = draftPrefs.getString(draftKey(), null);
        if (s == null) return;
        try {
            JSONObject o = new JSONObject(s);
            current = o.optInt("current", 0);
            JSONObject a = o.optJSONObject("answers");
            if (a != null) {
                Iterator<String> it = a.keys();
                while (it.hasNext()) {
                    String k = it.next();
                    answers.put(Long.parseLong(k), a.getString(k));
                }
            }
        } catch (Exception ignored) { }
        // Chỉ giữ đáp án thuộc câu hỏi của phiên này
        Set<Long> ids = new HashSet<>();
        for (ApiModels.QuestionDto q : questions) ids.add(q.getId());
        answers.keySet().retainAll(ids);
        current = Math.max(0, Math.min(current, questions.size() - 1));
    }

    private void clearDraft() {
        draftPrefs.edit().remove(draftKey()).apply();
        draftPrefs.edit().remove(draftKey() + "_dep").apply();
    }
    @Override
    protected void onStop() {
        super.onStop();
        // Chỉ tính khi app thực sự về nền: không tính xoay màn hình, dialog hệ thống (chỉ gây onPause)
        if (!isChangingConfigurations() && !finished && !submitting && !questions.isEmpty()) {
            wentBackground = true;
        }
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (!wentBackground) return;
        wentBackground = false;                      // mỗi lần về nền chỉ đếm một lần
        departures++;
        draftPrefs.edit().putInt(draftKey() + "_dep", departures).apply();
        if (departures >= BuildConfig.MAX_EXAM_DEPARTURES) {
            Toast.makeText(this, "Bạn đã rời bài thi quá số lần cho phép. Đang nộp bài...",
                    Toast.LENGTH_LONG).show();
            submit();                                // nộp đáp án hiện có, không hỏi xác nhận
        } else {
            Toast.makeText(this, "Cảnh báo: bạn đã rời bài thi " + departures + "/"
                    + BuildConfig.MAX_EXAM_DEPARTURES + " lần.", Toast.LENGTH_LONG).show();
        }
    }
    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (timer != null) timer.cancel();
    }
}