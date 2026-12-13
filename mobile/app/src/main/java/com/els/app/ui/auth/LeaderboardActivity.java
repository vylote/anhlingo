package com.els.app.ui.auth;


import com.els.app.util.UiColors;
import android.graphics.Color;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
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
import com.els.app.util.SessionManager;
import com.google.android.material.button.MaterialButton;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Thống kê EXP và bảng xếp hạng tuần: GET /gamification/my-stats, GET /gamification/leaderboard.
 * Chỉ hiển thị số liệu server trả về. EXP có thể cập nhật chậm (Redis/Kafka) nên không tự cộng.
 */
public class LeaderboardActivity extends AppCompatActivity {

    private static final int LIMIT = 20;

    private TextView tvLevel, tvLevelHint, tvTotalExp, tvWeeklyExp, tvRank, tvMessage;
    private ProgressBar progressLevel, progressLoading;
    private MaterialButton btnRetry;

    private LearningApiService api;
    private final List<ApiModels.LeaderboardEntry> rows = new ArrayList<>();
    private BoardAdapter adapter;
    private String myId = "";
    private int statsToken = 0, boardToken = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_leaderboard);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        api = RetrofitClient.create(this, LearningApiService.class);
        myId = String.valueOf(new SessionManager(this).getUserId());

        tvLevel = findViewById(R.id.tvLevel);
        tvLevelHint = findViewById(R.id.tvLevelHint);
        tvTotalExp = findViewById(R.id.tvTotalExp);
        tvWeeklyExp = findViewById(R.id.tvWeeklyExp);
        tvRank = findViewById(R.id.tvRank);
        tvMessage = findViewById(R.id.tvMessage);
        progressLevel = findViewById(R.id.progressLevel);
        progressLoading = findViewById(R.id.progressLoading);
        btnRetry = findViewById(R.id.btnRetry);

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
        btnRetry.setOnClickListener(v -> loadAll());

        RecyclerView rv = findViewById(R.id.rvBoard);
        rv.setLayoutManager(new LinearLayoutManager(this));
        adapter = new BoardAdapter();
        rv.setAdapter(adapter);
    }

    @Override
    protected void onResume() {
        super.onResume();
        loadAll(); // tải lại mỗi lần quay về (sau khi học xong)
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        statsToken++;
        boardToken++;
    }

    private void loadAll() {
        loadStats();
        loadBoard();
    }

    // ---------- Thống kê của tôi ----------
    private void loadStats() {
        final int token = ++statsToken;
        api.getMyStats().enqueue(new ApiCallback<ApiModels.MyStats>() {
            @Override
            public void onSuccess(ApiModels.MyStats s) {
                if (token != statsToken || isFinishing() || isDestroyed()) return;
                if (s == null) {
                    onError("Không có dữ liệu");
                    return;
                }
                tvLevel.setText("Cấp " + s.getLevel());
                tvTotalExp.setText(String.valueOf(s.getTotalExp()));
                tvWeeklyExp.setText(String.valueOf(s.getWeeklyExp()));
                tvRank.setText(s.rankText());

                int span = s.getExpInCurrentLevel() + s.getExpNeededForNextLevel();
                progressLevel.setMax(Math.max(span, 1));
                progressLevel.setProgress(s.getExpInCurrentLevel());
                tvLevelHint.setText(String.format(Locale.getDefault(),
                        "Còn %d EXP để lên cấp %d", s.getExpNeededForNextLevel(), s.getLevel() + 1));
            }

            @Override
            public void onError(String message) {
                if (token != statsToken || isFinishing() || isDestroyed()) return;
                tvLevelHint.setText("Không tải được thống kê: " + message);
            }
        });
    }

    // ---------- Bảng xếp hạng ----------
    private void loadBoard() {
        final int token = ++boardToken;
        progressLoading.setVisibility(View.VISIBLE);
        tvMessage.setVisibility(View.GONE);
        btnRetry.setVisibility(View.GONE);

        api.getLeaderboard(LIMIT).enqueue(new ApiCallback<List<ApiModels.LeaderboardEntry>>() {
            @Override
            public void onSuccess(List<ApiModels.LeaderboardEntry> list) {
                if (token != boardToken || isFinishing() || isDestroyed()) return;
                progressLoading.setVisibility(View.GONE);
                rows.clear();
                if (list != null) rows.addAll(list);
                adapter.notifyDataSetChanged();
                if (rows.isEmpty()) {
                    tvMessage.setText("Tuần này chưa có ai trên bảng xếp hạng.");
                    tvMessage.setVisibility(View.VISIBLE);
                }
            }

            @Override
            public void onError(String message) {
                if (token != boardToken || isFinishing() || isDestroyed()) return;
                progressLoading.setVisibility(View.GONE);
                rows.clear();
                adapter.notifyDataSetChanged();
                tvMessage.setText("Không tải được bảng xếp hạng.\n" + message);
                tvMessage.setVisibility(View.VISIBLE);
                btnRetry.setVisibility(View.VISIBLE);
            }
        });
    }

    private class BoardAdapter extends RecyclerView.Adapter<BoardAdapter.VH> {

        class VH extends RecyclerView.ViewHolder {
            final CardView card;
            final TextView rank, name, meta, exp;

            VH(@NonNull View v) {
                super(v);
                card = v.findViewById(R.id.cardRow);
                rank = v.findViewById(R.id.tvRowRank);
                name = v.findViewById(R.id.tvRowName);
                meta = v.findViewById(R.id.tvRowMeta);
                exp = v.findViewById(R.id.tvRowExp);
            }
        }

        @NonNull
        @Override
        public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            return new VH(LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_leaderboard, parent, false));
        }

        @Override
        public void onBindViewHolder(@NonNull VH h, int position) {
            ApiModels.LeaderboardEntry e = rows.get(position);
            boolean me = e.getUserId() != null && e.getUserId().equals(myId);

            h.rank.setText("#" + e.getRank());
            h.name.setText((e.getUsername() == null ? "—" : e.getUsername()) + (me ? " (bạn)" : ""));
            h.meta.setText("Cấp " + e.getLevel()
                    + (e.getTier() != null ? " · " + Labels.tier(e.getTier()) : ""));
            h.exp.setText(e.getExp() + " EXP");
            h.card.setCardBackgroundColor(me ? UiColors.c(0xFFE0E7FF) : UiColors.c(0xFFFFFFFF));
        }

        @Override
        public int getItemCount() {
            return rows.size();
        }
    }
}