package com.els.app.ui.auth;


import com.els.app.util.UiColors;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognizerIntent;
import android.view.View;
import android.widget.ImageButton;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.els.app.R;
import com.els.app.data.remote.api.LearningApiService;
import com.els.app.data.remote.dto.ApiModels;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;
import com.els.app.util.SessionManager;
import com.els.app.util.Speaker;
import com.els.app.util.TimeUtil;
import com.google.android.material.button.MaterialButton;
import com.google.gson.Gson;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Bài học theo chủ đề, đồng bộ phiên với backend:
 *   GET  /lessons/topics/{id}            -> sessionId, revision, progress
 *   PUT  /lessons/topics/{id}/progress   -> lưu snapshot tuần tự, conflict => dừng, tải lại
 *   POST /lessons/topics/{id}/complete   -> nộp kèm session_id (retry cùng phiên an toàn)
 */
public class TopicLessonActivity extends AppCompatActivity {

    public static final String EXTRA_TOPIC_ID = "topic_id";
    public static final String EXTRA_TOPIC_TITLE = "topic_title";

    private static final String[] LETTERS = {"A", "B", "C", "D"};
    private static final String PHASE_LEARN = "learn";
    private static final String PHASE_QUIZ = "quiz";
    private static final String PHASE_PRON = "pronunciation";
    private static final int MAX_RETRY = 5;
    private int loadToken = 0;

    private long topicId;
    private LearningApiService api;
    private Speaker speaker;
    private SharedPreferences draftPrefs;
    private long userId;
    private final Gson gson = new Gson();
    private final Handler handler = new Handler(Looper.getMainLooper());

    // ---- dữ liệu phiên (nguồn chuẩn là server) ----
    private ApiModels.LessonDto lesson;
    private String sessionId;
    private long revision;
    private String phase = PHASE_LEARN;
    private final Map<Long, String> quizAnswers = new HashMap<>();
    private final Map<String, Boolean> pronResults = new HashMap<>();
    private int quizIndex = 0;
    private int pronIndex = 0;

    // ---- trạng thái đồng bộ ----
    private boolean saving, dirty, stopped, submitting, completed, unsynced;
    private int retryCount;
    private String stageTitle = "";

    private TextView tvStage, tvVocabList, tvQuizCounter, tvQuizQuestion;
    private TextView tvPronCounter, tvPronWord, tvPronPhonetic, tvPronStatus, tvLessonResult;
    private ProgressBar progressLesson, progressLoading;
    private View layoutVocab, layoutQuiz, layoutPron, layoutResult;
    private final MaterialButton[] optionButtons = new MaterialButton[4];

    /** Bản nháp local: gắn với userId + sessionId, kèm revision gốc. */
    private static class LessonDraft {
        long baseRevision;
        ApiModels.LessonProgress progress;
    }

    private final ActivityResultLauncher<Intent> speechLauncher = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(), result -> {
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    ArrayList<String> heard = result.getData()
                            .getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                    handleSpeech(heard);
                }
            });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_topic_lesson);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        topicId = getIntent().getLongExtra(EXTRA_TOPIC_ID, 0);
        api = RetrofitClient.create(this, LearningApiService.class);
        speaker = new Speaker(this);
        draftPrefs = getSharedPreferences("LessonDraft", MODE_PRIVATE);
        userId = new SessionManager(this).getUserId();

        initViews();
        loadLesson();
    }

    private void initViews() {
        tvStage = findViewById(R.id.tvStage);
        progressLesson = findViewById(R.id.progressLesson);
        progressLoading = findViewById(R.id.progressLoading);
        layoutVocab = findViewById(R.id.layoutVocab);
        layoutQuiz = findViewById(R.id.layoutQuiz);
        layoutPron = findViewById(R.id.layoutPron);
        layoutResult = findViewById(R.id.layoutResult);

        tvVocabList = findViewById(R.id.tvVocabList);
        tvQuizCounter = findViewById(R.id.tvQuizCounter);
        tvQuizQuestion = findViewById(R.id.tvQuizQuestion);
        tvPronCounter = findViewById(R.id.tvPronCounter);
        tvPronWord = findViewById(R.id.tvPronWord);
        tvPronPhonetic = findViewById(R.id.tvPronPhonetic);
        tvPronStatus = findViewById(R.id.tvPronStatus);
        tvLessonResult = findViewById(R.id.tvLessonResult);

        int[] ids = {R.id.btnOpt0, R.id.btnOpt1, R.id.btnOpt2, R.id.btnOpt3};
        for (int i = 0; i < 4; i++) {
            final int index = i;
            optionButtons[i] = findViewById(ids[i]);
            optionButtons[i].setOnClickListener(v -> onOptionSelected(index));
        }

        ((ImageButton) findViewById(R.id.btnClose)).setOnClickListener(v -> finish());
        findViewById(R.id.btnStartQuiz).setOnClickListener(v -> startQuiz());
        findViewById(R.id.btnListen).setOnClickListener(v ->
                speaker.speak(lesson.getPronunciationWords().get(pronIndex).getWord()));
        findViewById(R.id.btnSpeakNow).setOnClickListener(v -> launchSpeech());
        findViewById(R.id.btnPronNext).setOnClickListener(v -> nextPronWord());
        findViewById(R.id.btnLessonDone).setOnClickListener(v -> finish());
    }

    // =====================================================================
    // TẢI PHIÊN + KHÔI PHỤC
    // =====================================================================
    private void loadLesson() {
        handler.removeCallbacksAndMessages(null);
        final int token = ++loadToken;
        progressLoading.setVisibility(View.VISIBLE);
        api.getLesson(topicId).enqueue(new ApiCallback<ApiModels.LessonDto>() {
            @Override
            public void onSuccess(ApiModels.LessonDto result) {
                if (token != loadToken || isFinishing() || isDestroyed()) return; // response cũ
                progressLoading.setVisibility(View.GONE);
                if (result == null || result.getSessionId() == null) {
                    onError("Không tải được phiên bài học");
                    return;
                }
                onLessonLoaded(result);
            }

            @Override
            public void onError(String message) {
                if (token != loadToken || isFinishing() || isDestroyed()) return;
                progressLoading.setVisibility(View.GONE);
                new AlertDialog.Builder(TopicLessonActivity.this)
                        .setTitle("Không tải được bài học")
                        .setMessage(message)
                        .setCancelable(false)
                        .setPositiveButton("Thử lại", (d, w) -> loadLesson())
                        .setNegativeButton("Thoát", (d, w) -> finish())
                        .show();
            }
        });
    }

    private void onLessonLoaded(ApiModels.LessonDto result) {
        lesson = result;
        sessionId = result.getSessionId();
        revision = result.getRevision();
        saving = false; dirty = false; stopped = false;
        submitting = false; completed = false; unsynced = false;
        retryCount = 0;

        applyProgress(result.getProgress());

        // Bản nháp local chỉ dùng khi dựa đúng revision server đang giữ.
        LessonDraft d = readDraft();
        if (d != null) {
            if (d.baseRevision == revision && d.progress != null) {
                applyProgress(d.progress);
                dirty = true;
            } else {
                clearDraft();
            }
        }

        showCurrentPhase();
        if (dirty) trySave();
    }

    private void applyProgress(ApiModels.LessonProgress p) {
        quizAnswers.clear();
        pronResults.clear();
        quizIndex = 0;
        pronIndex = 0;
        phase = PHASE_LEARN;
        if (p == null) return;

        if (p.getPhase() != null) phase = p.getPhase();
        quizIndex = clamp(p.getQuizIndex(), lesson.getQuestions().size());
        pronIndex = clamp(p.getPronIndex(), lesson.getPronunciationWords().size());
        if (p.getQuizAnswers() != null) {
            for (Map.Entry<String, String> e : p.getQuizAnswers().entrySet()) {
                try {
                    quizAnswers.put(Long.parseLong(e.getKey()), e.getValue());
                } catch (NumberFormatException ignored) { }
            }
        }
        if (p.getPronResults() != null) pronResults.putAll(p.getPronResults());
    }

    private int clamp(int i, int size) {
        return Math.max(0, Math.min(i, Math.max(size - 1, 0)));
    }

    private void showCurrentPhase() {
        if (PHASE_QUIZ.equals(phase) && !lesson.getQuestions().isEmpty()) {
            showQuestion();
        } else if (PHASE_PRON.equals(phase) && !lesson.getPronunciationWords().isEmpty()) {
            showPronWord();
        } else {
            phase = PHASE_LEARN;
            showVocabulary();
        }
    }

    // =====================================================================
    // LƯU TIẾN ĐỘ (tuần tự, không gửi 2 request cùng lúc)
    // =====================================================================
    private ApiModels.LessonProgress buildProgress() {
        ApiModels.LessonProgress p = new ApiModels.LessonProgress();
        p.setPhase(phase);
        p.setQuizIndex(quizIndex);
        p.setPronIndex(pronIndex);
        Map<String, String> qa = new HashMap<>();
        for (Map.Entry<Long, String> e : quizAnswers.entrySet()) {
            qa.put(String.valueOf(e.getKey()), e.getValue());
        }
        p.setQuizAnswers(qa);
        p.setPronResults(new HashMap<>(pronResults));
        return p;
    }

    /** Gọi mỗi khi trạng thái học thay đổi. */
    private void markChanged() {
        if (stopped || completed) return;
        dirty = true;
        saveDraftLocal();
        trySave();
    }

    private void trySave() {
        if (saving || !dirty || stopped || completed || lesson == null) return;
        saving = true;
        dirty = false;
        final ApiModels.LessonProgress snapshot = buildProgress();
        api.saveProgress(topicId,
                        new ApiModels.SaveProgressRequest(sessionId, revision, snapshot))
                .enqueue(new ApiCallback<ApiModels.SaveProgressResult>() {
                    @Override
                    public void onSuccess(ApiModels.SaveProgressResult r) {
                        if (r == null) {
                            onError("Máy chủ không xác nhận lưu");
                            return;
                        }
                        saving = false;
                        if (r.isConflict()) {
                            stopped = true;
                            showConflictDialog();
                            return;
                        }
                        revision = r.getRevision();
                        retryCount = 0;
                        setUnsynced(false);
                        if (dirty) {              // có thay đổi mới trong lúc chờ
                            saveDraftLocal();     // cập nhật revision gốc của nháp
                            trySave();
                            return;
                        }
                        clearDraft();             // server đã giữ bản mới nhất
                        if (submitting) doComplete();
                    }

                    @Override
                    public void onError(String message) {
                        saving = false;
                        dirty = true;             // giữ để lưu lại
                        setUnsynced(true);
                        if (submitting) {
                            stopSubmitting();
                            Toast.makeText(TopicLessonActivity.this,
                                    "Chưa đồng bộ được: " + message + ". Bấm lại để thử lại.",
                                    Toast.LENGTH_LONG).show();
                            return;
                        }
                        if (retryCount < MAX_RETRY) {
                            retryCount++;
                            handler.postDelayed(TopicLessonActivity.this::trySave,
                                    3000L * retryCount);
                        }
                    }
                });
    }

    private void showConflictDialog() {
        stopSubmitting();
        if (isFinishing() || isDestroyed()) return;
        new AlertDialog.Builder(this)
                .setTitle("Phiên học đã thay đổi")
                .setMessage("Bài học này vừa được cập nhật từ thiết bị khác. "
                        + "Tải lại tiến độ mới nhất?")
                .setCancelable(false)
                .setPositiveButton("Tải lại", (d, w) -> {
                    clearDraft();
                    loadLesson();
                })
                .setNegativeButton("Thoát", (d, w) -> finish())
                .show();
    }

    private void setUnsynced(boolean value) {
        unsynced = value;
        renderTitle();
    }

    private void stopSubmitting() {
        submitting = false;
        progressLoading.setVisibility(View.GONE);
        findViewById(R.id.btnPronNext).setEnabled(true);
    }

    // ---- bản nháp local ----
    private String draftKey() {
        return "d_" + userId + "_" + sessionId;
    }

    private void saveDraftLocal() {
        if (sessionId == null) return;
        LessonDraft d = new LessonDraft();
        d.baseRevision = revision;
        d.progress = buildProgress();
        draftPrefs.edit().putString(draftKey(), gson.toJson(d)).apply();
    }

    private LessonDraft readDraft() {
        String json = draftPrefs.getString(draftKey(), null);
        if (json == null) return null;
        try {
            return gson.fromJson(json, LessonDraft.class);
        } catch (Exception e) {
            return null;
        }
    }

    private void clearDraft() {
        if (sessionId != null) draftPrefs.edit().remove(draftKey()).apply();
    }

    // =====================================================================
    // GIAO DIỆN CÁC GIAI ĐOẠN
    // =====================================================================
    private void showStage(View stage, String title, int progressPercent) {
        layoutVocab.setVisibility(stage == layoutVocab ? View.VISIBLE : View.GONE);
        layoutQuiz.setVisibility(stage == layoutQuiz ? View.VISIBLE : View.GONE);
        layoutPron.setVisibility(stage == layoutPron ? View.VISIBLE : View.GONE);
        layoutResult.setVisibility(stage == layoutResult ? View.VISIBLE : View.GONE);
        stageTitle = title;
        renderTitle();
        progressLesson.setProgress(progressPercent);
    }

    private void renderTitle() {
        tvStage.setText(unsynced ? stageTitle + " • Chưa đồng bộ" : stageTitle);
    }

    // ---------- Giai đoạn 1: Từ vựng ----------
    private void showVocabulary() {
        StringBuilder sb = new StringBuilder();
        for (ApiModels.LessonWord w : lesson.getVocabulary()) {
            sb.append(w.getWord());
            if (w.getPronunciation() != null && !w.getPronunciation().isEmpty()) {
                sb.append("   ").append(w.getPronunciation());
            }
            sb.append("\n    → ").append(w.getMeaningVi()).append("\n\n");
        }
        tvVocabList.setText(sb.toString().trim());
        showStage(layoutVocab, "Từ vựng", 0);
    }

    // ---------- Giai đoạn 2: Quiz ----------
    private void startQuiz() {
        quizIndex = 0;
        if (lesson.getQuestions().isEmpty()) {
            startPronunciation();
            return;
        }
        phase = PHASE_QUIZ;
        markChanged();
        showQuestion();
    }

    private void showQuestion() {
        List<ApiModels.LessonQuestion> qs = lesson.getQuestions();
        ApiModels.LessonQuestion q = qs.get(quizIndex);
        tvQuizCounter.setText("Câu " + (quizIndex + 1) + "/" + qs.size());
        tvQuizQuestion.setText(q.getQuestionText());

        String[] opts = {q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD()};
        for (int i = 0; i < 4; i++) {
            optionButtons[i].setText(LETTERS[i] + ".  " + opts[i]);
        }
        showStage(layoutQuiz, "Quiz", (quizIndex * 50) / qs.size());
    }

    private void onOptionSelected(int index) {
        List<ApiModels.LessonQuestion> qs = lesson.getQuestions();
        quizAnswers.put(qs.get(quizIndex).getId(), LETTERS[index]);

        if (quizIndex < qs.size() - 1) {
            quizIndex++;
            markChanged();
            showQuestion();
        } else {
            startPronunciation();
        }
    }

    // ---------- Giai đoạn 3: Phát âm ----------
    private void startPronunciation() {
        pronIndex = 0;
        if (lesson.getPronunciationWords().isEmpty()) {
            submitLesson();
            return;
        }
        phase = PHASE_PRON;
        markChanged();
        showPronWord();
    }

    private void showPronWord() {
        List<ApiModels.PronWord> words = lesson.getPronunciationWords();
        ApiModels.PronWord w = words.get(pronIndex);
        tvPronCounter.setText("Từ " + (pronIndex + 1) + "/" + words.size());
        tvPronWord.setText(w.getWord());
        tvPronPhonetic.setText(w.getPronunciation());
        tvPronStatus.setText("");
        showStage(layoutPron, "Phát âm", 50 + (pronIndex * 50) / words.size());
    }

    private void launchSpeech() {
        String target = lesson.getPronunciationWords().get(pronIndex).getWord();
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Hãy đọc: " + target);
        try {
            speechLauncher.launch(intent);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this,
                    "Máy chưa có dịch vụ nhận diện giọng nói (Google). Bấm 'Từ tiếp theo' để bỏ qua.",
                    Toast.LENGTH_LONG).show();
        }
    }

    private void handleSpeech(List<String> heard) {
        String target = lesson.getPronunciationWords().get(pronIndex).getWord();
        boolean match = false;
        String first = "";
        if (heard != null && !heard.isEmpty()) {
            first = heard.get(0);
            for (String h : heard) {
                if (normalize(h).equals(normalize(target))) {
                    match = true;
                    break;
                }
            }
        }
        pronResults.put(target, match);
        markChanged();
        tvPronStatus.setTextColor(match ? UiColors.c(0xFF16A34A) : UiColors.c(0xFFDC2626));
        tvPronStatus.setText(match ? "✅ Chính xác!" : "❌ Nghe được: \"" + first + "\" - thử lại nhé");
    }

    private String normalize(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private void nextPronWord() {
        if (submitting) return;
        List<ApiModels.PronWord> words = lesson.getPronunciationWords();
        String current = words.get(pronIndex).getWord();
        if (!pronResults.containsKey(current)) pronResults.put(current, false);

        if (pronIndex < words.size() - 1) {
            pronIndex++;
            markChanged();
            showPronWord();
        } else {
            submitLesson();
        }
    }

    // =====================================================================
    // HOÀN THÀNH: lưu lần cuối (chờ server xác nhận) rồi mới nộp
    // =====================================================================
    private void submitLesson() {
        if (submitting || completed) return;
        submitting = true;
        progressLoading.setVisibility(View.VISIBLE);
        findViewById(R.id.btnPronNext).setEnabled(false);

        phase = PHASE_PRON;
        dirty = true;
        saveDraftLocal();
        trySave(); // khi lưu xong và không còn thay đổi => doComplete()
    }

    private void doComplete() {
        List<Long> questionIds = new ArrayList<>();
        List<ApiModels.Answer> answers = new ArrayList<>();
        for (ApiModels.LessonQuestion q : lesson.getQuestions()) {
            questionIds.add(q.getId());
            answers.add(new ApiModels.Answer(q.getId(), quizAnswers.get(q.getId())));
        }

        List<ApiModels.PronResult> pron = new ArrayList<>();
        for (ApiModels.PronWord w : lesson.getPronunciationWords()) {
            Boolean ok = pronResults.get(w.getWord());
            pron.add(new ApiModels.PronResult(w.getWord(), ok != null && ok));
        }

        api.completeLesson(topicId, new ApiModels.LessonCompleteRequest(
                        sessionId, questionIds, answers, pron, TimeUtil.offsetMinutes()))
                .enqueue(new ApiCallback<ApiModels.LessonResult>() {
                    @Override
                    public void onSuccess(ApiModels.LessonResult r) {
                        if (r == null) {
                            onError("Máy chủ không trả kết quả");
                            return;
                        }
                        completed = true;
                        submitting = false;
                        clearDraft();
                        progressLoading.setVisibility(View.GONE);
                        tvLessonResult.setText(String.format(Locale.getDefault(),
                                "Quiz: %.0f%%\nPhát âm: %.0f%%\nĐiểm bài học: %.0f%%",
                                r.getQuizScore(), r.getPronunciationScore(), r.getCombinedScore()));
                        showStage(layoutResult, "Hoàn thành", 100);
                    }

                    @Override
                    public void onError(String message) {
                        // Giữ nguyên phiên + nháp; bấm lại sẽ nộp lại cùng session_id.
                        stopSubmitting();
                        Toast.makeText(TopicLessonActivity.this,
                                message + ". Bấm lại để thử nộp lại.", Toast.LENGTH_LONG).show();
                    }
                });
    }

    // =====================================================================
    @Override
    protected void onPause() {
        super.onPause();
        if (dirty) trySave(); // đẩy bản chưa lưu (nháp local vẫn còn nếu thất bại)
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        loadToken++;
        handler.removeCallbacksAndMessages(null);
        if (speaker != null) speaker.shutdown();
    }
}