import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Check, Clipboard, Layers, Sparkles, Volume2, X } from "lucide-react";
import SearchIcon from "../components/SearchIcon";
import MainLayout from "../layouts/MainLayout";
import api from "../api/api";
import { playAudio } from "../utils/audio";
const DICTIONARY_REQUEST_TIMEOUT_MS = 35000;
const SUGGESTED_WORDS = [{
  word: "opportunity",
  label: "Cơ hội"
}, {
  word: "resilience",
  label: "Kiên cường"
}, {
  word: "delicious",
  label: "Ngon miệng"
}, {
  word: "knowledge",
  label: "Tri thức"
}, {
  word: "journey",
  label: "Hành trình"
}, {
  word: "challenge",
  label: "Thử thách"
}, {
  word: "efficient",
  label: "Hiệu quả"
}, {
  word: "curious",
  label: "Tò mò"
}];
function speak(text) {
  playAudio(text);
}
export default function DictionaryPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [search, setSearch] = useState(null);
  const currentSearch = query.trim() && search?.query === query.trim() ? search : null;
  const results = currentSearch?.results ?? [];
  const searchSource = currentSearch?.source ?? "";
  const searchedQuery = currentSearch?.query ?? "";
  const loading = Boolean(query.trim() && !currentSearch);
  const [copiedWord, setCopiedWord] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    if (!debouncedQuery) return;
    const controller = new AbortController();
    api.get("/words/search", {
      params: {
        q: debouncedQuery
      },
      signal: controller.signal,
      timeout: DICTIONARY_REQUEST_TIMEOUT_MS
    }).then(res => {
      if (controller.signal.aborted) return;
      setSearch({
        query: debouncedQuery,
        results: res.data?.result || [],
        source: res.data?.message || ""
      });
    }).catch(error => {
      if (controller.signal.aborted) return;
      setSearch({
        query: debouncedQuery,
        results: [],
        source: "",
        error: error.response?.status === 404 ? null : (error.response?.data?.message || "Không thể kết nối từ điển. Vui lòng thử lại.")
      });
    });
    return () => controller.abort();
  }, [debouncedQuery]);
  const handleCopy = async word => {
    if (!navigator.clipboard) return;
    try { await navigator.clipboard.writeText(word); }
    catch { return; }
    setCopiedWord(word);
    setTimeout(() => setCopiedWord(null), 1800);
  };
  const handleSelectWord = word => {
    setQuery(word);
  };
  return <MainLayout>
      <div className="w-full max-w-[880px] mx-auto py-2 sm:py-4">
        <h1 className="sr-only">Tra cứu từ điển</h1>


        <div className="relative mb-6">
          <div className="relative flex items-center">
            <SearchIcon className="pointer-events-none absolute left-4 h-5 w-5 text-sky-600 dark:text-sky-400" />

            <input type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder="Tra từ Anh-Việt, Việt-Anh" className="w-full pl-12 pr-12 py-3.5 sm:py-4 rounded-2xl border-2 border-gray-200 dark:border-gray-700
                         bg-study-surface dark:bg-gray-800 text-base sm:text-lg font-bold text-gray-900 dark:text-white
                         placeholder:text-slate-600 dark:placeholder:text-gray-500 placeholder:font-normal
                         focus:outline-none focus:border-slate-500 dark:focus:border-[#58cc02]
                         shadow-xs transition-all"  />

            {query && <button type="button" onClick={() => {
            setQuery("");
            setSearch(null);
          }} className="absolute right-4 w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 dark:text-gray-400 flex items-center justify-center text-xs font-bold transition-all cursor-pointer" title="Xóa tìm kiếm">
                <X aria-hidden="true" size={16} />
              </button>}
          </div>
        </div>


        {!query && <div className="mb-8">
            <p className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-1.5">
              <Sparkles aria-hidden="true" className="h-4 w-4 text-amber-600 dark:text-amber-400" /> Từ vựng gợi ý hôm nay
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SUGGESTED_WORDS.map(item => <button key={item.word} type="button" onClick={() => handleSelectWord(item.word)} className="p-3 rounded-2xl bg-study-surface dark:bg-gray-800 border border-data-divider hover:border-[#58cc02] dark:hover:border-[#58cc02] text-left transition-all group cursor-pointer shadow-2xs active:scale-95">
                  <p className="text-sm font-black text-gray-900 dark:text-white group-hover:text-[#58cc02] transition-colors truncate">
                    {item.word}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-gray-400 truncate mt-0.5">
                    {item.label}
                  </p>
                </button>)}
            </div>
          </div>}


        {loading && <div className="text-center py-12">
            <div className="w-9 h-9 border-3 border-[#58cc02] border-t-transparent rounded-full animate-spin mb-3 inline-block" />
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-semibold">
              Đang tra cứu từ điển...
            </p>
          </div>}


        {!loading && currentSearch?.error && <p role="alert" className="rounded-2xl border border-rose-300 p-4 text-rose-700 dark:border-rose-800 dark:text-rose-300">{currentSearch.error}</p>}
        {!loading && !currentSearch?.error && searchedQuery && results.length === 0 && <div className="p-8 rounded-3xl bg-study-surface dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 text-center shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-700/80 text-2xl flex items-center justify-center mx-auto mb-3">
              <SearchIcon className="h-7 w-7 text-sky-600 dark:text-sky-400" />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-1">
              Không tìm thấy kết quả cho "{searchedQuery}"
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto leading-relaxed">
              Hãy kiểm tra lại chính tả hoặc thử tìm kiếm với dạng từ nguyên thể (ví dụ: <em>run</em> thay vì <em>running</em>).
            </p>
          </div>}


        {!loading && results.length > 0 && <div>
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Tìm thấy {results.length} kết quả
              </span>
              {searchSource && <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#58cc02]/10 text-[#58cc02] border border-[#58cc02]/20">
                  {searchSource}
                </span>}
            </div>

            <div className="space-y-4">
              {results.map((item, idx) => {
            const isCopied = copiedWord === item.word;
            return <div key={item.id ?? `${item.word}-${idx}`} className="p-5 sm:p-6 rounded-3xl bg-study-surface dark:bg-gray-800 border border-data-divider hover:border-[#58cc02] dark:hover:border-[#58cc02] shadow-xs hover:shadow-md transition-all text-left group">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-3 flex-wrap mb-1.5">
                          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                            {item.word}
                          </h2>

                          {item.pronunciation && <span className="text-xs sm:text-sm font-mono text-[#58cc02] font-bold px-2.5 py-0.5 rounded-lg bg-[#58cc02]/10 border border-[#58cc02]/20">
                              {item.pronunciation}
                            </span>}

                          {item.part_of_speech && <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                              {item.part_of_speech}
                            </span>}

                          {item.isExternal && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                              Online MW
                            </span>}
                        </div>
                      </div>


                      <button type="button" onClick={() => speak(item.word)} aria-label={`Nghe phát âm từ ${item.word}`} title="Nghe phát âm" className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700/80 hover:bg-[#58cc02] text-gray-600 dark:text-gray-300 hover:text-white flex items-center justify-center text-xl shrink-0 transition-all active:scale-90 shadow-2xs cursor-pointer group-hover:bg-[#58cc02]/10 group-hover:text-[#58cc02]">
                        <Volume2 aria-hidden="true" size={22} />
                      </button>
                    </div>


                    <div className="p-3.5 sm:p-4 rounded-2xl bg-gray-100/80 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-700 mb-4">
                      <p className="text-xs uppercase font-extrabold text-gray-400 dark:text-gray-500 mb-1">
                        Nghĩa tiếng Việt
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-gray-800 dark:text-gray-100 leading-relaxed">
                        {item.meaning_vi}
                      </p>
                    </div>


                    {Array.isArray(item.senses) && item.senses.length > 0 && <div className="p-3.5 sm:p-4 rounded-2xl bg-gray-50 dark:bg-gray-900/40 border border-gray-200/80 dark:border-gray-700 mb-4">
                        <p className="text-xs uppercase font-extrabold text-gray-400 dark:text-gray-500 mb-2">
                          Các nghĩa theo ngữ cảnh
                        </p>
                        <ul className="data-list">
                          {item.senses.map(s => <li key={`${s.pos || ""}:${s.meaning_vi}:${s.topic_title || ""}`} className="flex items-start gap-2 py-1.5 text-sm">
                              {s.pos && <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-[11px] font-bold text-gray-500 dark:text-gray-300">
                                  {s.pos}
                                </span>}
                              <span className="text-gray-700 dark:text-gray-200 leading-relaxed">
                                {s.meaning_vi}
                                {s.topic_title && <span className="ml-1.5 text-[11px] font-bold text-[#58cc02]/80">
                                    · {s.topic_title}
                                  </span>}
                              </span>
                            </li>)}
                        </ul>
                      </div>}


                    <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-700/60 flex-wrap">
                      <button type="button" onClick={() => speak(item.word)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700/70 hover:bg-[#58cc02]/10 hover:text-[#58cc02] dark:hover:text-[#58cc02] transition-colors cursor-pointer">
                        <Volume2 aria-hidden="true" size={15} />
                        <span>Nghe lại</span>
                      </button>

                      <button type="button" onClick={() => handleCopy(item.word)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700/70 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors cursor-pointer">
                        {isCopied ? <Check aria-hidden="true" size={15} /> : <Clipboard aria-hidden="true" size={15} />}
                        <span>{isCopied ? "Đã sao chép!" : "Sao chép từ"}</span>
                      </button>

                      <Link to="/review" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700/70 hover:bg-[#58cc02]/10 hover:text-[#58cc02] dark:hover:text-[#58cc02] transition-colors">
                        <Layers aria-hidden="true" size={15} />
                        <span>Vào ôn tập từ vựng</span>
                      </Link>
                    </div>
                  </div>;
          })}
            </div>
          </div>}
      </div>
    </MainLayout>;
}
