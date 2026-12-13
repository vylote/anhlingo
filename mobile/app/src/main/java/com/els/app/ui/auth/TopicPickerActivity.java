package com.els.app.ui.auth;

import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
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
import com.els.app.ui.common.RowAdapter;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Chọn chủ đề. Tương đương ExamTopicsPage.jsx (MODE_EXAM) và màn chọn chủ đề của ReviewPage.jsx (MODE_REVIEW).
 * Dữ liệu: GET /topics (không phân trang) nên lọc ngay trên máy theo tiêu đề và mô tả, không phân biệt dấu.
 */
public class TopicPickerActivity extends AppCompatActivity {

    public static final String EXTRA_MODE = "mode";
    public static final String MODE_EXAM = "exam";
    public static final String MODE_REVIEW = "review";

    private static final String KEY_QUERY = "query";

    private String mode;
    private View progressLoading;
    private RowAdapter adapter;
    private EditText edtSearch;
    private TextView tvEmpty;

    private final List<ApiModels.TopicDto> allTopics = new ArrayList<>();
    private boolean loaded = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_list_screen);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        mode = getIntent().getStringExtra(EXTRA_MODE);
        if (mode == null) mode = MODE_EXAM;

        ((TextView) findViewById(R.id.tvTitle)).setText(
                MODE_REVIEW.equals(mode) ? "Chọn bộ từ để ôn tập" : "Chọn chủ đề đề thi");
        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
        progressLoading = findViewById(R.id.progressLoading);
        tvEmpty = findViewById(R.id.tvEmpty);

        adapter = new RowAdapter(this::onRowClick);
        RecyclerView rv = findViewById(R.id.rvRows);
        rv.setLayoutManager(new LinearLayoutManager(this));
        rv.setAdapter(adapter);

        setupSearchBox(savedInstanceState);
        load();
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putString(KEY_QUERY, edtSearch.getText().toString());
    }

    private void setupSearchBox(Bundle saved) {
        findViewById(R.id.layoutFilters).setVisibility(View.VISIBLE);
        edtSearch = findViewById(R.id.edtSearch);
        edtSearch.setHint("search");

        // Tự đặt nền và màu chữ theo bảng màu els_* để đọc được ở cả chế độ sáng và tối
        float d = getResources().getDisplayMetrics().density;
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(ContextCompat.getColor(this, R.color.els_surface));
        bg.setCornerRadius(14 * d);
        bg.setStroke((int) Math.max(1, d), ContextCompat.getColor(this, R.color.els_divider));
        edtSearch.setBackground(bg);
        edtSearch.setTextColor(ContextCompat.getColor(this, R.color.els_text_primary));
        edtSearch.setHintTextColor(ContextCompat.getColor(this, R.color.els_text_muted));

        if (saved != null) edtSearch.setText(saved.getString(KEY_QUERY, ""));

        edtSearch.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) { }

            @Override
            public void afterTextChanged(Editable s) {
                applyFilter();       // lọc tại chỗ nên không cần chờ
            }
        });
        edtSearch.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                if (imm != null) imm.hideSoftInputFromWindow(edtSearch.getWindowToken(), 0);
                return true;
            }
            return false;
        });
    }

    /** Bỏ dấu tiếng Việt, đổi đ thành d, về chữ thường để so khớp. */
    private static String fold(String s) {
        if (s == null) return "";
        String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        return n.replace('đ', 'd').replace('Đ', 'D').toLowerCase(Locale.ROOT);
    }

    private void applyFilter() {
        if (!loaded) return;                         // chờ tải xong mới lọc
        String q = fold(edtSearch.getText().toString().trim());
        List<RowAdapter.Row> rows = new ArrayList<>();

        if (MODE_REVIEW.equals(mode) && q.isEmpty()) {
            // Giống nút "Ngẫu nhiên" của web: bộ từ ôn tập hằng ngày
            rows.add(new RowAdapter.Row("🎲 Ôn tập hằng ngày (ngẫu nhiên)",
                    "Hệ thống chọn bộ từ phù hợp cho hôm nay", "", null));
        }
        for (ApiModels.TopicDto t : allTopics) {
            if (q.isEmpty() || fold(t.getTitle()).contains(q) || fold(t.getDescription()).contains(q)) {
                rows.add(new RowAdapter.Row(t.getTitle(), t.getDescription(), "›", t));
            }
        }
        adapter.setRows(rows);

        tvEmpty.setText(q.isEmpty() ? "Chưa có chủ đề nào" : "Không tìm thấy chủ đề phù hợp");
        tvEmpty.setVisibility(rows.isEmpty() ? View.VISIBLE : View.GONE);
    }

    // ---------------------------------------------------------
    // TẢI DỮ LIỆU
    // ---------------------------------------------------------

    private void load() {
        progressLoading.setVisibility(View.VISIBLE);
        RetrofitClient.create(this, LearningApiService.class).getTopics()
                .enqueue(new ApiCallback<List<ApiModels.TopicDto>>() {
                    @Override
                    public void onSuccess(List<ApiModels.TopicDto> topics) {
                        if (isFinishing() || isDestroyed()) return;
                        progressLoading.setVisibility(View.GONE);
                        allTopics.clear();
                        if (topics != null) allTopics.addAll(topics);
                        loaded = true;
                        applyFilter();
                    }

                    @Override
                    public void onError(String message) {
                        if (isFinishing() || isDestroyed()) return;
                        progressLoading.setVisibility(View.GONE);
                        Toast.makeText(TopicPickerActivity.this, message, Toast.LENGTH_LONG).show();
                    }
                });
    }

    private void onRowClick(RowAdapter.Row row) {
        ApiModels.TopicDto topic = (ApiModels.TopicDto) row.payload; // null = ôn tập hằng ngày
        Intent intent;
        if (MODE_REVIEW.equals(mode)) {
            intent = new Intent(this, VocabularyActivity.class);
            if (topic != null) intent.putExtra(VocabularyActivity.EXTRA_TOPIC_ID, topic.getId());
        } else {
            if (topic == null) return;
            intent = new Intent(this, ExamListActivity.class);
            intent.putExtra(ExamListActivity.EXTRA_TOPIC_ID, topic.getId());
        }
        startActivity(intent);
    }
}