package com.els.app.ui.auth;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.els.app.R;
import com.els.app.data.remote.api.LearningApiService;
import com.els.app.data.remote.dto.ApiModels;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;
import com.els.app.util.Labels;
import com.els.app.util.SessionManager;
import com.els.app.util.TimeUtil;
import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.android.material.bottomsheet.BottomSheetDialog;

import java.util.Locale;

public class HomeActivity extends AppCompatActivity {

    private TextView tvUserName;
    private TextView tvAvatar;
    private TextView tvLevel;
    private TextView tvLevelHint;
    private TextView tvRank;
    private TextView tvWeeklyExp;
    private TextView tvTotalExp;
    private ProgressBar progressLevel;
    private CardView cardLevel;
    private BottomNavigationView bottomNav;

    private TextView tvStreakCount;
    private TextView tvStreakSub;
    private View tvStreakBadge;

    private CardView cardVocabulary;
    private CardView cardGrammar;
    private CardView cardDictionary;
    private CardView cardQuiz;

    private LearningApiService learningApi;
    private SessionManager sessionManager;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_home);
        ViewCompat.setOnApplyWindowInsetsListener(
                findViewById(R.id.main), (v, insets) -> {
                    Insets bars = insets.getInsets(
                            WindowInsetsCompat.Type.systemBars()
                    );

                    v.setPadding(
                            bars.left,
                            bars.top,
                            bars.right,
                            0
                    );

                    return insets;
                }
        );

        initViews();

        sessionManager = new SessionManager(this);

        learningApi = RetrofitClient.create(
                this,
                LearningApiService.class
        );

        setupClickListeners();
        setupBottomNav();
    }

    private void initViews() {
        tvUserName = findViewById(R.id.tvUserName);

        tvAvatar = findViewById(R.id.tvAvatar);
        tvLevel = findViewById(R.id.tvLevel);
        tvLevelHint = findViewById(R.id.tvLevelHint);
        tvRank = findViewById(R.id.tvRank);
        tvWeeklyExp = findViewById(R.id.tvWeeklyExp);
        tvTotalExp = findViewById(R.id.tvTotalExp);
        progressLevel = findViewById(R.id.progressLevel);
        cardLevel = findViewById(R.id.cardLevel);

        bottomNav = findViewById(R.id.bottomNav);

        tvStreakCount = findViewById(R.id.tvStreakCount);
        tvStreakSub = findViewById(R.id.tvStreakSub);
        tvStreakBadge = findViewById(R.id.tvStreakBadge);

        cardVocabulary = findViewById(R.id.cardVocabulary);
        cardGrammar = findViewById(R.id.cardGrammar);
        cardDictionary = findViewById(R.id.cardDictionary);
        cardQuiz = findViewById(R.id.cardQuiz);
    }

    private void bindData() {
        String name = sessionManager.getUsername();
        tvUserName.setText(
                name != null && !name.trim().isEmpty()
                        ? name
                        : "Học viên"
        );

        tvAvatar.setText(initials(tvUserName.getText().toString()));

        tvLevel.setText("Cấp --");
        tvLevelHint.setText("Đang tải cấp và xếp hạng...");
        tvRank.setText("--");
        tvWeeklyExp.setText("--");
        tvTotalExp.setText("--");
        progressLevel.setProgress(0);
        tvStreakBadge.setVisibility(View.GONE);

        tvStreakCount.setText("--");
        tvStreakSub.setText("Đang tải dữ liệu...");

        int tz = TimeUtil.offsetMinutes();

        loadStats();

        learningApi.getStreakStatus(tz).enqueue(
                new ApiCallback<ApiModels.StreakStatus>() {
                    @Override
                    public void onSuccess(ApiModels.StreakStatus streak) {
                        if (streak != null) {
                            tvStreakBadge.setVisibility(
                                    streak.getCurrentStreak() > 0
                                            ? View.VISIBLE
                                            : View.GONE
                            );

                            tvStreakCount.setText(
                                    streak.getCurrentStreak() + " ngày"
                            );

                            tvStreakSub.setText(
                                    streak.isCompletedToday()
                                            ? "Đã hoàn thành hôm nay ✓"
                                            : "Học hôm nay để duy trì chuỗi!"
                            );
                        } else {
                            tvStreakCount.setText("--");
                            tvStreakSub.setText("Không có dữ liệu");
                        }
                    }

                    @Override
                    public void onError(String message) {
                        tvStreakCount.setText("--");
                        tvStreakSub.setText("Không thể tải dữ liệu");
                    }
                }
        );
    }

    private void loadStats() {
        learningApi.getMyStats().enqueue(
                new ApiCallback<ApiModels.MyStats>() {
                    @Override
                    public void onSuccess(ApiModels.MyStats s) {
                        if (isFinishing() || isDestroyed()) return;
                        if (s == null) {
                            tvLevelHint.setText("Không có dữ liệu xếp hạng");
                            return;
                        }

                        tvLevel.setText("Cấp " + s.getLevel());
                        tvRank.setText(s.rankText());
                        tvWeeklyExp.setText(String.valueOf(s.getWeeklyExp()));
                        tvTotalExp.setText(String.valueOf(s.getTotalExp()));

                        int span = s.getExpInCurrentLevel()
                                + s.getExpNeededForNextLevel();
                        progressLevel.setMax(Math.max(span, 1));
                        progressLevel.setProgress(s.getExpInCurrentLevel());
                        tvLevelHint.setText(String.format(
                                Locale.getDefault(),
                                "Còn %d EXP để lên cấp %d",
                                s.getExpNeededForNextLevel(),
                                s.getLevel() + 1
                        ));
                    }

                    @Override
                    public void onError(String message) {
                        if (isFinishing() || isDestroyed()) return;
                        tvLevelHint.setText("Không thể tải cấp và xếp hạng");
                    }
                }
        );
    }

    private static String initials(String name) {
        String[] parts = name.trim().split("\\s+");
        String result = parts[0].substring(0, parts[0].offsetByCodePoints(0, 1));
        if (parts.length > 1) {
            String last = parts[parts.length - 1];
            result += last.substring(0, last.offsetByCodePoints(0, 1));
        }
        return result.toUpperCase(Locale.getDefault());
    }

    @Override
    protected void onResume() {
        super.onResume();
        bottomNav.getMenu().findItem(R.id.nav_home).setChecked(true);
        bindData();
    }

    private void setupClickListeners() {
        cardLevel.setOnClickListener(v ->
                navigateTo(LeaderboardActivity.class)
        );

        cardVocabulary.setOnClickListener(v -> showVocabularyModes());

        cardGrammar.setOnClickListener(v ->
                navigateTo(AchievementsActivity.class)
        );

        cardDictionary.setOnClickListener(v ->
                navigateTo(DictionaryActivity.class)
        );

        cardQuiz.setOnClickListener(v -> {
            Intent i = new Intent(this, TopicPickerActivity.class);
            i.putExtra(TopicPickerActivity.EXTRA_MODE, TopicPickerActivity.MODE_EXAM);
            startActivity(i);
        });
    }

    private void showVocabularyModes() {
        BottomSheetDialog dialog = new BottomSheetDialog(this);
        dialog.setContentView(R.layout.dialog_vocab_mode);

        dialog.findViewById(R.id.optionRandom).setOnClickListener(v -> {
            dialog.dismiss();
            startActivity(new Intent(this, VocabularyActivity.class));
        });

        dialog.findViewById(R.id.optionTopic).setOnClickListener(v -> {
            dialog.dismiss();
            Intent i = new Intent(this, TopicPickerActivity.class);
            i.putExtra(TopicPickerActivity.EXTRA_MODE, TopicPickerActivity.MODE_REVIEW);
            startActivity(i);
        });

        dialog.show();
    }

    private void setupBottomNav() {
        bottomNav.setSelectedItemId(R.id.nav_home);

        bottomNav.setOnItemSelectedListener(item -> {
            int id = item.getItemId();

            if (id == R.id.nav_home) {
                return true;
            } else if (id == R.id.nav_learn) {
                navigateTo(LearnActivity.class);
                return true;
            } else if (id == R.id.nav_progress) {
                navigateTo(ProgressActivity.class);
                return true;
            } else if (id == R.id.nav_profile) {
                navigateTo(ProfileActivity.class);
                return true;
            }

            return false;
        });
    }

    private void navigateTo(Class<?> targetActivity) {
        Intent intent = new Intent(this, targetActivity);
        startActivity(intent);
        overridePendingTransition(0, 0);
    }
}