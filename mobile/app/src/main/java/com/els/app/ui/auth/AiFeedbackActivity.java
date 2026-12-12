package com.els.app.ui.auth;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.StyleSpan;
import android.graphics.Typeface;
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
import com.els.app.data.remote.api.LearningApiService;
import com.els.app.data.remote.dto.ApiModels;
import com.els.app.data.remote.dto.response.ApiResponse;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

import retrofit2.Call;

/**
 * Giải thích đáp án bằng AI: poll tuần tự GET /exams/sessions/:sessionId/ai-feedback.
 * Quy tắc tham chiếu web: cách 2 giây sau response trước, tổng hạn 120 giây,
 * mỗi request tối đa 10 giây, hủy khi rời màn hình. Không nộp lại bài để lấy giải thích.
 */
public class AiFeedbackActivity extends AppCompatActivity {

    public static final String EXTRA_SESSION_ID = "session_id";

    private static final long POLL_INTERVAL_MS = 2000;
    private static final long DEADLINE_MS = 120_000;
    private static final long REQUEST_TIMEOUT_MS = 10_000;
    private static final int MAX_REQUESTS = 61;

    private LearningApiService api;
    private long sessionId;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Call<ApiResponse<ApiModels.AiFeedback>> current;
    private boolean stopped = true;
    private long deadlineAt;
    private int attempt = 0; // 0 = lần đầu; > 0 = người dùng bấm thử lại

    private View layoutLoading, cardError;
    private TextView tvError, tvSummary;
    private RecyclerView rvNotes;
    private final List<String> notes = new ArrayList<>();
    private NotesAdapter adapter;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_ai_feedback);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        sessionId = getIntent().getLongExtra(EXTRA_SESSION_ID, 0);
        api = RetrofitClient.create(this, LearningApiService.class);

        layoutLoading = findViewById(R.id.layoutLoading);
        cardError = findViewById(R.id.cardError);
        tvError = findViewById(R.id.tvError);
        tvSummary = findViewById(R.id.tvSummary);
        rvNotes = findViewById(R.id.rvNotes);

        adapter = new NotesAdapter();
        rvNotes.setLayoutManager(new LinearLayoutManager(this));
        rvNotes.setAdapter(adapter);

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
        findViewById(R.id.btnRetry).setOnClickListener(v -> {
            attempt++;
            startPolling();
        });

        if (sessionId <= 0) {
            showError("Không xác định được phiên làm bài để lấy giải thích.");
            findViewById(R.id.btnRetry).setVisibility(View.GONE);
            return;
        }
        startPolling();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        stopPolling();
    }

    // ---------------------------------------------------------------
    private void startPolling() {
        stopPolling();
        stopped = false;
        deadlineAt = SystemClock.elapsedRealtime() + DEADLINE_MS;

        layoutLoading.setVisibility(View.VISIBLE);
        cardError.setVisibility(View.GONE);
        tvSummary.setVisibility(View.GONE);
        rvNotes.setVisibility(View.GONE);

        poll(1);
    }

    private void stopPolling() {
        stopped = true;
        handler.removeCallbacksAndMessages(null);
        if (current != null) {
            current.cancel();
            current = null;
        }
    }

    private void poll(int count) {
        if (stopped || isFinishing() || isDestroyed()) return;

        long remaining = deadlineAt - SystemClock.elapsedRealtime();
        if (remaining <= 0 || count > MAX_REQUESTS) {
            fail("Chưa nhận được phản hồi AI trong thời gian chờ. Bạn có thể thử lại.");
            return;
        }

        // retry=true chỉ ở request đầu tiên của mỗi lần người dùng bấm "Thử lại"
        Boolean retry = (attempt > 0 && count == 1) ? Boolean.TRUE : null;

        Call<ApiResponse<ApiModels.AiFeedback>> call = api.getAiFeedback(sessionId, retry);
        call.timeout().timeout(Math.min(REQUEST_TIMEOUT_MS, remaining), TimeUnit.MILLISECONDS);
        current = call;

        call.enqueue(new ApiCallback<ApiModels.AiFeedback>() {
            @Override
            public void onSuccess(ApiModels.AiFeedback data) {
                if (stopped || isFinishing() || isDestroyed()) return;
                String status = data == null ? null : data.getStatus();

                if ("ANALYZED".equals(status) || "PERFECT".equals(status)) {
                    showFeedback(data);
                } else if ("PROCESSING".equals(status)) {
                    handler.postDelayed(() -> poll(count + 1), POLL_INTERVAL_MS);
                } else if ("FAILED".equals(status) || "TIMEOUT".equals(status)) {
                    String msg = data.getMessage() != null ? data.getMessage() : data.getSummary();
                    fail(msg != null ? msg : "AI chưa giải thích được bài làm. Vui lòng thử lại.");
                } else {
                    // Trạng thái không nhận diện: dừng, không poll vô hạn
                    fail("Không thể tải phản hồi AI. Bạn có thể thử lại.");
                }
            }

            @Override
            public void onError(String message) {
                if (stopped || isFinishing() || isDestroyed()) return;
                fail(message);
            }
        });
    }

    private void fail(String message) {
        stopPolling();
        showError(message);
    }

    // ---------------------------------------------------------------
    private void showError(String message) {
        layoutLoading.setVisibility(View.GONE);
        tvSummary.setVisibility(View.GONE);
        rvNotes.setVisibility(View.GONE);
        tvError.setText(message);
        cardError.setVisibility(View.VISIBLE);
    }

    private void showFeedback(ApiModels.AiFeedback data) {
        stopPolling();
        layoutLoading.setVisibility(View.GONE);
        cardError.setVisibility(View.GONE);

        notes.clear();
        notes.addAll(data.mistakes());   // hiển thị đủ, không cắt còn 3 mục
        adapter.notifyDataSetChanged();

        if (!notes.isEmpty()) {
            tvSummary.setVisibility(View.GONE);
            rvNotes.setVisibility(View.VISIBLE);
        } else {
            tvSummary.setText(data.getSummary() != null ? data.getSummary()
                    : "Bạn đã làm đúng tất cả các câu. Không có lời giải cần xem thêm.");
            tvSummary.setVisibility(View.VISIBLE);
            rvNotes.setVisibility(View.GONE);
        }
    }

    private class NotesAdapter extends RecyclerView.Adapter<NotesAdapter.VH> {

        class VH extends RecyclerView.ViewHolder {
            final TextView tv;

            VH(@NonNull View v) {
                super(v);
                tv = v.findViewById(R.id.tvNote);
            }
        }

        @NonNull
        @Override
        public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            return new VH(LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_ai_note, parent, false));
        }

        @Override
        public void onBindViewHolder(@NonNull VH h, int position) {
            String text = notes.get(position);
            // Dòng đầu (thường là "Câu N: ...") in đậm, các dòng sau giữ nguyên
            int nl = text.indexOf('\n');
            SpannableStringBuilder sb = new SpannableStringBuilder(text);
            sb.setSpan(new StyleSpan(Typeface.BOLD), 0, nl < 0 ? text.length() : nl,
                    Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            h.tv.setText(sb);
        }

        @Override
        public int getItemCount() {
            return notes.size();
        }
    }
}