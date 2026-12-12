package com.els.app.ui.auth;

import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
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
import com.els.app.data.remote.dto.ApiModels;
import com.google.android.material.chip.ChipGroup;
import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Màn xem lại đáp án sau khi nộp bài (thay cho AlertDialog cũ). */
public class ExamReviewActivity extends AppCompatActivity {

    public static final String EXTRA_REVIEW_JSON = "review_json";
    public static final String EXTRA_SCORE = "score";
    public static final String EXTRA_SESSION_ID = "session_id";
    private static final int OK = 0, WRONG = 1, BLANK = 2;
    private final List<ApiModels.ReviewItem> all = new ArrayList<>();
    private final List<Integer> shown = new ArrayList<>(); // chỉ số trong `all`
    private Adapter adapter;
    private TextView tvEmpty;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_exam_review);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        String json = getIntent().getStringExtra(EXTRA_REVIEW_JSON);
        if (json != null) {
            List<ApiModels.ReviewItem> list = new Gson().fromJson(json,
                    new TypeToken<List<ApiModels.ReviewItem>>() { }.getType());
            if (list != null) all.addAll(list);
        }
        double score = getIntent().getDoubleExtra(EXTRA_SCORE, -1);
        final long sessionId = getIntent().getLongExtra(EXTRA_SESSION_ID, 0);
        View btnAi = findViewById(R.id.btnAiExplain);
        if (sessionId > 0) {
            btnAi.setOnClickListener(v -> {
                android.content.Intent it = new android.content.Intent(this, AiFeedbackActivity.class);
                it.putExtra(AiFeedbackActivity.EXTRA_SESSION_ID, sessionId);
                startActivity(it);
            });
        } else {
            btnAi.setVisibility(View.GONE);
        }

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
        tvEmpty = findViewById(R.id.tvEmpty);

        int ok = 0, wrong = 0, blank = 0;
        for (ApiModels.ReviewItem it : all) {
            int s = statusOf(it);
            if (s == OK) ok++; else if (s == WRONG) wrong++; else blank++;
        }
        ((TextView) findViewById(R.id.tvSummaryTitle)).setText(
                String.format(Locale.getDefault(), "%d/%d câu đúng", ok, all.size()));
        ((TextView) findViewById(R.id.tvSummaryStats)).setText(
                (score >= 0 ? String.format(Locale.getDefault(), "Điểm %.1f/10  ·  ", score) : "")
                        + "✅ " + ok + "   ❌ " + wrong + "   ⬜ " + blank);

        RecyclerView rv = findViewById(R.id.rvReview);
        rv.setLayoutManager(new LinearLayoutManager(this));
        adapter = new Adapter();
        rv.setAdapter(adapter);

        ChipGroup group = findViewById(R.id.chipFilter);
        group.setOnCheckedStateChangeListener((g, ids) -> {
            int id = ids.isEmpty() ? R.id.chipAll : ids.get(0);
            applyFilter(id == R.id.chipWrong ? 1 : id == R.id.chipRight ? 2 : 0);
        });
        applyFilter(0);
    }

    private int statusOf(ApiModels.ReviewItem it) {
        String sel = it.getSelectedOption();
        if (sel == null || sel.trim().isEmpty()) return BLANK;
        return it.isCorrect() ? OK : WRONG;
    }

    /** mode: 0 = tất cả, 1 = sai/bỏ trống, 2 = đúng */
    private void applyFilter(int mode) {
        shown.clear();
        for (int i = 0; i < all.size(); i++) {
            int s = statusOf(all.get(i));
            if (mode == 0 || (mode == 1 && s != OK) || (mode == 2 && s == OK)) shown.add(i);
        }
        adapter.notifyDataSetChanged();
        tvEmpty.setVisibility(shown.isEmpty() ? View.VISIBLE : View.GONE);
    }

    private static String pretty(String s) {
        return s == null ? "" : s.replace(",", ", ");
    }

    private static GradientDrawable bg(int color, float radiusDp, float density) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(radiusDp * density);
        return d;
    }

    private class Adapter extends RecyclerView.Adapter<Adapter.VH> {

        class VH extends RecyclerView.ViewHolder {
            final TextView number, status, question, yours, correct;
            final View boxYours, boxCorrect;

            VH(View v) {
                super(v);
                number = v.findViewById(R.id.tvNumber);
                status = v.findViewById(R.id.tvStatus);
                question = v.findViewById(R.id.tvQuestion);
                yours = v.findViewById(R.id.tvYours);
                correct = v.findViewById(R.id.tvCorrect);
                boxYours = v.findViewById(R.id.boxYours);
                boxCorrect = v.findViewById(R.id.boxCorrect);
            }
        }

        @NonNull
        @Override
        public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            return new VH(LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_review, parent, false));
        }

        @Override
        public void onBindViewHolder(@NonNull VH h, int position) {
            int index = shown.get(position);
            ApiModels.ReviewItem it = all.get(index);
            int s = statusOf(it);
            float d = getResources().getDisplayMetrics().density;

            int fg, soft;
            String label;
            if (s == OK) { fg = Color.parseColor("#16A34A"); soft = Color.parseColor("#DCFCE7"); label = "Đúng"; }
            else if (s == WRONG) { fg = Color.parseColor("#DC2626"); soft = Color.parseColor("#FEE2E2"); label = "Sai"; }
            else { fg = Color.parseColor("#D97706"); soft = Color.parseColor("#FEF3C7"); label = "Bỏ trống"; }

            h.number.setText("Câu " + (index + 1));
            h.status.setText(label);
            h.status.setTextColor(fg);
            h.status.setBackground(bg(soft, 12, d));
            h.question.setText(it.getQuestionText());

            h.yours.setText(s == BLANK ? "(bỏ trống)" : pretty(it.getSelectedOption()));
            h.yours.setTextColor(fg);
            h.boxYours.setBackground(bg(soft, 12, d));

            h.correct.setText(pretty(it.getCorrectOption()));
            h.boxCorrect.setBackground(bg(Color.parseColor("#DCFCE7"), 12, d));
        }

        @Override
        public int getItemCount() {
            return shown.size();
        }
    }
}