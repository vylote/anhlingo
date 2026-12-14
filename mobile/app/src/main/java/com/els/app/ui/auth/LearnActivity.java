package com.els.app.ui.auth;

import android.animation.ObjectAnimator;
import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.els.app.R;
import com.els.app.data.remote.api.LearningApiService;
import com.els.app.data.remote.dto.ApiModels;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;
import com.els.app.util.Labels;
import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.android.material.bottomsheet.BottomSheetDialog;
import com.google.android.material.button.MaterialButton;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Lộ trình học: GET /learning-path.
 * Thứ tự, trạng thái mở khóa và ngưỡng đều do backend quyết định (không tự áp 60/70/80%).
 * needsGoal = true -> chọn mục tiêu qua PUT /learning-path/goal rồi tải lại (không đặt lại tier).
 * Giao diện: đường học zigzag giống web (nút tròn xanh/xám, bong bóng BẮT ĐẦU ở chủ đề hiện tại).
 */
public class LearnActivity extends AppCompatActivity {

    private static final String[] GOAL_IDS =
            {"DAILY_COMMUNICATION", "CAREER", "TRAVEL", "HOBBY"};
    private static final String[] GOAL_LABELS =
            {"Giao tiếp hàng ngày", "Công việc & Sự nghiệp", "Du lịch", "Sở thích cá nhân"};

    private RecyclerView rvPath;
    private ProgressBar progressLoading;
    private TextView tvTier;
    private TextView tvEmpty;
    private MaterialButton btnPlacement;
    private BottomNavigationView bottomNav;

    private final List<ApiModels.PathTopic> topics = new ArrayList<>();
    private PathAdapter adapter;
    private LearningApiService api;

    private int loadToken = 0;               // bỏ qua response cũ
    private Double unlockThreshold = null;    // lấy từ API
    private AlertDialog goalDialog;           // tránh mở chồng dialog mỗi lần onResume
    private boolean didInitialScroll = false; // chỉ cuộn tới chủ đề hiện tại ở lần tải đầu

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_learn);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, 0);
            return insets;
        });

        api = RetrofitClient.create(this, LearningApiService.class);

        rvPath = findViewById(R.id.rvPath);
        progressLoading = findViewById(R.id.progressLoading);
        tvTier = findViewById(R.id.tvTier);
        tvEmpty = findViewById(R.id.tvEmpty);
        btnPlacement = findViewById(R.id.btnPlacement);
        bottomNav = findViewById(R.id.bottomNav);

        ViewCompat.setOnApplyWindowInsetsListener(bottomNav, (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(v.getPaddingLeft(), v.getPaddingTop(), v.getPaddingRight(), bars.bottom);
            return insets;
        });

        adapter = new PathAdapter(topics, this::onTopicClick);
        rvPath.setLayoutManager(new LinearLayoutManager(this));
        rvPath.setAdapter(adapter);

        btnPlacement.setOnClickListener(v -> {
            Intent i = new Intent(this, QuizActivity.class);
            i.putExtra(QuizActivity.EXTRA_PLACEMENT, true);
            startActivity(i);
        });

        setupBottomNav();
    }

    @Override
    protected void onResume() {
        super.onResume();
        bottomNav.getMenu().findItem(R.id.nav_learn).setChecked(true);
        loadPath(); // tải lại mỗi lần quay về để cập nhật Mastery sau khi học xong
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        loadToken++;
        if (goalDialog != null && goalDialog.isShowing()) goalDialog.dismiss();
    }

    private void loadPath() {
        final int token = ++loadToken;
        progressLoading.setVisibility(View.VISIBLE);
        tvEmpty.setVisibility(View.GONE);

        api.getLearningPath().enqueue(new ApiCallback<ApiModels.LearningPath>() {
            @Override
            public void onSuccess(ApiModels.LearningPath result) {
                if (token != loadToken || isFinishing() || isDestroyed()) return;
                progressLoading.setVisibility(View.GONE);

                if (result == null) {
                    onError("Không tải được lộ trình");
                    return;
                }

                unlockThreshold = result.getUnlockThreshold();
                tvTier.setText("Trình độ: " + Labels.tier(result.getTier()));
                btnPlacement.setVisibility(result.isNeedsPlacement() ? View.VISIBLE : View.GONE);

                // Chưa chọn mục tiêu: bắt chọn, không đặt lại tier, không fallback toàn bộ chủ đề
                if (result.isNeedsGoal()) {
                    topics.clear();
                    adapter.notifyDataSetChanged();
                    tvEmpty.setVisibility(View.GONE);
                    showGoalDialog();
                    return;
                }

                topics.clear();
                if (result.getPath() != null) topics.addAll(result.getPath());
                adapter.notifyDataSetChanged();

                if (topics.isEmpty()) {
                    tvEmpty.setText(result.isNeedsPlacement()
                            ? "Hãy làm bài kiểm tra đầu vào để bắt đầu lộ trình."
                            : "Chưa có nội dung học cho mục tiêu và trình độ này.");
                    tvEmpty.setVisibility(View.VISIBLE);
                } else {
                    tvEmpty.setVisibility(View.GONE);
                    scrollToCurrentOnce();
                }
            }

            @Override
            public void onError(String message) {
                if (token != loadToken || isFinishing() || isDestroyed()) return;
                progressLoading.setVisibility(View.GONE);
                Toast.makeText(LearnActivity.this, message, Toast.LENGTH_LONG).show();
                if (topics.isEmpty()) {
                    tvEmpty.setText("Không tải được lộ trình. Kéo xuống màn khác rồi quay lại để thử lại.");
                    tvEmpty.setVisibility(View.VISIBLE);
                }
            }
        });
    }

    /** Lần tải đầu: cuộn tới chủ đề hiện tại (giống nút "về chủ đề hiện tại" của web). */
    private void scrollToCurrentOnce() {
        if (didInitialScroll) return;
        didInitialScroll = true;
        int cur = -1;
        for (int i = 0; i < topics.size(); i++) {
            if (topics.get(i).isCurrent()) {
                cur = i;
                break;
            }
        }
        if (cur > 0) {
            final int target = cur;
            final int offset = (int) (120 * getResources().getDisplayMetrics().density);
            rvPath.post(() -> ((LinearLayoutManager) rvPath.getLayoutManager())
                    .scrollToPositionWithOffset(target, offset));
        }
    }

    // ---------- Chọn mục tiêu học ----------
    private void showGoalDialog() {
        if (goalDialog != null && goalDialog.isShowing()) return;
        goalDialog = new AlertDialog.Builder(this)
                .setTitle("Chọn mục tiêu học")
                .setCancelable(false)
                .setItems(GOAL_LABELS, (d, which) -> saveGoal(GOAL_IDS[which]))
                .show();
    }

    private void saveGoal(String purpose) {
        progressLoading.setVisibility(View.VISIBLE);
        api.updateGoal(new ApiModels.GoalRequest(purpose))
                .enqueue(new ApiCallback<Object>() {
                    @Override
                    public void onSuccess(Object r) {
                        if (isFinishing() || isDestroyed()) return;
                        loadPath(); // tải lại path theo mục tiêu mới
                    }

                    @Override
                    public void onError(String message) {
                        if (isFinishing() || isDestroyed()) return;
                        progressLoading.setVisibility(View.GONE);
                        Toast.makeText(LearnActivity.this, message, Toast.LENGTH_LONG).show();
                        showGoalDialog();
                    }
                });
    }

    private void onTopicClick(ApiModels.PathTopic topic) {
        if (!topic.isUnlocked()) {
            String need = unlockThreshold != null
                    ? String.format(Locale.getDefault(),
                    "Đạt ít nhất %.0f%% thành thạo ở chủ đề trước để mở khóa.", unlockThreshold)
                    : "Hoàn thành điều kiện của chủ đề trước để mở khóa.";
            Toast.makeText(this, need, Toast.LENGTH_LONG).show();
            return;
        }

        BottomSheetDialog dialog = new BottomSheetDialog(this);
        dialog.setContentView(R.layout.dialog_topic_mode);
        ((TextView) dialog.findViewById(R.id.tvSheetTitle)).setText(topic.getTitle());

        dialog.findViewById(R.id.optionLesson).setOnClickListener(v -> {
            dialog.dismiss();
            Intent i = new Intent(this, TopicLessonActivity.class);
            i.putExtra(TopicLessonActivity.EXTRA_TOPIC_ID, topic.getId());
            i.putExtra(TopicLessonActivity.EXTRA_TOPIC_TITLE, topic.getTitle());
            startActivity(i);
        });

        dialog.findViewById(R.id.optionFlashcard).setOnClickListener(v -> {
            dialog.dismiss();
            Intent i = new Intent(this, VocabularyActivity.class);
            i.putExtra(VocabularyActivity.EXTRA_TOPIC_ID, topic.getId());
            startActivity(i);
        });

        dialog.findViewById(R.id.optionExam).setOnClickListener(v -> {
            dialog.dismiss();
            Intent i = new Intent(this, ExamListActivity.class);
            i.putExtra(ExamListActivity.EXTRA_TOPIC_ID, topic.getId());
            startActivity(i);
        });

        dialog.show();
    }

    private void setupBottomNav() {
        bottomNav.setSelectedItemId(R.id.nav_learn);
        bottomNav.setOnItemSelectedListener(item -> {
            int id = item.getItemId();
            if (id == R.id.nav_home) {
                navigateTo(HomeActivity.class);
                return true;
            } else if (id == R.id.nav_learn) {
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

    private void navigateTo(Class<?> target) {
        startActivity(new Intent(this, target));
        overridePendingTransition(0, 0);
    }

    // =====================================================================
    // Adapter: đường học zigzag
    // =====================================================================
    private static class PathAdapter extends RecyclerView.Adapter<PathAdapter.VH> {

        interface Listener {
            void onClick(ApiModels.PathTopic topic);
        }

        /** Biên độ lệch ngang tối đa (dp), giống HTML: 44.88 và 70. */
        private static final float AMPLITUDE_DP = 70f;

        private final List<ApiModels.PathTopic> data;
        private final Listener listener;

        PathAdapter(List<ApiModels.PathTopic> data, Listener listener) {
            this.data = data;
            this.listener = listener;
        }

        @NonNull
        @Override
        public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            View v = LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_path_node, parent, false);
            return new VH(v);
        }

        @Override
        public void onBindViewHolder(@NonNull VH h, int position) {
            ApiModels.PathTopic t = data.get(position);
            float density = h.itemView.getResources().getDisplayMetrics().density;

            // Lệch ngang theo đường sin: -45, -70, -45, 0, 45, 70, 45, 0, ...
            float offsetDp = (float) (-AMPLITUDE_DP * Math.sin((position + 1) * Math.PI / 4));
            h.column.setTranslationX(offsetDp * density);

            boolean locked = !t.isUnlocked();
            boolean done = !locked && t.masteryInt() >= 100;
            boolean current = !locked && t.isCurrent();

            // Màu và biểu tượng theo trạng thái (do backend quyết định, app không tự áp ngưỡng)
            if (locked) {
                h.tvNodeIcon.setBackgroundResource(R.drawable.bg_path_node_locked);
                h.tvNodeIcon.setImageResource(R.drawable.ic_lock);
            } else if (current) {
                h.tvNodeIcon.setBackgroundResource(R.drawable.bg_path_node_current);
                h.tvNodeIcon.setImageResource(R.drawable.ic_play);
            } else {
                h.tvNodeIcon.setBackgroundResource(R.drawable.bg_path_node_done);
                h.tvNodeIcon.setImageResource(R.drawable.ic_star);
            }
            h.tvCheck.setVisibility(done ? View.VISIBLE : View.GONE);

            // Bong bóng "BẮT ĐẦU" nhún nhẹ ở chủ đề hiện tại
            h.stopBob();
            if (current) {
                h.layoutTooltip.setVisibility(View.VISIBLE);
                h.startBob(density);
            } else {
                h.layoutTooltip.setVisibility(View.GONE);
            }

            h.tvTitle.setText(t.getTitle());
            h.tvTitle.setTextColor(ContextCompat.getColor(h.itemView.getContext(),
                    locked ? R.color.els_text_muted : R.color.els_text_primary));

            if (locked) {
                h.tvMeta.setText("Chưa mở khóa");
            } else {
                h.tvMeta.setText("Thành thạo " + t.masteryInt() + "% · "
                        + t.getMasteredWords() + "/" + t.getTotalWords() + " từ");
            }

            String status = locked ? "chưa mở khóa" : done ? "đã thành thạo"
                                                      : current ? "đang học" : "đã mở";
            h.column.setContentDescription(t.getTitle() + ", " + status);
            h.column.setOnClickListener(v -> listener.onClick(t));
        }

        @Override
        public void onViewRecycled(@NonNull VH h) {
            h.stopBob();
            super.onViewRecycled(h);
        }

        @Override
        public int getItemCount() {
            return data.size();
        }

        static class VH extends RecyclerView.ViewHolder {
            final View column;
            final View layoutTooltip;
            final ImageView tvNodeIcon;
            final View tvCheck;
            final TextView tvTitle;
            final TextView tvMeta;
            private ObjectAnimator bob;

            VH(@NonNull View itemView) {
                super(itemView);
                column = itemView.findViewById(R.id.column);
                layoutTooltip = itemView.findViewById(R.id.layoutTooltip);
                tvNodeIcon = itemView.findViewById(R.id.tvNodeIcon);
                tvCheck = itemView.findViewById(R.id.tvCheck);
                tvTitle = itemView.findViewById(R.id.tvTopicTitle);
                tvMeta = itemView.findViewById(R.id.tvTopicMeta);
            }

            void startBob(float density) {
                bob = ObjectAnimator.ofFloat(layoutTooltip, View.TRANSLATION_Y, 0f, -6f * density);
                bob.setDuration(800);
                bob.setRepeatMode(ObjectAnimator.REVERSE);
                bob.setRepeatCount(ObjectAnimator.INFINITE);
                bob.setInterpolator(new AccelerateDecelerateInterpolator());
                bob.start();
            }

            void stopBob() {
                if (bob != null) {
                    bob.cancel();
                    bob = null;
                }
                layoutTooltip.setTranslationY(0f);
            }
        }
    }
}