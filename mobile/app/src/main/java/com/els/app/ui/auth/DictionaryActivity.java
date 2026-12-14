package com.els.app.ui.auth;

import com.els.app.util.UiColors;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.TextWatcher;
import android.text.style.StyleSpan;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.els.app.BuildConfig;
import com.els.app.R;
import com.els.app.data.remote.api.LearningApiService;
import com.els.app.data.remote.dto.ApiModels;
import com.els.app.data.remote.dto.response.ApiResponse;
import com.els.app.network.ApiCallback;
import com.els.app.network.RetrofitClient;
import com.els.app.util.Speaker;
import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.textfield.TextInputEditText;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

import retrofit2.Call;

public class DictionaryActivity extends AppCompatActivity {

    private static final int MAX_RECENT_WORDS = 3;
    private static final long SEARCH_DELAY = 400L;
    private static final int MAX_QUERY_LENGTH = 50;
    private static final int MAX_QUERY_WORDS = 4;
    private static final int DAILY_WORD_COUNT = 4;

    private static final String PREF_NAME = "dictionary_preferences";
    private static final String KEY_RECENT_WORDS = "recent_words";

    // Cùng danh sách SUGGESTED_WORDS của DictionaryPage.jsx (web)
    private static final String[][] SUGGESTED_WORDS = {
            {"opportunity", "Cơ hội"},
            {"resilience", "Kiên cường"},
            {"delicious", "Ngon miệng"},
            {"knowledge", "Tri thức"},
            {"journey", "Hành trình"},
            {"challenge", "Thử thách"},
            {"efficient", "Hiệu quả"},
            {"curious", "Tò mò"}
    };

    // Views
    private TextInputEditText edtSearch;

    private View layoutDailyWords;
    private LinearLayout layoutDailyWordItems;
    private View layoutRecent;
    private View cardResult;
    private View layoutNotFound;

    private TextView tvResultWord;
    private TextView tvResultPhonetic;
    private TextView tvResultMeaning;

    private View btnBack;
    private ImageButton btnSpeak;
    private ImageButton btnSave;
    private MaterialButton btnAddToVocab;

    private RecyclerView rvRecentSearches;
    private BottomNavigationView bottomNav;

    // Data
    private final List<String> recentWords = new ArrayList<>();

    private RecentSearchAdapter recentSearchAdapter;

    private LearningApiService api;
    private Speaker speaker;

    private ApiModels.WordDto currentWord;

    private Call<ApiResponse<List<ApiModels.WordDto>>> currentCall;

    // Realtime search
    private final Handler searchHandler = new Handler(Looper.getMainLooper());

    private int searchRequestId = 0;

    private final Runnable searchRunnable = () -> {
        if (edtSearch == null || isFinishing() || isDestroyed()) {
            return;
        }

        String query = getSearchText();

        if (!query.isEmpty()) {
            performSearch(query);
        } else {
            cancelCurrentSearch();
            currentWord = null;
            showRecentState();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_dictionary);
        setupWindowInsets();

        initViews();

        api = RetrofitClient.create(
                this,
                LearningApiService.class
        );

        speaker = new Speaker(this);

        loadRecentSearches();
        setupRecentSearchList();
        setupDailyWords();
        setupListeners();
        setupBottomNav();

        showRecentState();
    }

    private void setupWindowInsets() {
        View mainView = findViewById(R.id.main);

        if (mainView == null) {
            return;
        }

        ViewCompat.setOnApplyWindowInsetsListener(
                mainView,
                (view, windowInsets) -> {

                    Insets systemBars = windowInsets.getInsets(
                            WindowInsetsCompat.Type.systemBars()
                    );

                    view.setPadding(
                            systemBars.left,
                            systemBars.top,
                            systemBars.right,
                            0
                    );

                    return windowInsets;
                }
        );
    }

    private void initViews() {
        btnBack = findViewById(R.id.btnBack);

        edtSearch = findViewById(R.id.edtSearch);

        layoutDailyWords = findViewById(R.id.layoutDailyWords);
        layoutDailyWordItems = findViewById(R.id.layoutDailyWordItems);
        layoutRecent = findViewById(R.id.layoutRecent);
        cardResult = findViewById(R.id.cardResult);
        layoutNotFound = findViewById(R.id.layoutNotFound);

        tvResultWord = findViewById(R.id.tvResultWord);
        tvResultPhonetic = findViewById(R.id.tvResultPhonetic);
        tvResultMeaning = findViewById(R.id.tvResultMeaning);

        btnSpeak = findViewById(R.id.btnSpeak);
        btnSave = findViewById(R.id.btnSave);
        btnAddToVocab = findViewById(R.id.btnAddToVocab);

        rvRecentSearches = findViewById(R.id.rvRecentSearches);
        bottomNav = findViewById(R.id.bottomNav);
    }

    // ---------------------------------------------------------
    // DAILY SUGGESTED WORDS (Từ vựng gợi ý hôm nay)
    // ---------------------------------------------------------

    /**
     * Đổ 4 từ gợi ý của hôm nay vào layoutDailyWordItems.
     * Bộ từ xoay vòng theo ngày trong năm nên mỗi ngày một bộ khác.
     */
    private void setupDailyWords() {
        float density = getResources().getDisplayMetrics().density;
        layoutDailyWordItems.removeAllViews();

        int dayOfYear = Calendar.getInstance().get(Calendar.DAY_OF_YEAR);
        int start = (dayOfYear * DAILY_WORD_COUNT) % SUGGESTED_WORDS.length;

        for (int k = 0; k < DAILY_WORD_COUNT; k++) {
            String[] item = SUGGESTED_WORDS[(start + k) % SUGGESTED_WORDS.length];
            final String word = item[0];

            CardView card = new CardView(this);
            LinearLayout.LayoutParams cardParams = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
            );
            cardParams.topMargin = (int) (8 * density);
            card.setLayoutParams(cardParams);
            card.setRadius(14 * density);
            card.setCardElevation(2 * density);
            card.setCardBackgroundColor(UiColors.c(0xFFFFFFFF));

            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(
                    (int) (16 * density),
                    (int) (12 * density),
                    (int) (16 * density),
                    (int) (12 * density)
            );

            TextView tvWord = new TextView(this);
            tvWord.setText(word);
            tvWord.setTextColor(UiColors.c(0xFF0F172A));
            tvWord.setTextSize(15);
            tvWord.setLayoutParams(new LinearLayout.LayoutParams(
                    0,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    1f
            ));

            TextView tvLabel = new TextView(this);
            tvLabel.setText(item[1]);
            tvLabel.setTextColor(UiColors.c(0xFF94A3B8));
            tvLabel.setTextSize(13);

            row.addView(tvWord);
            row.addView(tvLabel);
            card.addView(row);

            card.setOnClickListener(v -> {
                edtSearch.setText(word);
                edtSearch.setSelection(word.length());

                searchHandler.removeCallbacks(searchRunnable);
                performSearch(word);
            });

            layoutDailyWordItems.addView(card);
        }
    }

    // ---------------------------------------------------------
    // RECENT SEARCHES
    // ---------------------------------------------------------

    private void loadRecentSearches() {
        SharedPreferences preferences =
                getSharedPreferences(PREF_NAME, MODE_PRIVATE);

        String savedWords = preferences.getString(
                KEY_RECENT_WORDS,
                ""
        );

        recentWords.clear();

        if (savedWords == null || savedWords.trim().isEmpty()) {
            return;
        }

        String[] words = savedWords.split("\\|");

        for (String word : words) {
            if (word != null && !word.trim().isEmpty()) {
                recentWords.add(word.trim());

                if (recentWords.size() >= MAX_RECENT_WORDS) {
                    break;
                }
            }
        }
    }

    private void saveRecentSearches() {
        StringBuilder builder = new StringBuilder();

        for (String word : recentWords) {
            if (builder.length() > 0) {
                builder.append("|");
            }

            builder.append(word);
        }

        getSharedPreferences(PREF_NAME, MODE_PRIVATE)
                .edit()
                .putString(KEY_RECENT_WORDS, builder.toString())
                .apply();
    }

    private void setupRecentSearchList() {
        recentSearchAdapter = new RecentSearchAdapter(
                recentWords,
                word -> {
                    if (word == null || word.trim().isEmpty()) {
                        return;
                    }

                    edtSearch.setText(word);
                    edtSearch.setSelection(word.length());

                    searchHandler.removeCallbacks(searchRunnable);
                    performSearch(word);
                }
        );

        rvRecentSearches.setLayoutManager(
                new LinearLayoutManager(this)
        );

        rvRecentSearches.setAdapter(recentSearchAdapter);
    }

    private void addToRecentSearches(String word) {
        if (word == null || word.trim().isEmpty()) {
            return;
        }

        String normalizedWord = word.trim();

        for (int i = 0; i < recentWords.size(); i++) {
            if (recentWords.get(i).equalsIgnoreCase(normalizedWord)) {
                recentWords.remove(i);
                break;
            }
        }

        recentWords.add(0, normalizedWord);

        while (recentWords.size() > MAX_RECENT_WORDS) {
            recentWords.remove(recentWords.size() - 1);
        }

        saveRecentSearches();

        if (recentSearchAdapter != null) {
            recentSearchAdapter.updateData(recentWords);
        }
    }

    // ---------------------------------------------------------
    // SEARCH
    // ---------------------------------------------------------

    private void setupListeners() {
        edtSearch.setFilters(new android.text.InputFilter[]{
                new android.text.InputFilter.LengthFilter(MAX_QUERY_LENGTH)});

        btnBack.setOnClickListener(v -> finish());

        // Realtime search with debounce
        edtSearch.addTextChangedListener(new TextWatcher() {

            @Override
            public void beforeTextChanged(
                    CharSequence s,
                    int start,
                    int count,
                    int after
            ) {
            }

            @Override
            public void onTextChanged(
                    CharSequence s,
                    int start,
                    int before,
                    int count
            ) {
                searchHandler.removeCallbacks(searchRunnable);

                String query = s == null ? "" : s.toString().trim();

                if (query.isEmpty()) {
                    cancelCurrentSearch();
                    currentWord = null;
                    showRecentState();
                    return;
                }

                searchHandler.postDelayed(
                        searchRunnable,
                        SEARCH_DELAY
                );
            }

            @Override
            public void afterTextChanged(Editable s) {
            }
        });

        // Search when pressing the keyboard search button
        edtSearch.setOnEditorActionListener(
                (TextView v, int actionId, KeyEvent event) -> {

                    boolean isSearchAction =
                            actionId == EditorInfo.IME_ACTION_SEARCH
                                    || actionId == EditorInfo.IME_ACTION_DONE;

                    boolean isEnter =
                            event != null
                                    && event.getKeyCode() == KeyEvent.KEYCODE_ENTER
                                    && event.getAction() == KeyEvent.ACTION_DOWN;

                    if (isSearchAction || isEnter) {
                        searchHandler.removeCallbacks(searchRunnable);
                        performSearch(getSearchText());
                        return true;
                    }

                    return false;
                }
        );

        btnSpeak.setOnClickListener(v -> {
            String word = tvResultWord.getText().toString().trim();

            if (!word.isEmpty() && speaker != null) {
                speaker.speak(word);
            }
        });

        btnSave.setOnClickListener(v ->
                Toast.makeText(
                        this,
                        "Tính năng yêu thích sẽ bổ sung sau",
                        Toast.LENGTH_SHORT
                ).show()
        );

        // Backend chưa có endpoint thêm từ vào flashcard -> ẩn nút
        if (btnAddToVocab != null) {
            btnAddToVocab.setVisibility(View.GONE);
        }
    }

    private String getSearchText() {
        if (edtSearch.getText() == null) {
            return "";
        }

        return edtSearch.getText()
                .toString()
                .trim();
    }

    private void cancelCurrentSearch() {
        searchRequestId++;

        if (currentCall != null) {
            currentCall.cancel();
            currentCall = null;
        }
    }

    private void performSearch(String rawQuery) {

        // Chuẩn hóa giống backend: bỏ khoảng trắng thừa
        final String query = rawQuery == null
                ? ""
                : rawQuery.trim().replaceAll("\\s+", " ");

        if (query.isEmpty()) {
            cancelCurrentSearch();
            currentWord = null;
            showRecentState();
            return;
        }

        if (query.length() > MAX_QUERY_LENGTH || query.split(" ").length > MAX_QUERY_WORDS) {
            cancelCurrentSearch();
            currentWord = null;
            showMessageState("✂️", "Từ khóa quá dài",
                    "Chỉ tra một từ hoặc cụm ngắn (tối đa " + MAX_QUERY_WORDS
                            + " từ, " + MAX_QUERY_LENGTH + " ký tự)");
            return;
        }

        // Vô hiệu hóa request trước đó
        searchRequestId++;
        final int requestId = searchRequestId;

        if (currentCall != null) {
            currentCall.cancel();
            currentCall = null;
        }

        currentCall = api.searchWords(query);

        currentCall.enqueue(new ApiCallback<List<ApiModels.WordDto>>() {

            @Override
            public void onSuccess(List<ApiModels.WordDto> results) {
                if (requestId != searchRequestId || isFinishing() || isDestroyed()) return;
                currentCall = null;

                // Gom theo từ (không phân biệt hoa/thường), giữ thứ tự backend trả về.
                // Tra ngược Việt–Anh sẽ có nhiều từ khác nhau, mỗi từ nhiều nghĩa.
                LinkedHashMap<String, List<ApiModels.WordDto>> groups = new LinkedHashMap<>();
                if (results != null) {
                    for (ApiModels.WordDto item : results) {
                        if (item == null || item.getWord() == null
                                || item.getWord().trim().isEmpty()) continue;
                        String key = item.getWord().trim().toLowerCase(Locale.ROOT);
                        List<ApiModels.WordDto> g = groups.get(key);
                        if (g == null) {
                            g = new ArrayList<>();
                            groups.put(key, g);
                        }
                        g.add(item);
                    }
                }

                if (groups.isEmpty()) {
                    currentWord = null;
                    showNotFoundState();
                    return;
                }
                showWordGroups(groups, query);
            }

            @Override
            public void onErrorWithCode(String code, String message) {
                if (requestId != searchRequestId || isFinishing() || isDestroyed()) return;
                currentCall = null;
                currentWord = null;

                if (BuildConfig.CODE_WORD_NOT_FOUND.equals(code)) {
                    showNotFoundState();
                } else if (BuildConfig.CODE_DICTIONARY_QUERY_REQUIRED.equals(code)
                        || BuildConfig.CODE_DICTIONARY_QUERY_TOO_LONG.equals(code)
                        || BuildConfig.CODE_DICTIONARY_QUERY_TOO_MANY_WORDS.equals(code)) {
                    showMessageState("✂️", "Từ khóa chưa hợp lệ", message);
                } else if (ApiCallback.CODE_NETWORK.equals(code)) {
                    showMessageState("📡", "Không kết nối được máy chủ",
                            "Kiểm tra mạng rồi thử lại");
                } else {
                    showMessageState("⚠️", "Không tra cứu được", message);
                }
            }

            @Override
            public void onError(String message) {
                // Đã xử lý ở onErrorWithCode
            }
        });
    }

    // ---------------------------------------------------------
    // XỬ LÝ DẤU TIẾNG VIỆT
    // ---------------------------------------------------------

    /** Chữ thường, chuẩn hóa NFC để so sánh chuỗi có dấu. */
    private static String lowerNfc(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s.trim(), Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
    }

    /** Bỏ dấu, đổi đ thành d, chữ thường. */
    private static String fold(String s) {
        String n = Normalizer.normalize(lowerNfc(s), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return n.replace('đ', 'd');
    }

    /** Từ khóa có chứa dấu tiếng Việt (hoặc chữ đ) hay không. */
    private static boolean hasVietnameseAccents(String query) {
        return !fold(query).equals(lowerNfc(query));
    }

    // ---------------------------------------------------------
    // HIỂN THỊ NGHĨA
    // ---------------------------------------------------------

    /** "(loại từ) nghĩa · chủ đề" */
    private static String formatSense(String pos, String meaning, String topic) {
        StringBuilder sb = new StringBuilder();
        if (pos != null && !pos.trim().isEmpty()) {
            sb.append("(").append(pos.trim()).append(") ");
        }
        sb.append(meaning.trim());
        if (topic != null && !topic.trim().isEmpty()) {
            sb.append(" · ").append(topic.trim());
        }
        return sb.toString();
    }

    /**
     * Các dòng nghĩa của một nhóm từ: ưu tiên nghĩa khớp từ khóa (senses).
     * mustContain khác null: chỉ giữ nghĩa chứa đúng chuỗi có dấu đó (nếu có).
     */
    private static List<String> senseLines(List<ApiModels.WordDto> items, String mustContain) {
        LinkedHashSet<String> exact = new LinkedHashSet<>();
        LinkedHashSet<String> all = new LinkedHashSet<>();

        for (ApiModels.WordDto item : items) {
            List<ApiModels.DictSense> senses = item.getSenses();
            if (senses != null) {
                for (ApiModels.DictSense s : senses) {
                    if (s == null || s.getMeaningVi() == null || s.getMeaningVi().trim().isEmpty())
                        continue;
                    String line = formatSense(s.getPos(), s.getMeaningVi(), s.getTopicTitle());
                    all.add(line);
                    if (mustContain != null && lowerNfc(s.getMeaningVi()).contains(mustContain)) {
                        exact.add(line);
                    }
                }
            }
            // Không có senses: dùng nghĩa của cả từ
            if ((senses == null || senses.isEmpty())
                    && item.getMeaningVi() != null && !item.getMeaningVi().trim().isEmpty()) {
                String line = formatSense(item.getPartOfSpeech(), item.getMeaningVi(), null);
                all.add(line);
                if (mustContain != null && lowerNfc(item.getMeaningVi()).contains(mustContain)) {
                    exact.add(line);
                }
            }
        }
        return new ArrayList<>(!exact.isEmpty() ? exact : all);
    }

    /** Nhóm từ có ít nhất một nghĩa chứa đúng chuỗi có dấu. */
    private static boolean groupMatchesAccent(List<ApiModels.WordDto> items, String accented) {
        for (ApiModels.WordDto item : items) {
            if (item.getSenses() != null) {
                for (ApiModels.DictSense s : item.getSenses()) {
                    if (s != null && lowerNfc(s.getMeaningVi()).contains(accented)) return true;
                }
            }
            if (lowerNfc(item.getMeaningVi()).contains(accented)) return true;
        }
        return false;
    }

    private static void appendBold(SpannableStringBuilder sb, String text) {
        int start = sb.length();
        sb.append(text);
        sb.setSpan(new StyleSpan(Typeface.BOLD), start, sb.length(),
                Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }

    /** Một từ trong danh sách tra ngược: từ in đậm + phiên âm, bên dưới là từng nghĩa. */
    private void appendGroup(SpannableStringBuilder sb, List<ApiModels.WordDto> g, String accented) {
        ApiModels.WordDto first = g.get(0);
        appendBold(sb, "• " + first.getWord().trim());
        String pron = first.getPronunciation();
        if (pron != null && !pron.trim().isEmpty()) {
            sb.append("  ").append(pron.trim());
        }
        sb.append("\n");
        for (String line : senseLines(g, accented)) {
            sb.append("    ").append(line).append("\n");
        }
        sb.append("\n");
    }

    /**
     * Một từ: như cũ (nghĩa + các nghĩa theo ngữ cảnh).
     * Nhiều từ (tra ngược Việt–Anh): liệt kê từng từ kèm từng nghĩa khớp.
     * Gõ có dấu: từ đúng dấu xếp trước, từ chỉ khớp khi bỏ dấu xếp sau, không ẩn kết quả nào.
     */
    private void showWordGroups(LinkedHashMap<String, List<ApiModels.WordDto>> groups,
                                String query) {
        final boolean multi = groups.size() > 1;
        String accented = (multi && hasVietnameseAccents(query)) ? lowerNfc(query) : null;

        List<List<ApiModels.WordDto>> exactGroups = new ArrayList<>();
        List<List<ApiModels.WordDto>> nearGroups = new ArrayList<>();
        for (List<ApiModels.WordDto> g : groups.values()) {
            if (accented == null || groupMatchesAccent(g, accented)) exactGroups.add(g);
            else nearGroups.add(g);
        }
        if (exactGroups.isEmpty()) {          // không từ nào đúng dấu: coi như tra không dấu
            exactGroups.addAll(nearGroups);
            nearGroups.clear();
            accented = null;
        }

        ApiModels.WordDto head = exactGroups.get(0).get(0);
        currentWord = head;

        SpannableStringBuilder sb = new SpannableStringBuilder();

        if (multi) {
            for (List<ApiModels.WordDto> g : exactGroups) {
                appendGroup(sb, g, accented);
            }
            if (!nearGroups.isEmpty()) {
                appendBold(sb, "Gần đúng (khác dấu)");
                sb.append("\n\n");
                for (List<ApiModels.WordDto> g : nearGroups) {
                    appendGroup(sb, g, null);
                }
            }
        } else {
            List<ApiModels.WordDto> g = exactGroups.get(0);
            for (ApiModels.WordDto item : g) {
                String meaning = item.getMeaningVi();
                if (meaning == null || meaning.trim().isEmpty()) continue;
                String pos = item.getPartOfSpeech();
                if (pos != null && !pos.trim().isEmpty()) {
                    sb.append("(").append(pos.trim()).append(") ");
                }
                sb.append(meaning.trim()).append("\n");
            }
            // Các nghĩa theo ngữ cảnh (giống web)
            List<String> senses = senseLines(g, null);
            if (!senses.isEmpty()) {
                if (sb.length() > 0) sb.append("\n");
                appendBold(sb, "Các nghĩa theo ngữ cảnh");
                sb.append("\n");
                for (String line : senses) sb.append("• ").append(line).append("\n");
            }
        }

        showWordResult(head, sb, multi, query, groups.size());
    }

    // ---------------------------------------------------------
    // DISPLAY SEARCH RESULT
    // ---------------------------------------------------------

    private void showWordResult(
            ApiModels.WordDto word,
            CharSequence meanings,
            boolean multi,
            String query,
            int groupCount
    ) {

        if (word == null) {
            showNotFoundState();
            return;
        }

        if (multi) {
            // Tra ngược: tiêu đề là từ khóa người dùng gõ, không lấy từ đầu tiên làm đại diện
            tvResultWord.setText(query);
            tvResultPhonetic.setText(groupCount + " từ tiếng Anh phù hợp");
            btnSpeak.setVisibility(View.GONE);
        } else {
            String wordText = word.getWord() == null ? "" : word.getWord();
            tvResultWord.setText(wordText);

            String pronunciation = word.getPronunciation();
            if (pronunciation == null || pronunciation.trim().isEmpty()) {
                tvResultPhonetic.setText("");
            } else {
                tvResultPhonetic.setText(pronunciation);
            }
            btnSpeak.setVisibility(View.VISIBLE);
        }

        if (meanings == null || meanings.toString().trim().isEmpty()) {
            tvResultMeaning.setText("Chưa có nghĩa tiếng Việt.");
        } else {
            tvResultMeaning.setText(meanings);
        }

        addToRecentSearches(multi ? query : (word.getWord() == null ? "" : word.getWord()));

        showResultState();
    }

    // Chưa tìm gì: hiện "Từ vựng gợi ý hôm nay" + "Tra cứu gần đây" (nếu có)
    private void showRecentState() {
        layoutDailyWords.setVisibility(View.VISIBLE);
        layoutRecent.setVisibility(recentWords.isEmpty() ? View.GONE : View.VISIBLE);
        cardResult.setVisibility(View.GONE);
        layoutNotFound.setVisibility(View.GONE);
    }

    private void showResultState() {
        layoutDailyWords.setVisibility(View.GONE);
        layoutRecent.setVisibility(View.GONE);
        cardResult.setVisibility(View.VISIBLE);
        layoutNotFound.setVisibility(View.GONE);
    }

    private void showNotFoundState() {
        showMessageState("🔍", "Không tìm thấy từ này",
                "Kiểm tra lại chính tả hoặc thử từ khác");
    }

    private void showMessageState(String icon, String title, String hint) {
        ((TextView) layoutNotFound.findViewById(R.id.tvNotFoundIcon)).setText(icon);
        ((TextView) layoutNotFound.findViewById(R.id.tvNotFoundTitle)).setText(title);
        ((TextView) layoutNotFound.findViewById(R.id.tvNotFoundHint)).setText(hint);

        layoutDailyWords.setVisibility(View.GONE);
        layoutRecent.setVisibility(View.GONE);
        cardResult.setVisibility(View.GONE);
        layoutNotFound.setVisibility(View.VISIBLE);
    }

    // ---------------------------------------------------------
    // BOTTOM NAVIGATION
    // ---------------------------------------------------------

    private void setupBottomNav() {

        bottomNav.setOnItemSelectedListener(item -> {

            int itemId = item.getItemId();

            if (itemId == R.id.nav_home) {
                startActivity(new Intent(this, HomeActivity.class));
                finish();
                return true;

            } else if (itemId == R.id.nav_learn) {
                startActivity(new Intent(this, LearnActivity.class));
                finish();
                return true;

            } else if (itemId == R.id.nav_progress) {
                startActivity(new Intent(this, ProgressActivity.class));
                finish();
                return true;

            } else if (itemId == R.id.nav_profile) {
                startActivity(new Intent(this, ProfileActivity.class));
                finish();
                return true;
            }

            return false;
        });
    }

    // ---------------------------------------------------------
    // LIFECYCLE
    // ---------------------------------------------------------

    @Override
    protected void onDestroy() {
        searchHandler.removeCallbacksAndMessages(null);

        if (currentCall != null) {
            currentCall.cancel();
            currentCall = null;
        }

        if (speaker != null) {
            speaker.shutdown();
            speaker = null;
        }

        super.onDestroy();
    }
}