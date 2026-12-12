package com.els.app.ui.auth;

import android.os.Bundle;
import android.view.View;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AlertDialog;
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
import com.els.app.ui.common.RowAdapter;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import retrofit2.Call;

public class WeakWordsActivity extends AppCompatActivity {

    private static final int LIMIT = 10;

    private LearningApiService api;
    private Call<ApiResponse<ApiModels.WeakWordsData>> call;
    private int requestId = 0;

    private View progress;
    private TextView empty;
    private RowAdapter adapter;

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

        ((TextView) findViewById(R.id.tvTitle)).setText("Từ bạn hay trả lời sai");
        findViewById(R.id.btnBack).setOnClickListener(v -> finish());
        progress = findViewById(R.id.progressLoading);
        empty = findViewById(R.id.tvEmpty);

        adapter = new RowAdapter(null);
        RecyclerView rv = findViewById(R.id.rvRows);
        rv.setLayoutManager(new LinearLayoutManager(this));
        rv.setAdapter(adapter);

        api = RetrofitClient.create(this, LearningApiService.class);
    }

    @Override
    protected void onResume() {
        super.onResume();
        load();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        requestId++;
        if (call != null) call.cancel();
    }

    private void load() {
        if (call != null) call.cancel();
        final int id = ++requestId;
        progress.setVisibility(View.VISIBLE);

        call = api.getWeakWords(LIMIT);
        call.enqueue(new ApiCallback<ApiModels.WeakWordsData>() {
            @Override
            public void onSuccess(ApiModels.WeakWordsData data) {
                if (id != requestId || isFinishing() || isDestroyed()) return;
                progress.setVisibility(View.GONE);

                List<ApiModels.WeakWord> list = data == null ? null : data.getUserWeakWords();
                List<RowAdapter.Row> rows = new ArrayList<>();
                if (list != null) {
                    for (ApiModels.WeakWord w : list) {
                        rows.add(new RowAdapter.Row(
                                w.getWord(),
                                "",
                                String.format(Locale.getDefault(), "%d lần sai", w.getFailCount()),
                                w));
                    }
                }
                adapter.setRows(rows);
                empty.setText("Chưa ghi nhận từ hay trả lời sai cho tài khoản này.\n"
                        + "Dữ liệu có thể cập nhật chậm sau khi ôn tập.");
                empty.setVisibility(rows.isEmpty() ? View.VISIBLE : View.GONE);
            }

            @Override
            public void onError(String message) {
                if (id != requestId || isFinishing() || isDestroyed()) return;
                progress.setVisibility(View.GONE);
                if (adapter.size() == 0) {
                    new AlertDialog.Builder(WeakWordsActivity.this)
                            .setTitle("Không thể tải thống kê")
                            .setMessage(message)
                            .setPositiveButton("Thử lại", (d, w) -> load())
                            .setNegativeButton("Đóng", null)
                            .show();
                } else {
                    // Giữ danh sách cũ, chỉ báo lỗi làm mới
                    Toast.makeText(WeakWordsActivity.this, message, Toast.LENGTH_LONG).show();
                }
            }
        });
    }
}