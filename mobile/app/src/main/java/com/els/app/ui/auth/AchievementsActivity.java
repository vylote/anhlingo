package com.els.app.ui.auth;

import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.els.app.R;
import com.els.app.data.remote.api.LearningApiService;
import com.els.app.data.remote.dto.ApiModels;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;
import com.els.app.util.TimeUtil;
import com.els.app.util.UiColors;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;


public class AchievementsActivity extends AppCompatActivity {

    private static final String[] DAY_LABELS = {"T2", "T3", "T4", "T5", "T6", "T7", "CN"};

    private LearningApiService api;
    private TextView tvStatStreak, tvStatStreakSub, tvStatTopics, tvStatWords, tvStatExams, tvHistoryEmpty;
    private LinearLayout layoutWeek, layoutHistory;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_achievements);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        api = RetrofitClient.create(this, LearningApiService.class);

        tvStatStreak = findViewById(R.id.tvStatStreak);
        tvStatStreakSub = findViewById(R.id.tvStatStreakSub);
        tvStatTopics = findViewById(R.id.tvStatTopics);
        tvStatWords = findViewById(R.id.tvStatWords);
        tvStatExams = findViewById(R.id.tvStatExams);
        tvHistoryEmpty = findViewById(R.id.tvHistoryEmpty);
        layoutWeek = findViewById(R.id.layoutWeek);
        layoutHistory = findViewById(R.id.layoutHistory);

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
    }

    @Override
    protected void onResume() {
        super.onResume();
        loadAll();
    }

    private boolean gone() {
        return isFinishing() || isDestroyed();
    }

    private void loadAll() {
        int tz = TimeUtil.offsetMinutes();

        // 1) Chuỗi hiện tại
        api.getStreakStatus(tz).enqueue(new ApiCallback<ApiModels.StreakStatus>() {
            @Override
            public void onSuccess(ApiModels.StreakStatus s) {
                if (gone()) return;
                if (s == null) {
                    tvStatStreak.setText("--");
                    return;
                }
                tvStatStreak.setText(s.getCurrentStreak() + " ngày");
                tvStatStreakSub.setText(s.isCompletedToday()
                        ? "Đã hoàn thành hôm nay" : "Học hôm nay để giữ chuỗi");
            }

            @Override
            public void onError(String message) {
                if (gone()) return;
                tvStatStreak.setText("--");
            }
        });

        // 2) Streak 7 ngày
        api.getStreakWeek(tz).enqueue(new ApiCallback<List<ApiModels.StreakDay>>() {
            @Override
            public void onSuccess(List<ApiModels.StreakDay> days) {
                if (gone() || days == null) return;
                renderWeek(days);
            }

            @Override
            public void onError(String message) {
                if (gone()) return;
                Toast.makeText(AchievementsActivity.this, message, Toast.LENGTH_SHORT).show();
            }
        });

        // 3) Chủ đề thành thạo + từ đã nhớ (từ Lộ trình)
        api.getLearningPath().enqueue(new ApiCallback<ApiModels.LearningPath>() {
            @Override
            public void onSuccess(ApiModels.LearningPath lp) {
                if (gone() || lp == null) return;
                List<ApiModels.PathTopic> path = lp.getPath();
                int total = path == null ? 0 : path.size();
                int doneTopics = 0;
                int words = 0;
                for (int i = 0; i < total; i++) {
                    ApiModels.PathTopic t = path.get(i);
                    if (t.masteryInt() >= 100) doneTopics++;
                    words += t.getMasteredWords();
                }
                tvStatTopics.setText(doneTopics + "/" + total);
                tvStatWords.setText(String.valueOf(words));
            }

            @Override
            public void onError(String message) { }
        });

        // 4) Số bài thi + lịch sử
        api.getExamHistory().enqueue(new ApiCallback<List<ApiModels.ExamHistoryItem>>() {
            @Override
            public void onSuccess(List<ApiModels.ExamHistoryItem> history) {
                if (gone() || history == null) return;
                tvStatExams.setText(String.valueOf(history.size()));
                renderHistory(history);
            }

            @Override
            public void onError(String message) { }
        });
    }

    /** Mỗi ngày một cột: icon lửa nếu có học, vòng tròn nếu không; nhãn là thứ trong tuần. */
    private void renderWeek(List<ApiModels.StreakDay> days) {
        layoutWeek.removeAllViews();
        for (ApiModels.StreakDay d : days) {
            if (d == null || d.getDate() == null) continue;
            int dow = LocalDate.parse(d.getDate()).getDayOfWeek().getValue() - 1; // Thứ 2 = 0

            LinearLayout col = new LinearLayout(this);
            col.setOrientation(LinearLayout.VERTICAL);
            col.setGravity(Gravity.CENTER_HORIZONTAL);
            col.setLayoutParams(new LinearLayout.LayoutParams(0,
                    LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

            ImageView icon = new ImageView(this);
            icon.setImageResource(d.isCompleted() ? R.drawable.ic_flame : R.drawable.ic_day_empty);
            icon.setContentDescription(d.isCompleted() ? "Đã học" : "Chưa học");
            int size = Math.round(28 * getResources().getDisplayMetrics().density);
            icon.setLayoutParams(new LinearLayout.LayoutParams(size, size));

            TextView label = new TextView(this);
            label.setText(DAY_LABELS[dow]);
            label.setTextSize(12);
            label.setTextColor(UiColors.c(0xFF64748B));

            col.addView(icon);
            col.addView(label);
            layoutWeek.addView(col);
        }
    }

    private void renderHistory(List<ApiModels.ExamHistoryItem> history) {
        layoutHistory.removeAllViews();
        tvHistoryEmpty.setVisibility(history.isEmpty() ? View.VISIBLE : View.GONE);

        for (ApiModels.ExamHistoryItem h : history) {
            if (h == null) continue;

            View item = getLayoutInflater()
                    .inflate(R.layout.item_exam_history, layoutHistory, false);
            TextView title = item.findViewById(R.id.tvHistoryTitle);
            TextView meta = item.findViewById(R.id.tvHistoryMeta);
            TextView score = item.findViewById(R.id.tvHistoryScore);

            title.setText(h.getExamTitle() == null ? "Bài thi" : h.getExamTitle());

            String when = h.getSubmittedAt() == null ? ""
                    : h.getSubmittedAt().replace('T', ' ')
                    .substring(0, Math.min(16, h.getSubmittedAt().length()));
            meta.setText(when + " · " + (h.getTimeSpent() / 60) + " phút");

            boolean passed = h.getScore() >= 5;
            score.setText(String.format(Locale.getDefault(), "%.1f", h.getScore()));
            score.setTextColor(getColor(passed ? R.color.els_ok_text : R.color.els_danger_text));
            GradientDrawable badge = new GradientDrawable();
            badge.setColor(getColor(passed ? R.color.els_ok_bg : R.color.els_danger_bg));
            badge.setCornerRadius(12 * getResources().getDisplayMetrics().density);
            score.setBackground(badge);

            item.setOnClickListener(v -> {
                Intent i = new Intent(this, ExamHistoryDetailActivity.class);
                i.putExtra(ExamHistoryDetailActivity.EXTRA_RESULT_ID, h.getId());
                i.putExtra(ExamHistoryDetailActivity.EXTRA_SHOW_WRONG, true);
                startActivity(i);
            });
            layoutHistory.addView(item);
        }
    }
}
