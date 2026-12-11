function safeErrorSummary(error) {
  const name = typeof error?.name === "string" ? error.name : "Error";
  let message =
    typeof error?.message === "string" ? error.message : "Unknown error";
  message = message
    .replace(/\bBearer\s+\S+/gi, "Bearer [REDACTED]")
    .replace(
      /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,
      "[REDACTED_TOKEN]",
    )
    .replace(
      /(password|passwd|token|secret|api[_-]?key|authorization|cookie)\s*[:=]\s*"[^"]*"/gi,
      "$1=[REDACTED]",
    )
    .replace(
      /(password|passwd|token|secret|api[_-]?key|authorization|cookie)\s*[:=]\s*'[^']*'/gi,
      "$1=[REDACTED]",
    )
    .replace(
      /(password|passwd|token|secret|api[_-]?key|authorization|cookie)\s*[:=]\s*[^\s,;&]+/gi,
      "$1=[REDACTED]",
    )
    .replace(
      /([?&](?:key|api_key|token|access_token|secret)=)[^&\s]+/gi,
      "$1[REDACTED]",
    )
    .replace(/(\b[a-z][a-z0-9+.-]*:\/\/[^:/\s]+:)[^@\s]+@/gi, "$1[REDACTED]@");
  return `${name}: ${message.slice(0, 240)}`;
}

module.exports = { safeErrorSummary };
