import TopicLearningPath from "../components/TopicLearningPath";
import LearningGoalPicker from "../components/LearningGoalPicker";
import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Target } from "lucide-react";
import api from "../api/api";
import MainLayout from "../layouts/MainLayout";
const TIER_ORDER = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const TIER_META = {
  BEGINNER: {
    label: "Cơ bản",
    color: "#58cc02"
  },
  INTERMEDIATE: {
    label: "Trung cấp",
    color: "#1cb0f6"
  },
  ADVANCED: {
    label: "Nâng cao",
    color: "#ce82ff"
  }
};
export default function LearningPathPage() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [showScrollUp, setShowScrollUp] = useState(false);
  const containerRef = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/learning-path", {
      signal: controller.signal
    }).then(res => setData(res.data?.result)).catch(error => {
      if (error.code === "ERR_CANCELED") return;
      setLoadError(error.response?.data?.message || "Không thể tải lộ trình học.");
    });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!data) return;
    const scrollContainer = containerRef.current?.closest("main") || window;
    const handleScroll = () => {
      const scrollTop = scrollContainer === window ? window.scrollY : scrollContainer.scrollTop;
      setShowScrollUp(scrollTop > 380);
    };
    scrollContainer.addEventListener("scroll", handleScroll, {
      passive: true
    });
    handleScroll();
    return () => scrollContainer.removeEventListener("scroll", handleScroll);
  }, [data]);
  const currentId = data?.path?.find(t => t.isCurrent)?.id;
  const scrollToCurrentTopic = useCallback(() => {
    if (currentId) {
      const targetEl = document.getElementById(`topic-node-${currentId}`);
      if (targetEl) {
        targetEl.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
        return;
      }
    }
    const scrollContainer = containerRef.current?.closest("main") || window;
    if (scrollContainer === window) {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    } else {
      scrollContainer.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    }
  }, [currentId, data]);
  if (loadError && !data) {
    return <MainLayout>
        <p className="text-sm text-red-500 dark:text-red-400 py-16 text-center">
          {loadError}
        </p>
      </MainLayout>;
  }
  if (!data) {
    return <MainLayout>
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-4 border-[#58cc02] border-t-transparent rounded-full animate-spin mb-4 inline-block" />
          <p className="text-sm text-gray-400 dark:text-gray-500 font-semibold">
            Đang tải lộ trình học...
          </p>
        </div>
      </MainLayout>;
  }
  const {
    needsPlacement,
    needsGoal,
    path
  } = data;
  const tierSections = TIER_ORDER.map(tierKey => {
    const tierTopics = path.filter(t => t.difficulty === tierKey);
    return {
      tierKey,
      meta: TIER_META[tierKey],
      topics: tierTopics
    };
  }).filter(section => section.topics.length > 0);
  return <MainLayout>
      <div ref={containerRef} className="max-w-[760px] mx-auto pb-20 px-3 sm:px-6 relative text-left">
        <h1 className="sr-only">Lộ trình của bạn</h1>
        {needsGoal && <LearningGoalPicker />}
        {!needsGoal && path.length === 0 && <output className="block rounded-2xl border border-study-border p-5 text-sm dark:border-gray-700">Chưa có chủ đề phù hợp mục tiêu và trình độ của bạn. Vui lòng liên hệ quản trị viên để bổ sung nội dung.</output>}


        {needsPlacement && <div className="mb-8 p-4 sm:p-5 rounded-3xl border-2 border-[#ff9600]/40 bg-[#ff9600]/10 text-sm text-gray-700 dark:text-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <Target aria-hidden="true" className="h-6 w-6 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Bạn chưa làm bài kiểm tra đầu vào nên hệ thống đang gợi ý từ các chủ đề cơ bản.
              </span>
            </div>
            <Link to="/placement-test" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-[#ff9600] text-white hover:bg-[#e68700] transition-all shadow-xs shrink-0 uppercase tracking-wider">
              Làm ngay <ArrowRight aria-hidden="true" size={14} />
            </Link>
          </div>}


        <div className="flex flex-col gap-12">
          {tierSections.map((section, sIndex) => {
          const completedInTier = section.topics.filter(t => t.masteryPercent >= 100).length;
          return <div key={section.tierKey} className="relative">

                <div className="rounded-2xl px-5 py-4 mb-10 text-white flex items-center justify-between shadow-md" style={{
              backgroundColor: section.meta.color
            }}>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2">
                      <span className="opacity-90 font-extrabold text-sm sm:text-base uppercase tracking-wider">
                        Phần {sIndex + 1}:
                      </span>
                      <span>{section.meta.label}</span>
                    </h2>
                  </div>
                  <span className="text-xs sm:text-sm font-black px-3.5 py-1.5 rounded-full bg-black/20 backdrop-blur-xs shrink-0">
                    {completedInTier}/{section.topics.length} chủ đề
                  </span>
                </div>


                <div className="space-y-6">
                  {section.topics.map(topic => <TopicLearningPath key={topic.id} topic={topic} current={topic.id === currentId} />)}
                </div>
              </div>;
        })}
        </div>





        {showScrollUp && <div className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-40 animate-in fade-in slide-in-from-bottom-4 duration-200">
            <button type="button" onClick={scrollToCurrentTopic} className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-study-surface dark:bg-[#18232c] border-2 border-study-border dark:border-gray-700 border-b-4 hover:border-[#58cc02] dark:hover:border-[#58cc02] shadow-2xl text-xs sm:text-sm font-black text-gray-900 dark:text-gray-100 hover:text-[#58cc02] dark:hover:text-[#58cc02] transition-all cursor-pointer group active:translate-y-0.5 active:border-b-2" title={currentId ? "Cuộn về chủ đề đang học" : "Cuộn lên đầu trang"}>
              <span className="w-6 h-6 rounded-xl bg-[#58cc02]/15 text-[#58cc02] flex items-center justify-center font-black text-sm group-hover:-translate-y-0.5 transition-transform">
                ↑
              </span>
              <span className="tracking-wide uppercase font-extrabold whitespace-nowrap">
                {currentId ? "Về bài đang học" : "Lên đầu trang"}
              </span>
            </button>
          </div>}
      </div>
    </MainLayout>;
}
