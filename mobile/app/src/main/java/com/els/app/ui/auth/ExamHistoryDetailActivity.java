package com.els.app.ui.auth;


import com.els.app.util.UiColors;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.els.app.R;
import com.els.app.data.remote.api.LearningApiService;
import com.els.app.data.remote.dto.ApiModels;
import com.els.app.data.remote.dto.response.ApiResponse;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;
import com.google.android.material.chip.ChipGroup;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import retrofit2.Call;

public class ExamHistoryDetailActivity extends AppCompatActivity {

    public static final String EXTRA_RESULT_ID = "result_id";

    /** true: mở sẵn bộ lọc các câu sai hoặc bỏ trống. */
    public static final String EXTRA_SHOW_WRONG = "show_wrong";

    private static final int ALL = 0, WRONG = 1, RIGHT = 2;

    private LearningApiService api;
    private long resultId;
    private Call<ApiResponse<ApiModels.ExamHistoryDetail>> call;

    private View progress, layoutMessage, cardSummary, btnRetry;
    private ChipGroup chipFilter;
    private RecyclerView rv;
    private TextView tvExamTitle, tvMeta, tvStats, tvMessage;

    private final List<ApiModels.HistoryQuestion> all = new ArrayList<>();
    private QuestionAdapter adapter;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_history_detail);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        resultId = getIntent().getLongExtra(EXTRA_RESULT_ID, 0);
        api = RetrofitClient.create(this, LearningApiService.class);

        progress = findViewById(R.id.progressLoading);
        layoutMessage = findViewById(R.id.layoutMessage);
        cardSummary = findViewById(R.id.cardSummary);
        btnRetry = findViewById(R.id.btnRetry);
        chipFilter = findViewById(R.id.chipFilter);
        rv = findViewById(R.id.rvQuestions);
        tvExamTitle = findViewById(R.id.tvExamTitle);
        tvMeta = findViewById(R.id.tvMeta);
        tvStats = findViewById(R.id.tvStats);
        tvMessage = findViewById(R.id.tvMessage);

        adapter = new QuestionAdapter();
        rv.setLayoutManager(new LinearLayoutManager(this));
        rv.setAdapter(adapter);

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
        btnRetry.setOnClickListener(v -> load());
        chipFilter.setOnCheckedStateChangeListener((group, ids) -> {
            if (ids.isEmpty()) return;
            int id = ids.get(0);
            applyFilter(id == R.id.chipWrong ? WRONG : id == R.id.chipRight ? RIGHT : ALL);
        });

        if (resultId <= 0) {
            showMessage("Không xác định được lượt làm bài cần xem.", false);
            return;
        }
        load();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (call != null) call.cancel();
    }

    private void load() {
        if (call != null) call.cancel();
        progress.setVisibility(View.VISIBLE);
        layoutMessage.setVisibility(View.GONE);
        cardSummary.setVisibility(View.GONE);
        chipFilter.setVisibility(View.GONE);
        rv.setVisibility(View.GONE);

        call = api.getExamHistoryDetail(resultId);
        call.enqueue(new ApiCallback<ApiModels.ExamHistoryDetail>() {
            @Override
            public void onSuccess(ApiModels.ExamHistoryDetail d) {
                if (isFinishing() || isDestroyed()) return;
                progress.setVisibility(View.GONE);
                if (d == null) {
                    showMessage("Không có dữ liệu cho lượt làm bài này.", true);
                    return;
                }
                bind(d);
            }

            @Override
            public void onError(String message) {
                if (isFinishing() || isDestroyed()) return;
                progress.setVisibility(View.GONE);
                showMessage(message, true);
            }
        });
    }

    private void showMessage(String text, boolean canRetry) {
        tvMessage.setText(text);
        btnRetry.setVisibility(canRetry ? View.VISIBLE : View.GONE);
        layoutMessage.setVisibility(View.VISIBLE);
    }

    private void bind(ApiModels.ExamHistoryDetail d) {
        cardSummary.setVisibility(View.VISIBLE);
        tvExamTitle.setText(d.getExamTitle() == null ? "Bài thi" : d.getExamTitle());

        String when = d.getSubmittedAt() == null ? ""
                : d.getSubmittedAt().replace('T', ' ')
                .substring(0, Math.min(16, d.getSubmittedAt().length()));
        tvMeta.setText(String.format(Locale.getDefault(), "%.1f/10 · %d phút%s",
                d.getScore(), d.getTimeSpent() / 60, when.isEmpty() ? "" : " · " + when));

        List<ApiModels.HistoryQuestion> review = d.getReview();
        if (review == null || review.isEmpty()) {
            tvStats.setText("Không có dữ liệu chi tiết cho lượt làm bài này.");
            showMessage("Bài làm này không còn dữ liệu từng câu để xem lại. "
                    + "Chỉ có điểm, thời gian và ngày nộp.", false);
            return;
        }

        int right = 0, blank = 0;
        for (ApiModels.HistoryQuestion q : review) {
            if (q.isCorrect()) right++;
            else if (isBlank(q.getSelectedOption())) blank++;
        }
        int wrong = review.size() - right - blank;
        tvStats.setText("Đúng " + right + " · Sai " + wrong + " · Bỏ trống " + blank
                + " / " + review.size() + " câu");

        all.clear();
        all.addAll(review);
        // Không có câu sai thì hiện tất cả để màn hình không bị trống.
        boolean showWrong = getIntent().getBooleanExtra(EXTRA_SHOW_WRONG, false)
                && right < review.size();
        chipFilter.check(showWrong ? R.id.chipWrong : R.id.chipAll);
        chipFilter.setVisibility(View.VISIBLE);
        rv.setVisibility(View.VISIBLE);
        applyFilter(showWrong ? WRONG : ALL);
    }

    private void applyFilter(int mode) {
        List<ApiModels.HistoryQuestion> shown = new ArrayList<>();
        List<Integer> indexes = new ArrayList<>();
        for (int i = 0; i < all.size(); i++) {
            ApiModels.HistoryQuestion q = all.get(i);
            if (mode == ALL || (mode == RIGHT && q.isCorrect()) || (mode == WRONG && !q.isCorrect())) {
                shown.add(q);
                indexes.add(i + 1);
            }
        }
        adapter.setData(shown, indexes);
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private GradientDrawable bg(int color) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(dp(10));
        return g;
    }

    private static Set<String> split(String s) {
        Set<String> out = new HashSet<>();
        if (s == null) return out;
        for (String p : s.split(",")) {
            if (!p.trim().isEmpty()) out.add(p.trim().toUpperCase(Locale.ROOT));
        }
        return out;
    }

    private static String typeLabel(String type) {
        if (type == null) return "Một đáp án";
        switch (type) {
            case "MULTIPLE_CHOICE": return "Nhiều đáp án";
            case "FILL_BLANK": return "Điền từ";
            case "TRUE_FALSE": return "Đúng / Sai";
            default: return "Một đáp án";
        }
    }

    private TextView line(String text, int bgColor, int fgColor) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(fgColor);
        tv.setTextSize(14);
        tv.setPadding(dp(12), dp(10), dp(12), dp(10));
        tv.setBackground(bg(bgColor));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(6);
        tv.setLayoutParams(lp);
        return tv;
    }

    private class QuestionAdapter extends RecyclerView.Adapter<QuestionAdapter.VH> {
        private final List<ApiModels.HistoryQuestion> data = new ArrayList<>();
        private final List<Integer> numbers = new ArrayList<>();

        void setData(List<ApiModels.HistoryQuestion> d, List<Integer> n) {
            data.clear();
            data.addAll(d);
            numbers.clear();
            numbers.addAll(n);
            notifyDataSetChanged();
        }

        class VH extends RecyclerView.ViewHolder {
            final TextView tvIndex, tvStatus, tvQuestion;
            final LinearLayout options;

            VH(@NonNull View v) {
                super(v);
                tvIndex = v.findViewById(R.id.tvIndex);
                tvStatus = v.findViewById(R.id.tvStatus);
                tvQuestion = v.findViewById(R.id.tvQuestion);
                options = v.findViewById(R.id.layoutOptions);
            }
        }

        @NonNull
        @Override
        public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            return new VH(LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_history_question, parent, false));
        }

        @Override
        public void onBindViewHolder(@NonNull VH h, int position) {
            ApiModels.HistoryQuestion q = data.get(position);
            String type = q.getQuestionType();
            boolean blank = isBlank(q.getSelectedOption());

            h.tvIndex.setText("Câu " + numbers.get(position) + " · " + typeLabel(type));
            h.tvQuestion.setText(q.getQuestionText());

            // Nhãn trạng thái: dùng is_correct của server
            if (q.isCorrect()) {
                h.tvStatus.setText("Đúng");
                h.tvStatus.setTextColor(UiColors.c(0xFF166534));
                h.tvStatus.setBackground(bg(UiColors.c(0xFFDCFCE7)));
            } else if (blank) {
                h.tvStatus.setText("Bỏ trống");
                h.tvStatus.setTextColor(UiColors.c(0xFF92400E));
                h.tvStatus.setBackground(bg(UiColors.c(0xFFFEF3C7)));
            } else {
                h.tvStatus.setText("Sai");
                h.tvStatus.setTextColor(UiColors.c(0xFF991B1B));
                h.tvStatus.setBackground(bg(UiColors.c(0xFFFEE2E2)));
            }

            h.options.removeAllViews();
            if ("FILL_BLANK".equals(type)) {
                bindFillBlank(h, q, blank);
            } else {
                bindChoices(h, q, type);
            }
        }

        private void bindFillBlank(VH h, ApiModels.HistoryQuestion q, boolean blank) {
            h.options.addView(line("Bạn trả lời: " + (blank ? "(bỏ trống)" : q.getSelectedOption()),
                    q.isCorrect() ? UiColors.c(0xFFDCFCE7)
                            : blank ? UiColors.c(0xFFFEF3C7) : UiColors.c(0xFFFEE2E2),
                    q.isCorrect() ? UiColors.c(0xFF166534)
                            : blank ? UiColors.c(0xFF92400E) : UiColors.c(0xFF991B1B)));

            StringBuilder sb = new StringBuilder("Đáp án đúng: ").append(q.getCorrectOption());
            List<String> extra = q.getAcceptedAnswers();
            if (extra != null && !extra.isEmpty()) {
                sb.append("\nCũng chấp nhận: ").append(android.text.TextUtils.join(", ", extra));
            }
            h.options.addView(line(sb.toString(),
                    UiColors.c(0xFFDCFCE7), UiColors.c(0xFF166534)));
        }

        private void bindChoices(VH h, ApiModels.HistoryQuestion q, String type) {
            Set<String> correct = split(q.getCorrectOption());
            Set<String> picked = split(q.getSelectedOption());
            boolean trueFalse = "TRUE_FALSE".equals(type);
            String[] letters = trueFalse ? new String[]{"A", "B"} : new String[]{"A", "B", "C", "D"};

            for (String letter : letters) {
                String content = optionText(q, letter);
                if (content == null || content.trim().isEmpty()) {
                    content = trueFalse ? ("A".equals(letter) ? "Đúng" : "Sai") : "";
                }
                boolean isCorrectOpt = correct.contains(letter);
                boolean isPicked = picked.contains(letter);

                int bgColor = UiColors.c(0xFFF8FAFC);
                int fg = UiColors.c(0xFF334155);
                String prefix = "";
                String suffix = "";
                if (isCorrectOpt) {
                    bgColor = UiColors.c(0xFFDCFCE7);
                    fg = UiColors.c(0xFF166534);
                    prefix = "✓ ";
                } else if (isPicked) {
                    bgColor = UiColors.c(0xFFFEE2E2);
                    fg = UiColors.c(0xFF991B1B);
                    prefix = "✗ ";
                }
                if (isPicked) suffix = "  (bạn chọn)";

                h.options.addView(line(prefix + letter + ". " + content + suffix, bgColor, fg));
            }
            if (picked.isEmpty()) {
                h.options.addView(line("Bạn không trả lời câu này",
                        UiColors.c(0xFFFEF3C7), UiColors.c(0xFF92400E)));
            }
        }

        private String optionText(ApiModels.HistoryQuestion q, String letter) {
            switch (letter) {
                case "A": return q.getOptionA();
                case "B": return q.getOptionB();
                case "C": return q.getOptionC();
                default: return q.getOptionD();
            }
        }

        @Override
        public int getItemCount() {
            return data.size();
        }
    }
}