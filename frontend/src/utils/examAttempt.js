import api from "../api/api";

const attempts = new Map();
const REQUEST_TIMEOUT = 30000;
export const EXAM_PAGE_SIZE = 10;

export function getAttempt(key) {
  if (!attempts.has(key)) {
    let saved = {};
    try {
      const parsed = JSON.parse(sessionStorage.getItem(key) || "{}");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) saved = parsed;
    } catch { saved = {}; }
    attempts.set(key, { ...saved, answers: saved.answers || {} });
  }
  return attempts.get(key);
}

export function saveAttempt(key) {
  const { answers, session, payload, result } = getAttempt(key);
  try {
    sessionStorage.setItem(key, JSON.stringify({ answers, session, payload, result }));
  } catch { return false; }
}

export function selectAttemptAnswer(key, questionId, option) {
  const attempt = getAttempt(key);
  const session = attempt.session;
  if (attempt.payload || attempt.result || (session && Date.now() >= new Date(session.started_at).getTime() + session.duration * 60000)) return null;
  attempt.answers = { ...attempt.answers };
  if (option.trim()) attempt.answers[questionId] = option;
  else delete attempt.answers[questionId];
  saveAttempt(key);
  return attempt.answers;
}

export function clearAttempt(key) {
  attempts.delete(key);
  try {
    sessionStorage.removeItem(key);
  } catch { return; }
}

export function startAttempt(key, examId) {
  const attempt = getAttempt(key);
  if (!attempt.startPromise) {
    attempt.startPromise = (async () => {
      let data;
      if (attempt.session) {
        const response = await api.get(`/exams/${examId}/questions`, {
          params: { session_id: attempt.session.session_id, page: 1, pageSize: EXAM_PAGE_SIZE },
          timeout: REQUEST_TIMEOUT,
        });
        data = { ...attempt.session, questions: response.data.result };
      } else {
        const response = await api.post(`/exams/${examId}/start`, null, {
          params: { page: 1, pageSize: EXAM_PAGE_SIZE },
          timeout: REQUEST_TIMEOUT,
        });
        data = response.data.result;
        attempt.session = { exam_id: examId, session_id: data.session_id, started_at: data.started_at, duration: data.duration };
        saveAttempt(key);
      }
      return data;
    })().catch(error => {
      attempt.startPromise = null;
      throw error;
    });
  }
  return attempt.startPromise;
}

export async function recoverAttemptResult(key) {
  const attempt = getAttempt(key);
  if (attempt.result) return attempt.result;
  if (!attempt.session) return null;
  const response = await api.get("/exams/history", { timeout: REQUEST_TIMEOUT });
  const entries = (response.data.result || []).filter(item => Number(item.exam_id) === Number(attempt.session.exam_id)).reverse();
  for (const entry of entries) {
    const detail = await api.get(`/exams/history/${entry.id}`, { timeout: REQUEST_TIMEOUT });
    if (Number(detail.data.result?.session_id) === Number(attempt.session.session_id)) {
      attempt.result = detail.data.result;
      saveAttempt(key);
      return attempt.result;
    }
  }
  return null;
}

export function submitAttempt(key, examId, payload) {
  const attempt = getAttempt(key);
  if (attempt.result) return Promise.resolve(attempt.result);
  if (attempt.submitPromise) return attempt.submitPromise;
  const uncertain = Boolean(attempt.payload);
  attempt.payload ||= payload;
  saveAttempt(key);
  attempt.submitPromise = (async () => {
    if (uncertain) {
      const recovered = await recoverAttemptResult(key);
      if (recovered) return recovered;
    }
    try {
      const response = await api.post(`/exams/${examId}/submit`, attempt.payload, { timeout: REQUEST_TIMEOUT });
      attempt.result = response.data.result;
      saveAttempt(key);
      return attempt.result;
    } catch (error) {
      try {
        const recovered = await recoverAttemptResult(key);
        if (recovered) return recovered;
      } catch { throw error; }
      throw error;
    }
  })().finally(() => { attempt.submitPromise = null; });
  return attempt.submitPromise;
}
