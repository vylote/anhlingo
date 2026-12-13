package com.els.app.ui.auth;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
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
import com.els.app.data.remote.dto.response.ApiResponse;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import retrofit2.Call;

/**
 * GET /exams?topic_id=&title=&duration=&page=N&pageSize=20 (page bắt đầu từ 1).
 * Lọc theo tên (chứa từ khóa) và thời lượng (đúng số phút); đổi bộ lọc thì tải lại từ trang 1.
 */
public class ExamListActivity extends AppCompatActivity {

    public static final String EXTRA_TOPIC_ID = "topic_id";

    private static final int PAGE_SIZE = 20;
    private static final int PREFETCH_DISTANCE = 3;
    private static final long SEARCH_DELAY_MS = 400;
    private static final int MAX_DURATION = 180;

    private static final String KEY_TITLE = "filter_title";
    private static final String KEY_DURATION = "filter_duration";

    private final List<ApiModels.ExamDto> exams = new ArrayList<>();
    private ExamAdapter adapter;
    private RecyclerView rv;
    private View progressLoading;
    private TextView tvEmpty;
    private EditText etSearch;
    private TextView tvDuration;
    private View tvClearFilter;

    private LearningApiService api;
    private Call<ApiResponse<ApiModels.PageDto<ApiModels.ExamDto>>> call;
    private int nextPage = 1;
    private boolean loading = false;
    private boolean last = false;

    private String titleFilter = null;
    private Integer durationFilter = null;
    private int generation = 0; // tăng mỗi khi đổi bộ lọc để bỏ qua response cũ

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable applySearch = this::applyTitleFromInput;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_exam_list);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        progressLoading = findViewById(R.id.progressLoading);
        tvEmpty = findViewById(R.id.tvEmpty);
        etSearch = findViewById(R.id.etSearch);
        tvDuration = findViewById(R.id.tvDuration);
        tvClearFilter = findViewById(R.id.tvClearFilter);
        findViewById(R.id.btnBack).setOnClickListener(v -> finish());

        if (savedInstanceState != null) {
            titleFilter = savedInstanceState.getString(KEY_TITLE);
            int d = savedInstanceState.getInt(KEY_DURATION, -1);
            durationFilter = d > 0 ? d : null;
            if (titleFilter != null) etSearch.setText(titleFilter);
        }

        api = RetrofitClient.create(this, LearningApiService.class);

        rv = findViewById(R.id.rvExams);
        // Giống ExamDetailPage.jsx: xem thông tin đề rồi mới bấm "Bắt đầu"
        adapter = new ExamAdapter(exams, exam ->
                new AlertDialog.Builder(this)
                        .setTitle(exam.getTitle())
                        .setMessage("Thời gian: " + exam.getDuration() + " phút\n"
                                + "Số câu hỏi: " + exam.getQuestionCount() + "\n\n"
                                + "Đồng hồ chạy ngay khi bạn bắt đầu. Thoát giữa chừng sẽ hủy lượt làm bài.")
                        .setPositiveButton("Bắt đầu", (d, w) -> {
                            Intent i = new Intent(this, QuizActivity.class);
                            i.putExtra(QuizActivity.EXTRA_EXAM_ID, exam.getId());
                            startActivity(i);
                        })
                        .setNegativeButton("Để sau", null)
                        .show());
        LinearLayoutManager lm = new LinearLayoutManager(this);
        rv.setLayoutManager(lm);
        rv.setAdapter(adapter);

        rv.addOnScrollListener(new RecyclerView.OnScrollListener() {
            @Override
            public void onScrolled(@NonNull RecyclerView r, int dx, int dy) {
                if (dy <= 0) return;
                int lastVisible = lm.findLastVisibleItemPosition();
                if (lastVisible >= adapter.getItemCount() - PREFETCH_DISTANCE) {
                    loadNextPage();
                }
            }
        });

        // ---- Bộ lọc ----
        etSearch.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) { }

            @Override
            public void afterTextChanged(Editable s) {
                handler.removeCallbacks(applySearch);
                handler.postDelayed(applySearch, SEARCH_DELAY_MS);
            }
        });
        etSearch.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                handler.removeCallbacks(applySearch);
                applyTitleFromInput();
                hideKeyboard();
                return true;
            }
            return false;
        });
        findViewById(R.id.cardDuration).setOnClickListener(v -> showDurationDialog());
        tvClearFilter.setOnClickListener(v -> clearFilters());

        updateFilterUi();
        loadNextPage();
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putString(KEY_TITLE, titleFilter);
        outState.putInt(KEY_DURATION, durationFilter == null ? -1 : durationFilter);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        handler.removeCallbacksAndMessages(null);
        if (call != null) call.cancel();
    }

    // ---------------------------------------------------------
    // BỘ LỌC
    // ---------------------------------------------------------

    private void applyTitleFromInput() {
        String t = etSearch.getText().toString().trim();
        String newTitle = t.isEmpty() ? null : t;
        if (Objects.equals(newTitle, titleFilter)) return;
        titleFilter = newTitle;
        reload();
    }

    private void showDurationDialog() {
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_NUMBER);
        input.setHint("Số phút, ví dụ 30");
        input.setMaxLines(1);
        input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(3)});
        if (durationFilter != null) input.setText(String.valueOf(durationFilter));

        float d = getResources().getDisplayMetrics().density;
        FrameLayout box = new FrameLayout(this);
        int pad = (int) (24 * d);
        box.setPadding(pad, (int) (8 * d), pad, 0);
        box.addView(input);

        AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("Lọc theo thời lượng")
                .setMessage("Chỉ hiện đề có đúng số phút này (1–" + MAX_DURATION + ").")
                .setView(box)
                .setPositiveButton("Áp dụng", null)   // gắn listener bên dưới để giữ dialog khi nhập sai
                .setNeutralButton("Tất cả", (dlg, w) -> {
                    if (durationFilter != null) {
                        durationFilter = null;
                        reload();
                    }
                })
                .setNegativeButton("Hủy", null)
                .create();
        dialog.setOnShowListener(dl -> dialog.getButton(AlertDialog.BUTTON_POSITIVE)
                .setOnClickListener(v -> {
                    String s = input.getText().toString().trim();
                    int value;
                    try {
                        value = Integer.parseInt(s);
                    } catch (NumberFormatException e) {
                        value = -1;
                    }
                    if (value < 1 || value > MAX_DURATION) {
                        Toast.makeText(this, "Nhập số phút từ 1 đến " + MAX_DURATION,
                                Toast.LENGTH_SHORT).show();
                        return;
                    }
                    dialog.dismiss();
                    if (durationFilter == null || durationFilter != value) {
                        durationFilter = value;
                        reload();
                    }
                }));
        dialog.show();
    }

    private void clearFilters() {
        titleFilter = null;
        durationFilter = null;
        etSearch.setText("");
        handler.removeCallbacks(applySearch);
        hideKeyboard();
        reload();
    }

    private void updateFilterUi() {
        if (durationFilter == null) {
            tvDuration.setText("Thời lượng");
            tvDuration.setTextColor(ContextCompat.getColor(this, R.color.els_text_primary));
        } else {
            tvDuration.setText(durationFilter + " phút");
            tvDuration.setTextColor(ContextCompat.getColor(this, R.color.els_accent));
        }
        tvClearFilter.setVisibility(
                titleFilter != null || durationFilter != null ? View.VISIBLE : View.GONE);
    }

    private void hideKeyboard() {
        InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (imm != null) imm.hideSoftInputFromWindow(etSearch.getWindowToken(), 0);
    }

    /** Đổi bộ lọc: bỏ request đang chạy, xóa danh sách và tải lại từ trang 1. */
    private void reload() {
        generation++;
        if (call != null) call.cancel();
        exams.clear();
        adapter.notifyDataSetChanged();
        nextPage = 1;
        loading = false;
        last = false;
        tvEmpty.setVisibility(View.GONE);
        updateFilterUi();
        loadNextPage();
    }

    // ---------------------------------------------------------
    // TẢI DANH SÁCH
    // ---------------------------------------------------------

    private void loadNextPage() {
        if (loading || last) return;
        loading = true;

        long topicId = getIntent().getLongExtra(EXTRA_TOPIC_ID, 0);
        Long topicFilter = topicId > 0 ? topicId : null; // null -> Retrofit bỏ qua tham số
        final int requestedPage = nextPage;
        final int myGeneration = generation;

        progressLoading.setVisibility(View.VISIBLE);
        call = api.searchExams(topicFilter, titleFilter, durationFilter, requestedPage, PAGE_SIZE);
        call.enqueue(new ApiCallback<ApiModels.PageDto<ApiModels.ExamDto>>() {
            @Override
            public void onSuccess(ApiModels.PageDto<ApiModels.ExamDto> page) {
                if (isFinishing() || isDestroyed() || myGeneration != generation) return;
                loading = false;
                progressLoading.setVisibility(View.GONE);

                List<ApiModels.ExamDto> data = page == null ? null : page.getData();
                if (data == null || data.isEmpty()) {
                    last = true;                  // không còn gì để tải, tránh lặp vô hạn
                } else {
                    int start = exams.size();
                    exams.addAll(data);
                    adapter.notifyItemRangeInserted(start, data.size());
                    last = page.isLast();
                    nextPage = requestedPage + 1;
                }

                boolean filtered = titleFilter != null || durationFilter != null;
                tvEmpty.setText(filtered ? "Không có đề nào khớp bộ lọc" : "Chưa có đề thi nào");
                tvEmpty.setVisibility(exams.isEmpty() ? View.VISIBLE : View.GONE);

                // Trang đầu chưa lấp đầy màn hình thì cuộn không kích hoạt được: tải tiếp
                rv.post(() -> {
                    if (!last && !rv.canScrollVertically(1)) loadNextPage();
                });
            }

            @Override
            public void onError(String message) {
                if (isFinishing() || isDestroyed() || myGeneration != generation) return;
                loading = false;
                progressLoading.setVisibility(View.GONE);
                if (exams.isEmpty()) {
                    new AlertDialog.Builder(ExamListActivity.this)
                            .setTitle("Không tải được danh sách đề")
                            .setMessage(message)
                            .setPositiveButton("Thử lại", (d, w) -> loadNextPage())
                            .setNegativeButton("Đóng", (d, w) -> finish())
                            .show();
                } else {
                    // Lỗi ở trang sau: giữ danh sách, cuộn lại sẽ thử lại trang đó
                    Toast.makeText(ExamListActivity.this, message, Toast.LENGTH_LONG).show();
                }
            }
        });
    }

    private static class ExamAdapter extends RecyclerView.Adapter<ExamAdapter.VH> {

        interface Listener {
            void onClick(ApiModels.ExamDto exam);
        }

        private final List<ApiModels.ExamDto> data;
        private final Listener listener;

        ExamAdapter(List<ApiModels.ExamDto> data, Listener listener) {
            this.data = data;
            this.listener = listener;
        }

        @NonNull
        @Override
        public VH onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            return new VH(LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_exam, parent, false));
        }

        @Override
        public void onBindViewHolder(@NonNull VH h, int position) {
            ApiModels.ExamDto e = data.get(position);
            h.tvTitle.setText(e.getTitle());
            h.tvMeta.setText(e.getDuration() + " phút · " + e.getQuestionCount() + " câu");
            h.itemView.setOnClickListener(v -> listener.onClick(e));
        }

        @Override
        public int getItemCount() {
            return data.size();
        }

        static class VH extends RecyclerView.ViewHolder {
            final TextView tvTitle;
            final TextView tvMeta;

            VH(@NonNull View itemView) {
                super(itemView);
                tvTitle = itemView.findViewById(R.id.tvExamTitle);
                tvMeta = itemView.findViewById(R.id.tvExamMeta);
            }
        }
    }
}