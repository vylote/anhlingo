package com.els.app.util;

import java.util.regex.Pattern;

public final class AuthPolicy {

    private AuthPolicy() { }

    public static final int USERNAME_MIN = 6;
    public static final int PASSWORD_MIN = 8;

    private static final Pattern USERNAME = Pattern.compile("[A-Za-z][A-Za-z0-9]*");
    private static final Pattern PASSWORD = Pattern.compile(
            "^(?=[\\s\\S]*\\p{Lu})(?=[\\s\\S]*\\p{Ll})(?=[\\s\\S]*\\p{Nd})(?=[\\s\\S]*[\\p{P}\\p{S}])");

    public static String checkUsername(String u) {
        if (u == null || u.length() < USERNAME_MIN) {
            return "Tên đăng nhập phải có ít nhất " + USERNAME_MIN + " ký tự";
        }
        if (!USERNAME.matcher(u).matches()) {
            return "Tên đăng nhập phải bắt đầu bằng chữ cái A–Z hoặc a–z, chỉ chứa chữ cái và số";
        }
        return null;
    }

    public static String checkPassword(String p) {
        if (p == null || p.length() < PASSWORD_MIN) {
            return "Mật khẩu phải có ít nhất " + PASSWORD_MIN + " ký tự";
        }
        if (!PASSWORD.matcher(p).find()) {
            return "Mật khẩu phải có chữ hoa, chữ thường, số và ký tự đặc biệt";
        }
        return null;
    }
}