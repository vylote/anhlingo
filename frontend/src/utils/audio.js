let currentAudio = null;
export function playAudio(text) {
  if (!text || typeof window === "undefined") return;
  const cleanText = text.trim();
  if (!cleanText) return;
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.src = "";
    } catch (error) {
      console.warn("Không thể dừng âm thanh:", error?.name || "Error");
    }
    currentAudio = null;
  }
  const encoded = encodeURIComponent(cleanText);
  const audioUrl = `https://dict.youdao.com/dictvoice?type=2&audio=${encoded}`;
  try {
    const audio = new Audio(audioUrl);
    currentAudio = audio;
    const promise = audio.play();
    if (promise !== undefined) {
      promise.catch(err => {
        if (err.name !== "AbortError") {
          console.warn("[Online TTS fallback]:", err.message);
          fallbackSpeechSynthesis(cleanText);
        }
      });
    }
  } catch (err) {
    console.warn("[Audio Creation Error]:", err.message);
    fallbackSpeechSynthesis(cleanText);
  }
}
function fallbackSpeechSynthesis(text) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find(v => v.lang.startsWith("en"));
    if (enVoice) {
      utterance.voice = enVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.error("[SpeechSynthesis Error]:", e);
  }
}
