package com.els.app.ui.auth;


import com.els.app.util.ThemeManager;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.els.app.R;
import com.els.app.util.Labels;
import com.els.app.util.LogoutHelper;
import com.els.app.util.SessionManager;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.switchmaterial.SwitchMaterial;

public class ProfileActivity extends AppCompatActivity {

    private TextView tvUserName;
    private TextView tvUserEmail;

    private SwitchMaterial switchDarkMode;

    private View btnEditProfile;
    private View itemHelp;

    private MaterialButton btnLogout;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_profile);

        initViews();
        setupWindowInsets();

        bindData();
        setupListeners();
    }

    // ------------------------------------------------
    // ÁNH XẠ VIEW
    // ------------------------------------------------

    private void initViews() {
        tvUserName = findViewById(R.id.tvUserName);
        tvUserEmail = findViewById(R.id.tvUserEmail);

        switchDarkMode = findViewById(R.id.switchDarkMode);

        btnEditProfile = findViewById(R.id.btnEditProfile);
        itemHelp = findViewById(R.id.itemHelp);

        btnLogout = findViewById(R.id.btnLogout);
    }

    // ------------------------------------------------
    // WINDOW INSETS
    // ------------------------------------------------

    private void setupWindowInsets() {
        View main = findViewById(R.id.main);

        if (main != null) {
            ViewCompat.setOnApplyWindowInsetsListener(main, (v, insets) -> {
                Insets systemBars = insets.getInsets(
                        WindowInsetsCompat.Type.systemBars()
                );

                v.setPadding(
                        systemBars.left,
                        systemBars.top,
                        systemBars.right,
                        systemBars.bottom
                );

                return insets;
            });
        }
    }

    // ------------------------------------------------
    // HIỂN THỊ THÔNG TIN HỒ SƠ
    // ------------------------------------------------

    private void bindData() {
        SessionManager session = new SessionManager(this);

        String username = session.getUsername();
        String email = session.getEmail();
        String tier = session.getTier();

        tvUserName.setText(
                username != null ? username : "Học viên"
        );

        // Avatar: chữ cái đầu của tên và họ.
        String[] parts = tvUserName.getText().toString().trim().split("\\s+");
        String initials = parts[0].isEmpty() ? "" : parts[0].substring(0, 1);
        if (parts.length > 1) initials += parts[parts.length - 1].substring(0, 1);
        ((TextView) findViewById(R.id.tvAvatar)).setText(initials.toUpperCase());

        tvUserEmail.setText(
                (email != null ? email : "")
                        + "\nTrình độ: "
                        + Labels.tier(tier)
        );

        // Công tắc phản ánh chế độ đang áp dụng (đặt trước khi gắn listener)
        switchDarkMode.setChecked(ThemeManager.isDark(this));
    }

    // ------------------------------------------------
    // SỰ KIỆN
    // ------------------------------------------------

    private void setupListeners() {

        findViewById(R.id.btnBack).setOnClickListener(v -> finish());

        // Chỉnh sửa hồ sơ: backend chưa có API.
        btnEditProfile.setOnClickListener(v ->
                showComingSoon("Chức năng chỉnh sửa hồ sơ")
        );

        // Giao diện tối.
        switchDarkMode.setOnCheckedChangeListener(
                (buttonView, isChecked) -> ThemeManager.setDark(this, isChecked));

        // Lịch sử làm bài thi.
        itemHelp.setOnClickListener(v ->
                startActivity(new Intent(this, ExamHistoryActivity.class))
        );

        // Từ bạn hay trả lời sai (dữ liệu cá nhân).
        findViewById(R.id.btnWeakWords).setOnClickListener(v ->
                startActivity(new Intent(this, WeakWordsActivity.class))
        );

        // Thành tích và xếp hạng tuần.
        findViewById(R.id.btnLeaderboard).setOnClickListener(v ->
                startActivity(new Intent(this, LeaderboardActivity.class))
        );

        // Đăng xuất.
        btnLogout.setOnClickListener(v -> doLogout());
    }

    // ------------------------------------------------
    // ĐĂNG XUẤT
    // ------------------------------------------------

    private void doLogout() {
        btnLogout.setEnabled(false);
        LogoutHelper.logout(this);
    }

    // ------------------------------------------------
    // THÔNG BÁO CHỨC NĂNG CHƯA TRIỂN KHAI
    // ------------------------------------------------

    private void showComingSoon(String feature) {
        Toast.makeText(
                this,
                feature + " chưa được triển khai",
                Toast.LENGTH_SHORT
        ).show();
    }
}