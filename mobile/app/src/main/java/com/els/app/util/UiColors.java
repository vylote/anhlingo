package com.els.app.util;

import android.content.res.Configuration;
import android.content.res.Resources;

import androidx.appcompat.app.AppCompatDelegate;

import java.util.HashMap;
import java.util.Map;

/**
 * Màu dùng trong code Java: nhận màu của giao diện sáng, trả về màu tương ứng khi đang ở chế độ tối.
 * Bảng màu phải khớp res/values-night/els_colors.xml.
 */
public final class UiColors {

    private static final Map<Integer, Integer> DARK = new HashMap<>();

    static {
        DARK.put(0xFFF1F5F9, 0xFF0F172A);
        DARK.put(0xFFFFFFFF, 0xFF1E293B);
        DARK.put(0xFF0F172A, 0xFFF1F5F9);
        DARK.put(0xFF64748B, 0xFF94A3B8);
        DARK.put(0xFF94A3B8, 0xFF7C8CA3);
        DARK.put(0xFF475569, 0xFFCBD5E1);
        DARK.put(0xFF334155, 0xFFE2E8F0);
        DARK.put(0xFF4F46E5, 0xFF818CF8);
        DARK.put(0xFFE0E7FF, 0xFF312E81);
        DARK.put(0xFFC7D2FE, 0xFF3730A3);
        DARK.put(0xFFE2E8F0, 0xFF334155);
        DARK.put(0xFFCBD5E1, 0xFF475569);
        DARK.put(0xFFF8FAFC, 0xFF263449);
        DARK.put(0xFFFEF3C7, 0xFF422006);
        DARK.put(0xFF92400E, 0xFFFCD34D);
        DARK.put(0xFF78350F, 0xFFFDE68A);
        DARK.put(0xFFFEE2E2, 0xFF450A0A);
        DARK.put(0xFF991B1B, 0xFFFCA5A5);
        DARK.put(0xFFEF4444, 0xFFF87171);
        DARK.put(0xFFDC2626, 0xFFF87171);
        DARK.put(0xFFDCFCE7, 0xFF052E16);
        DARK.put(0xFF166534, 0xFF86EFAC);
        DARK.put(0xFF16A34A, 0xFF4ADE80);
        DARK.put(0xFF15803D, 0xFF4ADE80);
        DARK.put(0xFFFFEDD5, 0xFF431407);
        DARK.put(0xFFEA580C, 0xFFFB923C);
        DARK.put(0xFFFCE7F3, 0xFF500724);
        DARK.put(0xFFD97706, 0xFFFBBF24);
    }

    private UiColors() {
    }

    public static boolean isNight() {
        int mode = AppCompatDelegate.getDefaultNightMode();
        if (mode == AppCompatDelegate.MODE_NIGHT_YES) return true;
        if (mode == AppCompatDelegate.MODE_NIGHT_NO) return false;
        int ui = Resources.getSystem().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return ui == Configuration.UI_MODE_NIGHT_YES;
    }

    /** @param light màu ARGB của giao diện sáng (ví dụ 0xFFFFFFFF) */
    public static int c(int light) {
        if (!isNight()) return light;
        Integer dark = DARK.get(light);
        return dark != null ? dark : light;
    }
}
