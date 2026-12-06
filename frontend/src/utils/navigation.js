export function getReturnTo(searchParams, fallback = null) {
  const returnTo = searchParams.get("returnTo");
  return returnTo && returnTo.startsWith("/") ? returnTo : fallback;
}
export function withReturnTo(path, returnTo) {
  if (!returnTo) return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}returnTo=${encodeURIComponent(returnTo)}`;
}
