package com.els.app.network;

import androidx.annotation.NonNull;

import com.els.app.data.remote.dto.response.ApiResponse;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Callback dùng chung: tự bóc lớp bọc { code, message, result } của backend.
 * code == "1000" là thành công (xem backend/src/common/api-response.js).
 * Các hàm onSuccess/onError luôn chạy trên UI thread.
 *
 * Màn nào cần biết mã lỗi nghiệp vụ thì override onErrorWithCode (mặc định gọi onError).
 */
public abstract class ApiCallback<T> implements Callback<ApiResponse<T>> {

    /** Mã giả cho lỗi mạng / timeout / không đọc được JSON. */
    public static final String CODE_NETWORK = "NETWORK";

    public abstract void onSuccess(T result);

    public abstract void onError(String message);

    /** code: mã nghiệp vụ của backend (vd "7001"), CODE_NETWORK, hoặc null nếu không rõ. */
    public void onErrorWithCode(String code, String message) {
        onError(message);
    }

    @Override
    public void onResponse(@NonNull Call<ApiResponse<T>> call,
                           @NonNull Response<ApiResponse<T>> response) {
        ApiResponse<T> body = response.body();
        if (response.isSuccessful() && body != null && "1000".equals(body.getCode())) {
            onSuccess(body.getResult());
            return;
        }

        String message = "Đã xảy ra lỗi (" + response.code() + ")";
        String code = null;
        try {
            if (body != null) {
                if (body.getMessage() != null) message = body.getMessage();
                code = body.getCode();
            } else if (response.errorBody() != null) {
                JsonObject obj = new JsonParser()
                        .parse(response.errorBody().string()).getAsJsonObject();
                if (obj.has("message") && !obj.get("message").isJsonNull()) {
                    message = obj.get("message").getAsString();
                }
                if (obj.has("code") && !obj.get("code").isJsonNull()) {
                    code = obj.get("code").getAsString();
                }
            }
        } catch (Exception ignored) {
            // giữ message mặc định
        }
        onErrorWithCode(code, message);
    }

    @Override
    public void onFailure(@NonNull Call<ApiResponse<T>> call, @NonNull Throwable t) {
        if (call.isCanceled()) return;
        android.util.Log.e("ApiCallback", "FAIL " + call.request().method() + " "
                + call.request().url(), t);
        onErrorWithCode(CODE_NETWORK, "Không kết nối được máy chủ. Kiểm tra mạng và BASE_URL.");
    }
}