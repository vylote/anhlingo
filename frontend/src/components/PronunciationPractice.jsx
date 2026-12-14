import { useState, useCallback, useEffect, useRef } from "react";
import { Check, Info, Mic, Square, Volume2, X } from "lucide-react";
import { playAudio } from "../utils/audio";
const recognitionErrors = {
  "not-allowed": "Trình duyệt từ chối nhận giọng nói. Kiểm tra quyền micro của trang trên thanh địa chỉ rồi thử lại.",
  "service-not-allowed": "Trình duyệt không cho dùng dịch vụ nhận diện giọng nói. Thử lại hoặc mở bài học bằng trình duyệt hỗ trợ dịch vụ này.",
  "audio-capture": "Không thể thu âm. Kiểm tra micro đang kết nối và được chọn trong trình duyệt.",
  NotAllowedError: "Micro đang bị chặn. Mở quyền Micro trên thanh địa chỉ, chọn Cho phép rồi bấm nút micro để thử lại.",
  NotFoundError: "Không tìm thấy micro. Hãy kết nối hoặc chọn thiết bị thu âm rồi thử lại.",
  NotReadableError: "Không mở được micro. Kiểm tra thiết bị hoặc đóng ứng dụng đang chiếm micro rồi thử lại.",
  microphone_ended: "Micro đã ngừng thu. Bấm nút micro để kết nối và yêu cầu quyền lại nếu cần.",
  microphone_unavailable: "Trình duyệt không cho truy cập micro tại địa chỉ này. Hãy mở trang qua HTTPS hoặc localhost.",
  network: "Dịch vụ nhận diện giọng nói gặp lỗi kết nối. Thử lại sau khi kiểm tra mạng.",
  "no-speech": "Chưa nhận diện được từ. Nếu thanh mức âm có nhảy, micro vẫn thu được tiếng. Bấm micro rồi đọc lại từ.",
};

function normalizeText(text) {
  return text.trim().toLowerCase().replace(/[^\w\s]/g, "");
}
export default function PronunciationPractice({
  targetWord,
  pronunciation,
  onResult
}) {
  const [isStopping, setIsStopping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState(null);
  const [errorType, setErrorType] = useState(null);
  const [isOpeningMic, setIsOpeningMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const sessionRef = useRef(null);
  const releaseSession = useCallback((session, abort = false) => {
    sessionRef.current = null;
    cancelAnimationFrame(session.frame);
    clearTimeout(session.stopTimeout);
    session.stream?.getTracks().forEach(track => track.stop());
    session.context?.close().catch(() => {});
    if (abort) session.recognition.abort();
  }, []);
  useEffect(() => {
    setIsStopping(false);
    setIsOpeningMic(false);
    setIsListening(false);
    setMicLevel(0);
    return () => {
      if (sessionRef.current) releaseSession(sessionRef.current, true);
    };
  }, [targetWord, releaseSession]);
  const isSupported = typeof window !== "undefined" && ("webkitSpeechRecognition" in window || "SpeechRecognition" in window);
  const playTargetAudio = useCallback(() => {
    playAudio(targetWord);
  }, [targetWord]);
  const handleSelfPassed = useCallback(() => {
    setResult("correct");
    setErrorType(null);
    if (onResult) onResult(true);
  }, [onResult]);
  const startListening = useCallback(async () => {
    if (sessionRef.current || !isSupported) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorType("microphone_unavailable");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    const session = { recognition };
    sessionRef.current = session;
    setIsOpeningMic(true);
    setResult(null);
    setErrorType(null);
    setTranscript("");

    const finish = (error, abort = false) => {
      if (sessionRef.current !== session) return;
      releaseSession(session, abort);
      setIsStopping(false);
      setIsOpeningMic(false);
      setIsListening(false);
      setMicLevel(0);
      if (error) setErrorType(error);
    };

    session.cancel = () => finish(null, true);
    session.stop = () => {
      if (session.stopping) return;
      session.stopping = true;
      setIsStopping(true);
      cancelAnimationFrame(session.frame);
      session.stream?.getTracks().forEach(track => track.stop());
      setMicLevel(0);
      const finishStopped = () => finish(session.hasResult ? null : "no-speech", true);
      session.stopTimeout = setTimeout(finishStopped, 2500);
      try {
        recognition.stop();
      } catch {
        finishStopped();
      }
    };

    recognition.onstart = () => {
      if (sessionRef.current !== session) return;
      setIsOpeningMic(false);
      setIsListening(true);
    };
    recognition.onresult = event => {
      if (sessionRef.current !== session) return;
      session.hasResult = true;
      const heard = event.results[0][0].transcript;
      setTranscript(heard);
      const isMatch = normalizeText(heard) === normalizeText(targetWord);
      setResult(isMatch ? "correct" : "incorrect");
      onResult?.(isMatch);
    };
    recognition.onerror = event => finish(event.error);
    recognition.onend = () => finish(session.hasResult ? null : "no-speech");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { autoGainControl: false, echoCancellation: false, noiseSuppression: false },
      });
      if (sessionRef.current !== session) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      session.stream = stream;
      stream.getAudioTracks().forEach(track => {
        track.addEventListener("ended", () => finish("microphone_ended", true), { once: true });
      });

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        try {
          const context = new AudioContext();
          session.context = context;
          const analyser = context.createAnalyser();
          context.createMediaStreamSource(stream).connect(analyser);
          const samples = new Float32Array(analyser.fftSize);
          const updateLevel = () => {
            if (sessionRef.current !== session || session.stopping) return;
            analyser.getFloatTimeDomainData(samples);
            const rms = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
            const decibels = 20 * Math.log10(rms);
            const inputLevel = Math.min(100, Math.max(0, Math.round((decibels + 60) / 0.6)));
            setMicLevel(level => Math.max(inputLevel, Math.floor(level * 0.85)));
            session.frame = requestAnimationFrame(updateLevel);
          };
          context.resume().then(updateLevel).catch(() => {});
        } catch {
          session.context?.close().catch(() => {});
          session.context = null;
        }
      }
      recognition.start();
    } catch (error) {
      finish(error.name || "start_failed");
    }
  }, [isSupported, targetWord, onResult, releaseSession]);
  return <div className="max-w-[480px] mx-auto p-6 sm:p-8 rounded-3xl bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 text-center shadow-sm">
      <p className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white mb-2 tracking-tight">
        {targetWord}
      </p>

      {pronunciation && <span className="inline-block text-base font-mono text-[#58cc02] font-bold px-3 py-1 rounded-xl bg-[#58cc02]/10 border border-[#58cc02]/20 mb-4">
          {pronunciation}
        </span>}

      <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-6">
        Lắng nghe phát âm mẫu, sau đó bấm micro và đọc lại từ vựng
      </p>

      <div className="flex flex-wrap justify-center gap-3 mb-6">
        <button type="button" onClick={playTargetAudio} className="px-5 py-3 rounded-2xl border-2 border-gray-200 dark:border-gray-700 font-bold text-sm text-gray-700 dark:text-gray-200 hover:border-[#58cc02] hover:text-[#58cc02] dark:hover:text-[#58cc02] hover:bg-[#58cc02]/5 transition-all cursor-pointer shadow-2xs active:scale-95 flex items-center gap-2">
          <Volume2 aria-hidden="true" size={18} />
          <span>Nghe phát âm</span>
        </button>

        {isSupported ? <button type="button" onClick={isOpeningMic ? () => sessionRef.current?.cancel() : isListening ? () => sessionRef.current?.stop() : startListening} disabled={isStopping} className={`px-6 py-3 rounded-2xl font-black text-sm text-white transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-2 ${isListening ? "bg-rose-600 hover:bg-rose-700 shadow-rose-500/30" : "bg-[#58cc02] hover:bg-[#4cb001] shadow-[#58cc02]/25"}`}>
            {isListening ? <Square aria-hidden="true" size={16} /> : <Mic aria-hidden="true" size={18} />}
            <span>{isOpeningMic ? "Hủy mở micro" : isStopping ? "Đang xử lý..." : isListening ? "Dừng lắng nghe" : "Bấm để đọc từ"}</span>
          </button> : <button type="button" onClick={handleSelfPassed} className="px-6 py-3 rounded-2xl font-black text-sm text-white bg-[#58cc02] hover:bg-[#4cb001] shadow-md shadow-[#58cc02]/25 active:scale-95 cursor-pointer flex items-center gap-2 transition-all">
            <Check aria-hidden="true" size={18} />
            <span>Tôi đã luyện đọc từ này</span>
          </button>}
      </div>


      {isSupported && <div className="mx-auto mb-4 max-w-xs text-left">
        <div className="mb-1.5 flex justify-between gap-2 text-xs text-gray-600 dark:text-gray-300">
          <span>Mức âm micro</span>
          <span>{isOpeningMic ? "Đang mở micro" : isStopping ? "Đang xử lý" : isListening ? "Đang thu âm" : "Chưa thu âm"}</span>
        </div>
        <meter aria-label="Mức âm micro" min={0} max={100} value={micLevel} className="sr-only" />
        <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
          <div className="h-full origin-left rounded-full bg-[#58cc02] transition-transform duration-75 motion-reduce:transition-none" style={{ transform: `scaleX(${micLevel / 100})` }} />
        </div>
      </div>}

      {!isSupported && <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-left mb-4">
          <div className="flex items-center gap-2 text-amber-500 dark:text-amber-400 font-bold text-xs uppercase mb-1">
            <Info aria-hidden="true" size={16} />
            <span>Firefox chưa hỗ trợ Web Speech API</span>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-2">
            Firefox không tích hợp sẵn công nghệ nhận diện giọng nói (STT). Bạn có thể mở trang trên <strong>Google Chrome</strong> hoặc <strong>Microsoft Edge</strong> để AI chấm điểm qua micro.
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Trên Firefox: Bạn hãy bấm <strong>"Nghe phát âm"</strong> để luyện đọc theo, sau đó bấm <strong>"Tôi đã luyện đọc từ này"</strong> để hoàn tất.
          </p>
        </div>}

      {errorType && <div role="alert" className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-left text-xs leading-relaxed text-rose-700 dark:text-rose-400">
        {recognitionErrors[errorType] || "Không thể nhận diện giọng nói lần này. Bấm micro để thử lại."}
      </div>}

      {transcript && <div className="p-3 rounded-2xl bg-gray-100/80 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-700 mb-3 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
          Hệ thống nghe được: <strong className="text-gray-900 dark:text-white">"{transcript}"</strong>
        </div>}

      {result === "correct" && <div className="p-3.5 rounded-2xl bg-[#58cc02]/10 border-2 border-[#58cc02]/30 text-sm sm:text-base font-extrabold text-[#58cc02] animate-fadeIn">
          <Check aria-hidden="true" className="mr-1 inline h-4 w-4" /> Xuất sắc! Bạn đã luyện phát âm chuẩn từ này.
        </div>}
      {result === "incorrect" && <div className="p-3.5 rounded-2xl bg-rose-500/10 border-2 border-rose-500/30 text-sm sm:text-base font-extrabold text-rose-500 animate-fadeIn">
          <X aria-hidden="true" className="mr-1 inline h-4 w-4" /> Chưa chuẩn lắm, hãy nghe lại mẫu và thử đọc lại nhé.
        </div>}
    </div>;
}
