package com.els.app.util;

import com.els.app.BuildConfig;
import org.json.JSONObject;
import org.json.JSONArray;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class ExamPolicy {
    private static final JSONObject POLICY;
    static {
        try { POLICY = new JSONObject(BuildConfig.EXAM_QUESTION_POLICY); }
        catch (Exception error) { throw new ExceptionInInitializerError(error); }
    }
    private ExamPolicy() { }
    public static int minCount() { return POLICY.optInt("minQuestions"); }
    public static int maxCount() { return POLICY.optInt("maxQuestions"); }
    public static int maxDuration() { return POLICY.optInt("maxDurationMinutes"); }
    public static Map<String, Integer> distribution(int count) {
        if (count < minCount() || count > maxCount()) throw new IllegalArgumentException("Số câu phải từ " + minCount() + " đến " + maxCount());
        JSONArray types = POLICY.optJSONArray("types");
        JSONObject ratios = POLICY.optJSONObject("ratios");
        Map<String, Integer> result = new LinkedHashMap<>();
        List<String> order = new ArrayList<>();
        int remaining = count;
        for (int i = 0; i < types.length(); i++) {
            String type = types.optString(i);
            int quantity = count * ratios.optInt(type) / 100;
            result.put(type, quantity);
            order.add(type);
            remaining -= quantity;
        }
        order.sort((a, b) -> Integer.compare(count * ratios.optInt(b) % 100, count * ratios.optInt(a) % 100));
        for (String type : order) {
            if (remaining-- <= 0) break;
            result.put(type, result.get(type) + 1);
        }
        return result;
    }
    public static int minimumMinutes(int count) {
        int seconds = 0;
        JSONObject weights = POLICY.optJSONObject("secondsPerQuestion");
        for (Map.Entry<String, Integer> entry : distribution(count).entrySet()) seconds += entry.getValue() * weights.optInt(entry.getKey());
        return (int) Math.ceil(seconds / 60.0);
    }
    public static String summary(int count) {
        StringBuilder text = new StringBuilder();
        JSONObject labels = POLICY.optJSONObject("labels");
        for (Map.Entry<String, Integer> entry : distribution(count).entrySet()) text.append(labels.optString(entry.getKey())).append(": ").append(entry.getValue()).append(" câu\n");
        return text.append("Tối thiểu ").append(minimumMinutes(count)).append(" phút.").toString();
    }
}
