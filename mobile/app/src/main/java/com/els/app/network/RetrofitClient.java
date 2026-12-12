package com.els.app.network;

import android.content.Context;
import android.content.Intent;

import androidx.annotation.NonNull;

import com.els.app.BuildConfig;
import com.els.app.ui.auth.LoginActivity;
import com.els.app.util.SessionManager;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

import okhttp3.Interceptor;
import okhttp3.OkHttpClient;
import okhttp3.Response;
import okhttp3.logging.HttpLoggingInterceptor;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class RetrofitClient {

    private RetrofitClient() {
        /* utility class */
    }

    private static Retrofit retrofit = null;
    private static PersistentCookieJar cookieJar = null;
    private static OkHttpClient httpClient = null;

    public static synchronized Retrofit getClient(Context context) {
        if (retrofit == null) {
            Context app = context.getApplicationContext();
            cookieJar = new PersistentCookieJar(app);

            HttpLoggingInterceptor logging = new HttpLoggingInterceptor();
            logging.setLevel(BuildConfig.DEBUG
                    ? HttpLoggingInterceptor.Level.BODY
                    : HttpLoggingInterceptor.Level.NONE);

            OkHttpClient okHttpClient = new OkHttpClient.Builder()
                    .connectTimeout(15, TimeUnit.SECONDS)
                    .readTimeout(30, TimeUnit.SECONDS)
                    .cookieJar(cookieJar)
                    .addInterceptor(new UnauthorizedInterceptor(app))
                    .addInterceptor(logging)
                    .build();

            retrofit = new Retrofit.Builder()
                    .baseUrl(BuildConfig.BASE_URL)
                    .client(okHttpClient)
                    .addConverterFactory(GsonConverterFactory.create())
                    .build();
            httpClient = okHttpClient;
        }
        return retrofit;
    }

    public static <T> T create(Context context, Class<T> service) {
        return getClient(context).create(service);
    }

    public static synchronized void clearSession() {
        if (httpClient != null) httpClient.dispatcher().cancelAll();
        if (cookieJar != null) cookieJar.clear();
    }


    private static class UnauthorizedInterceptor implements Interceptor {
        private final Context appContext;
        private long lastRedirectAt = 0;

        UnauthorizedInterceptor(Context appContext) {
            this.appContext = appContext;
        }

        @NonNull
        @Override
        public Response intercept(@NonNull Chain chain) throws IOException {
            Response response = chain.proceed(chain.request());
            String path = chain.request().url().encodedPath();

            if (response.code() == 401 && !path.contains("/auth/")) {
                long now = System.currentTimeMillis();
                if (now - lastRedirectAt > 3000) {
                    lastRedirectAt = now;
                    clearSession();
                    new SessionManager(appContext).clear();

                    Intent intent = new Intent(appContext, LoginActivity.class);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                    appContext.startActivity(intent);
                }
            }
            return response;
        }
    }
}
