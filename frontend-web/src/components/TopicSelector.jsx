import { useState, useEffect, useMemo } from "react";
import { ArrowRight, Dice5 } from "lucide-react";
import api from "../api/api";
import FilterBar from "./FilterBar";
import { TopicIcon } from "../utils/topicIcons";

export default function TopicSelector({ onSelectTopic, onSelectRandom }) {
  const [topics, setTopics] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    api
      .get("/topics", { signal: controller.signal })
      .then((response) => setTopics(response.data?.result || []))
      .catch((error) => {
        if (error.code === "ERR_CANCELED") return;
        setLoadError(error.response?.data?.message || "Không thể tải danh sách chủ đề.");
        setTopics([]);
      });

    return () => controller.abort();
  }, []);

  const filteredTopics = useMemo(() => {
    if (!topics) return [];
    if (!searchTerm.trim()) return topics;
    return topics.filter((t) =>
      t.title.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [topics, searchTerm]);

  if (topics === null) {
    return (
      <div className="text-center py-20 text-gray-400 dark:text-gray-500 text-sm">
        <div className="inline-block w-9 h-9 border-3 border-[#58cc02] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="font-medium">Đang tải danh sách chủ đề...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[900px] mx-auto text-left">
      {/* FEATURED: RANDOM DAILY SET */}
      <button
        onClick={onSelectRandom}
        className="w-full mb-6 px-4 py-3 sm:px-5 rounded-3xl border-2 border-study-feature bg-study-feature hover:bg-study-feature-hover hover:border-study-feature-hover dark:border-[#58cc02] dark:bg-[#58cc02]/10 dark:hover:bg-[#58cc02]/15 dark:hover:border-[#4cb001] shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-between gap-4 group"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#58cc02] text-study-action-ink dark:text-white">
            <Dice5 aria-hidden="true" className="h-6 w-6" />
          </div>
          <span className="text-left text-base font-bold text-study-feature-ink dark:text-white">
            Luyện từ ngẫu nhiên
          </span>
        </div>
        <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-study-feature-accent dark:text-[#58cc02]" />
      </button>

      {/* SEARCH INPUT */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <p className="text-xs text-gray-600 dark:text-gray-400">
          {filteredTopics.length} chủ đề có sẵn
        </p>

        <FilterBar
          search={{ label: "Chủ đề ôn tập", placeholder: "Tìm kiếm chủ đề…", value: searchTerm, onChange: setSearchTerm }}
          className="w-full sm:w-72"
        />
      </div>

      {/* TOPICS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
        {filteredTopics.map((topic) => {
          return (
            <button
              key={topic.id}
              onClick={() => onSelectTopic(topic)}
              className="p-4 rounded-2xl border border-data-divider bg-study-surface dark:bg-gray-800 hover:border-[#58cc02] dark:hover:border-[#58cc02] shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between gap-3 group text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-study-muted dark:bg-gray-700/80 group-hover:bg-[#58cc02]/15 flex items-center justify-center p-2 shrink-0 group-hover:scale-110 transition-transform">
                  <TopicIcon topicName={topic.title} className="w-7 h-7 object-contain" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-black text-sm text-gray-950 dark:text-white group-hover:text-[#1c7400] dark:group-hover:text-[#58cc02] transition-colors truncate">
                    {topic.title}
                  </h4>
                  <span className="text-[11px] text-gray-600 dark:text-gray-400 font-bold flex items-center gap-1">
                    <span>10 từ mỗi lượt</span>
                  </span>
                </div>
              </div>

              <span className="shrink-0 text-study-secondary dark:text-gray-600 group-hover:text-[#1c7400] dark:group-hover:text-[#58cc02] group-hover:translate-x-1 transition-all text-sm font-bold">
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </span>
            </button>
          );
        })}
      </div>

      {loadError && (
        <p className="text-sm text-red-500 dark:text-red-400 text-center mt-6">{loadError}</p>
      )}

      {filteredTopics.length === 0 && !loadError && (
        <div className="text-center py-12 text-gray-400 dark:text-gray-500">
          <p className="text-sm">Không tìm thấy chủ đề nào khớp với từ khóa "{searchTerm}"</p>
        </div>
      )}
    </div>
  );
}